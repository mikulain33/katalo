import { useState } from "react";
import { getNoteIcon } from "../noteIcons";
import type { ProductPublic, Shop } from "../types";

interface Props {
  shop: Shop;
  product: ProductPublic;
  similar: ProductPublic[];
  onClose: () => void;
  onSelectProduct: (p: ProductPublic) => void;
  onAddToCart: (item: { product_id: string; name: string; variant: string; qty: number; unit_price: number; image_url: string }) => void;
}

export function ProductModal({ shop, product, similar, onClose, onSelectProduct, onAddToCart }: Props) {
  const isParfum = shop.niche === "parfum";
  const showNoteIcons = shop.show_note_icons !== false;
  const showAllergens = shop.show_allergens !== false;
  const meta = product.metadata_json || {};
  const batches = meta.batches || [];
  const decantPrice = meta.decant_price;

  const [selectedVariant, setSelectedVariant] = useState<string>(
    isParfum ? product.unit_label : batches[0]?.label || product.unit_label
  );
  const [selectedPrice, setSelectedPrice] = useState<number>(
    isParfum ? product.price : batches[0]?.price ?? product.price
  );
  const [qty, setQty] = useState(1);

  const handleAdd = () => {
    onAddToCart({
      product_id: product.id,
      name: product.name,
      variant: selectedVariant,
      qty,
      unit_price: selectedPrice,
      image_url: product.image_url,
    });
    onClose();
  };

  const renderNoteRow = (label: string, notes?: string[]) => {
    if (!notes || notes.length === 0) return null;
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
        <div style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em", color: "var(--sf-muted)" }}>
          {label}
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
          {notes.map((n) => (
            <span
              key={n}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 5,
                padding: "4px 10px",
                borderRadius: 99,
                fontSize: 12,
                background: "var(--sf-surface-2)",
                border: "1px solid var(--sf-border)",
              }}
            >
              {showNoteIcons && <span aria-hidden="true">{getNoteIcon(n)}</span>}
              <span>{n}</span>
            </span>
          ))}
        </div>
      </div>
    );
  };

  return (
    <div className="sf-modal-backdrop" onClick={onClose}>
      <div className="sf-modal" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, marginBottom: 16 }}>
          <div>
            <div style={{ fontSize: 12, textTransform: "uppercase", letterSpacing: "0.06em", color: "var(--sf-muted)" }}>
              {product.brand_or_tag} · {product.family}
            </div>
            <h2 style={{ margin: "4px 0 0", fontFamily: "var(--font-serif)", fontSize: 28 }}>{product.name}</h2>
          </div>
          <button className="sf-icon-btn" onClick={onClose} aria-label="Fermer">✕</button>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 22 }}>
          <div>
            {product.image_url && (
              <img
                src={product.image_url}
                alt={product.name}
                style={{ width: "100%", aspectRatio: "4/3", objectFit: "cover", borderRadius: 12, display: "block" }}
              />
            )}
            {product.low_stock_remaining !== null && !product.sold_out && (
              <div style={{ marginTop: 10, fontSize: 13, fontWeight: 600, color: "var(--sf-accent)" }}>
                Plus que {product.low_stock_remaining} en stock
              </div>
            )}
            {product.sold_out && (
              <div style={{ marginTop: 10, fontSize: 13, fontWeight: 600, color: "var(--danger)" }}>
                Actuellement indisponible
              </div>
            )}
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <p style={{ margin: 0, lineHeight: 1.55, color: "var(--sf-muted)", fontSize: 15 }}>
              {product.short_description}
            </p>

            {/* Variant selector */}
            {isParfum ? (
              <div>
                <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 8, color: "var(--sf-muted)" }}>FORMAT</div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                  <button
                    className={`sf-pill ${selectedVariant === product.unit_label ? "active" : ""}`}
                    onClick={() => {
                      setSelectedVariant(product.unit_label);
                      setSelectedPrice(product.price);
                    }}
                  >
                    Flacon {product.unit_label} — {product.price} €
                  </button>
                  {decantPrice ? (
                    <button
                      className={`sf-pill ${selectedVariant === "Décant 10 ml" ? "active" : ""}`}
                      onClick={() => {
                        setSelectedVariant("Décant 10 ml");
                        setSelectedPrice(decantPrice);
                      }}
                    >
                      Décant 10 ml — {decantPrice} €
                    </button>
                  ) : null}
                </div>
                {product.price_per_100ml ? (
                  <div style={{ marginTop: 6, fontSize: 12, color: "var(--sf-muted)" }}>
                    Soit {product.price_per_100ml} € / 100 ml
                  </div>
                ) : null}
              </div>
            ) : batches.length > 0 ? (
              <div>
                <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 8, color: "var(--sf-muted)" }}>
                  FORMAT / LOT DÉGRESSIF
                </div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                  {batches.map((b) => (
                    <button
                      key={b.label}
                      className={`sf-pill ${selectedVariant === b.label ? "active" : ""}`}
                      onClick={() => {
                        setSelectedVariant(b.label);
                        setSelectedPrice(b.price);
                      }}
                    >
                      {b.label} — {b.price} €
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            {/* Parfums: Accords (Fragrantica style without %) */}
            {isParfum && meta.accords && meta.accords.length > 0 && (
              <div>
                <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 8, color: "var(--sf-muted)" }}>
                  ACCORDS PRINCIPAUX
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                  {meta.accords.map((a) => (
                    <div
                      key={a.name}
                      style={{
                        width: `${Math.max(42, Math.min(100, a.weight))}%`,
                        background: a.color,
                        color: "#fff",
                        padding: "5px 12px",
                        borderRadius: 6,
                        fontSize: 12,
                        fontWeight: 600,
                      }}
                    >
                      {a.name}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Parfums: Pyramide olfactive avec icônes activables/désactivables */}
            {isParfum && meta.notes && (meta.notes.top?.length || meta.notes.heart?.length || meta.notes.base?.length) ? (
              <div style={{ display: "flex", flexDirection: "column", gap: 10, paddingTop: 4 }}>
                <div style={{ fontSize: 12, fontWeight: 600, color: "var(--sf-muted)" }}>PYRAMIDE OLFACTIVE</div>
                {renderNoteRow("Notes de tête", meta.notes.top)}
                {renderNoteRow("Notes de cœur", meta.notes.heart)}
                {renderNoteRow("Notes de fond", meta.notes.base)}
              </div>
            ) : null}

            {/* Patisserie: Allergens + optional nutrition */}
            {!isParfum && showAllergens && meta.allergens?.length ? (
              <div style={{ fontSize: 13, color: "var(--sf-muted)" }}>
                <strong>Allergènes :</strong> {meta.allergens.join(", ")}
              </div>
            ) : null}

            {!isParfum && shop.show_nutrition && meta.nutrition && (
              <div
                style={{
                  fontSize: 12,
                  padding: "10px 12px",
                  borderRadius: 10,
                  background: "var(--sf-surface-2)",
                  border: "1px solid var(--sf-border)",
                  display: "flex",
                  flexDirection: "column",
                  gap: 6,
                }}
              >
                <div style={{ fontWeight: 700, fontSize: 11, textTransform: "uppercase", color: "var(--sf-muted)" }}>
                  Valeurs nutritionnelles
                </div>
                <div style={{ display: "flex", gap: 14, flexWrap: "wrap" }}>
                  {Object.entries(meta.nutrition).map(([k, v]) => (
                    <span key={k}><strong>{k} :</strong> {v}</span>
                  ))}
                </div>
              </div>
            )}

            {/* Qty + Add button */}
            {!product.sold_out && (
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 6 }}>
                <div style={{ display: "inline-flex", alignItems: "center", border: "1px solid var(--sf-border)", borderRadius: 10 }}>
                  <button className="btn btn-sm" style={{ border: "none", background: "transparent", color: "inherit" }} onClick={() => setQty((q) => Math.max(1, q - 1))}>−</button>
                  <span style={{ padding: "0 10px", fontWeight: 600 }}>{qty}</span>
                  <button className="btn btn-sm" style={{ border: "none", background: "transparent", color: "inherit" }} onClick={() => setQty((q) => q + 1)}>+</button>
                </div>
                <button
                  className="sf-icon-btn sf-cart-btn"
                  style={{ flex: 1, justifyContent: "center", padding: "11px 16px", fontSize: 14 }}
                  onClick={handleAdd}
                >
                  Ajouter au panier — {(selectedPrice * qty).toFixed(0)} €
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Similar products */}
        {similar.length > 0 && (
          <div style={{ marginTop: 26, paddingTop: 18, borderTop: "1px solid var(--sf-border)" }}>
            <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 12, color: "var(--sf-muted)" }}>
              D'autres clients aiment aussi
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(170px, 1fr))", gap: 12 }}>
              {similar.slice(0, 3).map((s) => (
                <div
                  key={s.id}
                  onClick={() => onSelectProduct(s)}
                  style={{
                    border: "1px solid var(--sf-border)",
                    borderRadius: 10,
                    padding: 10,
                    cursor: "pointer",
                    background: "var(--sf-surface-2)",
                  }}
                >
                  <div style={{ fontWeight: 600, fontSize: 14 }}>{s.name}</div>
                  <div style={{ fontSize: 12, color: "var(--sf-muted)", marginTop: 2 }}>
                    {s.brand_or_tag} · {s.price} €
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
