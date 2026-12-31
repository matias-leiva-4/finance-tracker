from django.core.validators import MinValueValidator
from django.db import models
from django.db.models.functions import Lower


class Category(models.Model):
    class Icon(models.TextChoices):
        """The keys the React app draws. Adding one needs its drawing there too."""

        CART = "cart", "Carrito de compras"
        BASKET = "basket", "Canasto"
        UTENSILS = "utensils", "Cubiertos"
        BUS = "bus", "Bus"
        FUEL = "fuel", "Bencina"
        PILL = "pill", "Remedio"
        HOUSE = "house", "Casa"
        BOLT = "bolt", "Rayo"
        REPEAT = "repeat", "Repetición"
        BAG = "bag", "Bolsa"
        TICKET = "ticket", "Entrada"
        DUMBBELL = "dumbbell", "Pesa"
        BOOK = "book", "Libro"
        PLANE = "plane", "Avión"
        SCISSORS = "scissors", "Tijeras"
        TAG = "tag", "Etiqueta"
        GIFT = "gift", "Regalo"
        HEART = "heart", "Corazón"
        PAW = "paw", "Huella"
        BABY = "baby", "Bebé"
        PHONE = "phone", "Teléfono"
        WIFI = "wifi", "Wifi"
        LAPTOP = "laptop", "Computador"
        MUSIC = "music", "Música"
        GAMEPAD = "gamepad", "Videojuegos"
        COFFEE = "coffee", "Café"
        SHIRT = "shirt", "Polera"
        CAR = "car", "Auto"
        COINS = "coins", "Monedas"
        WRENCH = "wrench", "Herramienta"

    name = models.CharField(max_length=50)
    icon = models.CharField(
        max_length=20,
        choices=Icon.choices,
        default=Icon.TAG,
        # The migration runs while the previous code, which never sends an
        # icon, is still creating categories.
        db_default=Icon.TAG,
    )

    class Meta:
        ordering = ["name"]
        verbose_name_plural = "categories"
        constraints = [
            models.UniqueConstraint(
                Lower("name"),
                name="unique_category_name_ci",
                violation_error_message="A category with this name already exists.",
            ),
        ]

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

    amount = models.PositiveIntegerField(validators=[MinValueValidator(1)])
    merchant = models.CharField(max_length=250)
    occurred_at = models.DateTimeField()

    source = models.CharField(
        max_length=20,
        choices=Source.choices,
        default=Source.MANUAL,
    )

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [
            models.CheckConstraint(
                condition=models.Q(amount__gte=1),
                name="expense_amount_gte_1",
                violation_error_message="Amount must be at least 1.",
            ),
        ]

    def __str__(self):
        return f"{self.merchant}: {self.amount}"

    def save(self, *args, **kwargs):
        if self._state.adding and self.category_id is None:
            # Imported here: categorization imports CategoryRule from this module.
            from .categorization import find_category

            self.category = find_category(self.merchant)
        super().save(*args, **kwargs)


class CategoryRule(models.Model):
    # As long as Expense.merchant: remembering a merchant stores its full name.
    pattern = models.CharField(max_length=250)

    category = models.ForeignKey(
        Category,
        on_delete=models.CASCADE,
        related_name="rules",
    )

    class Meta:
        ordering = ["pattern"]
        constraints = [
            models.UniqueConstraint(
                Lower("pattern"),
                name="unique_category_rule_pattern_ci",
                violation_error_message="A rule with this pattern already exists.",
            ),
        ]

    def __str__(self):
        return f"{self.pattern} -> {self.category}"
