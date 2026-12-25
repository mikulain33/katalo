from sqlalchemy.orm import Session
from .auth import hash_password
from .models import Product, Shop, User


def seed_demo_data(db: Session) -> None:
    """Seeds two realistic demo shops (Parfums + Pâtisserie/Traiteur) if not already present."""
    if db.query(User).filter(User.email == "parfums@katalo.demo").first():
        return

    # --- 1. Parfums de niche ---
    u_parfum = User(email="parfums@katalo.demo", password_hash=hash_password("demo1234"))
    db.add(u_parfum)
    db.flush()

    s_parfum = Shop(
        owner_id=u_parfum.id,
        slug="atelier-sillage",
        name="Atelier Sillage",
        niche="parfum",
        bio="Parfums de niche & décants 10 ml expédiés sous 24h. Commande directe sur WhatsApp.",
        channel="whatsapp",
        contact_handle="+33612345678",
        display_style="minimal",
        palette="ambre",
        inventory_enabled=True,
        low_stock_threshold=3,
        promo_code="SILLAGE10",
        promo_pct=10,
        free_shipping_at=180.0,
        show_nutrition=False,
    )
    db.add(s_parfum)
    db.flush()

    parfums = [
        Product(
            shop_id=s_parfum.id,
            name="Naxos",
            brand_or_tag="Xerjoff",
            family="Ambré",
            short_description="Miel doré, lavande fraîche et feuille de tabac vanillée. Sillage solaire et enveloppant.",
            price=215,
            unit_label="100 ml",
            price_per_100ml=215,
            stock=6,
            image_url="/uploads/studio/perfume_amber.jpg",
            position=1,
            metadata_json={
                "decant_price": 24,
                "accords": [
                    {"name": "Miel", "color": "#d99b26", "weight": 95},
                    {"name": "Lavande", "color": "#7c6bb8", "weight": 82},
                    {"name": "Tabac", "color": "#8b5a2b", "weight": 78},
                    {"name": "Vanille", "color": "#e6c36a", "weight": 72},
                ],
                "notes": {
                    "top": ["Bergamote", "Citron", "Lavande"],
                    "heart": ["Miel", "Cannelle", "Jasmin Sambac"],
                    "base": ["Feuille de tabac", "Fève tonka", "Vanille"],
                },
            },
        ),
        Product(
            shop_id=s_parfum.id,
            name="Ani",
            brand_or_tag="Nishane",
            family="Ambré",
            short_description="Vanille boisée et gingembre épicé sur fond de benjoin. Extrait haute tenue.",
            price=185,
            unit_label="50 ml",
            price_per_100ml=370,
            stock=2,
            image_url="/uploads/studio/perfume_amber.jpg",
            position=2,
            metadata_json={
                "decant_price": 26,
                "accords": [
                    {"name": "Vanille", "color": "#e6c36a", "weight": 96},
                    {"name": "Épicé frais", "color": "#c96f32", "weight": 80},
                    {"name": "Boisé", "color": "#8b6343", "weight": 68},
                ],
                "notes": {
                    "top": ["Gingembre", "Bergamote", "Poivre rose"],
                    "heart": ["Cardamome", "Cassis", "Rose de Turquie"],
                    "base": ["Vanille", "Benjoin", "Santal", "Cèdre"],
                },
            },
        ),
        Product(
            shop_id=s_parfum.id,
            name="Gris Charnel Extrait",
            brand_or_tag="BDK Parfums",
            family="Boisé",
            short_description="Figue noire, thé noir, cardamome et santal crémeux. Élégance parisienne nocturne.",
            price=230,
            unit_label="100 ml",
            price_per_100ml=230,
            stock=3,
            image_url="/uploads/studio/perfume_burgundy.jpg",
            position=3,
            metadata_json={
                "decant_price": 25,
                "accords": [
                    {"name": "Boisé", "color": "#7b553a", "weight": 90},
                    {"name": "Épicé chaud", "color": "#9b3d3d", "weight": 84},
                    {"name": "Poudré", "color": "#a88fa8", "weight": 70},
                ],
                "notes": {
                    "top": ["Cardamome", "Thé noir", "Figue"],
                    "heart": ["Iris", "Ciste", "Vétiver Bourbon"],
                    "base": ["Santal", "Vanille de Madagascar", "Fève tonka"],
                },
            },
        ),
        Product(
            shop_id=s_parfum.id,
            name="Bois Impérial",
            brand_or_tag="Essential Parfums",
            family="Boisé",
            short_description="Basilic thaï, poivre de Timut et akigalawood lumineux. Frais, moderne et addictif.",
            price=88,
            unit_label="100 ml",
            price_per_100ml=88,
            stock=11,
            image_url="/uploads/studio/perfume_wood.jpg",
            position=4,
            metadata_json={
                "decant_price": 12,
                "accords": [
                    {"name": "Boisé", "color": "#7b553a", "weight": 94},
                    {"name": "Aromatique", "color": "#4f8a5b", "weight": 82},
                    {"name": "Épicé frais", "color": "#c98532", "weight": 74},
                ],
                "notes": {
                    "top": ["Basilic thaï", "Poivre de Timut"],
                    "heart": ["Vétiver d'Haïti", "Akigalawood"],
                    "base": ["Ambrofix", "Patchouli d'Indonésie"],
                },
            },
        ),
        Product(
            shop_id=s_parfum.id,
            name="Torino21",
            brand_or_tag="Xerjoff",
            family="Hespéridé",
            short_description="Menthe givrée, citron d'Amalfi, basilic et verveine. Fraîcheur de luxe pour l'été.",
            price=195,
            unit_label="50 ml",
            price_per_100ml=390,
            stock=5,
            image_url="/uploads/studio/perfume_citrus.jpg",
            position=5,
            metadata_json={
                "decant_price": 24,
                "accords": [
                    {"name": "Hespéridé", "color": "#d4b82c", "weight": 92},
                    {"name": "Aromatique", "color": "#3d9970", "weight": 88},
                    {"name": "Frais vert", "color": "#5cb85c", "weight": 76},
                ],
                "notes": {
                    "top": ["Menthe", "Citron", "Basilic", "Thym"],
                    "heart": ["Cassis", "Romarin", "Lavande", "Jasmin"],
                    "base": ["Verveine", "Musc"],
                },
            },
        ),
        Product(
            shop_id=s_parfum.id,
            name="Oud Maracujá",
            brand_or_tag="Maison Crivelli",
            family="Oud & Cuir",
            short_description="Fruit de la passion juteux percuté par un accord oud cuiré et safran puissant.",
            price=210,
            unit_label="50 ml",
            price_per_100ml=420,
            stock=1,
            image_url="/uploads/studio/perfume_oud.jpg",
            position=6,
            metadata_json={
                "decant_price": 28,
                "accords": [
                    {"name": "Oud", "color": "#5c3a21", "weight": 95},
                    {"name": "Fruité", "color": "#d95f2b", "weight": 86},
                    {"name": "Cuir", "color": "#4a3326", "weight": 80},
                ],
                "notes": {
                    "top": ["Fruit de la passion", "Safran", "Rose turque"],
                    "heart": ["Accord Oud", "Patchouli", "Benjoin"],
                    "base": ["Cuir", "Akigalawood", "Ambre", "Vanille"],
                },
            },
        ),
        Product(
            shop_id=s_parfum.id,
            name="Side Effect",
            brand_or_tag="Initio",
            family="Oud & Cuir",
            short_description="Rhum ambré, tabac, cannelle et vanille liquoreuse. Sillage magnétique de soirée.",
            price=255,
            unit_label="90 ml",
            price_per_100ml=283,
            stock=4,
            image_url="/uploads/studio/perfume_burgundy.jpg",
            position=7,
            metadata_json={
                "decant_price": 27,
                "accords": [
                    {"name": "Rhum", "color": "#8c2d3b", "weight": 92},
                    {"name": "Tabac", "color": "#7a4a2a", "weight": 85},
                    {"name": "Vanille", "color": "#e0b85a", "weight": 82},
                ],
                "notes": {
                    "top": ["Cannelle", "Rhum"],
                    "heart": ["Tabac", "Safran"],
                    "base": ["Vanille", "Santal", "Hédione"],
                },
            },
        ),
    ]
    db.add_all(parfums)

    # --- 2. Pâtisserie / Traiteur ---
    u_pastry = User(email="patisserie@katalo.demo", password_hash=hash_password("demo1234"))
    db.add(u_pastry)
    db.flush()

    s_pastry = Shop(
        owner_id=u_pastry.id,
        slug="maison-noisette",
        name="Maison Noisette",
        niche="patisserie",
        bio="Pâtisserie artisanale & plateaux traiteur faits minute sur commande. Retrait ou livraison Paris / IDF.",
        channel="whatsapp",
        contact_handle="+33698765432",
        display_style="editorial",
        palette="terracotta",
        inventory_enabled=False,
        low_stock_threshold=3,
        promo_code="BRUNCH10",
        promo_pct=10,
        free_shipping_at=80.0,
        show_nutrition=False,
    )
    db.add(s_pastry)
    db.flush()

    pastries = [
        Product(
            shop_id=s_pastry.id,
            name="Cookies Cœur Praliné Noisette",
            brand_or_tag="Biscuits & Goûter",
            family="Biscuits",
            short_description="Pâte mi-cuite au beurre demi-sel, cœur coulant praliné noisette du Piémont et fleur de sel.",
            price=18,
            unit_label="Boîte de 5",
            stock=50,
            image_url="/uploads/studio/pastry_cookies.jpg",
            position=1,
            metadata_json={
                "batches": [
                    {"label": "Boîte de 5", "qty": 5, "price": 18},
                    {"label": "Boîte de 10 (-12%)", "qty": 10, "price": 32},
                    {"label": "Plateau 20 pièces (-20%)", "qty": 20, "price": 58},
                ],
                "allergens": ["Gluten", "Œufs", "Lait", "Fruits à coque"],
                "nutrition": {"kcal": "410 kcal / pièce", "sucre": "24 g", "proteines": "6 g"},
            },
        ),
        Product(
            shop_id=s_pastry.id,
            name="Coffret Macarons Signature",
            brand_or_tag="Pâtisserie fine",
            family="Macarons",
            short_description="Assortiment vanille de Madagascar, pistache torréfiée, framboise pépin et chocolat grand cru.",
            price=24,
            unit_label="Coffret 12",
            stock=50,
            image_url="/uploads/studio/pastry_macarons.jpg",
            position=2,
            metadata_json={
                "batches": [
                    {"label": "Coffret 12", "qty": 12, "price": 24},
                    {"label": "Coffret 24 (-10%)", "qty": 24, "price": 43},
                    {"label": "Tour événement 48 (-18%)", "qty": 48, "price": 79},
                ],
                "allergens": ["Œufs", "Fruits à coque", "Lait"],
                "nutrition": {"kcal": "95 kcal / pièce", "sucre": "11 g", "proteines": "2 g"},
            },
        ),
        Product(
            shop_id=s_pastry.id,
            name="Entremet Pistache & Framboise",
            brand_or_tag="Gâteau à partager",
            family="Entremets",
            short_description="Mousse légère pistache d'Iran, confit de framboises fraîches et croustillant feuilletine.",
            price=42,
            unit_label="6 parts",
            stock=50,
            image_url="/uploads/studio/pastry_pistachio_raspberry.jpg",
            position=3,
            metadata_json={
                "batches": [
                    {"label": "6 parts", "qty": 6, "price": 42},
                    {"label": "8 parts", "qty": 8, "price": 54},
                    {"label": "12 parts (Événement)", "qty": 12, "price": 76},
                ],
                "allergens": ["Gluten", "Œufs", "Lait", "Fruits à coque"],
                "nutrition": {"kcal": "340 kcal / part", "sucre": "21 g", "proteines": "7 g"},
            },
        ),
        Product(
            shop_id=s_pastry.id,
            name="Mini-Navettes Briochées Salées",
            brand_or_tag="Cocktail & Traiteur",
            family="Salé",
            short_description="Assortiment saumon fumé aneth, crème de truffe & parmesan, poulet rôti estragon.",
            price=34,
            unit_label="Plateau de 16",
            stock=50,
            image_url="/uploads/studio/catering_savory.jpg",
            position=4,
            metadata_json={
                "batches": [
                    {"label": "Plateau 16 pièces", "qty": 16, "price": 34},
                    {"label": "Plateau 32 pièces (-12%)", "qty": 32, "price": 60},
                    {"label": "Cocktail 64 pièces (-18%)", "qty": 64, "price": 112},
                ],
                "allergens": ["Gluten", "Œufs", "Lait", "Poisson"],
                "nutrition": {"kcal": "145 kcal / pièce", "sucre": "3 g", "proteines": "7 g"},
            },
        ),
        Product(
            shop_id=s_pastry.id,
            name="Financiers Beurre Noisette",
            brand_or_tag="Mignardises",
            family="Biscuits",
            short_description="Croûte fine caramélisée et cœur ultra-moelleux à la poudre d'amande torréfiée.",
            price=16,
            unit_label="Boîte de 8",
            stock=50,
            image_url="/uploads/studio/pastry_financiers.jpg",
            position=5,
            metadata_json={
                "batches": [
                    {"label": "Boîte de 8", "qty": 8, "price": 16},
                    {"label": "Boîte de 16 (-12%)", "qty": 16, "price": 28},
                ],
                "allergens": ["Gluten", "Œufs", "Lait", "Fruits à coque"],
                "nutrition": {"kcal": "165 kcal / pièce", "sucre": "13 g", "proteines": "3 g"},
            },
        ),
        Product(
            shop_id=s_pastry.id,
            name="Flan Vanille de Madagascar",
            brand_or_tag="Classique revisité",
            family="Entremets",
            short_description="Appareil crémeux infusé à 3 gousses de vanille Bourbon sur pâte feuilletée inversée.",
            price=32,
            unit_label="6 à 8 parts",
            stock=50,
            image_url="/uploads/studio/pastry_flan.jpg",
            position=6,
            metadata_json={
                "batches": [
                    {"label": "6 à 8 parts", "qty": 8, "price": 32},
                    {"label": "Format réception 12 parts", "qty": 12, "price": 46},
                ],
                "allergens": ["Gluten", "Œufs", "Lait"],
                "nutrition": {"kcal": "295 kcal / part", "sucre": "19 g", "proteines": "6 g"},
            },
        ),
        Product(
            shop_id=s_pastry.id,
            name="Box Brunch Complète (Sucré + Salé)",
            brand_or_tag="Événements & Bureau",
            family="Événements",
            short_description="Mini-navettes, viennoiseries maison, fruits frais, cookies praliné et jus pressés.",
            price=68,
            unit_label="Pour 4 personnes",
            stock=50,
            image_url="/uploads/studio/catering_brunch.jpg",
            position=7,
            metadata_json={
                "batches": [
                    {"label": "Box 4 personnes", "qty": 4, "price": 68},
                    {"label": "Box 8 personnes (-10%)", "qty": 8, "price": 122},
                    {"label": "Buffet 16 personnes (-15%)", "qty": 16, "price": 230},
                ],
                "allergens": ["Gluten", "Œufs", "Lait", "Fruits à coque"],
                "nutrition": {"kcal": "620 kcal / pers.", "sucre": "28 g", "proteines": "18 g"},
            },
        ),
    ]
    db.add_all(pastries)
    db.commit()
