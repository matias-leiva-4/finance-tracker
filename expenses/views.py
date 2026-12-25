from django.contrib.auth.mixins import LoginRequiredMixin
from django.db.models import Sum
from django.db.models.functions import Coalesce
from django.utils import timezone
from django.views.generic import TemplateView
from rest_framework.authentication import TokenAuthentication
from rest_framework.generics import CreateAPIView
from rest_framework.permissions import IsAuthenticated

from .models import Expense
from .serializers import ShortcutExpenseSerializer


class ShortcutExpenseCreateView(CreateAPIView):
    serializer_class = ShortcutExpenseSerializer
    authentication_classes = [TokenAuthentication]
    permission_classes = [IsAuthenticated]

    def perform_create(self, serializer):
        serializer.save(occurred_at=timezone.now(), source=Expense.Source.SHORTCUT)


class DashboardView(LoginRequiredMixin, TemplateView):
    template_name = "expenses/dashboard.html"

    def get_context_data(self, **kwargs):
        context = super().get_context_data(**kwargs)
        today = timezone.localtime()
        month_expenses = Expense.objects.filter(
            occurred_at__year=today.year,
            occurred_at__month=today.month,
        )
        context["month_total"] = month_expenses.aggregate(
            total=Coalesce(Sum("amount"), 0)
        )["total"]
        context["category_totals"] = (
            month_expenses.values("category__name")
            .annotate(total=Sum("amount"))
            .order_by("-total", "category__name")
        )
        return context
