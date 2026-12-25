from datetime import datetime, timezone
from sqlalchemy import Boolean, DateTime, Float, ForeignKey, Integer, JSON, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship
from .database import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True, nullable=False)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)

    shop: Mapped["Shop"] = relationship("Shop", back_populates="owner", uselist=False, cascade="all, delete-orphan")


class Shop(Base):
    __tablename__ = "shops"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    owner_id: Mapped[int] = mapped_column(Integer, ForeignKey("users.id"), unique=True, nullable=False)
    slug: Mapped[str] = mapped_column(String(100), unique=True, index=True, nullable=False)
    name: Mapped[str] = mapped_column(String(160), nullable=False)
    niche: Mapped[str] = mapped_column(String(32), default="parfum", nullable=False)  # "parfum" | "patisserie"
    bio: Mapped[str] = mapped_column(Text, default="")
    channel: Mapped[str] = mapped_column(String(32), default="whatsapp")  # "whatsapp" | "instagram"
    contact_handle: Mapped[str] = mapped_column(String(120), default="+33612345678")

    # Appearance (7 displays x 6 palettes + custom accent)
    display_style: Mapped[str] = mapped_column(String(32), default="minimal")
    palette: Mapped[str] = mapped_column(String(32), default="ambre")
    custom_accent: Mapped[str] = mapped_column(String(16), default="")

    # Discreet inventory settings
    inventory_enabled: Mapped[bool] = mapped_column(Boolean, default=True)
    low_stock_threshold: Mapped[int] = mapped_column(Integer, default=3)

    # Commercial rules
    promo_code: Mapped[str] = mapped_column(String(40), default="")
    promo_pct: Mapped[int] = mapped_column(Integer, default=0)
    free_shipping_at: Mapped[float] = mapped_column(Float, default=0.0)
    show_nutrition: Mapped[bool] = mapped_column(Boolean, default=False)

    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)

    owner: Mapped["User"] = relationship("User", back_populates="shop")
    products: Mapped[list["Product"]] = relationship(
        "Product", back_populates="shop", cascade="all, delete-orphan", order_by="Product.position, Product.id"
    )
    orders: Mapped[list["Order"]] = relationship(
        "Order", back_populates="shop", cascade="all, delete-orphan", order_by="Order.created_at.desc()"
    )


class Product(Base):
    __tablename__ = "products"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    shop_id: Mapped[int] = mapped_column(Integer, ForeignKey("shops.id"), index=True, nullable=False)

    name: Mapped[str] = mapped_column(String(180), nullable=False)
    brand_or_tag: Mapped[str] = mapped_column(String(120), default="")  # Maison (parfum) or sous-type (patisserie)
    family: Mapped[str] = mapped_column(String(80), default="")  # Ambré, Boisé, Hespéridé, Oud & Cuir, Biscuits, Entremets...
    short_description: Mapped[str] = mapped_column(Text, default="")
    price: Mapped[float] = mapped_column(Float, nullable=False)
    unit_label: Mapped[str] = mapped_column(String(60), default="100 ml")
    price_per_100ml: Mapped[float | None] = mapped_column(Float, nullable=True)

    stock: Mapped[int] = mapped_column(Integer, default=10)
    available: Mapped[bool] = mapped_column(Boolean, default=True)
    image_url: Mapped[str] = mapped_column(String(500), default="")
    position: Mapped[int] = mapped_column(Integer, default=0)

    # Rich niche-specific metadata (JSON):
    # Parfums: { "accords": [{"name": "Vanille", "color": "#d9a441", "weight": 85}], "notes": {"top": [...], "heart": [...], "base": [...]}, "decant_price": 18 }
    # Patisserie: { "batches": [{"qty": 5, "price": 16}, {"qty": 10, "price": 29}], "allergens": [...], "nutrition": {"kcal": 380, "sugar": "22g", "protein": "5g"} }
    metadata_json: Mapped[dict] = mapped_column(JSON, default=dict)

    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)

    shop: Mapped["Shop"] = relationship("Shop", back_populates="products")


class Order(Base):
    __tablename__ = "orders"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    shop_id: Mapped[int] = mapped_column(Integer, ForeignKey("shops.id"), index=True, nullable=False)

    customer_name: Mapped[str] = mapped_column(String(120), default="")
    customer_contact: Mapped[str] = mapped_column(String(120), default="")
    note: Mapped[str] = mapped_column(Text, default="")
    items_json: Mapped[list] = mapped_column(JSON, default=list)  # [{product_id, name, variant, qty, unit_price, line_total}]
    promo_code: Mapped[str] = mapped_column(String(40), default="")
    discount_amount: Mapped[float] = mapped_column(Float, default=0.0)
    total_amount: Mapped[float] = mapped_column(Float, default=0.0)
    status: Mapped[str] = mapped_column(String(32), default="pending")  # "pending" | "confirmed" | "cancelled"
    whatsapp_message: Mapped[str] = mapped_column(Text, default="")

    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)

    shop: Mapped["Shop"] = relationship("Shop", back_populates="orders")
