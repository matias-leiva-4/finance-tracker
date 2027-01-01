import re
import tempfile
from datetime import UTC, timedelta
from html.parser import HTMLParser
from pathlib import Path

from django.contrib.auth.models import User
from django.core.management import call_command
from django.db import IntegrityError, transaction
from django.templatetags.static import static
from django.test import SimpleTestCase, TestCase, override_settings
from django.urls import reverse
from django.utils import timezone
from rest_framework.authtoken.models import Token
from rest_framework.test import APITestCase

from expenses.categorization import find_category
from expenses.models import Category, CategoryRule, Expense
from expenses.serializers import ShortcutExpenseSerializer

from .helpers import WithoutBaseSet


class CategoryModelTests(WithoutBaseSet, TestCase):
    def test_str_returns_name(self):
        category = Category.objects.create(name="Groceries")

        self.assertEqual(str(category), "Groceries")

    def test_duplicate_name_with_different_case_is_rejected(self):
        Category.objects.create(name="Gym")

        with self.assertRaises(IntegrityError):
            with transaction.atomic():
                Category.objects.create(name="GYM")

    def test_deleting_category_keeps_its_expenses(self):
        category = Category.objects.create(name="Groceries")
        expense = Expense.objects.create(
            amount=15990,
            merchant="Jumbo",
            occurred_at=timezone.now(),
            category=category,
        )

        category.delete()

        expense.refresh_from_db()
        self.assertIsNone(expense.category)

    def test_deleting_category_deletes_its_rules(self):
        category = Category.objects.create(name="Groceries")
        CategoryRule.objects.create(pattern="jumbo", category=category)

        category.delete()

        self.assertFalse(CategoryRule.objects.exists())


class ExpenseModelTests(TestCase):
    def test_str_shows_merchant_and_amount(self):
        expense = Expense.objects.create(
            amount=15990,
            merchant="Jumbo",
            occurred_at=timezone.now(),
        )

        self.assertEqual(str(expense), "Jumbo: 15990")

    def test_negative_amount_is_rejected(self):
        with self.assertRaises(IntegrityError):
            with transaction.atomic():
                Expense.objects.create(
                    amount=-100,
                    merchant="Jumbo",
                    occurred_at=timezone.now(),
                )

    def test_zero_amount_is_rejected(self):
        with self.assertRaises(IntegrityError):
            with transaction.atomic():
                Expense.objects.create(
                    amount=0,
                    merchant="Jumbo",
                    occurred_at=timezone.now(),
                )


class CategoryRuleModelTests(WithoutBaseSet, TestCase):
    def test_str_shows_pattern_and_category(self):
        category = Category.objects.create(name="Groceries")
        rule = CategoryRule.objects.create(pattern="jumbo", category=category)

        self.assertEqual(str(rule), "jumbo -> Groceries")


class ShortcutExpenseSerializerTests(TestCase):
    def test_amount_and_merchant_are_valid(self):
        serializer = ShortcutExpenseSerializer(
            data={"amount": 15990, "merchant": "Jumbo"}
        )

        self.assertTrue(serializer.is_valid(), serializer.errors)

    def test_negative_amount_is_rejected(self):
        serializer = ShortcutExpenseSerializer(
            data={"amount": -100, "merchant": "Jumbo"}
        )
        self.assertFalse(serializer.is_valid(), serializer.errors)
        self.assertIn("amount", serializer.errors)

    def test_blank_merchant_is_rejected(self):
        serializer = ShortcutExpenseSerializer(data={"amount": 15990, "merchant": ""})
        self.assertFalse(serializer.is_valid(), serializer.errors)
        self.assertIn("merchant", serializer.errors)

    def test_missing_amount_is_rejected(self):
        serializer = ShortcutExpenseSerializer(data={"merchant": "Jumbo"})
        self.assertFalse(serializer.is_valid(), serializer.errors)
        self.assertIn("amount", serializer.errors)


