import unicodedata

from .models import CategoryRule


def normalize(text):
    """Return the text as merchants and patterns are compared: no case, no accents."""
    decomposed = unicodedata.normalize("NFD", text)
    return "".join(
        char for char in decomposed if not unicodedata.combining(char)
    ).lower()


def find_category(merchant):
    """Return the category of the longest pattern contained in the merchant.

    A tie goes to the first pattern in alphabetical order, then to the oldest rule.
    """
    normalized_merchant = normalize(merchant)
    matches = []
    for rule in CategoryRule.objects.select_related("category"):
        pattern = normalize(rule.pattern)
        if pattern and pattern in normalized_merchant:
            matches.append((-len(pattern), pattern, rule.pk, rule.category))
    if not matches:
        return None

    return min(matches, key=lambda match: match[:3])[3]
