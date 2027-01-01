from django.urls import path

from .views import (
    CategoryListView,
    DashboardSummaryView,
    ExpenseDetailView,
    ExpenseListView,
    RememberCategoryView,
    ShortcutExpenseCreateView,
)

urlpatterns = [
    path("dashboard/", DashboardSummaryView.as_view(), name="dashboard-summary"),
    path("categories/", CategoryListView.as_view(), name="category-list"),
    path("expenses/", ExpenseListView.as_view(), name="expense-list"),
    path("expenses/<int:pk>/", ExpenseDetailView.as_view(), name="expense-detail"),
    path(
        "expenses/<int:pk>/remember-category/",
        RememberCategoryView.as_view(),
        name="expense-remember-category",
    ),
    path(
        "expenses/shortcut/",
        ShortcutExpenseCreateView.as_view(),
        name="shortcut-expense-create",
    ),
]