class ShortcutExpenseEndpointTests(WithoutBaseSet, APITestCase):
    url = "/api/expenses/shortcut/"

    def setUp(self):
        user = User.objects.create_user(username="owner", password="unused")
        self.token = Token.objects.create(user=user)

    def test_valid_request_creates_expense(self):
        self.client.credentials(HTTP_AUTHORIZATION=f"Token {self.token.key}")
        before = timezone.now()

        response = self.client.post(
            self.url, {"amount": 4990, "merchant": "Jumbo"}, format="json"
        )

        after = timezone.now()
        self.assertEqual(response.status_code, 201)
        expense = Expense.objects.get()
        self.assertEqual(expense.amount, 4990)
        self.assertEqual(expense.merchant, "Jumbo")
        self.assertEqual(expense.source, Expense.Source.SHORTCUT)
        self.assertTrue(before <= expense.occurred_at <= after)
        self.assertEqual(response.data["id"], expense.id)
        self.assertEqual(response.data["source"], "shortcut")
        self.assertEqual(
            set(response.data), {"id", "amount", "merchant", "occurred_at", "source"}
        )

    def test_request_without_token_is_rejected(self):
        response = self.client.post(
            self.url, {"amount": 4990, "merchant": "Jumbo"}, format="json"
        )

        self.assertEqual(response.status_code, 401)
        self.assertEqual(Expense.objects.count(), 0)
        self.assertEqual(response["WWW-Authenticate"], "Token")

    def test_request_with_invalid_token_is_rejected(self):
        self.client.credentials(HTTP_AUTHORIZATION="Token wrong")

        response = self.client.post(
            self.url, {"amount": 4990, "merchant": "Jumbo"}, format="json"
        )

        self.assertEqual(response.status_code, 401)
        self.assertEqual(Expense.objects.count(), 0)

    def test_invalid_input_returns_400(self):
        self.client.credentials(HTTP_AUTHORIZATION=f"Token {self.token.key}")

        response = self.client.post(
            self.url, {"amount": -100, "merchant": "Jumbo"}, format="json"
        )

        self.assertEqual(response.status_code, 400)
        self.assertIn("amount", response.data)
        self.assertEqual(Expense.objects.count(), 0)

    def test_client_cannot_set_source_or_occurred_at(self):
        self.client.credentials(HTTP_AUTHORIZATION=f"Token {self.token.key}")
        before = timezone.now()

        response = self.client.post(
            self.url,
            {
                "amount": 4990,
                "merchant": "Jumbo",
                "source": "manual",
                "occurred_at": "2020-01-01T00:00:00Z",
            },
            format="json",
        )

        after = timezone.now()
        self.assertEqual(response.status_code, 201)
        expense = Expense.objects.get()
        self.assertEqual(expense.source, Expense.Source.SHORTCUT)
        self.assertTrue(before <= expense.occurred_at <= after)

    def test_zero_amount_returns_400(self):
        self.client.credentials(HTTP_AUTHORIZATION=f"Token {self.token.key}")

        response = self.client.post(
            self.url, {"amount": 0, "merchant": "Jumbo"}, format="json"
        )

        self.assertEqual(response.status_code, 400)
        self.assertIn("amount", response.data)
        self.assertEqual(Expense.objects.count(), 0)

    def test_new_expense_gets_category_from_matching_rule(self):
        groceries = Category.objects.create(name="Groceries")
        CategoryRule.objects.create(pattern="jumbo", category=groceries)
        self.client.credentials(HTTP_AUTHORIZATION=f"Token {self.token.key}")

        response = self.client.post(
            self.url, {"amount": 4990, "merchant": "JUMBO LAS CONDES"}, format="json"
        )

        self.assertEqual(response.status_code, 201)
        self.assertEqual(Expense.objects.get().category, groceries)


class CategoryMatchingTests(WithoutBaseSet, TestCase):
    def setUp(self):
        self.groceries = Category.objects.create(name="Groceries")
        CategoryRule.objects.create(pattern="Jumbo", category=self.groceries)

    def test_match_is_case_insensitive(self):
        self.assertEqual(find_category("JUMBO LAS CONDES"), self.groceries)

    def test_pattern_can_appear_anywhere_in_merchant(self):
        self.assertEqual(find_category("SUPERMERCADO JUMBO"), self.groceries)

    def test_longest_matching_pattern_wins(self):
        fast_food = Category.objects.create(name="Fast food")
        CategoryRule.objects.create(pattern="jumbo express", category=fast_food)

        self.assertEqual(find_category("JUMBO EXPRESS LAS CONDES"), fast_food)

    def test_no_matching_rule_returns_none(self):
        self.assertIsNone(find_category("LIDER"))


