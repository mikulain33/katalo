from datetime import datetime
from typing import Any
from pydantic import BaseModel, Field


# --- Auth ---
class RegisterRequest(BaseModel):
    email: str = Field(..., min_length=4, max_length=255)
    password: str = Field(..., min_length=6, max_length=128)
    shop_name: str = Field(..., min_length=2, max_length=160)
    niche: str = Field(default="parfum", pattern="^(parfum|patisserie)$")
    contact_handle: str = Field(default="+33612345678", max_length=120)


class LoginRequest(BaseModel):
    email: str
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    shop_slug: str


# --- Shop ---
class ShopBase(BaseModel):
    name: str
    slug: str
    niche: str
    bio: str
    channel: str
    contact_handle: str
    display_style: str
    palette: str
    custom_accent: str
    inventory_enabled: bool
    low_stock_threshold: int
    promo_code: str
    promo_pct: int
    free_shipping_at: float
    show_nutrition: bool


class ShopOut(ShopBase):
    id: int

    class Config:
        from_attributes = True


class ShopUpdate(BaseModel):
    name: str | None = None
    slug: str | None = None
    niche: str | None = Field(default=None, pattern="^(parfum|patisserie)$")
    bio: str | None = None
    channel: str | None = Field(default=None, pattern="^(whatsapp|instagram)$")
    contact_handle: str | None = None
    display_style: str | None = None
    palette: str | None = None
    custom_accent: str | None = None
    inventory_enabled: bool | None = None
    low_stock_threshold: int | None = Field(default=None, ge=1, le=100)
    promo_code: str | None = None
    promo_pct: int | None = Field(default=None, ge=0, le=90)
    free_shipping_at: float | None = Field(default=None, ge=0)
    show_nutrition: bool | None = None


# --- Product ---
class ProductCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=180)
    brand_or_tag: str = ""
    family: str = ""
    short_description: str = ""
    price: float = Field(..., ge=0)
    unit_label: str = "100 ml"
    price_per_100ml: float | None = None
    stock: int = Field(default=10, ge=0)
    available: bool = True
    image_url: str = ""
    position: int = 0
    metadata_json: dict[str, Any] = Field(default_factory=dict)


class ProductUpdate(BaseModel):
    name: str | None = None
    brand_or_tag: str | None = None
    family: str | None = None
    short_description: str | None = None
    price: float | None = Field(default=None, ge=0)
    unit_label: str | None = None
    price_per_100ml: float | None = None
    stock: int | None = Field(default=None, ge=0)
    available: bool | None = None
    image_url: str | None = None
    position: int | None = None
    metadata_json: dict[str, Any] | None = None


class ProductMerchantOut(BaseModel):
    id: int
    name: str
    brand_or_tag: str
    family: str
    short_description: str
    price: float
    unit_label: str
    price_per_100ml: float | None
    stock: int
    available: bool
    image_url: str
    position: int
    metadata_json: dict[str, Any]

    class Config:
        from_attributes = True


class ProductPublicOut(BaseModel):
    """Public product representation: exact stock is hidden unless <= threshold."""
    id: int
    name: str
    brand_or_tag: str
    family: str
    short_description: str
    price: float
    unit_label: str
    price_per_100ml: float | None
    available: bool
    low_stock_remaining: int | None = None  # None when inventory off or stock > threshold
    sold_out: bool = False
    image_url: str
    position: int
    metadata_json: dict[str, Any]


class PublicShopOut(BaseModel):
    shop: ShopOut
    products: list[ProductPublicOut]


# --- Order ---
class OrderItemIn(BaseModel):
    product_id: int
    variant: str = ""
    qty: int = Field(..., ge=1, le=500)
    unit_price: float = Field(..., ge=0)


class OrderCreate(BaseModel):
    customer_name: str = ""
    customer_contact: str = ""
    note: str = ""
    promo_code: str = ""
    items: list[OrderItemIn] = Field(..., min_length=1)


class OrderOut(BaseModel):
    id: int
    customer_name: str
    customer_contact: str
    note: str
    items_json: list[dict[str, Any]]
    promo_code: str
    discount_amount: float
    total_amount: float
    status: str
    whatsapp_message: str
    whatsapp_url: str = ""
    created_at: datetime

    class Config:
        from_attributes = True


class OrderStatusUpdate(BaseModel):
    status: str = Field(..., pattern="^(pending|confirmed|cancelled)$")
