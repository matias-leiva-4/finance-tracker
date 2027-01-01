from importlib import import_module

from django.apps import apps
from django.contrib.auth.models import User
from django.db import connection
from django.test import SimpleTestCase, TestCase
from django.urls import reverse
from django.utils import timezone

from expenses.categorization import find_category
from expenses.models import Category, CategoryRule, Expense

from .helpers import WithoutBaseSet

ICON_KEYS = (
    "cart basket utensils bus fuel pill house bolt repeat bag ticket dumbbell book "
    "plane scissors tag gift heart paw baby phone wifi laptop music gamepad coffee "
    "shirt car coins wrench"
).split()

base_set = import_module("expenses.migrations.0005_base_categories")


def create_base_set():
    base_set.create_base_set(apps, connection.schema_editor())


class CategoryIconTests(TestCase):
    def test_the_collection_is_the_30_keys_of_the_contract(self):
        self.assertEqual(len(ICON_KEYS), 30)
        self.assertEqual(Category.Icon.values, ICON_KEYS)

    def test_a_category_without_an_icon_gets_the_tag(self):
        self.assertEqual(Category.objects.create(name="Nueva").icon, "tag")

    def test_the_database_fills_the_icon_for_code_that_does_not_know_it(self):
        with connection.cursor() as cursor:
            cursor.execute("INSERT INTO expenses_category (name) VALUES ('Antigua')")

        self.assertEqual(Category.objects.get(name="Antigua").icon, "tag")


class CategoryAdminTests(WithoutBaseSet, TestCase):
    def setUp(self):
        self.client.force_login(User.objects.create_superuser("admin"))

    def test_the_icon_is_chosen_with_a_spanish_label(self):
        response = self.client.get(reverse("admin:expenses_category_add"))

        self.assertContains(
            response, '<option value="cart">Carrito de compras</option>', html=True
        )

    def test_the_chosen_icon_is_saved_and_shown_in_the_list(self):
        self.client.post(
            reverse("admin:expenses_category_add"), {"name": "Feria", "icon": "cart"}
        )

        self.assertEqual(Category.objects.get(name="Feria").icon, "cart")
        response = self.client.get(reverse("admin:expenses_category_changelist"))
        self.assertContains(response, "Carrito de compras")


class AccentMatchingTests(WithoutBaseSet, TestCase):
    def setUp(self):
        self.category = Category.objects.create(name="Comida")

    def test_accents_are_ignored_in_the_merchant_and_in_the_pattern(self):
        for pattern, merchant in (
            ("cafe", "Café Altura"),
            ("barbería", "BARBERIA DON LUIS"),
            ("panadería", "PANADERÍA SAN JOSÉ"),
            ("cafe", "Cafe\u0301 Altura"),
        ):
            with self.subTest(pattern=pattern, merchant=merchant):
                CategoryRule.objects.all().delete()
                CategoryRule.objects.create(pattern=pattern, category=self.category)

                self.assertEqual(find_category(merchant), self.category)

    def test_a_tie_is_won_by_the_first_pattern_in_alphabetical_order(self):
        other = Category.objects.create(name="Transporte")
        for first, second in (("uber", "cafe"), ("cafe", "uber")):
            with self.subTest(created_first=first):
                CategoryRule.objects.all().delete()
                for pattern in (first, second):
                    CategoryRule.objects.create(
                        pattern=pattern,
                        category=self.category if pattern == "cafe" else other,
                    )

                self.assertEqual(find_category("UBER CAFE"), self.category)

    def test_a_tie_between_spellings_of_one_word_is_won_by_the_oldest_rule(self):
        other = Category.objects.create(name="Otra")
        for first, second in (("café", "cafe"), ("cafe", "café")):
            with self.subTest(created_first=first):
                CategoryRule.objects.all().delete()
                CategoryRule.objects.create(pattern=first, category=self.category)
                CategoryRule.objects.create(pattern=second, category=other)

                self.assertEqual(find_category("CAFÉ"), self.category)

    def test_a_pattern_of_accents_alone_matches_nothing(self):
        CategoryRule.objects.create(pattern="\u0301", category=self.category)

        self.assertIsNone(find_category("Jumbo"))


