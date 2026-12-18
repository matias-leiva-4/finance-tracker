from rest_framework import serializers

from .models import Expense


class ShortcutExpenseSerializer(serializers.ModelSerializer):
    class Meta:
        model = Expense
        fields = ["amount", "merchant"]
