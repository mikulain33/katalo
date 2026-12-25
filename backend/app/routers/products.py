import os
import secrets
from pathlib import Path
from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from sqlalchemy.orm import Session
from ..auth import get_current_user
from ..database import get_db
from ..models import Product, User
from ..schemas import ProductCreate, ProductMerchantOut, ProductUpdate

router = APIRouter(prefix="/api/products", tags=["products"])

UPLOAD_DIR = Path(__file__).resolve().parents[2] / "uploads"
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
ALLOWED_EXTS = {".jpg", ".jpeg", ".png", ".webp"}


@router.get("", response_model=list[ProductMerchantOut])
def list_my_products(user: User = Depends(get_current_user)):
    return user.shop.products


@router.post("", response_model=ProductMerchantOut, status_code=status.HTTP_201_CREATED)
def create_product(body: ProductCreate, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    product = Product(shop_id=user.shop.id, **body.model_dump())
    db.add(product)
    db.commit()
    db.refresh(product)
    return product


@router.patch("/{product_id}", response_model=ProductMerchantOut)
def update_product(
    product_id: int,
    body: ProductUpdate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    product = db.query(Product).filter(Product.id == product_id, Product.shop_id == user.shop.id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Produit introuvable.")
    for field, value in body.model_dump(exclude_unset=True).items():
        setattr(product, field, value)
    db.commit()
    db.refresh(product)
    return product


@router.delete("/{product_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_product(product_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    product = db.query(Product).filter(Product.id == product_id, Product.shop_id == user.shop.id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Produit introuvable.")
    db.delete(product)
    db.commit()


@router.post("/{product_id}/image", response_model=ProductMerchantOut)
async def upload_product_image(
    product_id: int,
    file: UploadFile = File(...),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    product = db.query(Product).filter(Product.id == product_id, Product.shop_id == user.shop.id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Produit introuvable.")

    ext = os.path.splitext(file.filename or "")[1].lower()
    if ext not in ALLOWED_EXTS:
        raise HTTPException(status_code=400, detail="Format accepté : JPG, PNG ou WebP.")

    content = await file.read()
    if len(content) > 6 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="Image trop lourde (max 6 Mo).")

    filename = f"shop{user.shop.id}_p{product.id}_{secrets.token_hex(6)}{ext}"
    dest = UPLOAD_DIR / filename
    dest.write_bytes(content)

    product.image_url = f"/uploads/{filename}"
    db.commit()
    db.refresh(product)
    return product
