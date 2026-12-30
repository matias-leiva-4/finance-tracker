from django.urls import path

from .views import DashboardSummaryView, ShortcutExpenseCreateView

urlpatterns = [
    path("dashboard/", DashboardSummaryView.as_view(), name="dashboard-summary"),
    path(
        "expenses/shortcut/",
        ShortcutExpenseCreateView.as_view(),
        name="shortcut-expense-create",
    ),
]
