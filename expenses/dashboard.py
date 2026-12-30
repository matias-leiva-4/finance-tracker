from django.db.models import Sum
from django.db.models.functions import Coalesce
from django.utils import timezone

from .models import Expense


def month_summary():
    """Return the current month's total and its totals per category."""
    today = timezone.localtime()
    month_expenses = Expense.objects.filter(
        occurred_at__year=today.year,
        occurred_at__month=today.month,
    )
    month_total = month_expenses.aggregate(total=Coalesce(Sum("amount"), 0))["total"]
    category_totals = (
        month_expenses.values("category__name")
        .annotate(total=Sum("amount"))
        .order_by("-total", "category__name")
    )
    return {"month_total": month_total, "category_totals": category_totals}
