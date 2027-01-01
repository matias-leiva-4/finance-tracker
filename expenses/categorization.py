import unicodedata

from django.db import connection, transaction

from .models import Category, CategoryRule, Expense


def normalize(text):
    """Return the text as merchants and patterns are compared: no case, no accents."""
    decomposed = unicodedata.normalize("NFD", text)
    return "".join(
        char for char in decomposed if not unicodedata.combining(char)
    ).lower()


def find_category(merchant):
    """Return the category of the longest pattern contained in the merchant.

    A tie goes to the first pattern in alphabetical order, then to the oldest rule.
    """
    normalized_merchant = normalize(merchant)
    matches = []
    for rule in CategoryRule.objects.select_related("category"):
        pattern = normalize(rule.pattern)
        if pattern and pattern in normalized_merchant:
            matches.append((-len(pattern), pattern, rule.pk, rule.category))
    if not matches:
        return None

    return min(matches, key=lambda match: match[:3])[3]


@transaction.atomic
def remember_category(expense_pk):
    """Use the expense's category for its merchant from now on.

    Creates or updates the rule with the merchant's full name, and fills in that
    merchant's uncategorized expenses. Returns how many, or None when the expense
    has no category to remember.

    The locks are taken in the order in which deleting a category touches the
    same tables, so the two can wait for each other without a deadlock.
    """
    expense = Expense.objects.select_for_update().get(pk=expense_pk)
    category = (
        Category.objects.select_for_update(no_key=True)
        .filter(pk=expense.category_id)
        .first()
    )
    if category is None:
        return None

    name = normalize(expense.merchant)
    lock_rules()
    rule = next(
        (
            rule
            for rule in CategoryRule.objects.order_by("pk")
            if normalize(rule.pattern) == name
        ),
        None,
    )
    if rule is None:
        CategoryRule.objects.create(pattern=expense.merchant, category=category)
    else:
        rule.category = category
        rule.save(update_fields=["category"])

    uncategorized = Expense.objects.filter(category__isnull=True)
    same_merchant = [
        merchant
        for merchant in uncategorized.values_list("merchant", flat=True).distinct()
        if normalize(merchant) == name
    ]
    return uncategorized.filter(merchant__in=same_merchant).update(category=category)


def lock_rules():
    """Let one transaction at a time look for a rule and create it. Reads go on."""
    table = connection.ops.quote_name(CategoryRule._meta.db_table)
    with connection.cursor() as cursor:
        cursor.execute(f"LOCK TABLE {table} IN SHARE ROW EXCLUSIVE MODE")
