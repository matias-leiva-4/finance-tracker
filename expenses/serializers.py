from datetime import UTC

from rest_framework import serializers

from .models import Category, Expense

INVALID_AMOUNT = "Ingresa un monto en pesos, sin decimales."
INVALID_DATE = "Ingresa una fecha válida."
MISSING_AMOUNT = "Ingresa el monto."
MISSING_DATE = "Ingresa la fecha."
MISSING_MERCHANT = "Ingresa el comercio."
UNKNOWN_CATEGORY = "Elige una categoría de la lista."


class ShortcutExpenseSerializer(serializers.ModelSerializer):
    class Meta:
        model = Expense
        fields = ["id", "amount", "merchant", "occurred_at", "source"]
        read_only_fields = ["id", "occurred_at", "source"]


class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = ["id", "name", "icon"]
        # Always present in the answers, although the model has a default.
        read_only_fields = fields


class MomentField(serializers.DateTimeField):
    """A date and time that also fits in the database once it is in UTC."""

    def enforce_timezone(self, value):
        try:
            value = super().enforce_timezone(value)
            value.astimezone(UTC)
        except OverflowError:
            # The last hours of year 9999.
            self.fail("invalid")
        return value


# An expense as the web app reads and writes it. The messages are shown next to
# each field, so they are written for the owner. (A docstring would end up in
# the public schema.)
class ExpenseSerializer(serializers.ModelSerializer):
    occurred_at = MomentField(
        error_messages={
            "required": MISSING_DATE,
            "null": MISSING_DATE,
            "invalid": INVALID_DATE,
            "date": INVALID_DATE,
            "make_aware": INVALID_DATE,
            "overflow": INVALID_DATE,
        }
    )
    category = CategorySerializer(read_only=True, allow_null=True)
    category_id = serializers.PrimaryKeyRelatedField(
        source="category",
        queryset=Category.objects.all(),
        write_only=True,
        required=False,
        allow_null=True,
        error_messages={
            "does_not_exist": UNKNOWN_CATEGORY,
            "incorrect_type": UNKNOWN_CATEGORY,
        },
    )

    class Meta:
        model = Expense
        fields = [
            "id",
            "amount",
            "merchant",
            "occurred_at",
            "source",
            "category",
            "category_id",
        ]
        read_only_fields = ["id", "source"]
        extra_kwargs = {
            "amount": {
                "error_messages": {
                    "required": MISSING_AMOUNT,
                    "null": MISSING_AMOUNT,
                    "invalid": INVALID_AMOUNT,
                    "max_string_length": INVALID_AMOUNT,
                    "min_value": "El monto debe ser mayor que cero.",
                    "max_value": "El monto es demasiado grande.",
                }
            },
            "merchant": {
                "error_messages": {
                    "required": MISSING_MERCHANT,
                    "null": MISSING_MERCHANT,
                    "blank": MISSING_MERCHANT,
                    "invalid": MISSING_MERCHANT,
                    "max_length": "El comercio admite hasta {max_length} caracteres.",
                }
            },
        }


class ExpenseListQuerySerializer(serializers.Serializer):
    """The parameters of the list. An empty one counts as absent."""

    search = serializers.CharField(
        required=False,
        allow_blank=True,
        help_text="Part of the merchant, ignoring case and accents.",
    )
    before = serializers.DateField(
        required=False,
        help_text="Only days earlier than this one: the next_before of the last page.",
        error_messages={"invalid": INVALID_DATE, "datetime": INVALID_DATE},
    )

    def to_internal_value(self, data):
        return super().to_internal_value(
            {name: value for name, value in data.items() if value != ""}
        )


class ExpenseDaySerializer(serializers.Serializer):
    date = serializers.DateField()
    total = serializers.IntegerField()
    expenses = ExpenseSerializer(many=True)


class ExpensePageSerializer(serializers.Serializer):
    days = ExpenseDaySerializer(many=True)
    next_before = serializers.DateField(allow_null=True)


class CategoryTotalSerializer(serializers.Serializer):
    category = serializers.CharField(source="category__name", allow_null=True)
    icon = serializers.ChoiceField(choices=Category.Icon.choices)
    total = serializers.IntegerField()


class DashboardSummarySerializer(serializers.Serializer):
    month_total = serializers.IntegerField()
    expense_count = serializers.IntegerField()
    category_totals = CategoryTotalSerializer(many=True)


class RememberedCategorySerializer(serializers.Serializer):
    categorized = serializers.IntegerField(
        help_text="How many uncategorized expenses of the merchant were filled in."
    )
