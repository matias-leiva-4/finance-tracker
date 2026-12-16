from django.contrib import admin

from .models import Category, CategoryRule, Expense


@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    list_display = ("name",)
    search_fields = ("name",)


@admin.register(Expense)
class ExpenseAdmin(admin.ModelAdmin):
    list_display = (
        "occurred_at",
        "merchant",
        "amount",
        "category",
        "source",
    )
    list_filter = ("source", "category")
    search_fields = ("merchant",)
    date_hierarchy = "occurred_at"


@admin.register(CategoryRule)
class CategoryRuleAdmin(admin.ModelAdmin):
    list_display = ("pattern", "category")
    search_fields = ("pattern",)
