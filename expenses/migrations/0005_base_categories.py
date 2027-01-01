import unicodedata

from django.db import migrations

# Everything here is a frozen copy: a migration must keep doing the same thing
# when the app's own code changes.

# (name, icon, words)
BASE_SET = [
    (
        "Supermercado",
        "cart",
        [
            "jumbo", "lider", "unimarc", "santa isabel", "tottus", "acuenta",
            "mayorista 10", "ekono", "supermercado",
        ],
    ),
    (
        "Minimarket",
        "basket",
        [
            "oxxo", "ok market", "minimarket", "almacen", "botilleria", "panaderia",
            "pronto copec", "upa!",
        ],
    ),
    (
        "Restaurantes",
        "utensils",
        [
            "restaurant", "restobar", "cafe", "mcdonald", "burger king", "kfc",
            "starbucks", "juan maestro", "doggis", "papa john", "pizza", "sushi",
            "empanada", "subway", "dunkin", "uber eats", "rappi", "pedidosya",
        ],
    ),
    (
        "Transporte",
        "bus",
        [
            "metro", "uber", "cabify", "didi", "taxi", "turbus", "tur bus", "pullman",
            "efe trenes",
        ],
    ),
    (
        "Auto",
        "fuel",
        [
            "copec", "shell", "aramco", "petrobras", "estacionamiento", "parking",
            "autopista", "costanera norte", "lubricentro", "revision tecnica",
        ],
    ),
    (
        "Salud",
        "pill",
        [
            "farmacia", "cruz verde", "salcobrand", "dr simi", "dr. simi", "clinica",
            "redsalud", "integramedica", "centro medico", "laboratorio", "dental",
            "hospital",
        ],
    ),
    (
        "Hogar",
        "house",
        [
            "sodimac", "homecenter", "easy", "ikea", "construmart", "ferreteria",
            "casaideas",
        ],
    ),
    (
        "Cuentas",
        "bolt",
        [
            "enel", "aguas andinas", "metrogas", "abastible", "lipigas", "gasco",
            "entel", "movistar", "claro chile", "vtr", "servipag", "sencillito",
        ],
    ),
    (
        "Suscripciones",
        "repeat",
        [
            "netflix", "spotify", "disney plus", "hbo max", "prime video", "youtube",
            "apple.com/bill", "icloud", "google one", "openai", "chatgpt",
            "anthropic", "claude.ai", "crunchyroll",
        ],
    ),
    (
        "Compras",
        "bag",
        [
            "falabella", "almacenes paris", "paris.cl", "ripley", "hites", "la polar",
            "aliexpress", "shein", "temu.com", "amazon", "h&m", "adidas", "nike",
            "tricot", "miniso", "daiso",
        ],
    ),
    (
        "Entretención",
        "ticket",
        [
            "cinemark", "cinepolis", "cineplanet", "hoyts", "puntoticket",
            "ticketmaster", "ticketplus", "steam", "playstation", "nintendo",
            "bowling",
        ],
    ),
    (
        "Deporte",
        "dumbbell",
        [
            "gimnasio", "gym", "smart fit", "smartfit", "sportlife", "crossfit",
            "decathlon",
        ],
    ),
    (
        "Educación",
        "book",
        [
            "universidad", "colegio", "instituto", "libreria", "udemy", "coursera",
        ],
    ),
    (
        "Viajes",
        "plane",
        [
            "latam", "sky airline", "jetsmart", "airbnb", "booking", "hotel",
            "hostal", "despegar",
        ],
    ),
    (
        "Cuidado personal",
        "scissors",
        [
            "peluqueria", "barberia", "barber shop", "estetica", "manicure",
        ],
    ),
]

