import os
import tempfile
from fastapi.testclient import TestClient

# Use an isolated SQLite DB for tests
tmp_db = tempfile.NamedTemporaryFile(suffix=".db", delete=False)
tmp_db.close()
os.environ["DATABASE_URL"] = f"sqlite:///{tmp_db.name}"

from app.main import app  # noqa: E402


def test_full_merchant_and_public_storefront_flow():
    with TestClient(app) as client:
        # 1. Health check & seeded demo shops
        r = client.get("/api/health")
        assert r.status_code == 200
        assert r.json()["status"] == "ok"

        pub_parfum = client.get("/api/public/shops/atelier-sillage")
        assert pub_parfum.status_code == 200
        data_parfum = pub_parfum.json()
        assert data_parfum["shop"]["niche"] == "parfum"
        assert len(data_parfum["products"]) == 7
        # Discreet inventory check: Naxos (stock=6 > 3) has low_stock_remaining=None; Ani (stock=2 <= 3) has 2
        naxos = next(p for p in data_parfum["products"] if p["name"] == "Naxos")
        ani = next(p for p in data_parfum["products"] if p["name"] == "Ani")
        assert naxos["low_stock_remaining"] is None
        assert ani["low_stock_remaining"] == 2

        pub_pastry = client.get("/api/public/shops/maison-noisette")
        assert pub_pastry.status_code == 200
        assert len(pub_pastry.json()["products"]) == 7

        # 2. Register a new merchant
        reg = client.post(
            "/api/auth/register",
            json={
                "email": "test@maison.fr",
                "password": "password123",
                "shop_name": "Maison Test",
                "niche": "parfum",
                "contact_handle": "+33600000000",
            },
        )
        assert reg.status_code == 201
        token = reg.json()["access_token"]
        slug = reg.json()["shop_slug"]
        headers = {"Authorization": f"Bearer {token}"}

        # 3. Create a product with stock=4 and update shop style
        created = client.post(
            "/api/products",
            headers=headers,
            json={
                "name": "Bois de Test",
                "brand_or_tag": "Maison Test",
                "family": "Boisé",
                "price": 140,
                "unit_label": "100 ml",
                "stock": 4,
            },
        )
        assert created.status_code == 201
        prod_id = created.json()["id"]

        patch_shop = client.patch(
            "/api/shops/me",
            headers=headers,
            json={"display_style": "editorial", "palette": "emeraude", "promo_code": "TEST10", "promo_pct": 10},
        )
        assert patch_shop.status_code == 200
        assert patch_shop.json()["display_style"] == "editorial"

        # 4. Customer places a WhatsApp order on the public storefront
        order_res = client.post(
            f"/api/public/shops/{slug}/orders",
            json={
                "customer_name": "Yanis",
                "promo_code": "TEST10",
                "items": [{"product_id": prod_id, "variant": "100 ml", "qty": 2, "unit_price": 140}],
            },
        )
        assert order_res.status_code == 201
        order_data = order_res.json()
        assert order_data["discount_amount"] == 28.0
        assert order_data["total_amount"] == 252.0
        assert "wa.me/33600000000" in order_data["whatsapp_url"]

        # 5. Merchant confirms order -> stock drops from 4 to 2 (now <= threshold 3 -> visible publicly!)
        conf = client.patch(f"/api/orders/{order_data['id']}/status", headers=headers, json={"status": "confirmed"})
        assert conf.status_code == 200

        pub_after = client.get(f"/api/public/shops/{slug}").json()
        assert pub_after["products"][0]["low_stock_remaining"] == 2
