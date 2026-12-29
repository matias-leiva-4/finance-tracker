from .models import CategoryRule


def find_category(merchant):
    normalized_merchant = merchant.lower()
    matches = [
        rule
        for rule in CategoryRule.objects.select_related("category")
        if rule.pattern.lower() in normalized_merchant
    ]
    if not matches:
        return None

    best_match = max(matches, key=lambda rule: len(rule.pattern))
    return best_match.category
