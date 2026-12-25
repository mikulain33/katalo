import { useState } from "react";
import { api } from "../api";
import type { CartItem, OrderRecord, Shop } from "../types";

interface Props {
  shop: Shop;
  items: CartItem[];
  onClose: () => void;
  onUpdateQty: (key: string, delta: number) => void;
  onClearCart: () => void;
}

export function CartDrawer({ shop, items, onClose, onUpdateQty, onClearCart }: Props) {
  const [customerName, setCustomerName] = useState("");
  const [customerContact, setCustomerContact] = useState("");
  const [note, setNote] = useState("");
  const [promoCode, setPromoCode] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [createdOrder, setCreatedOrder] = useState<OrderRecord | null>(null);

  const subtotal = items.reduce((acc, it) => acc + it.unit_price * it.qty, 0);
  const promoValid =
    Boolean(shop.promo_code) &&
    promoCode.trim().toUpperCase() === shop.promo_code.trim().toUpperCase() &&
    shop.promo_pct > 0;
  const discount = promoValid ? +(subtotal * (shop.promo_pct / 100)).toFixed(2) : 0;
  const total = Math.max(0, +(subtotal - discount).toFixed(2));
  const remainingForFreeShip = shop.free_shipping_at > 0 ? Math.max(0, shop.free_shipping_at - total) : 0;

  const handleSubmit = async () => {
    setError("");
    setSubmitting(true);
    try {
      const order = await api.createPublicOrder(shop, {
        customer_name: customerName,
        customer_contact: customerContact,
        note,
        promo_code: promoValid ? shop.promo_code : "",
        items: items.map((it) => ({
          product_id: it.product_id,
          name: it.name,
          variant: it.variant,
          qty: it.qty,
          unit_price: it.unit_price,
        })),
      });
      setCreatedOrder(order);
      onClearCart();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur lors de l'envoi");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="sf-drawer-backdrop" onClick={onClose}>
      <div className="sf-drawer" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
          <h3 style={{ margin: 0, fontFamily: "var(--font-serif)", fontSize: 22 }}>Votre panier</h3>
          <button className="sf-icon-btn" onClick={onClose}>✕</button>
        </div>

        {createdOrder ? (
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <div style={{ padding: 14, borderRadius: 12, background: "var(--sf-accent-soft)", fontSize: 14 }}>
              <strong>Commande #{createdOrder.id} préparée !</strong>
              <p style={{ margin: "6px 0 0", color: "var(--sf-muted)" }}>
                Cliquez ci-dessous pour envoyer le récapitulatif directement sur {shop.channel === "instagram" ? "Instagram DM" : "WhatsApp"}.
              </p>
            </div>

            <pre
              style={{
                whiteSpace: "pre-wrap",
                fontSize: 13,
                padding: 12,
                borderRadius: 10,
                background: "var(--sf-surface-2)",
                border: "1px solid var(--sf-border)",
                margin: 0,
              }}
            >
              {createdOrder.whatsapp_message}
            </pre>

            <a
              href={createdOrder.whatsapp_url}
              target="_blank"
              rel="noreferrer"
              className="sf-icon-btn sf-cart-btn"
              style={{ justifyContent: "center", padding: "12px 16px", fontSize: 15 }}
            >
              Envoyer sur {shop.channel === "instagram" ? "Instagram DM" : "WhatsApp"} →
            </a>

            <button
              className="sf-icon-btn"
              style={{ justifyContent: "center" }}
              onClick={() => navigator.clipboard?.writeText(createdOrder.whatsapp_message)}
            >
              Copier le message
            </button>
          </div>
        ) : items.length === 0 ? (
          <p style={{ color: "var(--sf-muted)", fontSize: 14 }}>
            Votre panier est vide. Ajoutez des produits pour préparer votre message de commande.
          </p>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 14, flex: 1 }}>
            {shop.free_shipping_at > 0 && (
              <div style={{ fontSize: 12, padding: "8px 12px", borderRadius: 10, background: "var(--sf-surface-2)" }}>
                {remainingForFreeShip > 0
                  ? `Plus que ${remainingForFreeShip.toFixed(0)} € pour la livraison offerte.`
                  : "Livraison offerte débloquée !"}
              </div>
            )}

            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {items.map((it) => (
                <div
                  key={it.key}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 10,
                    paddingBottom: 10,
                    borderBottom: "1px solid var(--sf-border)",
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 14 }}>{it.name}</div>
                    <div style={{ fontSize: 12, color: "var(--sf-muted)" }}>
                      {it.variant} · {it.unit_price} €
                    </div>
                  </div>
                  <div style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                    <button className="sf-icon-btn" style={{ padding: "4px 9px" }} onClick={() => onUpdateQty(it.key, -1)}>−</button>
                    <span style={{ minWidth: 18, textAlign: "center", fontWeight: 600 }}>{it.qty}</span>
                    <button className="sf-icon-btn" style={{ padding: "4px 9px" }} onClick={() => onUpdateQty(it.key, 1)}>+</button>
                  </div>
                </div>
              ))}
            </div>

            {shop.promo_code && (
              <div style={{ display: "flex", gap: 8 }}>
                <input
                  className="input"
                  placeholder={`Code promo (ex: ${shop.promo_code})`}
                  value={promoCode}
                  onChange={(e) => setPromoCode(e.target.value)}
                />
              </div>
            )}

            <input
              className="input"
              placeholder="Votre prénom / nom (optionnel)"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
            />
            <input
              className="input"
              placeholder="Téléphone ou @insta (optionnel)"
              value={customerContact}
              onChange={(e) => setCustomerContact(e.target.value)}
            />
            <textarea
              className="textarea"
              rows={2}
              placeholder={
                shop.niche === "patisserie"
                  ? "Date de l'événement, heure de retrait, allergies..."
                  : "Livraison ou remise en main propre, échantillon souhaité..."
              }
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />

            {error && <div style={{ color: "var(--danger)", fontSize: 13 }}>{error}</div>}

            <div style={{ marginTop: "auto", paddingTop: 12, borderTop: "1px solid var(--sf-border)" }}>
              {discount > 0 && (
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, color: "var(--sf-accent)", marginBottom: 4 }}>
                  <span>Remise ({shop.promo_code})</span>
                  <span>−{discount.toFixed(2)} €</span>
                </div>
              )}
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 17, fontWeight: 700, marginBottom: 12 }}>
                <span>Total estimé</span>
                <span>{total.toFixed(2)} €</span>
              </div>
              <button
                className="sf-icon-btn sf-cart-btn"
                style={{ width: "100%", justifyContent: "center", padding: "13px 16px", fontSize: 15 }}
                disabled={submitting}
                onClick={handleSubmit}
              >
                {submitting
                  ? "Préparation..."
                  : `Commander via ${shop.channel === "instagram" ? "Instagram DM" : "WhatsApp"}`}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
