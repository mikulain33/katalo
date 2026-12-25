import re
from urllib.parse import quote
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from ..auth import get_current_user
from ..database import get_db
from ..models import Order, Product, Shop, User
from ..schemas import OrderCreate, OrderOut, OrderStatusUpdate

router = APIRouter(tags=["orders"])


def build_whatsapp_url(shop: Shop, message: str) -> str:
    if shop.channel == "instagram":
        handle = shop.contact_handle.lstrip("@").strip()
        return f"https://ig.me/m/{handle}"
    digits = re.sub(r"[^0-9]", "", shop.contact_handle or "")
    return f"https://wa.me/{digits}?text={quote(message)}"


def format_order_message(shop: Shop, order: Order) -> str:
    lines = [f"Bonjour {shop.name}, voici ma commande (#{order.id}) :"]
    for item in order.items_json:
        variant_part = f" ({item['variant']})" if item.get("variant") else ""
        lines.append(f"- {item['qty']}x {item['name']}{variant_part} : {item['line_total']:.2f} €")
    if order.discount_amount > 0:
        lines.append(f"Code promo {order.promo_code} : -{order.discount_amount:.2f} €")
    lines.append(f"Total estimé : {order.total_amount:.2f} €")
    if order.customer_name:
        lines.append(f"Nom : {order.customer_name}")
    if order.note:
        lines.append(f"Précision : {order.note}")
    return "\n".join(lines)


@router.post("/api/public/shops/{slug}/orders", response_model=OrderOut, status_code=status.HTTP_201_CREATED)
def create_public_order(slug: str, body: OrderCreate, db: Session = Depends(get_db)):
    shop = db.query(Shop).filter(Shop.slug == slug.strip().lower()).first()
    if not shop:
        raise HTTPException(status_code=404, detail="Boutique introuvable.")

    products_by_id = {p.id: p for p in shop.products}
    enriched_items = []
    subtotal = 0.0

    for item in body.items:
        prod = products_by_id.get(item.product_id)
        if not prod:
            raise HTTPException(status_code=400, detail=f"Produit #{item.product_id} introuvable dans cette boutique.")
        if not prod.available or (shop.inventory_enabled and prod.stock <= 0):
            raise HTTPException(status_code=400, detail=f"{prod.name} n'est plus disponible.")
        if shop.inventory_enabled and item.qty > prod.stock:
            raise HTTPException(status_code=400, detail=f"Stock insuffisant pour {prod.name}.")

        line_total = round(item.unit_price * item.qty, 2)
        subtotal += line_total
        enriched_items.append(
            {
                "product_id": prod.id,
                "name": prod.name,
                "variant": item.variant,
                "qty": item.qty,
                "unit_price": item.unit_price,
                "line_total": line_total,
            }
        )

    discount = 0.0
    applied_promo = ""
    if body.promo_code and shop.promo_code and body.promo_code.strip().upper() == shop.promo_code.strip().upper() and shop.promo_pct > 0:
        applied_promo = shop.promo_code.strip().upper()
        discount = round(subtotal * (shop.promo_pct / 100.0), 2)

    total = max(0.0, round(subtotal - discount, 2))

    order = Order(
        shop_id=shop.id,
        customer_name=body.customer_name.strip(),
        customer_contact=body.customer_contact.strip(),
        note=body.note.strip(),
        items_json=enriched_items,
        promo_code=applied_promo,
        discount_amount=discount,
        total_amount=total,
        status="pending",
    )
    db.add(order)
    db.flush()

    order.whatsapp_message = format_order_message(shop, order)
    db.commit()
    db.refresh(order)

    out = OrderOut.model_validate(order)
    out.whatsapp_url = build_whatsapp_url(shop, order.whatsapp_message)
    return out


@router.get("/api/orders", response_model=list[OrderOut])
def list_my_orders(user: User = Depends(get_current_user)):
    shop = user.shop
    result = []
    for order in shop.orders:
        out = OrderOut.model_validate(order)
        out.whatsapp_url = build_whatsapp_url(shop, order.whatsapp_message)
        result.append(out)
    return result


@router.patch("/api/orders/{order_id}/status", response_model=OrderOut)
def update_order_status(
    order_id: int,
    body: OrderStatusUpdate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    shop = user.shop
    order = db.query(Order).filter(Order.id == order_id, Order.shop_id == shop.id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Commande introuvable.")

    prev_status = order.status
    new_status = body.status

    # Automatically decrement stock on confirm, restore if previously confirmed and later cancelled/pending
    if shop.inventory_enabled and prev_status != new_status:
        if new_status == "confirmed" and prev_status != "confirmed":
            for item in order.items_json:
                prod = db.query(Product).filter(Product.id == item["product_id"], Product.shop_id == shop.id).first()
                if prod:
                    prod.stock = max(0, prod.stock - int(item["qty"]))
        elif prev_status == "confirmed" and new_status != "confirmed":
            for item in order.items_json:
                prod = db.query(Product).filter(Product.id == item["product_id"], Product.shop_id == shop.id).first()
                if prod:
                    prod.stock += int(item["qty"])

    order.status = new_status
    db.commit()
    db.refresh(order)

    out = OrderOut.model_validate(order)
    out.whatsapp_url = build_whatsapp_url(shop, order.whatsapp_message)
    return out