class ExpenseAutoCategorizationTests(WithoutBaseSet, TestCase):
    def setUp(self):
        self.groceries = Category.objects.create(name="Groceries")

    def test_explicit_category_is_kept(self):
        CategoryRule.objects.create(pattern="jumbo", category=self.groceries)
        other = Category.objects.create(name="Other")

        expense = Expense.objects.create(
            amount=4990,
            merchant="JUMBO",
            occurred_at=timezone.now(),
            category=other,
        )

        expense.refresh_from_db()
        self.assertEqual(expense.category, other)

    def test_rules_are_not_applied_when_updating(self):
        expense = Expense.objects.create(
            amount=4990, merchant="JUMBO", occurred_at=timezone.now()
        )
        CategoryRule.objects.create(pattern="jumbo", category=self.groceries)

        expense.amount = 5990
        expense.save()

        expense.refresh_from_db()
        self.assertIsNone(expense.category)


class CategorizeFromRulesActionTests(WithoutBaseSet, TestCase):
    def setUp(self):
        admin_user = User.objects.create_superuser(username="admin", password="unused")
        self.client.force_login(admin_user)
        self.groceries = Category.objects.create(name="Groceries")

    def create_expense(self, merchant, category=None):
        return Expense.objects.create(
            amount=4990,
            merchant=merchant,
            occurred_at=timezone.now(),
            category=category,
        )

    def run_action(self, *expenses):
        return self.client.post(
            reverse("admin:expenses_expense_changelist"),
            {
                "action": "categorize_from_rules",
                "_selected_action": [expense.pk for expense in expenses],
            },
            follow=True,
        )

    def test_uncategorized_expense_gets_category_from_rule(self):
        expense = self.create_expense("JUMBO")
        CategoryRule.objects.create(pattern="jumbo", category=self.groceries)

        self.run_action(expense)

        expense.refresh_from_db()
        self.assertEqual(expense.category, self.groceries)

    def test_existing_category_is_not_overwritten(self):
        other = Category.objects.create(name="Other")
        expense = self.create_expense("JUMBO", category=other)
        CategoryRule.objects.create(pattern="jumbo", category=self.groceries)

        self.run_action(expense)

        expense.refresh_from_db()
        self.assertEqual(expense.category, other)

    def test_message_reports_how_many_expenses_changed(self):
        matching = self.create_expense("JUMBO")
        not_matching = self.create_expense("LIDER")
        CategoryRule.objects.create(pattern="jumbo", category=self.groceries)

        response = self.run_action(matching, not_matching)

        self.assertContains(response, "Gastos categorizados: 1.")
        not_matching.refresh_from_db()
        self.assertIsNone(not_matching.category)


class ExpenseChangelistCategoryEditTests(TestCase):
    def setUp(self):
        admin_user = User.objects.create_superuser(username="admin", password="unused")
        self.client.force_login(admin_user)

    def test_category_can_be_edited_from_the_list(self):
        groceries = Category.objects.create(name="Groceries")
        expense = Expense.objects.create(
            amount=4990, merchant="MP *BOTILLERIA", occurred_at=timezone.now()
        )

        response = self.client.post(
            reverse("admin:expenses_expense_changelist"),
            {
                "form-TOTAL_FORMS": "1",
                "form-INITIAL_FORMS": "1",
                "form-0-id": expense.pk,
                "form-0-category": groceries.pk,
                "_save": "Guardar",
            },
        )

        self.assertEqual(response.status_code, 302)
        expense.refresh_from_db()
        self.assertEqual(expense.category, groceries)


class DashboardSummaryEndpointTests(APITestCase):
    url = "/api/dashboard/"

    def setUp(self):
        self.user = User.objects.create_user(username="owner", password="unused")

    def test_anonymous_request_is_rejected(self):
        response = self.client.get(self.url)

        self.assertEqual(response.status_code, 403)

    def test_shortcut_token_is_not_accepted(self):
        token = Token.objects.create(user=self.user)
        self.client.credentials(HTTP_AUTHORIZATION=f"Token {token.key}")

        response = self.client.get(self.url)

        self.assertEqual(response.status_code, 403)

    def test_no_answer_may_be_stored(self):
        anonymous = self.client.get(self.url)
        self.client.force_login(self.user)
        logged_in = self.client.get(self.url)

        for response, status in ((anonymous, 403), (logged_in, 200)):
            with self.subTest(status=status):
                self.assertEqual(response.status_code, status)
                self.assertEqual(response["Cache-Control"], "private, no-store")

    def test_logged_in_user_gets_month_summary(self):
        groceries = Category.objects.create(name="Groceries")
        Expense.objects.create(
            amount=13481,
            merchant="Jumbo",
            occurred_at=timezone.now(),
            category=groceries,
        )
        Expense.objects.create(amount=1, merchant="Test", occurred_at=timezone.now())
        self.client.force_login(self.user)

        response = self.client.get(self.url)

        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            response.json(),
            {
                "month_total": 13482,
                "expense_count": 2,
                "category_totals": [
                    {"category": "Groceries", "icon": "tag", "total": 13481},
                    {"category": None, "icon": "tag", "total": 1},
                ],
            },
        )


