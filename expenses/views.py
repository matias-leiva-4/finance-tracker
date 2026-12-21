from django.utils import timezone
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
