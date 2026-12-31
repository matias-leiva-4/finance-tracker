from django.test import TestCase

from expenses.categorization import find_category
from expenses.models import Category, CategoryRule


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
