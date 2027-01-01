from expenses.models import Category


class WithoutBaseSet:
    """Start a TestCase without the categories and rules of migration 0005.

    For tests that create their own: the base set has the same words, and it
    would match merchants these tests expect to stay uncategorized.
    """

    @classmethod
    def setUpTestData(cls):
        super().setUpTestData()
        Category.objects.all().delete()