# Icons for the categories that already exist, by a word of their name. The names
# of the base set are not here: those take the icon they have above.
NAME_ICONS = {
    "cart": ["super", "mercado", "groceries"],
    "utensils": [
        "restaurant", "restaurante", "restoran", "comida", "comidas", "almuerzo",
        "almuerzos", "delivery", "food",
    ],
    "coffee": ["cafe", "cafes", "cafeteria"],
    "bus": ["micro", "metro", "taxi", "taxis", "uber", "transport"],
    "fuel": ["bencina", "combustible"],
    "car": ["autos", "vehiculo", "estacionamiento", "car"],
    "pill": ["farmacia", "farmacias", "medico", "medicos", "remedios", "health"],
    "house": ["casa", "arriendo", "dividendo", "home", "rent"],
    "bolt": ["luz", "agua", "gas", "servicios", "bills"],
    "repeat": ["suscripcion", "streaming", "subscriptions"],
    "bag": ["compra", "shopping"],
    "ticket": ["cine", "ocio", "eventos", "entertainment"],
    "dumbbell": ["gym", "gimnasio", "deportes", "sport", "sports"],
    "book": ["libros", "estudios", "universidad", "colegio", "education"],
    "plane": ["viaje", "vacaciones", "travel"],
    "scissors": ["peluqueria", "barberia", "belleza"],
    "gift": ["regalo", "regalos", "gifts"],
    "paw": ["mascota", "mascotas", "veterinaria", "pets"],
    "baby": ["bebe", "hijos", "hijas"],
    "phone": ["telefono", "celular", "phone"],
    "wifi": ["internet", "wifi"],
    "laptop": ["tecnologia", "computacion", "electronica"],
    "music": ["musica", "music"],
    "gamepad": ["juegos", "videojuegos", "games"],
    "shirt": ["ropa", "vestuario", "clothes"],
    "coins": ["ahorro", "ahorros", "inversiones", "impuestos", "savings"],
    "wrench": ["reparaciones", "mantencion", "repairs"],
}

DEFAULT_ICON = "tag"


def normalize(text):
    decomposed = unicodedata.normalize("NFD", text)
    return "".join(
        char for char in decomposed if not unicodedata.combining(char)
    ).lower()


def icon_for(name):
    """Return the icon for an existing category's name, or None."""
    normalized = normalize(name)
    for base_name, icon, _ in BASE_SET:
        if normalize(base_name) == normalized:
            return icon

    icons_by_word = {word: icon for icon, words in NAME_ICONS.items() for word in words}
    return next(
        (icons_by_word[word] for word in normalized.split() if word in icons_by_word),
        None,
    )


def create_base_set(apps, schema_editor):
    """Add the base categories and rules around whatever the database holds.

    It only adds rows, and only fills in icons that are still the default one.
    """
    database = schema_editor.connection.alias
    categories = apps.get_model("expenses", "Category").objects.using(database)
    rules = apps.get_model("expenses", "CategoryRule").objects.using(database)

    existing = list(categories.order_by("pk"))
    for category in existing:
        icon = icon_for(category.name) if category.icon == DEFAULT_ICON else None
        if icon is not None:
            category.icon = icon
            category.save(using=database, update_fields=["icon"])

    words_with_a_rule = {
        normalize(pattern) for pattern in rules.values_list("pattern", flat=True)
    }
    for name, icon, words in BASE_SET:
        category = find_by_name(existing, name)
        if category is None:
            category = categories.create(name=name, icon=icon)
        for word in words:
            if normalize(word) not in words_with_a_rule:
                rules.create(pattern=word, category=category)


def find_by_name(categories, name):
    """Prefer the same spelling; "Educacion" still counts as "Educación"."""
    for same in (str.lower, normalize):
        for category in categories:
            if same(category.name) == same(name):
                return category
    return None


class Migration(migrations.Migration):

    dependencies = [
        ("expenses", "0004_category_icon"),
    ]

    operations = [
        # Reversing keeps the rows: by then expenses may use them.
        migrations.RunPython(create_base_set, migrations.RunPython.noop),
    ]
