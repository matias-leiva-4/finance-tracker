from django.urls import path

from .views import ShortcutExpenseCreateView

urlpatterns = [
    path(
        "expenses/shortcut/",
        ShortcutExpenseCreateView.as_view(),
        name="shortcut-expense-create",
    ),
]
