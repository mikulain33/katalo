import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import type { CartItem, OrderRecord, ProductPublic, Shop } from "../types";
import { CartDrawer } from "./CartDrawer";
import { ProductModal } from "./ProductModal";

const normalize = (s: string) =>
  s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

interface Props {
  shop: Shop;
  products: ProductPublic[];
  embedded?: boolean;
  onOrderCreated?: (order: OrderRecord) => void;
}

export function StorefrontView({ shop, products, embedded = false, onOrderCreated }: Props) {
  const [mode, setMode] = useState<"light" | "dark">(() =>
    window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light"
  );
  const [activeFamily, setActiveFamily] = useState<string>("Tous");
  const [sortBy, setSortBy] = useState<"default" | "price_asc" | "price_desc">("default");
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedProduct, setSelectedProduct] = useState<ProductPublic | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [cart, setCart] = useState<CartItem[]>([]);

  const families = useMemo(() => {
    const set = new Set<string>();
    products.forEach((p) => {
      if (p.family) set.add(p.family);
    });
    return ["Tous", ...Array.from(set)];
  }, [products]);

  const filteredProducts = useMemo(() => {
    const base = activeFamily === "Tous" ? [...products] : products.filter((p) => p.family === activeFamily);
    if (sortBy === "price_asc") return base.sort((a, b) => a.price - b.price);
    if (sortBy === "price_desc") return base.sort((a, b) => b.price - a.price);
    return base;
  }, [products, activeFamily, sortBy]);

  const liveSearchResults = useMemo(() => {
    const q = normalize(searchQuery.trim());
    if (!q) return products.slice(0, 8);
    return products
      .map((p) => {
        const hay = normalize(
          `${p.name} ${p.brand_or_tag} ${p.family} ${p.short_description} ${(p.metadata_json?.notes?.top || []).join(" ")} ${(p.metadata_json?.notes?.heart || []).join(" ")} ${(p.metadata_json?.notes?.base || []).join(" ")}`
        );
        const nameNorm = normalize(p.name);
        let score = 0;
        if (nameNorm.startsWith(q)) score += 100;
        else if (nameNorm.includes(q)) score += 60;
        else if (hay.includes(q)) score += 25;
        return { p, score };
      })
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score)
      .map((x) => x.p);
  }, [products, searchQuery]);

  const addToCart = (item: Omit<CartItem, "key">) => {
    const key = `${item.product_id}::${item.variant}`;
    setCart((prev) => {
      const existing = prev.find((x) => x.key === key);
      if (existing) {
        return prev.map((x) => (x.key === key ? { ...x, qty: x.qty + item.qty } : x));
      }
      return [...prev, { ...item, key }];
    });
  };

  const updateCartQty = (key: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((x) => (x.key === key ? { ...x, qty: x.qty + delta } : x))
        .filter((x) => x.qty > 0)
    );
  };

  const totalItems = cart.reduce((acc, x) => acc + x.qty, 0);
  const customStyle = shop.custom_accent ? ({ "--sf-accent": shop.custom_accent } as React.CSSProperties) : undefined;

  const groupedByFamily = families
    .filter((f) => f !== "Tous")
    .map((fam) => ({
      family: fam,
      items: products.filter((p) => p.family === fam),
    }))
    .filter((g) => g.items.length > 0);

  const isLegacyGrid = shop.display_style === "legacy_grid";
  const isLegacyRails = shop.display_style === "legacy_rails";

  const renderCard = (p: ProductPublic) => {
    const accords = p.metadata_json?.accords?.slice(0, 3) || [];
    const batchesCount = p.metadata_json?.batches?.length || 0;
    const decantPrice = p.metadata_json?.decant_price;

    return (
      <div
        key={p.id}
        className={`sf-card ${p.sold_out ? "sold-out" : ""} ${isLegacyGrid ? "sf-card-legacy" : ""}`}
        onClick={() => setSelectedProduct(p)}
      >
        <div className="sf-card-img-wrap">
          {p.image_url ? (
            <img src={p.image_url} alt={p.name} loading="lazy" />
          ) : (
            <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--sf-muted)", fontSize: 13 }}>
              Sans photo
            </div>
          )}
          {p.sold_out ? (
            <span className="sf-badge">Épuisé</span>
          ) : p.low_stock_remaining !== null ? (
            <span className="sf-badge low">Plus que {p.low_stock_remaining}</span>
          ) : null}
          {!p.sold_out && shop.niche === "parfum" && decantPrice ? (
            <span className="sf-badge-right">Décant {decantPrice} €</span>
          ) : null}
        </div>
        <div className="sf-card-body">
          <div className="sf-card-tag">{p.brand_or_tag || p.family}</div>
          <div className="sf-card-title">{p.name}</div>

          {shop.niche === "parfum" && accords.length > 0 ? (
            <div style={{ display: "flex", flexWrap: "wrap", gap: 5, marginTop: 2 }}>
              {accords.map((a) => (
                <span
                  key={a.name}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 4,
                    fontSize: 11,
                    color: "var(--sf-muted)",
                    background: "var(--sf-surface-2)",
                    padding: "2px 7px",
                    borderRadius: 99,
                  }}
                >
                  <span style={{ width: 6, height: 6, borderRadius: "50%", background: a.color }} />
                  {a.name}
                </span>
              ))}
            </div>
          ) : batchesCount > 1 ? (
            <div style={{ fontSize: 12, color: "var(--sf-accent)", fontWeight: 500 }}>
              {batchesCount} formats dégressifs disponibles
            </div>
          ) : null}

          <div className="sf-card-footer">
            <div>
              <span className="sf-price">{p.price} €</span>
              <span style={{ fontSize: 12, color: "var(--sf-muted)", marginLeft: 6 }}>{p.unit_label}</span>
            </div>
            {!p.sold_out && (
              <button
                className="sf-icon-btn"
                onClick={(e) => {
                  e.stopPropagation();
                  addToCart({
                    product_id: p.id,
                    name: p.name,
                    variant: p.unit_label,
                    qty: 1,
                    unit_price: p.price,
                    image_url: p.image_url,
                  });
                }}
              >
                + Panier
              </button>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div
      className="sf-root"
      data-mode={mode}
      data-palette={shop.palette}
      style={{
        ...customStyle,
        minHeight: embedded ? "auto" : "100vh",
        borderRadius: embedded ? 14 : 0,
        overflow: embedded ? "hidden" : undefined,
      }}
    >
      {/* Announcement strip with delivery terms */}
      <div className="sf-announce">
        <span>Remise en main propre IDF (Gratuit)</span>
        <span>·</span>
        <span>Mondial Relay +{Number(shop.mondial_relay_fee ?? 3.99).toFixed(2)} €</span>
        <span>·</span>
        <span>Colissimo +{Number(shop.colissimo_fee ?? 6.9).toFixed(2)} €</span>
        {shop.free_shipping_at > 0 && (
          <>
            <span>·</span>
            <strong>Livraison offerte dès {shop.free_shipping_at} €</strong>
          </>
        )}
      </div>

      <header className="sf-header" style={embedded ? { position: "relative" } : undefined}>
        <div className="sf-header-inner">
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <span className="sf-brand">{shop.name}</span>
            {shop.promo_code && shop.promo_pct > 0 && (
              <span className="sf-promo-chip">
                −{shop.promo_pct}% · {shop.promo_code}
              </span>
            )}
          </div>

          <div className="sf-actions">
            <button className="sf-icon-btn" onClick={() => setSearchOpen(true)} aria-label="Rechercher">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-3.5-3.5" />
              </svg>
              <span>Rechercher</span>
            </button>

            <button
              className="sf-icon-btn"
              onClick={() => setMode((m) => (m === "light" ? "dark" : "light"))}
              aria-label={mode === "light" ? "Activer le mode sombre" : "Activer le mode clair"}
              title={mode === "light" ? "Mode sombre" : "Mode clair"}
            >
              {mode === "light" ? (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
                </svg>
              ) : (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="4" />
                  <path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32 1.41-1.41" />
                </svg>
              )}
            </button>

            <button className="sf-icon-btn sf-cart-btn" onClick={() => setCartOpen(true)} aria-label="Panier">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="9" cy="20" r="1.5" />
                <circle cx="17" cy="20" r="1.5" />
                <path d="M3 4h2l2.4 11h10.8l2-8H6.2" />
              </svg>
              <span>{totalItems}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="sf-container" style={embedded ? { paddingBottom: 32 } : undefined}>
        {/* Intro / Masthead */}
        <div
          className="sf-masthead"
          style={{ textAlign: shop.display_style === "editorial" ? "center" : "left" }}
        >
          <p
            style={{
              margin: 0,
              color: "var(--sf-muted)",
              fontSize: 15,
              lineHeight: 1.55,
              maxWidth: 680,
              marginInline: shop.display_style === "editorial" ? "auto" : undefined,
            }}
          >
            {shop.bio}
          </p>
          <div
            style={{
              display: "flex",
              gap: 14,
              flexWrap: "wrap",
              marginTop: 10,
              fontSize: 12,
              color: "var(--sf-muted)",
              justifyContent: shop.display_style === "editorial" ? "center" : "flex-start",
            }}
          >
            <span>✓ {products.filter((p) => !p.sold_out).length} références disponibles</span>
            <span>✓ Commande en 1 clic sur {shop.channel === "instagram" ? "Instagram DM" : "WhatsApp"}</span>
            <span>✓ Sans création de compte client</span>
          </div>
        </div>

        {/* Category Filter Pills + Sort */}
        {shop.display_style !== "rayons" && !isLegacyRails && (
          <div className="sf-filter-bar" style={{ justifyContent: shop.display_style === "editorial" ? "center" : "space-between" }}>
            <div className="sf-pills" style={{ margin: 0, justifyContent: shop.display_style === "editorial" ? "center" : "flex-start" }}>
              {families.map((fam) => (
                <button
                  key={fam}
                  className={`sf-pill ${activeFamily === fam ? "active" : ""}`}
                  onClick={() => setActiveFamily(fam)}
                >
                  {fam}
                </button>
              ))}
            </div>
            <select
              className="sf-sort-select"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as "default" | "price_asc" | "price_desc")}
              aria-label="Trier les produits"
            >
              <option value="default">Tri : Sélection</option>
              <option value="price_asc">Prix croissant</option>
              <option value="price_desc">Prix décroissant</option>
            </select>
          </div>
        )}

        {/* Editorial Hero */}
        {shop.display_style === "editorial" && filteredProducts[0] && (
          <section
            className="sf-editorial-hero"
            onClick={() => setSelectedProduct(filteredProducts[0])}
            style={{ cursor: "pointer" }}
          >
            {filteredProducts[0].image_url && (
              <img src={filteredProducts[0].image_url} alt={filteredProducts[0].name} />
            )}
            <div>
              <div style={{ fontSize: 12, textTransform: "uppercase", letterSpacing: "0.08em", color: "var(--sf-accent)", fontWeight: 700 }}>
                Sélection à la une · {filteredProducts[0].family}
              </div>
              <h1 style={{ fontFamily: "var(--font-serif)", fontSize: 34, margin: "8px 0 12px", lineHeight: 1.15 }}>
                {filteredProducts[0].name}
              </h1>
              <p style={{ color: "var(--sf-muted)", lineHeight: 1.6, margin: "0 0 18px" }}>
                {filteredProducts[0].short_description}
              </p>
              <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                <strong style={{ fontSize: 22 }}>{filteredProducts[0].price} €</strong>
                <span className="sf-icon-btn sf-cart-btn">Voir la fiche →</span>
              </div>
            </div>
          </section>
        )}

        {/* Display Switcher */}
        {shop.display_style === "index" ? (
          <div className="sf-index-list">
            {filteredProducts.map((p) => (
              <div key={p.id} className="sf-index-row" onClick={() => setSelectedProduct(p)}>
                <div>
                  <div style={{ fontSize: 12, color: "var(--sf-muted)" }}>{p.brand_or_tag} · {p.family}</div>
                  <div style={{ fontSize: 17, fontWeight: 600, textDecoration: p.sold_out ? "line-through" : "none" }}>
                    {p.name}
                  </div>
                  {p.short_description && (
                    <div style={{ fontSize: 13, color: "var(--sf-muted)", marginTop: 2 }}>{p.short_description}</div>
                  )}
                </div>
                <div style={{ fontSize: 13, color: "var(--sf-accent)", fontWeight: 600, whiteSpace: "nowrap" }}>
                  {p.sold_out ? "Épuisé" : p.low_stock_remaining !== null ? `Plus que ${p.low_stock_remaining}` : p.unit_label}
                </div>
                <div style={{ fontSize: 16, fontWeight: 700, whiteSpace: "nowrap" }}>{p.price} €</div>
              </div>
            ))}
          </div>
        ) : shop.display_style === "galerie" ? (
          <div className="sf-grid-galerie">
            {filteredProducts.map((p) => (
              <div key={p.id} className="sf-galerie-tile" onClick={() => setSelectedProduct(p)}>
                {p.image_url && <img src={p.image_url} alt={p.name} loading="lazy" />}
                {p.low_stock_remaining !== null && !p.sold_out && (
                  <span className="sf-badge low">Plus que {p.low_stock_remaining}</span>
                )}
                <div className="sf-galerie-overlay">
                  <div style={{ fontSize: 11, opacity: 0.85, textTransform: "uppercase" }}>{p.brand_or_tag}</div>
                  <div style={{ fontWeight: 600, fontSize: 16 }}>{p.name}</div>
                  <div style={{ fontSize: 14, marginTop: 2 }}>{p.price} € · {p.unit_label}</div>
                </div>
              </div>
            ))}
          </div>
        ) : shop.display_style === "rayons" || isLegacyRails ? (
          <div>
            {groupedByFamily.map((g) => (
              <section key={g.family} className={`sf-rail-section ${isLegacyRails ? "sf-rail-legacy" : ""}`}>
                <h2 className="sf-rail-title">
                  <span>{g.family}</span>
                  <span style={{ fontSize: 13, color: "var(--sf-muted)", fontFamily: "var(--font-ui)" }}>
                    {g.items.length} référence{g.items.length > 1 ? "s" : ""}
                  </span>
                </h2>
                <div className="sf-rail-track">{g.items.map(renderCard)}</div>
              </section>
            ))}
          </div>
        ) : (
          <div className="sf-grid-minimal">
            {(shop.display_style === "editorial" ? filteredProducts.slice(1) : filteredProducts).map(renderCard)}
          </div>
        )}

        {/* Storefront Footer */}
        {!embedded && (
          <footer className="sf-footer">
            <div>
              <strong>{shop.name}</strong> — Commande directe via {shop.channel === "instagram" ? "Instagram DM" : "WhatsApp"}
            </div>
            <Link to="/" style={{ color: "var(--sf-accent)", fontWeight: 600 }}>
              Créer votre propre catalogue Katalo →
            </Link>
          </footer>
        )}
      </main>

      {/* Live Search Overlay */}
      {searchOpen && (
        <div className="sf-overlay" onClick={() => setSearchOpen(false)}>
          <div className="sf-search-panel" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <input
                autoFocus
                className="input"
                style={{ background: "var(--sf-bg)", color: "var(--sf-text)", borderColor: "var(--sf-border)" }}
                placeholder={
                  shop.niche === "parfum"
                    ? "Rechercher un parfum, une maison, une note (ex: Bois, Vanille)..."
                    : "Rechercher un gâteau, cookie, ingrédient..."
                }
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              <button className="sf-icon-btn" onClick={() => setSearchOpen(false)}>Fermer</button>
            </div>
            <div style={{ marginTop: 12, maxHeight: 380, overflowY: "auto", display: "flex", flexDirection: "column", gap: 6 }}>
              {liveSearchResults.length === 0 ? (
                <div style={{ padding: 14, color: "var(--sf-muted)", fontSize: 14 }}>
                  Aucun résultat pour « {searchQuery} ».
                </div>
              ) : (
                liveSearchResults.map((p) => (
                  <div
                    key={p.id}
                    onClick={() => {
                      setSearchOpen(false);
                      setSelectedProduct(p);
                    }}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 12,
                      padding: "10px 12px",
                      borderRadius: 10,
                      cursor: "pointer",
                      background: "var(--sf-surface-2)",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      {p.image_url && (
                        <img
                          src={p.image_url}
                          alt={p.name}
                          style={{ width: 42, height: 34, objectFit: "cover", borderRadius: 6 }}
                        />
                      )}
                      <div>
                        <div style={{ fontWeight: 600, fontSize: 14 }}>{p.name}</div>
                        <div style={{ fontSize: 12, color: "var(--sf-muted)" }}>{p.brand_or_tag} · {p.family}</div>
                      </div>
                    </div>
                    <strong style={{ fontSize: 14 }}>{p.price} €</strong>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {selectedProduct && (
        <ProductModal
          shop={shop}
          product={selectedProduct}
          similar={products.filter((p) => p.id !== selectedProduct.id && p.family === selectedProduct.family)}
          onClose={() => setSelectedProduct(null)}
          onSelectProduct={(p) => setSelectedProduct(p)}
          onAddToCart={addToCart}
        />
      )}

      {cartOpen && (
        <CartDrawer
          shop={shop}
          items={cart}
          onClose={() => setCartOpen(false)}
          onUpdateQty={updateCartQty}
          onClearCart={() => setCart([])}
          onOrderCreated={onOrderCreated}
        />
      )}
    </div>
  );
}
