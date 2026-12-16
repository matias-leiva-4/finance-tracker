from django.db import models


class Category(models.Model):
    name = models.CharField(max_length=50, unique=True)

    class Meta:
        ordering = ["name"]
        verbose_name_plural = "categories"

    def __str__(self):
        return self.name


class Expense(models.Model):

    class Source(models.TextChoices):
        SHORTCUT = "shortcut", "iOS Shortcut"
        EMAIL = "email", "Email"
        MANUAL = "manual", "Manual"

    category = models.ForeignKey(
        Category,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="expenses",
    )

    amount = models.PositiveIntegerField()
    merchant = models.CharField(max_length=250)
    occurred_at = models.DateTimeField()

    source = models.CharField(
              max_length=20,
              choices=Source.choices,
              default=Source.MANUAL,
          )

    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.merchant}: {self.amount}"


class CategoryRule(models.Model):
    pattern = models.CharField(max_length=100,unique=True)

    category = models.ForeignKey(
        Category,
        on_delete=models.CASCADE,
        related_name="rules",
    )

    class Meta:
        ordering = ["pattern"]

    def __str__(self):
        return f"{self.pattern} -> {self.category}"
