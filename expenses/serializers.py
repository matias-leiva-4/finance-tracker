from rest_framework import serializers

from .models import Expense


class ShortcutExpenseSerializer(serializers.ModelSerializer):
    class Meta:
        model = Expense
        fields = ["id", "amount", "merchant", "occurred_at", "source"]
        read_only_fields = ["id", "occurred_at", "source"]


class CategoryTotalSerializer(serializers.Serializer):
    category = serializers.CharField(source="category__name", allow_null=True)
    total = serializers.IntegerField()


class DashboardSummarySerializer(serializers.Serializer):
    month_total = serializers.IntegerField()
    category_totals = CategoryTotalSerializer(many=True)
