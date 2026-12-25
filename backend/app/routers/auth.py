import re
import unicodedata
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from ..auth import create_access_token, get_current_user, hash_password, verify_password
from ..database import get_db
from ..models import Shop, User
from ..schemas import LoginRequest, RegisterRequest, ShopOut, TokenResponse

router = APIRouter(prefix="/api/auth", tags=["auth"])


def slugify(text: str) -> str:
    norm = unicodedata.normalize("NFKD", text).encode("ascii", "ignore").decode("ascii")
    slug = re.sub(r"[^a-zA-Z0-9]+", "-", norm.lower()).strip("-")
    return slug or "boutique"


@router.post("/register", response_model=TokenResponse, status_code=status.HTTP_201_CREATED)
def register(body: RegisterRequest, db: Session = Depends(get_db)):
    email = body.email.strip().lower()
    if db.query(User).filter(User.email == email).first():
        raise HTTPException(status_code=400, detail="Un compte existe déjà avec cet email.")

    base_slug = slugify(body.shop_name)
    slug = base_slug
    suffix = 2
    while db.query(Shop).filter(Shop.slug == slug).first():
        slug = f"{base_slug}-{suffix}"
        suffix += 1

    user = User(email=email, password_hash=hash_password(body.password))
    db.add(user)
    db.flush()

    shop = Shop(
        owner_id=user.id,
        slug=slug,
        name=body.shop_name.strip(),
        niche=body.niche,
        bio="Sélection disponible sur commande WhatsApp." if body.niche == "parfum" else "Fait maison sur commande.",
        contact_handle=body.contact_handle.strip() or "+33612345678",
        display_style="minimal",
        palette="ambre" if body.niche == "parfum" else "terracotta",
        inventory_enabled=(body.niche == "parfum"),
        low_stock_threshold=3,
    )
    db.add(shop)
    db.commit()

    return TokenResponse(access_token=create_access_token(user.id), shop_slug=shop.slug)


@router.post("/login", response_model=TokenResponse)
def login(body: LoginRequest, db: Session = Depends(get_db)):
    email = body.email.strip().lower()
    user = db.query(User).filter(User.email == email).first()
    if not user or not verify_password(body.password, user.password_hash):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Email ou mot de passe incorrect.")
    return TokenResponse(access_token=create_access_token(user.id), shop_slug=user.shop.slug)


@router.get("/me", response_model=ShopOut)
def me(user: User = Depends(get_current_user)):
    return user.shop