class BaseSetDataTests(SimpleTestCase):
    def test_it_has_15_categories_and_152_different_words(self):
        words = [word for _, _, patterns in base_set.BASE_SET for word in patterns]

        self.assertEqual(len(base_set.BASE_SET), 15)
        self.assertEqual(len(words), 152)
        self.assertEqual(len({base_set.normalize(word) for word in words}), 152)

    def test_every_icon_is_in_the_collection(self):
        used = {icon for _, icon, _ in base_set.BASE_SET} | set(base_set.NAME_ICONS)

        self.assertLessEqual(used, set(ICON_KEYS))


class BaseSetMigrationTests(WithoutBaseSet, TestCase):
    def snapshot(self):
        return (
            list(Category.objects.order_by("id").values()),
            list(CategoryRule.objects.order_by("id").values()),
            list(Expense.objects.order_by("id").values()),
        )

    def test_an_empty_database_gets_the_whole_set(self):
        create_base_set()

        self.assertEqual(Category.objects.count(), 15)
        self.assertEqual(CategoryRule.objects.count(), 152)
        category = find_category("FARMACIA AHUMADA")
        self.assertEqual((category.name, category.icon), ("Salud", "pill"))

    def test_a_category_with_the_same_name_is_reused(self):
        mine = Category.objects.create(name="SUPERMERCADO")
        unaccented = Category.objects.create(name="educacion")

        create_base_set()

        mine.refresh_from_db()
        self.assertEqual((mine.name, mine.icon), ("SUPERMERCADO", "cart"))
        self.assertEqual(find_category("LIDER"), mine)
        self.assertEqual(find_category("UDEMY"), unaccented)
        self.assertEqual(Category.objects.count(), 15)

    def test_a_word_that_has_a_rule_is_skipped(self):
        mine = Category.objects.create(name="Mis compras")
        CategoryRule.objects.create(pattern="Jumbo", category=mine)
        CategoryRule.objects.create(pattern="Panadería", category=mine)

        create_base_set()

        self.assertEqual(find_category("JUMBO"), mine)
        self.assertEqual(find_category("PANADERIA"), mine)
        self.assertEqual(CategoryRule.objects.count(), 152)

    def test_existing_names_rules_and_expenses_stay_as_they_were(self):
        mine = Category.objects.create(name="gym", icon="heart")
        CategoryRule.objects.create(pattern="Jumbo", category=mine)
        for category in (mine, None):
            Expense.objects.create(
                amount=1,
                merchant="Algo",
                occurred_at=timezone.now(),
                category=category,
            )
        Expense.objects.create(
            amount=1, merchant="LIDER", occurred_at=timezone.now()
        )
        categories, rules, expenses = self.snapshot()

        create_base_set()

        after = self.snapshot()
        self.assertEqual(after[0][: len(categories)], categories)
        self.assertEqual(after[1][: len(rules)], rules)
        self.assertEqual(after[2], expenses)

    def test_running_it_twice_changes_nothing(self):
        Category.objects.create(name="Restaurant")
        create_base_set()
        first = self.snapshot()

        create_base_set()

        self.assertEqual(self.snapshot(), first)

    def test_an_existing_category_gets_an_icon_from_its_name(self):
        expected = {
            "Restaurant": "utensils",
            "gym": "dumbbell",
            "Mascotas y otros": "paw",
            "TELÉFONO": "phone",
            "Varios": "tag",
            "Gymkana": "tag",
        }
        for name in expected:
            Category.objects.create(name=name)

        create_base_set()

        icons = dict(Category.objects.filter(name__in=expected).values_list("name", "icon"))
        self.assertEqual(icons, expected)

    def test_reversing_it_deletes_nothing(self):
        create_base_set()
        before = self.snapshot()

        operation = base_set.Migration.operations[0]
        self.assertTrue(operation.reversible)
        operation.reverse_code(apps, connection.schema_editor())

        self.assertEqual(self.snapshot(), before)
