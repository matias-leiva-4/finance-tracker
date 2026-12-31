from datetime import datetime, timedelta
from zoneinfo import ZoneInfo

from django.contrib.auth.models import User
from django.utils import timezone
from rest_framework.authtoken.models import Token
from rest_framework.test import APIClient, APITestCase

from expenses.models import Category, CategoryRule, Expense

from .helpers import WithoutBaseSet

CHILE = ZoneInfo("America/Santiago")


def at(day, hour=12, minute=0):
    """Return a moment of December 2026 in Chile."""
    return datetime(2026, 12, day, hour, minute, tzinfo=CHILE)


class SignedInAPITestCase(WithoutBaseSet, APITestCase):
    @classmethod
    def setUpTestData(cls):
        super().setUpTestData()
        cls.user = User.objects.create_user(username="owner", password="unused")
        cls.food = Category.objects.create(name="Comida", icon="utensils")

    def setUp(self):
        self.client.force_login(self.user)

    def create_expense(self, **fields):
        values = {"amount": 1000, "merchant": "Jumbo", "occurred_at": at(15), **fields}
        return Expense.objects.create(**values)


class AccessTests(SignedInAPITestCase):
    def setUp(self):
        self.expense = self.create_expense()
        detail = f"/api/expenses/{self.expense.pk}/"
        self.requests = [
            ("get", "/api/dashboard/"),
            ("get", "/api/categories/"),
            ("get", "/api/expenses/"),
            ("post", "/api/expenses/"),
            ("patch", detail),
            ("delete", detail),
        ]

    def assert_all_refused(self, client):
        for method, url in self.requests:
            with self.subTest(method=method, url=url):
                response = getattr(client, method)(url, {}, format="json")

                self.assertEqual(response.status_code, 403)
                self.assertEqual(response["Cache-Control"], "private, no-store")
        self.assertEqual(Expense.objects.get(), self.expense)

    def test_a_visitor_without_a_session_is_refused(self):
        self.assert_all_refused(APIClient())

    def test_the_shortcut_token_opens_none_of_them(self):
        token = Token.objects.create(user=self.user)
        self.assert_all_refused(
            APIClient(headers={"Authorization": f"Token {token.key}"})
        )

    def test_a_write_without_the_csrf_token_is_refused(self):
        client = APIClient(enforce_csrf_checks=True)
        client.force_login(self.user)
        self.requests = [request for request in self.requests if request[0] != "get"]

        self.assert_all_refused(client)

    def test_answers_to_the_owner_may_not_be_stored(self):
        self.client.force_login(self.user)
        for method, url in self.requests:
            with self.subTest(method=method, url=url):
                response = getattr(self.client, method)(url, {}, format="json")

                self.assertNotEqual(response.status_code, 403)
                self.assertEqual(response["Cache-Control"], "private, no-store")

    def test_any_read_gives_an_old_session_what_its_first_write_needs(self):
        for url in ("/api/dashboard/", "/api/categories/", "/api/expenses/"):
            with self.subTest(url=url):
                client = APIClient(enforce_csrf_checks=True)
                client.force_login(self.user)
                self.assertNotIn("csrftoken", client.cookies)

                client.get(url)
                response = client.post(
                    "/api/expenses/",
                    {"amount": 1, "merchant": "Feria", "occurred_at": at(1)},
                    format="json",
                    headers={"X-CSRFToken": client.cookies["csrftoken"].value},
                )

                self.assertEqual(response.status_code, 201)


class CategoryListTests(SignedInAPITestCase):
    def test_categories_come_by_name_with_their_icon(self):
        auto = Category.objects.create(name="Auto")

        response = self.client.get("/api/categories/")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            response.json(),
            [
                {"id": auto.pk, "name": "Auto", "icon": "tag"},
                {"id": self.food.pk, "name": "Comida", "icon": "utensils"},
            ],
        )


