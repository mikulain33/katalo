import { useState } from "react";
import { api, getDeliveryOptionLabel } from "../api";
import type { CartItem, DeliveryMethod, OrderRecord, Shop } from "../types";

interface Props {
  shop: Shop;
  items: CartItem[];
  onClose: () => void;
  onUpdateQty: (key: string, delta: number) => void;
  onClearCart: () => void;
  onOrderCreated?: (order: OrderRecord) => void;
}

export function CartDrawer({ shop, items, onClose, onUpdateQty, onClearCart, onOrderCreated }: Props) {
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [postalCode, setPostalCode] = useState("");
  const [customerContact, setCustomerContact] = useState("");
  const [deliveryMethod, setDeliveryMethod] = useState<DeliveryMethod>("hand_idf");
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
  const afterDiscount = Math.max(0, +(subtotal - discount).toFixed(2));
  const freeShipUnlocked = shop.free_shipping_at > 0 && afterDiscount >= shop.free_shipping_at;
  const remainingForFreeShip = shop.free_shipping_at > 0 ? Math.max(0, shop.free_shipping_at - afterDiscount) : 0;
  const freeShipProgress =
    shop.free_shipping_at > 0 ? Math.min(100, Math.round((afterDiscount / shop.free_shipping_at) * 100)) : 0;

  const deliveryInfo = getDeliveryOptionLabel(shop, deliveryMethod, freeShipUnlocked);
  const total = +(afterDiscount + deliveryInfo.fee).toFixed(2);

  const mondialFee = Number(shop.mondial_relay_fee ?? 3.99);
  const colissimoFee = Number(shop.colissimo_fee ?? 6.9);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firstName.trim() || !lastName.trim()) {
      setError("Merci d'indiquer votre prénom et votre nom.");
      return;
    }
    if (!postalCode.trim()) {
      setError("Merci d'indiquer votre code postal (ex: 75011).");
      return;
    }
    setError("");
    setSubmitting(true);
    try {
      const order = await api.createPublicOrder(shop, {
        customer_first_name: firstName,
        customer_last_name: lastName,
        customer_postal_code: postalCode,
        customer_contact: customerContact,
        delivery_method: deliveryMethod,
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
      onOrderCreated?.(order);
      onClearCart();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur lors de l'envoi");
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
                lineHeight: 1.5,
                padding: 14,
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
          <p style={{ color: "var(--sf-muted)", fontSize: 14, lineHeight: 1.6 }}>
            Votre panier est vide. Ajoutez des produits pour composer votre commande WhatsApp pré-remplie.
          </p>
        ) : (
          <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 14, flex: 1 }}>
            {/* Free shipping progress bar */}
            {shop.free_shipping_at > 0 && (
              <div style={{ fontSize: 13, padding: "10px 12px", borderRadius: 10, background: "var(--sf-surface-2)", border: "1px solid var(--sf-border)" }}>
                <div style={{ fontWeight: 600, marginBottom: 6 }}>
                  {remainingForFreeShip > 0
                    ? `Plus que ${remainingForFreeShip.toFixed(0)} € pour la livraison Mondial Relay / Colissimo offerte`
                    : "Livraison Mondial Relay & Colissimo offerte débloquée !"}
                </div>
                <div style={{ height: 6, borderRadius: 99, background: "var(--sf-border)", overflow: "hidden" }}>
                  <div style={{ width: `${freeShipProgress}%`, height: "100%", background: "var(--sf-accent)", transition: "width 0.25s ease" }} />
                </div>
              </div>
            )}

            {/* Cart items */}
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
                      {it.variant} · {it.unit_price.toFixed(2)} €
                    </div>
                  </div>
                  <div style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                    <button type="button" className="sf-icon-btn" style={{ padding: "4px 9px" }} onClick={() => onUpdateQty(it.key, -1)}>−</button>
                    <span style={{ minWidth: 18, textAlign: "center", fontWeight: 600 }}>{it.qty}</span>
                    <button type="button" className="sf-icon-btn" style={{ padding: "4px 9px" }} onClick={() => onUpdateQty(it.key, 1)}>+</button>
                  </div>
                </div>
              ))}
            </div>

            {/* Delivery options */}
            <div>
              <div style={{ fontSize: 12, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em", color: "var(--sf-muted)", marginBottom: 8 }}>
                Mode de livraison
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                <label
                  style={{
                    display: "flex",
                    alignItems: "flex-start",
                    justifyContent: "space-between",
                    gap: 10,
                    padding: "10px 12px",
                    borderRadius: 10,
                    cursor: "pointer",
                    border: deliveryMethod === "hand_idf" ? "2px solid var(--sf-accent)" : "1px solid var(--sf-border)",
                    background: deliveryMethod === "hand_idf" ? "var(--sf-accent-soft)" : "var(--sf-surface-2)",
                  }}
                >
                  <div style={{ display: "flex", gap: 8, alignItems: "flex-start" }}>
                    <input
                      type="radio"
                      name="delivery"
                      checked={deliveryMethod === "hand_idf"}
                      onChange={() => setDeliveryMethod("hand_idf")}
                      style={{ marginTop: 3 }}
                    />
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 13 }}>Remise en main propre (IDF)</div>
                      <div style={{ fontSize: 12, color: "var(--sf-muted)" }}>
                        {shop.hand_delivery_zone || "Île-de-France (Paris & proche banlieue)"}
                      </div>
                    </div>
                  </div>
                  <strong style={{ fontSize: 13, color: "var(--sf-accent)", whiteSpace: "nowrap" }}>Gratuit</strong>
                </label>

                <label
                  style={{
                    display: "flex",
                    alignItems: "flex-start",
                    justifyContent: "space-between",
                    gap: 10,
                    padding: "10px 12px",
                    borderRadius: 10,
                    cursor: "pointer",
                    border: deliveryMethod === "mondial_relay" ? "2px solid var(--sf-accent)" : "1px solid var(--sf-border)",
                    background: deliveryMethod === "mondial_relay" ? "var(--sf-accent-soft)" : "var(--sf-surface-2)",
                  }}
                >
                  <div style={{ display: "flex", gap: 8, alignItems: "flex-start" }}>
                    <input
                      type="radio"
                      name="delivery"
                      checked={deliveryMethod === "mondial_relay"}
                      onChange={() => setDeliveryMethod("mondial_relay")}
                      style={{ marginTop: 3 }}
                    />
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 13 }}>Mondial Relay (Point Relais)</div>
                      <div style={{ fontSize: 12, color: "var(--sf-muted)" }}>France entière · 3–5 jours ouvrés</div>
                    </div>
                  </div>
                  <div style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                    {freeShipUnlocked ? (
                      <span style={{ fontSize: 13 }}>
                        <s style={{ color: "var(--sf-muted)", marginRight: 5 }}>+{mondialFee.toFixed(2)} €</s>
                        <strong style={{ color: "var(--sf-accent)" }}>Offert</strong>
                      </span>
                    ) : (
                      <strong style={{ fontSize: 13 }}>+{mondialFee.toFixed(2)} €</strong>
                    )}
                  </div>
                </label>

                <label
                  style={{
                    display: "flex",
                    alignItems: "flex-start",
                    justifyContent: "space-between",
                    gap: 10,
                    padding: "10px 12px",
                    borderRadius: 10,
                    cursor: "pointer",
                    border: deliveryMethod === "colissimo" ? "2px solid var(--sf-accent)" : "1px solid var(--sf-border)",
                    background: deliveryMethod === "colissimo" ? "var(--sf-accent-soft)" : "var(--sf-surface-2)",
                  }}
                >
                  <div style={{ display: "flex", gap: 8, alignItems: "flex-start" }}>
                    <input
                      type="radio"
                      name="delivery"
                      checked={deliveryMethod === "colissimo"}
                      onChange={() => setDeliveryMethod("colissimo")}
                      style={{ marginTop: 3 }}
                    />
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 13 }}>Colissimo (Domicile 48h)</div>
                      <div style={{ fontSize: 12, color: "var(--sf-muted)" }}>Suivi La Poste à domicile</div>
                    </div>
                  </div>
                  <div style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                    {freeShipUnlocked ? (
                      <span style={{ fontSize: 13 }}>
                        <s style={{ color: "var(--sf-muted)", marginRight: 5 }}>+{colissimoFee.toFixed(2)} €</s>
                        <strong style={{ color: "var(--sf-accent)" }}>Offert</strong>
                      </span>
                    ) : (
                      <strong style={{ fontSize: 13 }}>+{colissimoFee.toFixed(2)} €</strong>
                    )}
                  </div>
                </label>
              </div>
            </div>

            {/* Client identity */}
            <div>
              <div style={{ fontSize: 12, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em", color: "var(--sf-muted)", marginBottom: 8 }}>
                Vos coordonnées
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                <input
                  className="input"
                  required
                  placeholder="Prénom *"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                />
                <input
                  className="input"
                  required
                  placeholder="Nom *"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                />
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "120px 1fr", gap: 8, marginTop: 8 }}>
                <input
                  className="input"
                  required
                  placeholder="Code postal *"
                  maxLength={10}
                  value={postalCode}
                  onChange={(e) => setPostalCode(e.target.value)}
                />
                <input
                  className="input"
                  placeholder="Téléphone ou @insta"
                  value={customerContact}
                  onChange={(e) => setCustomerContact(e.target.value)}
                />
              </div>
            </div>

            {shop.promo_code && (
              <input
                className="input"
                placeholder={`Code promo (ex: ${shop.promo_code})`}
                value={promoCode}
                onChange={(e) => setPromoCode(e.target.value)}
              />
            )}

            <textarea
              className="textarea"
              rows={2}
              placeholder={
                shop.niche === "patisserie"
                  ? "Date de l'événement, heure souhaitée, allergies..."
                  : "Point relais préféré, échantillon souhaité, créneau IDF..."
              }
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />

            {error && <div style={{ color: "var(--danger)", fontSize: 13 }}>{error}</div>}

            <div style={{ marginTop: "auto", paddingTop: 12, borderTop: "1px solid var(--sf-border)" }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, color: "var(--sf-muted)", marginBottom: 4 }}>
                <span>Sous-total articles</span>
                <span>{subtotal.toFixed(2)} €</span>
              </div>
              {discount > 0 && (
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, color: "var(--sf-accent)", marginBottom: 4 }}>
                  <span>Remise ({shop.promo_code})</span>
                  <span>−{discount.toFixed(2)} €</span>
                </div>
              )}
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, color: "var(--sf-muted)", marginBottom: 6 }}>
                <span>Livraison ({deliveryMethod === "hand_idf" ? "Main propre IDF" : deliveryMethod === "mondial_relay" ? "Mondial Relay" : "Colissimo"})</span>
                <span>{deliveryInfo.fee > 0 ? `+${deliveryInfo.fee.toFixed(2)} €` : "Gratuit"}</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 17, fontWeight: 700, marginBottom: 12 }}>
                <span>Total estimé</span>
                <span>{total.toFixed(2)} €</span>
              </div>
              <button
                type="submit"
                className="sf-icon-btn sf-cart-btn"
                style={{ width: "100%", justifyContent: "center", padding: "13px 16px", fontSize: 15 }}
                disabled={submitting}
              >
                {submitting
                  ? "Préparation..."
                  : `Commander via ${shop.channel === "instagram" ? "Instagram DM" : "WhatsApp"}`}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
