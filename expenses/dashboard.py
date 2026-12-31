from django.db.models import Count, Sum, Value
from django.db.models.functions import Coalesce
from django.utils import timezone

from .models import Category, Expense


def month_summary():
    """Return the current month's total, its number of expenses and its totals per category."""
    today = timezone.localtime()
    month_expenses = Expense.objects.filter(
        occurred_at__year=today.year,
        occurred_at__month=today.month,
    )
    month = month_expenses.aggregate(
        month_total=Coalesce(Sum("amount"), 0), expense_count=Count("pk")
    )
    category_totals = (
        month_expenses.values(
            "category__name",
            icon=Coalesce("category__icon", Value(Category.Icon.TAG.value)),
        )
        .annotate(total=Sum("amount"))
        .order_by("-total", "category__name")
    )
    return {**month, "category_totals": category_totals}
