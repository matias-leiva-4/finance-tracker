from itertools import groupby

from django.db.models.functions import TruncDate

from .categorization import normalize
from .models import Expense

DAYS_PER_PAGE = 14


def expenses_by_day(search="", before=None):
    """Return one page of whole days, newest first, and where the next one starts.

    Days follow the project's time zone. `before` leaves out that day and the later ones.
    """
    expenses = Expense.objects.annotate(day=TruncDate("occurred_at"))
    if search:
        expenses = expenses.filter(merchant__in=matching_merchants(search))
    if before is not None:
        expenses = expenses.filter(day__lt=before)

    # One day more than the page holds tells whether there is a next page.
    days = list(
        expenses.order_by("-day").values_list("day", flat=True).distinct()[
            : DAYS_PER_PAGE + 1
        ]
    )
    has_more = len(days) > DAYS_PER_PAGE
    days = days[:DAYS_PER_PAGE]

    rows = (
        expenses.filter(day__in=days)
        .select_related("category")
        .order_by("-day", "-occurred_at", "-pk")
    )
    groups = [(day, list(group)) for day, group in groupby(rows, lambda row: row.day)]
    return {
        "days": [
            {
                "date": day,
                "total": sum(expense.amount for expense in group),
                "expenses": group,
            }
            for day, group in groups
        ],
        "next_before": days[-1] if has_more else None,
    }


def matching_merchants(search):
    """Return the stored names that contain the text, compared like the rules are.

    Compared in Python so that there is one definition of "ignoring accents" and
    no PostgreSQL extension to install.
    """
    wanted = normalize(search)
    merchants = Expense.objects.order_by().values_list("merchant", flat=True).distinct()
    return [merchant for merchant in merchants if wanted in normalize(merchant)]