class DashboardSummaryMonthTests(WithoutBaseSet, APITestCase):
    url = "/api/dashboard/"

    def setUp(self):
        user = User.objects.create_user(username="owner", password="unused")
        self.client.force_login(user)
        self.month_start = timezone.localtime().replace(
            day=1, hour=0, minute=0, second=0, microsecond=0
        )
        self.food = Category.objects.create(name="Food")
        self.transport = Category.objects.create(name="Transport")

    def create_expense(self, amount, category=None, occurred_at=None):
        return Expense.objects.create(
            amount=amount,
            merchant="Jumbo",
            category=category,
            occurred_at=occurred_at or timezone.now(),
        )

    def get_summary(self):
        response = self.client.get(self.url)
        self.assertEqual(response.status_code, 200)
        return response.json()

    def test_month_total_sums_current_month_expenses(self):
        self.create_expense(1000, occurred_at=self.month_start)
        self.create_expense(2500)

        self.assertEqual(self.get_summary()["month_total"], 3500)

    def test_month_total_excludes_previous_month(self):
        self.create_expense(1000)
        self.create_expense(9999, occurred_at=self.month_start - timedelta(days=1))

        self.assertEqual(self.get_summary()["month_total"], 1000)

    def test_month_uses_local_time_zone(self):
        late_last_month = self.month_start - timedelta(minutes=30)
        self.create_expense(9999, self.food, occurred_at=late_last_month)

        self.assertEqual(late_last_month.astimezone(UTC).month, self.month_start.month)
        self.assertEqual(
            self.get_summary(),
            {"month_total": 0, "expense_count": 0, "category_totals": []},
        )

    def test_empty_month_has_zero_total_and_no_categories(self):
        self.assertEqual(
            self.get_summary(),
            {"month_total": 0, "expense_count": 0, "category_totals": []},
        )

    def test_category_totals_are_grouped_and_ordered_by_total(self):
        self.create_expense(1000, self.food)
        self.create_expense(2000, self.food)
        self.create_expense(5000, self.transport)

        self.assertEqual(
            self.get_summary()["category_totals"],
            [
                {"category": "Transport", "icon": "tag", "total": 5000},
                {"category": "Food", "icon": "tag", "total": 3000},
            ],
        )

    def test_uncategorized_expenses_are_a_null_row(self):
        self.create_expense(1000, self.food)
        self.create_expense(500)

        self.assertEqual(
            self.get_summary()["category_totals"],
            [
                {"category": "Food", "icon": "tag", "total": 1000},
                {"category": None, "icon": "tag", "total": 500},
            ],
        )

    def test_category_totals_exclude_previous_month(self):
        self.create_expense(1000, self.food)
        self.create_expense(
            9999, self.food, occurred_at=self.month_start - timedelta(days=1)
        )

        self.assertEqual(
            self.get_summary()["category_totals"],
            [{"category": "Food", "icon": "tag", "total": 1000}],
        )

    def test_equal_totals_are_ordered_by_category_name(self):
        zeta = Category.objects.create(name="Zeta")
        alfa = Category.objects.create(name="Alfa")
        self.create_expense(1000, zeta)
        self.create_expense(1000, alfa)

        self.assertEqual(
            self.get_summary()["category_totals"],
            [
                {"category": "Alfa", "icon": "tag", "total": 1000},
                {"category": "Zeta", "icon": "tag", "total": 1000},
            ],
        )


class RootUrlHandoffTests(TestCase):
    def test_login_redirects_to_root(self):
        User.objects.create_user(username="owner", password="secret-pass")

        response = self.client.post(
            reverse("login"), {"username": "owner", "password": "secret-pass"}
        )

        self.assertRedirects(response, "/", fetch_redirect_response=False)

    def test_root_is_not_served_by_django(self):
        user = User.objects.create_user(username="owner", password="secret-pass")
        self.client.force_login(user)

        response = self.client.get("/")

        self.assertEqual(response.status_code, 404)

    def test_an_external_next_is_never_followed(self):
        # The page's script goes where this redirect goes, so this is the open-redirect guard.
        User.objects.create_user(username="owner", password="secret-pass")

        for unsafe in (
            "https://evil.example/",
            "//evil.example/",
            "javascript:alert(1)",
        ):
            with self.subTest(next=unsafe):
                response = self.client.post(
                    reverse("login"),
                    {"username": "owner", "password": "secret-pass", "next": unsafe},
                )

                self.assertRedirects(response, "/", fetch_redirect_response=False)

    def test_a_local_next_is_followed(self):
        User.objects.create_user(username="owner", password="secret-pass")

        response = self.client.post(
            reverse("login"),
            {"username": "owner", "password": "secret-pass", "next": "/admin/"},
        )

        self.assertRedirects(response, "/admin/", fetch_redirect_response=False)


