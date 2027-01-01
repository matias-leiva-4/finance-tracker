import threading
import time

from django.contrib.auth.models import User
from django.db import connection, connections, transaction
from django.test import TransactionTestCase
from django.utils import timezone
from rest_framework.authtoken.models import Token
from rest_framework.test import APIClient, APITestCase

from expenses.categorization import find_category
from expenses.models import Category, CategoryRule, Expense

from .helpers import WithoutBaseSet


def create_expense(merchant, category=None):
    expense = Expense.objects.create(
        amount=1000, merchant=merchant, occurred_at=timezone.now()
    )
    # Set apart from creation, where the rules would fill it in.
    Expense.objects.filter(pk=expense.pk).update(category=category)
    expense.refresh_from_db()
    return expense


def url_for(expense):
    return f"/api/expenses/{expense.pk}/remember-category/"


class RememberCategoryTests(WithoutBaseSet, APITestCase):
    @classmethod
    def setUpTestData(cls):
        super().setUpTestData()
        cls.user = User.objects.create_user(username="owner", password="unused")
        cls.food = Category.objects.create(name="Comida")
        cls.other = Category.objects.create(name="Otra")

    def setUp(self):
        self.client.force_login(self.user)

    def remember(self, expense):
        response = self.client.post(url_for(expense))
        self.assertEqual(response.status_code, 200, response.content)
        return response.json()

    def test_it_creates_a_rule_with_the_full_name(self):
        expense = create_expense("CAFÉ ALTURA 123", self.food)

        self.assertEqual(self.remember(expense), {"categorized": 0})

        rule = CategoryRule.objects.get()
        self.assertEqual((rule.pattern, rule.category), ("CAFÉ ALTURA 123", self.food))

    def test_the_rule_that_has_the_name_is_updated(self):
        rule = CategoryRule.objects.create(pattern="cafe altura", category=self.other)

        self.remember(create_expense("CAFÉ Altura", self.food))

        updated = CategoryRule.objects.get()
        self.assertEqual(
            (updated.pk, updated.pattern, updated.category),
            (rule.pk, "cafe altura", self.food),
        )

    def test_other_rules_stay_and_the_name_wins_over_them(self):
        CategoryRule.objects.create(pattern="cafe", category=self.other)

        self.remember(create_expense("Café Altura", self.food))

        self.assertEqual(find_category("CAFE ALTURA"), self.food)
        self.assertEqual(find_category("Café Central"), self.other)

    def test_with_two_spellings_of_the_name_the_remembered_category_wins(self):
        CategoryRule.objects.create(pattern="café", category=self.other)
        CategoryRule.objects.create(pattern="cafe", category=self.other)

        self.remember(create_expense("CAFE", self.food))

        self.assertEqual(find_category("CAFÉ"), self.food)

    def test_it_fills_in_only_that_merchants_uncategorized_expenses(self):
        same = [create_expense("Café Altura"), create_expense("CAFE ALTURA")]
        longer = create_expense("Café Altura Norte")
        categorized = create_expense("Café Altura", self.other)

        answer = self.remember(create_expense("café altura", self.food))

        self.assertEqual(answer, {"categorized": 2})
        for expense, category in (
            (same[0], self.food),
            (same[1], self.food),
            (longer, None),
            (categorized, self.other),
        ):
            expense.refresh_from_db()
            self.assertEqual(expense.category, category)

    def test_the_longest_merchant_fits(self):
        expense = create_expense("a" * 250, self.food)

        self.remember(expense)

        self.assertEqual(CategoryRule.objects.get().pattern, "a" * 250)

    def test_an_expense_without_a_category_is_an_error(self):
        response = self.client.post(url_for(create_expense("Feria")))

        self.assertEqual(response.status_code, 400)
        self.assertEqual(
            response.json(), {"category": ["El gasto no tiene categoría."]}
        )
        self.assertFalse(CategoryRule.objects.exists())

    def test_an_unknown_expense_is_not_found(self):
        response = self.client.post("/api/expenses/999999/remember-category/")

        self.assertEqual(response.status_code, 404)

    def test_only_a_session_with_the_csrf_token_opens_it(self):
        expense = create_expense("Feria", self.food)
        token = Token.objects.create(user=self.user)
        without_csrf = APIClient(enforce_csrf_checks=True)
        without_csrf.force_login(self.user)

        for name, client in (
            ("visitor", APIClient()),
            ("token", APIClient(headers={"Authorization": f"Token {token.key}"})),
            ("no csrf", without_csrf),
        ):
            with self.subTest(client=name):
                response = client.post(url_for(expense))

                self.assertEqual(response.status_code, 403)
                self.assertEqual(response["Cache-Control"], "private, no-store")
        self.assertFalse(CategoryRule.objects.exists())


class RememberCategoryAtTheSameTimeTests(TransactionTestCase):
    # Puts the base set back for whatever runs after the flush of this class.
    serialized_rollback = True

    def wait_until_blocked(self):
        deadline = time.monotonic() + 5
        while time.monotonic() < deadline:
            with connection.cursor() as cursor:
                # A transaction keeps the first activity it reads until told otherwise.
                cursor.execute("SELECT pg_stat_clear_snapshot()")
                cursor.execute(
                    "SELECT count(*) FROM pg_stat_activity"
                    " WHERE datname = current_database() AND wait_event_type = 'Lock'"
                )
                if cursor.fetchone()[0]:
                    return
            time.sleep(0.02)
        self.fail("The second request never waited for the first one.")

    def test_the_second_request_waits_and_updates_the_rule_of_the_first(self):
        user = User.objects.create_user(username="owner", password="unused")
        food = Category.objects.create(name="Comida de prueba")
        first = Category.objects.create(name="Primera")
        expense = create_expense("Feria del barrio", food)
        client = APIClient(raise_request_exception=False)
        client.force_login(user)
        statuses = []

        def second_request():
            try:
                statuses.append(client.post(url_for(expense)).status_code)
            finally:
                connections.close_all()

        thread = threading.Thread(target=second_request)
        with transaction.atomic():
            # What a first request has done just before its commit.
            CategoryRule.objects.create(pattern="FERIA DEL BARRIO", category=first)
            thread.start()
            self.wait_until_blocked()
        thread.join(timeout=10)

        self.assertEqual(statuses, [200])
        rule = CategoryRule.objects.get(pattern="FERIA DEL BARRIO")
        self.assertEqual(rule.category, food)