class ExpenseListTests(SignedInAPITestCase):
    url = "/api/expenses/"

    def get_page(self, **params):
        response = self.client.get(self.url, params)
        self.assertEqual(response.status_code, 200, response.content)
        return response.json()

    def test_expenses_are_grouped_by_day_newest_first(self):
        first = self.create_expense(occurred_at=at(14))
        early = self.create_expense(occurred_at=at(15, 9), amount=300)
        late = self.create_expense(
            occurred_at=at(15, 20), amount=700, category=self.food, source="shortcut"
        )

        page = self.get_page()

        self.assertIsNone(page["next_before"])
        self.assertEqual(
            [(day["date"], day["total"]) for day in page["days"]],
            [("2026-12-15", 1000), ("2026-12-14", 1000)],
        )
        self.assertEqual(
            [[row["id"] for row in day["expenses"]] for day in page["days"]],
            [[late.pk, early.pk], [first.pk]],
        )
        self.assertEqual(
            page["days"][0]["expenses"][0],
            {
                "id": late.pk,
                "amount": 700,
                "merchant": "Jumbo",
                "occurred_at": "2026-12-15T20:00:00-03:00",
                "source": "shortcut",
                "category": {
                    "id": self.food.pk,
                    "name": "Comida",
                    "icon": "utensils",
                },
            },
        )
        self.assertIsNone(page["days"][1]["expenses"][0]["category"])

    def test_two_expenses_at_the_same_moment_have_a_fixed_order(self):
        first, second = self.create_expense(), self.create_expense()

        rows = self.get_page()["days"][0]["expenses"]

        self.assertEqual([row["id"] for row in rows], [second.pk, first.pk])

    def test_a_page_has_14_whole_days_and_says_where_the_next_starts(self):
        for day in range(1, 31, 2):  # 15 days with expenses, with gaps.
            self.create_expense(occurred_at=at(day, 8))
            self.create_expense(occurred_at=at(day, 22))

        page = self.get_page()

        self.assertEqual(len(page["days"]), 14)
        self.assertTrue(all(len(day["expenses"]) == 2 for day in page["days"]))
        self.assertEqual(page["next_before"], "2026-12-03")
        last = self.get_page(before=page["next_before"])
        self.assertEqual([day["date"] for day in last["days"]], ["2026-12-01"])
        self.assertIsNone(last["next_before"])

    def test_exactly_14_days_have_no_next_page(self):
        for day in range(1, 15):
            self.create_expense(occurred_at=at(day))

        self.assertIsNone(self.get_page()["next_before"])

    def test_days_are_those_of_chile(self):
        # 23:30 in Chile is already January 1st in UTC.
        self.create_expense(occurred_at=at(31, 23, 30))

        self.assertEqual(self.get_page()["days"][0]["date"], "2026-12-31")
        self.assertEqual(self.get_page(before="2026-12-31")["days"], [])

    def test_search_ignores_case_and_accents_and_totals_only_the_matches(self):
        self.create_expense(merchant="CAFÉ Altura", amount=2500)
        self.create_expense(merchant="Jumbo", amount=9000)
        self.create_expense(merchant="Jumbo", occurred_at=at(10))

        for search in ("cafe", "Café", " ALTURA "):
            with self.subTest(search=search):
                page = self.get_page(search=search)

                self.assertEqual(len(page["days"]), 1)
                self.assertEqual(page["days"][0]["total"], 2500)
                self.assertEqual(len(page["days"][0]["expenses"]), 1)

    def test_search_characters_are_literal(self):
        self.create_expense(merchant="Jumbo")
        self.create_expense(merchant="100% Natural")

        days = self.get_page(search="%")["days"]

        self.assertEqual(
            [row["merchant"] for row in days[0]["expenses"]], ["100% Natural"]
        )

    def test_search_goes_on_through_the_pages(self):
        for day in range(1, 31):
            self.create_expense(
                occurred_at=at(day), merchant="Metro" if day % 2 else "Jumbo"
            )

        page = self.get_page(search="metro")
        rest = self.get_page(search="metro", before=page["next_before"])

        self.assertEqual(len(page["days"]), 14)
        self.assertEqual([day["date"] for day in rest["days"]], ["2026-12-01"])

    def test_empty_parameters_are_like_none(self):
        self.create_expense()

        self.assertEqual(self.get_page(search="", before=""), self.get_page())

    def test_an_invalid_before_is_an_error_of_that_field(self):
        for before in ("ayer", "2026-02-30"):
            with self.subTest(before=before):
                response = self.client.get(self.url, {"before": before})

                self.assertEqual(response.status_code, 400)
                self.assertEqual(
                    response.json(), {"before": ["Ingresa una fecha válida."]}
                )

    def test_queries_do_not_grow_with_the_expenses(self):
        def create(count):
            Expense.objects.bulk_create(
                Expense(
                    amount=1,
                    merchant=f"Jumbo {number}",
                    occurred_at=at(1 + number % 10),
                    category=self.food,
                )
                for number in range(count)
            )

        create(10)
        # Session, user, days, expenses; a search also reads the merchants.
        with self.assertNumQueries(4):
            self.get_page()
        create(490)
        with self.assertNumQueries(4):
            page = self.get_page()
        with self.assertNumQueries(5):
            self.get_page(search="jumbo")
        self.assertEqual(sum(len(day["expenses"]) for day in page["days"]), 500)