class _LoginPageParser(HTMLParser):
    """Collects the elements the login page tests look at."""

    def __init__(self):
        super().__init__()
        self.html_lang = None
        self.stylesheets = []
        self.inputs = {}
        self.labels = {}
        self.buttons = []
        self.scripts = []
        self.card = None
        self.alerts = []
        self._label_for = None
        self._button = None
        self._alert_depth = 0

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == "html":
            self.html_lang = attrs.get("lang")
        elif tag == "link" and attrs.get("rel") == "stylesheet":
            self.stylesheets.append(attrs.get("href"))
        elif tag == "script":
            self.scripts.append(attrs)
        elif tag == "input":
            self.inputs[attrs.get("name")] = attrs
        elif tag == "label":
            self._label_for = attrs.get("for")
            self.labels[self._label_for] = ""
        elif tag == "button":
            self._button = {"attrs": attrs, "text": ""}
        if "data-login-card" in attrs:
            self.card = attrs
        if self._alert_depth:
            self._alert_depth += 1
        elif attrs.get("role") == "alert":
            self._alert_depth = 1
            self.alerts.append("")

    def handle_endtag(self, tag):
        if tag == "label":
            self._label_for = None
        elif tag == "button" and self._button is not None:
            self._button["text"] = self._button["text"].strip()
            self.buttons.append(self._button)
            self._button = None
        if self._alert_depth:
            self._alert_depth -= 1

    def handle_data(self, data):
        if self._label_for is not None:
            self.labels[self._label_for] += data.strip()
        if self._button is not None:
            self._button["text"] += data
        if self._alert_depth:
            self.alerts[-1] += data


def parse_login_page(response):
    parser = _LoginPageParser()
    parser.feed(response.content.decode())
    return parser


class LoginPageTests(TestCase):
    def test_page_uses_the_design_tokens_and_spanish_chile(self):
        response = self.client.get(reverse("login"))

        self.assertEqual(response.status_code, 200)
        page = parse_login_page(response)
        self.assertEqual(page.html_lang, "es-CL")
        self.assertIn(static("tokens.css"), page.stylesheets)
        self.assertIn(static("expenses/frame.css"), page.stylesheets)
        self.assertIn(static("expenses/login.css"), page.stylesheets)
        self.assertContains(response, "Iniciar sesión</h1>")

    def test_fields_have_visible_labels_and_autocomplete(self):
        response = self.client.get(reverse("login"))

        page = parse_login_page(response)
        username = page.inputs["username"]
        password = page.inputs["password"]
        self.assertEqual(page.labels[username["id"]], "Nombre de usuario")
        self.assertEqual(page.labels[password["id"]], "Contraseña")
        self.assertEqual(username["autocomplete"], "username")
        self.assertIn("autofocus", username)
        self.assertEqual(password["autocomplete"], "current-password")

    def test_one_submit_button_reads_entrar(self):
        response = self.client.get(reverse("login"))

        page = parse_login_page(response)
        self.assertEqual(len(page.buttons), 1)
        self.assertEqual(page.buttons[0]["attrs"].get("type"), "submit")
        self.assertEqual(page.buttons[0]["text"], "Entrar")

    def test_next_is_kept_as_a_hidden_input(self):
        response = self.client.get(reverse("login"), {"next": "/"})

        page = parse_login_page(response)
        self.assertEqual(page.inputs["next"]["type"], "hidden")
        self.assertEqual(page.inputs["next"]["value"], "/")

    def assert_invalid_login_alert(self, username, password):
        response = self.client.post(
            reverse("login"), {"username": username, "password": password}
        )

        self.assertEqual(response.status_code, 200)
        page = parse_login_page(response)
        self.assertEqual(len(page.alerts), 1)
        self.assertEqual(page.alerts[0].strip(), "Usuario o contraseña incorrectos")
        self.assertNotContains(response, "Por favor, introduzca")

    def test_wrong_password_shows_the_error_in_an_alert_region(self):
        User.objects.create_user(username="owner", password="secret-pass")

        self.assert_invalid_login_alert("owner", "wrong-pass")

    def test_unknown_user_gets_the_same_error(self):
        self.assert_invalid_login_alert("nobody", "secret-pass")

    def test_inactive_user_gets_the_same_error(self):
        User.objects.create_user(
            username="owner", password="secret-pass", is_active=False
        )

        self.assert_invalid_login_alert("owner", "secret-pass")

    def test_page_without_errors_has_no_alert_region(self):
        response = self.client.get(reverse("login"))

        self.assertEqual(parse_login_page(response).alerts, [])

    def test_external_next_is_not_written_into_the_page(self):
        response = self.client.get(reverse("login"), {"next": "https://evil.example/"})

        self.assertEqual(parse_login_page(response).inputs["next"]["value"], "")
        self.assertNotContains(response, "evil.example")

    def test_the_card_is_hidden_from_everyone_until_the_script_shows_it(self):
        response = self.client.get(reverse("login"))

        card = parse_login_page(response).card
        self.assertIsNotNone(card)
        self.assertIn("hidden", card)
        self.assertEqual(card["aria-hidden"], "true")

    def test_scripts_come_from_this_site_and_never_block_the_form(self):
        response = self.client.get(reverse("login"))

        scripts = parse_login_page(response).scripts
        self.assertEqual(
            [script.get("src") for script in scripts],
            [
                static("expenses/backdrop.js"),
                static("expenses/vendor/gsap.min.js"),
                static("expenses/login.js"),
            ],
        )
        for script in scripts:
            self.assertTrue("async" in script or script.get("type") == "module")

    def test_the_form_still_posts_without_javascript(self):
        response = self.client.get(reverse("login"))

        self.assertContains(
            response, f'method="post" action="{reverse("login")}"', count=1
        )
        self.assertContains(response, "csrfmiddlewaretoken", count=1)


