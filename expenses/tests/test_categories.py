from django.contrib.auth.models import User
from django.db import connection
from django.test import TestCase
from django.urls import reverse

from expenses.categorization import find_category
from expenses.models import Category, CategoryRule

ICON_KEYS = (
    "cart basket utensils bus fuel pill house bolt repeat bag ticket dumbbell book "
    "plane scissors tag gift heart paw baby phone wifi laptop music gamepad coffee "
    "shirt car coins wrench"
).split()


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


class CategoryAdminTests(TestCase):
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


class AccentMatchingTests(TestCase):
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
