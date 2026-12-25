import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../api";
import { CartDrawer } from "../components/CartDrawer";
import { ProductModal } from "../components/ProductModal";
import type { CartItem, ProductPublic, PublicShopPayload } from "../types";

const normalize = (s: string) =>
  s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

export function StorefrontPage() {
  const { slug = "atelier-sillage" } = useParams();
  const [data, setData] = useState<PublicShopPayload | null>(null);
  const [error, setError] = useState("");
  const [mode, setMode] = useState<"light" | "dark">(() =>
    window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light"
  );
  const [activeFamily, setActiveFamily] = useState<string>("Tous");
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedProduct, setSelectedProduct] = useState<ProductPublic | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [cart, setCart] = useState<CartItem[]>([]);

  useEffect(() => {
    setError("");
    setData(null);
    setActiveFamily("Tous");
    api
      .getPublicShop(slug)
      .then(setData)
      .catch((e) => setError(e instanceof Error ? e.message : "Boutique introuvable"));
  }, [slug]);

  const families = useMemo(() => {
    if (!data) return ["Tous"];
    const set = new Set<string>();
    data.products.forEach((p) => {
      if (p.family) set.add(p.family);
    });
    return ["Tous", ...Array.from(set)];
  }, [data]);

  const filteredProducts = useMemo(() => {
    if (!data) return [];
    if (activeFamily === "Tous") return data.products;
    return data.products.filter((p) => p.family === activeFamily);
  }, [data, activeFamily]);

  const liveSearchResults = useMemo(() => {
    if (!data) return [];
    const q = normalize(searchQuery.trim());
    if (!q) return data.products.slice(0, 8);
    return data.products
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
  }, [data, searchQuery]);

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

  if (error) {
    return (
      <div style={{ padding: 48, textAlign: "center" }}>
        <h2>{error}</h2>
        <Link to="/" className="btn">Retour à l'accueil Katalo</Link>
      </div>
    );
  }

  if (!data) {
    return <div style={{ padding: 48, textAlign: "center", color: "var(--muted)" }}>Chargement du catalogue...</div>;
  }

  const { shop, products } = data;
  const customStyle = shop.custom_accent ? ({ "--sf-accent": shop.custom_accent } as React.CSSProperties) : undefined;

  const groupedByFamily = families
    .filter((f) => f !== "Tous")
    .map((fam) => ({
      family: fam,
      items: products.filter((p) => p.family === fam),
    }))
    .filter((g) => g.items.length > 0);

  const renderCard = (p: ProductPublic) => (
    <div
      key={p.id}
      className={`sf-card ${p.sold_out ? "sold-out" : ""}`}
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
      </div>
      <div className="sf-card-body">
        <div className="sf-card-tag">{p.brand_or_tag || p.family}</div>
        <div className="sf-card-title">{p.name}</div>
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
              + Ajouter
            </button>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="sf-root" data-mode={mode} data-palette={shop.palette} style={customStyle}>
      <header className="sf-header">
        <div className="sf-header-inner">
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <span className="sf-brand">{shop.name}</span>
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

      <main className="sf-container">
        {/* Intro / Masthead */}
        <div style={{ textAlign: shop.display_style === "editorial" ? "center" : "left", marginBottom: 16 }}>
          <p style={{ margin: 0, color: "var(--sf-muted)", fontSize: 15, maxWidth: 640, marginInline: shop.display_style === "editorial" ? "auto" : undefined }}>
            {shop.bio}
          </p>
        </div>

        {/* Category Filter Pills (flex-wrap so Oud & Cuir never clips) */}
        {shop.display_style !== "rayons" && shop.display_style !== "legacy_rails" && (
          <div className="sf-pills" style={{ justifyContent: shop.display_style === "editorial" ? "center" : "flex-start" }}>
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
        )}

        {/* Editorial Hero */}
        {shop.display_style === "editorial" && filteredProducts[0] && (
          <section className="sf-editorial-hero" onClick={() => setSelectedProduct(filteredProducts[0])} style={{ cursor: "pointer" }}>
            {filteredProducts[0].image_url && <img src={filteredProducts[0].image_url} alt={filteredProducts[0].name} />}
            <div>
              <div style={{ fontSize: 12, textTransform: "uppercase", letterSpacing: "0.08em", color: "var(--sf-accent)", fontWeight: 600 }}>
                Sélection à la une · {filteredProducts[0].family}
              </div>
              <h1 style={{ fontFamily: "var(--font-serif)", fontSize: 36, margin: "8px 0 12px", lineHeight: 1.15 }}>
                {filteredProducts[0].name}
              </h1>
              <p style={{ color: "var(--sf-muted)", lineHeight: 1.6, margin: "0 0 18px" }}>
                {filteredProducts[0].short_description}
              </p>
              <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                <strong style={{ fontSize: 22 }}>{filteredProducts[0].price} €</strong>
                <span className="sf-icon-btn sf-cart-btn">Découvrir →</span>
              </div>
            </div>
          </section>
        )}

        {/* Display switcher */}
        {shop.display_style === "index" ? (
          <div className="sf-index-list">
            {filteredProducts.map((p) => (
              <div key={p.id} className="sf-index-row" onClick={() => setSelectedProduct(p)}>
                <div>
                  <div style={{ fontSize: 12, color: "var(--sf-muted)" }}>{p.brand_or_tag} · {p.family}</div>
                  <div style={{ fontSize: 17, fontWeight: 600, textDecoration: p.sold_out ? "line-through" : "none" }}>
                    {p.name}
                  </div>
                </div>
                <div style={{ fontSize: 13, color: "var(--sf-accent)", fontWeight: 600 }}>
                  {p.sold_out ? "Épuisé" : p.low_stock_remaining !== null ? `Plus que ${p.low_stock_remaining}` : p.unit_label}
                </div>
                <div style={{ fontSize: 16, fontWeight: 700 }}>{p.price} €</div>
              </div>
            ))}
          </div>
        ) : shop.display_style === "galerie" ? (
          <div className="sf-grid-galerie">
            {filteredProducts.map((p) => (
              <div key={p.id} className="sf-galerie-tile" onClick={() => setSelectedProduct(p)}>
                {p.image_url && <img src={p.image_url} alt={p.name} loading="lazy" />}
                <div className="sf-galerie-overlay">
                  <div style={{ fontSize: 11, opacity: 0.85, textTransform: "uppercase" }}>{p.brand_or_tag}</div>
                  <div style={{ fontWeight: 600, fontSize: 16 }}>{p.name}</div>
                  <div style={{ fontSize: 14, marginTop: 2 }}>{p.price} €</div>
                </div>
              </div>
            ))}
          </div>
        ) : shop.display_style === "rayons" || shop.display_style === "legacy_rails" ? (
          <div>
            {groupedByFamily.map((g) => (
              <section key={g.family} className="sf-rail-section">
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
                placeholder={shop.niche === "parfum" ? "Rechercher un parfum, une maison, une note (ex: Bois, Vanille)..." : "Rechercher un gâteau, cookie, ingrédient..."}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              <button className="sf-icon-btn" onClick={() => setSearchOpen(false)}>Fermer</button>
            </div>
            <div style={{ marginTop: 12, maxHeight: 380, overflowY: "auto", display: "flex", flexDirection: "column", gap: 6 }}>
              {liveSearchResults.length === 0 ? (
                <div style={{ padding: 14, color: "var(--sf-muted)", fontSize: 14 }}>Aucun résultat pour « {searchQuery} ».</div>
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
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 14 }}>{p.name}</div>
                      <div style={{ fontSize: 12, color: "var(--sf-muted)" }}>{p.brand_or_tag} · {p.family}</div>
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
        />
      )}
    </div>
  );
}