class ExpenseWriteTests(SignedInAPITestCase):
    url = "/api/expenses/"

    def valid(self, **changes):
        return {
            "amount": 4990,
            "merchant": "Feria",
            "occurred_at": "2026-12-31T23:30:00-03:00",
            **changes,
        }

    def detail(self, expense):
        return f"{self.url}{expense.pk}/"

    def test_an_expense_is_created_as_manual(self):
        response = self.client.post(
            self.url,
            self.valid(category_id=self.food.pk, source="shortcut"),
            format="json",
        )

        self.assertEqual(response.status_code, 201)
        expense = Expense.objects.get()
        self.assertEqual(
            response.json(),
            {
                "id": expense.pk,
                "amount": 4990,
                "merchant": "Feria",
                "occurred_at": "2026-12-31T23:30:00-03:00",
                "source": "manual",
                "category": {
                    "id": self.food.pk,
                    "name": "Comida",
                    "icon": "utensils",
                },
            },
        )
        self.assertEqual(expense.source, "manual")
        self.assertEqual(expense.category, self.food)
        self.assertEqual(expense.occurred_at, at(31, 23, 30))

    def test_without_a_category_the_rules_apply(self):
        CategoryRule.objects.create(pattern="feria", category=self.food)

        for body in (self.valid(), self.valid(category_id=None)):
            with self.subTest(body=body):
                response = self.client.post(self.url, body, format="json")

                self.assertEqual(response.json()["category"]["id"], self.food.pk)

    def test_invalid_fields_are_explained_in_spanish(self):
        cases = [
            ("amount", None, "Ingresa el monto."),
            ("amount", "", "Ingresa un monto en pesos, sin decimales."),
            ("amount", 10.5, "Ingresa un monto en pesos, sin decimales."),
            ("amount", 0, "El monto debe ser mayor que cero."),
            ("amount", -5, "El monto debe ser mayor que cero."),
            ("amount", 2147483648, "El monto es demasiado grande."),
            ("merchant", None, "Ingresa el comercio."),
            ("merchant", "   ", "Ingresa el comercio."),
            ("merchant", ["a"], "Ingresa el comercio."),
            ("merchant", "a" * 251, "El comercio admite hasta 250 caracteres."),
            ("occurred_at", None, "Ingresa la fecha."),
            ("occurred_at", "", "Ingresa una fecha válida."),
            ("occurred_at", "2026-02-30T10:00", "Ingresa una fecha válida."),
            ("occurred_at", "0001-01-01T00:00Z", "Ingresa una fecha válida."),
            ("occurred_at", "9999-12-31T23:59", "Ingresa una fecha válida."),
            ("category_id", 0, "Elige una categoría de la lista."),
            ("category_id", 10**30, "Elige una categoría de la lista."),
            ("category_id", "otra", "Elige una categoría de la lista."),
        ]
        expense = self.create_expense()
        before = Expense.objects.values().get()
        for field, value, message in cases:
            for method, url, body in (
                ("post", self.url, self.valid(**{field: value})),
                ("patch", self.detail(expense), {field: value}),
            ):
                with self.subTest(method=method, field=field, value=value):
                    response = getattr(self.client, method)(url, body, format="json")

                    self.assertEqual(response.status_code, 400)
                    self.assertEqual(response.json(), {field: [message]})
        self.assertEqual(Expense.objects.values().get(), before)

    def test_missing_fields_are_reported_together(self):
        response = self.client.post(self.url, {}, format="json")

        self.assertEqual(response.status_code, 400)
        self.assertEqual(
            response.json(),
            {
                "amount": ["Ingresa el monto."],
                "merchant": ["Ingresa el comercio."],
                "occurred_at": ["Ingresa la fecha."],
            },
        )

    def test_each_field_can_be_changed_alone(self):
        for field, value, stored in (
            ("amount", 777, 777),
            ("merchant", "Feria", "Feria"),
            ("occurred_at", "2026-12-01T10:00:00-03:00", at(1, 10)),
            ("category_id", self.food.pk, self.food.pk),
        ):
            with self.subTest(field=field):
                expense = self.create_expense(source="shortcut")
                expected = Expense.objects.values().get(pk=expense.pk)

                response = self.client.patch(
                    self.detail(expense), {field: value}, format="json"
                )

                self.assertEqual(response.status_code, 200)
                self.assertEqual(response.json()["id"], expense.pk)
                self.assertEqual(
                    Expense.objects.values().get(pk=expense.pk),
                    {**expected, field: stored},
                )

    def test_a_null_category_clears_it(self):
        CategoryRule.objects.create(pattern="jumbo", category=self.food)
        expense = self.create_expense()

        response = self.client.patch(
            self.detail(expense), {"category_id": None}, format="json"
        )

        self.assertIsNone(response.json()["category"])
        expense.refresh_from_db()
        self.assertIsNone(expense.category)

    def test_the_source_never_changes(self):
        expense = self.create_expense(source="shortcut")

        response = self.client.patch(
            self.detail(expense), {"source": "manual"}, format="json"
        )

        self.assertEqual(response.json()["source"], "shortcut")
        expense.refresh_from_db()
        self.assertEqual(expense.source, "shortcut")

    def test_an_expense_is_deleted(self):
        expense, other = self.create_expense(), self.create_expense()

        response = self.client.delete(self.detail(expense))

        self.assertEqual(response.status_code, 204)
        self.assertEqual(response.content, b"")
        self.assertEqual(Expense.objects.get(), other)

    def test_an_unknown_expense_is_not_found(self):
        for method in ("patch", "delete"):
            with self.subTest(method=method):
                response = getattr(self.client, method)(f"{self.url}999999/")

                self.assertEqual(response.status_code, 404)


class DashboardAdditionsTests(SignedInAPITestCase):
    def test_it_counts_the_month_and_gives_each_row_an_icon(self):
        month_start = timezone.localtime().replace(
            day=1, hour=0, minute=0, second=0, microsecond=0
        )
        next_month = (month_start + timedelta(days=32)).replace(day=1)
        # 23:30 on the last day, in Chile, of this month and of the one before.
        self.create_expense(
            occurred_at=next_month - timedelta(minutes=30), category=self.food
        )
        self.create_expense(
            occurred_at=month_start - timedelta(minutes=30), category=self.food
        )
        self.create_expense(occurred_at=month_start, amount=500)

        self.assertEqual(
            self.client.get("/api/dashboard/").json(),
            {
                "month_total": 1500,
                "expense_count": 2,
                "category_totals": [
                    {"category": "Comida", "icon": "utensils", "total": 1000},
                    {"category": None, "icon": "tag", "total": 500},
                ],
            },
        )
