from django.test import TestCase
from django.utils import timezone

from .models import Category, CategoryRule, Expense


class CategoryModelTests(TestCase):
    def test_str_returns_name(self):
        category = Category.objects.create(name="Groceries")

        self.assertEqual(str(category), "Groceries")


class ExpenseModelTests(TestCase):
    def test_str_shows_merchant_and_amount(self):
        expense = Expense.objects.create(
            amount=15990,
            merchant="Jumbo",
            occurred_at=timezone.now(),
        )

        self.assertEqual(str(expense), "Jumbo: 15990")


class CategoryRuleModelTests(TestCase):
    def test_str_shows_pattern_and_category(self):
        category = Category.objects.create(name="Groceries")
        rule = CategoryRule.objects.create(pattern="jumbo", category=category)

        self.assertEqual(str(rule), "jumbo -> Groceries")
