from django.db import transaction
from django.http import Http404
from django.middleware.csrf import get_token
from django.shortcuts import get_object_or_404
from django.utils import timezone
from django.utils.decorators import method_decorator
from django.views.decorators.cache import cache_control
from drf_spectacular.utils import extend_schema
from rest_framework import status
from rest_framework.authentication import SessionAuthentication, TokenAuthentication
from rest_framework.exceptions import ValidationError
from rest_framework.generics import CreateAPIView
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .categorization import remember_category
from .dashboard import month_summary
from .expense_list import expenses_by_day
from .models import Category, Expense
from .serializers import (
    CategorySerializer,
    DashboardSummarySerializer,
    ExpenseListQuerySerializer,
    ExpensePageSerializer,
    ExpenseSerializer,
    RememberedCategorySerializer,
    ShortcutExpenseSerializer,
)


class ShortcutExpenseCreateView(CreateAPIView):
    serializer_class = ShortcutExpenseSerializer
    authentication_classes = [TokenAuthentication]
    permission_classes = [IsAuthenticated]

    def perform_create(self, serializer):
        serializer.save(occurred_at=timezone.now(), source=Expense.Source.SHORTCUT)


# Base of the web app's endpoints: a session only, and nothing stored. The cache
# header is set on dispatch, so that the errors carry it too.
@method_decorator(cache_control(private=True, no_store=True), name="dispatch")
class WebAppView(APIView):
    authentication_classes = [SessionAuthentication]
    permission_classes = [IsAuthenticated]

    def initial(self, request, *args, **kwargs):
        # React's page does not come from Django, so no template sets the CSRF
        # cookie. A session can outlive it: every answer sends it again.
        get_token(request)
        super().initial(request, *args, **kwargs)


class DashboardSummaryView(WebAppView):
    @extend_schema(responses=DashboardSummarySerializer)
    def get(self, request):
        """Summarize the current month."""
        serializer = DashboardSummarySerializer(month_summary())
        return Response(serializer.data)


class CategoryListView(WebAppView):
    @extend_schema(
        operation_id="categories_list", responses=CategorySerializer(many=True)
    )
    def get(self, request):
        """List the categories by name."""
        return Response(CategorySerializer(Category.objects.all(), many=True).data)


class ExpenseListView(WebAppView):
    @extend_schema(
        operation_id="expenses_list",
        parameters=[ExpenseListQuerySerializer],
        responses=ExpensePageSerializer,
    )
    def get(self, request):
        """List the expenses by day, 14 days with expenses per page."""
        query = ExpenseListQuerySerializer(data=request.query_params)
        query.is_valid(raise_exception=True)
        page = expenses_by_day(**query.validated_data)
        return Response(ExpensePageSerializer(page).data)

    @extend_schema(request=ExpenseSerializer, responses={201: ExpenseSerializer})
    def post(self, request):
        """Add an expense by hand. Without a category the rules apply."""
        serializer = ExpenseSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save(source=Expense.Source.MANUAL)
        return Response(serializer.data, status=status.HTTP_201_CREATED)


class ExpenseDetailView(WebAppView):
    @extend_schema(request=ExpenseSerializer(partial=True), responses=ExpenseSerializer)
    def patch(self, request, pk):
        """Change any of the fields. A null category_id clears the category."""
        # Locked: saving must neither undo another edit nor bring back an
        # expense deleted meanwhile.
        with transaction.atomic():
            expense = get_object_or_404(
                Expense.objects.select_for_update(of=("self",)).select_related(
                    "category"
                ),
                pk=pk,
            )
            serializer = ExpenseSerializer(expense, data=request.data, partial=True)
            serializer.is_valid(raise_exception=True)
            serializer.save()
        return Response(serializer.data)

    @extend_schema(responses={204: None})
    def delete(self, request, pk):
        """Delete the expense for good."""
        get_object_or_404(Expense, pk=pk).delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class RememberCategoryView(WebAppView):
    @extend_schema(request=None, responses=RememberedCategorySerializer)
    def post(self, request, pk):
        """Use the expense's category for its merchant from now on."""
        try:
            categorized = remember_category(pk)
        except Expense.DoesNotExist:
            raise Http404 from None
        if categorized is None:
            raise ValidationError({"category": ["El gasto no tiene categoría."]})
        return Response(
            RememberedCategorySerializer({"categorized": categorized}).data
        )
