from django.contrib import admin

from .categorization import find_category
from .models import Category, CategoryRule, Expense


@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    list_display = ("name", "icon")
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
    list_editable = ("category",)
    list_filter = ("source", "category")
    search_fields = ("merchant",)
    date_hierarchy = "occurred_at"
    actions = ["categorize_from_rules"]

    @admin.action(description="Categorizar según reglas")
    def categorize_from_rules(self, request, queryset):
        updated = 0
        for expense in queryset.filter(category__isnull=True):
            category = find_category(expense.merchant)
            if category is not None:
                expense.category = category
                expense.save(update_fields=["category"])
                updated += 1
        self.message_user(request, f"Gastos categorizados: {updated}.")


@admin.register(CategoryRule)
class CategoryRuleAdmin(admin.ModelAdmin):
    list_display = ("pattern", "category")
    search_fields = ("pattern",)
