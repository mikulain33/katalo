import re
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from ..auth import get_current_user
from ..database import get_db
from ..models import Product, Shop, User
from ..schemas import ProductPublicOut, PublicShopOut, ShopOut, ShopUpdate

router = APIRouter(tags=["shops"])


def to_public_product(p: Product, shop: Shop) -> ProductPublicOut:
    sold_out = (not p.available) or (shop.inventory_enabled and p.stock <= 0)
    low_stock_remaining: int | None = None
    if shop.inventory_enabled and not sold_out and p.stock <= shop.low_stock_threshold:
        low_stock_remaining = p.stock

    return ProductPublicOut(
        id=p.id,
        name=p.name,
        brand_or_tag=p.brand_or_tag,
        family=p.family,
        short_description=p.short_description,
        price=p.price,
        unit_label=p.unit_label,
        price_per_100ml=p.price_per_100ml,
        available=not sold_out,
        low_stock_remaining=low_stock_remaining,
        sold_out=sold_out,
        image_url=p.image_url,
        position=p.position,
        metadata_json=p.metadata_json or {},
    )


@router.get("/api/shops/me", response_model=ShopOut)
def get_my_shop(user: User = Depends(get_current_user)):
    return user.shop


@router.patch("/api/shops/me", response_model=ShopOut)
def update_my_shop(body: ShopUpdate, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    shop = user.shop
    data = body.model_dump(exclude_unset=True)

    if "slug" in data and data["slug"] is not None:
        clean_slug = re.sub(r"[^a-z0-9-]+", "-", data["slug"].strip().lower()).strip("-")
        if len(clean_slug) < 2:
            raise HTTPException(status_code=400, detail="Le lien boutique doit contenir au moins 2 caractères.")
        existing = db.query(Shop).filter(Shop.slug == clean_slug, Shop.id != shop.id).first()
        if existing:
            raise HTTPException(status_code=400, detail="Ce lien boutique est déjà pris.")
        data["slug"] = clean_slug

    for field, value in data.items():
        setattr(shop, field, value)

    db.commit()
    db.refresh(shop)
    return shop


@router.get("/api/public/shops/{slug}", response_model=PublicShopOut)
def get_public_shop(slug: str, db: Session = Depends(get_db)):
    shop = db.query(Shop).filter(Shop.slug == slug.strip().lower()).first()
    if not shop:
        raise HTTPException(status_code=404, detail="Boutique introuvable.")
    products = [to_public_product(p, shop) for p in shop.products]
    return PublicShopOut(shop=shop, products=products)