class LoginStaticFilesTests(SimpleTestCase):
    def test_collectstatic_publishes_the_tokens_and_the_login_css(self):
        with tempfile.TemporaryDirectory() as static_root:
            with override_settings(STATIC_ROOT=static_root):
                call_command("collectstatic", "--noinput", verbosity=0)

            self.assertTrue((Path(static_root) / "tokens.css").is_file())
            self.assertTrue((Path(static_root) / "expenses" / "login.css").is_file())

    def test_collectstatic_publishes_the_login_font_and_its_licence(self):
        with tempfile.TemporaryDirectory() as static_root:
            with override_settings(STATIC_ROOT=static_root):
                call_command("collectstatic", "--noinput", verbosity=0)

            fonts = Path(static_root) / "expenses" / "fonts"
            self.assertTrue((fonts / "montserrat-latin-wght-normal.woff2").is_file())
            self.assertIn(
                "SIL Open Font License",
                (fonts / "OFL.txt").read_text(encoding="utf-8"),
            )

    def test_collectstatic_publishes_the_login_scripts_and_the_gsap_notice(self):
        with tempfile.TemporaryDirectory() as static_root:
            with override_settings(STATIC_ROOT=static_root):
                call_command("collectstatic", "--noinput", verbosity=0)

            published = Path(static_root) / "expenses"
            for name in (
                "backdrop.js",
                "frame.css",
                "inkWaves.js",
                "login.js",
                "loginCard.js",
                "loginFlow.js",
                "preload.js",
                "skeleton.js",
                "fonts/bebas-neue-latin-400-normal.woff2",
                "fonts/OFL-BebasNeue.txt",
            ):
                self.assertTrue((published / name).is_file(), name)
            gsap = (published / "vendor" / "gsap.min.js").read_text(encoding="utf-8")
            self.assertIn("https://gsap.com/standard-license", gsap[:400])

    def test_login_css_loads_its_fonts_from_this_site_only(self):
        # Every url() in login.css must be a file collectstatic publishes, never a third-party server.
        with tempfile.TemporaryDirectory() as static_root:
            with override_settings(STATIC_ROOT=static_root):
                call_command("collectstatic", "--noinput", verbosity=0)

            css_dir = Path(static_root) / "expenses"
            css = (css_dir / "login.css").read_text(encoding="utf-8")
            urls = re.findall(r"url\(\s*['\"]?([^'\")]+)", css)
            self.assertTrue(urls, "login.css loads no font file")
            for url in urls:
                self.assertNotRegex(url, r"^(https?:)?//")
                self.assertTrue((css_dir / url).is_file(), url)
