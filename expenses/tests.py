from django.db import IntegrityError, transaction
from django.test import TestCase
from django.utils import timezone

from .models import Category, CategoryRule, Expense


class CategoryModelTests(TestCase):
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


class CategoryRuleModelTests(TestCase):
    def test_str_shows_pattern_and_category(self):
        category = Category.objects.create(name="Groceries")
        rule = CategoryRule.objects.create(pattern="jumbo", category=category)

        self.assertEqual(str(rule), "jumbo -> Groceries")
