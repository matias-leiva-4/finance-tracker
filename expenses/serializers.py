from rest_framework import serializers

from .models import Expense


class ShortcutExpenseSerializer(serializers.ModelSerializer):
    class Meta:
        model = Expense
        fields = ["id", "amount", "merchant", "occurred_at", "source"]
        read_only_fields = ["id", "occurred_at", "source"]
