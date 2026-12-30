from django.utils import timezone
from drf_spectacular.utils import extend_schema
from rest_framework.authentication import SessionAuthentication, TokenAuthentication
from rest_framework.generics import CreateAPIView
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .dashboard import month_summary
from .models import Expense
from .serializers import DashboardSummarySerializer, ShortcutExpenseSerializer


class ShortcutExpenseCreateView(CreateAPIView):
    serializer_class = ShortcutExpenseSerializer
    authentication_classes = [TokenAuthentication]
    permission_classes = [IsAuthenticated]

    def perform_create(self, serializer):
        serializer.save(occurred_at=timezone.now(), source=Expense.Source.SHORTCUT)


class DashboardSummaryView(APIView):
    authentication_classes = [SessionAuthentication]
    permission_classes = [IsAuthenticated]

    @extend_schema(responses=DashboardSummarySerializer)
    def get(self, request):
        serializer = DashboardSummarySerializer(month_summary())
        return Response(serializer.data)
