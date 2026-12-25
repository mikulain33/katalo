import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { onAuthStateChanged, type User } from "firebase/auth";
import { api } from "../api";
import { auth, signOutMerchant } from "../firebase";
import { DISPLAY_STYLES, PALETTES } from "../types";
import type { DisplayStyle, Niche, OrderRecord, PaletteKey, ProductMerchant, Shop } from "../types";

type Tab = "catalogue" | "apparence" | "commandes" | "parametres";

export function DashboardPage() {
  const navigate = useNavigate();
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [tab, setTab] = useState<Tab>("catalogue");
  const [shop, setShop] = useState<Shop | null>(null);
  const [loadingShop, setLoadingShop] = useState(true);
  const [products, setProducts] = useState<ProductMerchant[]>([]);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  // First-time shop creation form
  const [createName, setCreateName] = useState("");
  const [createNiche, setCreateNiche] = useState<Niche>("parfum");
  const [createPhone, setCreatePhone] = useState("+33612345678");
  const [creatingShop, setCreatingShop] = useState(false);

  // New product form
  const [newName, setNewName] = useState("");
  const [newBrand, setNewBrand] = useState("");
  const [newFamily, setNewFamily] = useState("");
  const [newPrice, setNewPrice] = useState("120");
  const [newUnit, setNewUnit] = useState("100 ml");
  const [newStock, setNewStock] = useState("5");
  const [newDesc, setNewDesc] = useState("");

  const flash = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(""), 2600);
  };

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      setAuthReady(true);
      if (!u) {
        navigate("/login");
        return;
      }
      setLoadingShop(true);
      try {
        const s = await api.getMyShop();
        setShop(s);
        if (s) {
          const [p, o] = await Promise.all([api.listProducts(s.slug), api.listOrders(s)]);
          setProducts(p);
          setOrders(o);
          if (s.niche === "patisserie") {
            setNewPrice("24");
            setNewUnit("Boîte de 6");
          }
        }
      } catch (e) {
        setError(e instanceof Error ? e.message : "Erreur de chargement");
      } finally {
        setLoadingShop(false);
      }
    });
    return () => unsub();
  }, [navigate]);

  const handleCreateShop = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!createName.trim()) return;
    setError("");
    setCreatingShop(true);
    try {
      const created = await api.createMyShop({
        name: createName.trim(),
        niche: createNiche,
        contact_handle: createPhone.trim(),
      });
      setShop(created);
      const p = await api.listProducts(created.slug);
      setProducts(p);
      setOrders([]);
      flash("Boutique créée et en ligne !");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur création boutique");
    } finally {
      setCreatingShop(false);
    }
  };

  const handlePatchShop = async (patch: Partial<Shop>, msg = "Réglages enregistrés") => {
    if (!shop) return;
    setError("");
    try {
      const updated = await api.updateMyShop(shop.slug, patch);
      setShop(updated);
      flash(msg);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur de sauvegarde");
    }
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shop || !newName.trim()) return;
    setError("");
    try {
      const created = await api.createProduct(shop.slug, {
        name: newName.trim(),
        brand_or_tag: newBrand.trim(),
        family: newFamily.trim() || (shop.niche === "parfum" ? "Ambré" : "Biscuits"),
        price: Number(newPrice) || 0,
        unit_label: newUnit.trim() || "Unité",
        stock: Number(newStock) || 0,
        short_description: newDesc.trim(),
        available: true,
        position: products.length + 1,
      });
      setProducts((prev) => [...prev, created]);
      setNewName("");
      setNewBrand("");
      setNewDesc("");
      flash("Produit ajouté au catalogue");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur création produit");
    }
  };

  const handleUpdateProduct = async (id: string, patch: Partial<ProductMerchant>) => {
    if (!shop) return;
    try {
      const updated = await api.updateProduct(shop.slug, id, patch);
      setProducts((prev) => prev.map((p) => (p.id === id ? updated : p)));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur mise à jour");
    }
  };

  const handleUploadImage = async (id: string, file: File | undefined) => {
    if (!shop || !file) return;
    setError("");
    try {
      const updated = await api.uploadProductImage(shop.slug, id, file);
      setProducts((prev) => prev.map((p) => (p.id === id ? updated : p)));
      flash("Photo mise à jour");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur upload photo");
    }
  };

  const handleDeleteProduct = async (id: string) => {
    if (!shop) return;
    try {
      await api.deleteProduct(shop.slug, id);
      setProducts((prev) => prev.filter((p) => p.id !== id));
      flash("Produit supprimé");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur suppression");
    }
  };

  const handleOrderStatus = async (order: OrderRecord, status: "pending" | "confirmed" | "cancelled") => {
    if (!shop) return;
    try {
      const updated = await api.updateOrderStatus(shop, order, status, products);
      setOrders((prev) => prev.map((o) => (o.id === order.id ? updated : o)));
      const refreshedProducts = await api.listProducts(shop.slug);
      setProducts(refreshedProducts);
      flash(status === "confirmed" ? "Commande confirmée (stock ajusté)" : "Statut mis à jour");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur commande");
    }
  };

  if (!authReady || loadingShop) {
    return <div style={{ padding: 48, textAlign: "center", color: "var(--muted)" }}>Chargement du tableau de bord...</div>;
  }

  // First-time merchant onboarding
  if (!shop) {
    return (
      <div style={{ maxWidth: 480, margin: "60px auto", padding: "0 20px" }}>
        <div className="card-box">
          <div style={{ fontSize: 12, color: "var(--accent)", fontWeight: 700, textTransform: "uppercase" }}>
            Bienvenue {user?.displayName || ""}
          </div>
          <h2 style={{ margin: "6px 0 8px", fontFamily: "var(--font-serif)", fontSize: 28 }}>
            Créez votre boutique Katalo
          </h2>
          <p style={{ margin: "0 0 18px", fontSize: 14, color: "var(--muted)" }}>
            Nous pré-remplissons 4 produits exemples pour que votre lien WhatsApp soit prêt en 10 secondes.
          </p>

          <form onSubmit={handleCreateShop} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <input
              className="input"
              required
              placeholder="Nom de votre boutique (ex: Maison Sillage)"
              value={createName}
              onChange={(e) => setCreateName(e.target.value)}
            />
            <select className="select" value={createNiche} onChange={(e) => setCreateNiche(e.target.value as Niche)}>
              <option value="parfum">Parfumerie / Décants</option>
              <option value="patisserie">Pâtisserie / Traiteur</option>
            </select>
            <input
              className="input"
              placeholder="Numéro WhatsApp (ex: +33612345678)"
              value={createPhone}
              onChange={(e) => setCreatePhone(e.target.value)}
            />
            {error && <div style={{ color: "var(--danger)", fontSize: 13 }}>{error}</div>}
            <button className="btn btn-primary" type="submit" disabled={creatingShop}>
              {creatingShop ? "Création en cours..." : "Lancer ma boutique →"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  const publicUrl = `${window.location.origin}/s/${shop.slug}`;

  return (
    <div className="dash-shell">
      <aside className="dash-sidebar">
        <div style={{ padding: "4px 10px 16px" }}>
          <div style={{ fontFamily: "var(--font-serif)", fontSize: 22, fontWeight: 700 }}>Katalo</div>
          <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 2 }}>{shop.name}</div>
        </div>

        <button className={`dash-nav-btn ${tab === "catalogue" ? "active" : ""}`} onClick={() => setTab("catalogue")}>
          Catalogue ({products.length})
        </button>
        <button className={`dash-nav-btn ${tab === "apparence" ? "active" : ""}`} onClick={() => setTab("apparence")}>
          Apparence & Style
        </button>
        <button className={`dash-nav-btn ${tab === "commandes" ? "active" : ""}`} onClick={() => setTab("commandes")}>
          Commandes ({orders.length})
        </button>
        <button className={`dash-nav-btn ${tab === "parametres" ? "active" : ""}`} onClick={() => setTab("parametres")}>
          Paramètres & Stock
        </button>

        <div style={{ marginTop: "auto", paddingTop: 18, display: "flex", flexDirection: "column", gap: 8 }}>
          <Link to={`/s/${shop.slug}`} target="_blank" className="btn btn-primary btn-sm">
            Voir ma boutique ↗
          </Link>
          <button
            className="btn btn-sm"
            onClick={() => {
              navigator.clipboard?.writeText(publicUrl);
              flash("Lien boutique copié !");
            }}
          >
            Copier le lien public
          </button>
          <button
            className="btn btn-sm"
            onClick={async () => {
              await signOutMerchant();
              navigate("/login");
            }}
          >
            Déconnexion
          </button>
        </div>
      </aside>

      <main className="dash-main">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20, flexWrap: "wrap", gap: 10 }}>
          <div>
            <h1 style={{ margin: 0, fontFamily: "var(--font-serif)", fontSize: 28 }}>
              {tab === "catalogue" && "Mon Catalogue"}
              {tab === "apparence" && "Apparence & Colorimétrie"}
              {tab === "commandes" && "Commandes reçues"}
              {tab === "parametres" && "Paramètres de la boutique"}
            </h1>
            <div style={{ fontSize: 13, color: "var(--muted)", marginTop: 4 }}>
              Lien public : <Link to={`/s/${shop.slug}`} style={{ color: "var(--accent)", fontWeight: 600 }}>/s/{shop.slug}</Link>
            </div>
          </div>

          {notice && (
            <div style={{ padding: "8px 14px", borderRadius: 9, background: "var(--accent-soft)", color: "var(--accent)", fontSize: 13, fontWeight: 600 }}>
              {notice}
            </div>
          )}
        </div>

        {error && (
          <div style={{ padding: "10px 14px", borderRadius: 9, background: "rgba(185,28,28,0.1)", color: "var(--danger)", fontSize: 13, marginBottom: 16 }}>
            {error}
          </div>
        )}

        {/* TAB 1: CATALOGUE */}
        {tab === "catalogue" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            <form className="card-box" onSubmit={handleCreateProduct}>
              <h3 style={{ margin: "0 0 12px", fontSize: 16 }}>Ajouter un produit</h3>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: 10 }}>
                <input className="input" required placeholder="Nom du produit" value={newName} onChange={(e) => setNewName(e.target.value)} />
                <input className="input" placeholder={shop.niche === "parfum" ? "Maison (ex: Xerjoff)" : "Type (ex: Biscuits)"} value={newBrand} onChange={(e) => setNewBrand(e.target.value)} />
                <input className="input" placeholder={shop.niche === "parfum" ? "Famille (Ambré, Boisé...)" : "Catégorie (Entremets...)"} value={newFamily} onChange={(e) => setNewFamily(e.target.value)} />
                <input className="input" type="number" step="0.5" required placeholder="Prix (€)" value={newPrice} onChange={(e) => setNewPrice(e.target.value)} />
                <input className="input" placeholder="Format (100 ml, Boîte de 6)" value={newUnit} onChange={(e) => setNewUnit(e.target.value)} />
                {shop.inventory_enabled && (
                  <input className="input" type="number" min="0" placeholder="Stock" value={newStock} onChange={(e) => setNewStock(e.target.value)} />
                )}
              </div>
              <div style={{ display: "flex", gap: 10, marginTop: 10, flexWrap: "wrap" }}>
                <input className="input" style={{ flex: 1, minWidth: 220 }} placeholder="Description courte" value={newDesc} onChange={(e) => setNewDesc(e.target.value)} />
                <button className="btn btn-primary" type="submit">+ Ajouter</button>
              </div>
            </form>

            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {products.map((p) => (
                <div
                  key={p.id}
                  className="card-box"
                  style={{ display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap", padding: 14 }}
                >
                  <label style={{ cursor: "pointer", position: "relative" }} title="Cliquer pour changer la photo">
                    <div
                      style={{
                        width: 68,
                        height: 54,
                        borderRadius: 9,
                        overflow: "hidden",
                        background: "var(--surface-alt)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontSize: 11,
                        color: "var(--muted)",
                        border: "1px solid var(--border)",
                      }}
                    >
                      {p.image_url ? (
                        <img src={p.image_url} alt={p.name} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                      ) : (
                        "+ Photo"
                      )}
                    </div>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      style={{ display: "none" }}
                      onChange={(e) => handleUploadImage(p.id, e.target.files?.[0])}
                    />
                  </label>

                  <div style={{ flex: 1, minWidth: 180 }}>
                    <div style={{ fontWeight: 600, fontSize: 15 }}>{p.name}</div>
                    <div style={{ fontSize: 12, color: "var(--muted)" }}>
                      {p.brand_or_tag} · {p.family} · {p.unit_label}
                    </div>
                  </div>

                  <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                    <label style={{ fontSize: 12, color: "var(--muted)", display: "flex", alignItems: "center", gap: 4 }}>
                      €
                      <input
                        className="input"
                        type="number"
                        step="0.5"
                        style={{ width: 82, padding: "6px 8px" }}
                        defaultValue={p.price}
                        onBlur={(e) => handleUpdateProduct(p.id, { price: Number(e.target.value) })}
                      />
                    </label>

                    {shop.inventory_enabled && (
                      <label style={{ fontSize: 12, color: "var(--muted)", display: "flex", alignItems: "center", gap: 4 }}>
                        Stock
                        <input
                          className="input"
                          type="number"
                          min="0"
                          style={{ width: 68, padding: "6px 8px" }}
                          value={p.stock}
                          onChange={(e) => handleUpdateProduct(p.id, { stock: Math.max(0, Number(e.target.value)) })}
                        />
                      </label>
                    )}

                    <button
                      className="btn btn-sm"
                      onClick={() => handleUpdateProduct(p.id, { available: !p.available })}
                    >
                      {p.available ? "● En ligne" : "○ Masqué"}
                    </button>

                    <button className="btn btn-sm btn-danger" onClick={() => handleDeleteProduct(p.id)}>
                      Supprimer
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 2: APPARENCE */}
        {tab === "apparence" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            <div className="card-box">
              <h3 style={{ margin: "0 0 12px", fontSize: 16 }}>Style d'affichage ({DISPLAY_STYLES.length} variantes)</h3>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: 12 }}>
                {DISPLAY_STYLES.map((st) => {
                  const active = shop.display_style === st.id;
                  return (
                    <button
                      key={st.id}
                      onClick={() => handlePatchShop({ display_style: st.id as DisplayStyle }, `Style « ${st.label} » activé`)}
                      style={{
                        textAlign: "left",
                        padding: 14,
                        borderRadius: 12,
                        border: active ? "2px solid var(--accent)" : "1px solid var(--border)",
                        background: active ? "var(--accent-soft)" : "var(--surface)",
                        cursor: "pointer",
                      }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 6 }}>
                        <strong style={{ fontSize: 14 }}>{st.label}</strong>
                        {st.badge && <span style={{ fontSize: 11, color: "var(--muted)" }}>{st.badge}</span>}
                      </div>
                      <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 4 }}>{st.desc}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="card-box">
              <h3 style={{ margin: "0 0 12px", fontSize: 16 }}>Colorimétrie (compatible mode clair & sombre visiteur)</h3>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
                {PALETTES.map((pal) => {
                  const active = shop.palette === pal.id && !shop.custom_accent;
                  return (
                    <button
                      key={pal.id}
                      className="btn"
                      style={{
                        borderColor: active ? pal.swatch : undefined,
                        borderWidth: active ? 2 : 1,
                      }}
                      onClick={() => handlePatchShop({ palette: pal.id as PaletteKey, custom_accent: "" }, `Palette ${pal.label} appliquée`)}
                    >
                      <span style={{ width: 14, height: 14, borderRadius: "50%", background: pal.swatch, display: "inline-block" }} />
                      {pal.label}
                    </button>
                  );
                })}
              </div>
              <div style={{ marginTop: 14, display: "flex", alignItems: "center", gap: 10 }}>
                <label style={{ fontSize: 13, color: "var(--muted)" }}>Ou couleur d'accent libre :</label>
                <input
                  type="color"
                  value={shop.custom_accent || "#b8732a"}
                  onChange={(e) => handlePatchShop({ custom_accent: e.target.value }, "Couleur personnalisée appliquée")}
                />
                {shop.custom_accent && (
                  <button className="btn btn-sm" onClick={() => handlePatchShop({ custom_accent: "" }, "Couleur réinitialisée")}>
                    Réinitialiser
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: COMMANDES */}
        {tab === "commandes" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {orders.length === 0 ? (
              <div className="card-box" style={{ color: "var(--muted)", fontSize: 14 }}>
                Aucune commande enregistrée pour l'instant.
              </div>
            ) : (
              orders.map((o) => (
                <div key={o.id} className="card-box" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
                    <div>
                      <strong>Commande #{o.id.slice(0, 6).toUpperCase()}</strong> — {o.customer_name || "Client sans nom"}{" "}
                      {o.customer_contact && <span style={{ color: "var(--muted)", fontSize: 13 }}>({o.customer_contact})</span>}
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <strong>{o.total_amount.toFixed(2)} €</strong>
                      <span
                        style={{
                          fontSize: 12,
                          padding: "3px 9px",
                          borderRadius: 999,
                          background: o.status === "confirmed" ? "rgba(21,128,61,0.12)" : o.status === "cancelled" ? "rgba(185,28,28,0.12)" : "var(--surface-alt)",
                          color: o.status === "confirmed" ? "var(--success)" : o.status === "cancelled" ? "var(--danger)" : "var(--muted)",
                          fontWeight: 600,
                        }}
                      >
                        {o.status === "confirmed" ? "Confirmée" : o.status === "cancelled" ? "Annulée" : "En attente"}
                      </span>
                    </div>
                  </div>

                  <div style={{ fontSize: 13, color: "var(--muted)" }}>
                    {o.items_json.map((it, idx) => (
                      <div key={idx}>• {it.qty}× {it.name} ({it.variant}) — {it.line_total.toFixed(2)} €</div>
                    ))}
                    {o.note && <div style={{ marginTop: 4 }}>Note : « {o.note} »</div>}
                  </div>

                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                    {o.status !== "confirmed" && (
                      <button className="btn btn-sm btn-primary" onClick={() => handleOrderStatus(o, "confirmed")}>
                        Confirmer (déduire le stock)
                      </button>
                    )}
                    {o.status !== "cancelled" && (
                      <button className="btn btn-sm btn-danger" onClick={() => handleOrderStatus(o, "cancelled")}>
                        Annuler
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* TAB 4: PARAMETRES */}
        {tab === "parametres" && (
          <div className="card-box" style={{ display: "flex", flexDirection: "column", gap: 14, maxWidth: 620 }}>
            <label>
              <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 4 }}>Nom de la boutique</div>
              <input className="input" defaultValue={shop.name} onBlur={(e) => handlePatchShop({ name: e.target.value })} />
            </label>

            <label>
              <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 4 }}>Description / Bio</div>
              <textarea className="textarea" rows={2} defaultValue={shop.bio} onBlur={(e) => handlePatchShop({ bio: e.target.value })} />
            </label>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
              <label>
                <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 4 }}>Canal de commande</div>
                <select className="select" value={shop.channel} onChange={(e) => handlePatchShop({ channel: e.target.value as "whatsapp" | "instagram" })}>
                  <option value="whatsapp">WhatsApp</option>
                  <option value="instagram">Instagram DM</option>
                </select>
              </label>
              <label>
                <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 4 }}>Numéro WhatsApp ou @handle</div>
                <input className="input" defaultValue={shop.contact_handle} onBlur={(e) => handlePatchShop({ contact_handle: e.target.value })} />
              </label>
            </div>

            <div style={{ paddingTop: 10, borderTop: "1px solid var(--border)", display: "flex", flexDirection: "column", gap: 10 }}>
              <label style={{ display: "flex", alignItems: "center", gap: 10, cursor: "pointer" }}>
                <input
                  type="checkbox"
                  checked={shop.isPublic !== false}
                  onChange={(e) => handlePatchShop({ isPublic: e.target.checked })}
                />
                <span><strong>Boutique publiée</strong> (visible par vos clients via le lien /s/{shop.slug})</span>
              </label>

              <label style={{ display: "flex", alignItems: "center", gap: 10, cursor: "pointer" }}>
                <input
                  type="checkbox"
                  checked={shop.inventory_enabled}
                  onChange={(e) => handlePatchShop({ inventory_enabled: e.target.checked })}
                />
                <span><strong>Activer la gestion de stock discrète</strong> (invisible au client tant que stock &gt; seuil)</span>
              </label>

              {shop.inventory_enabled && (
                <label style={{ maxWidth: 260 }}>
                  <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 4 }}>Seuil d'alerte « Plus que X restants »</div>
                  <input
                    className="input"
                    type="number"
                    min="1"
                    max="50"
                    defaultValue={shop.low_stock_threshold}
                    onBlur={(e) => handlePatchShop({ low_stock_threshold: Math.max(1, Number(e.target.value)) })}
                  />
                </label>
              )}

              {shop.niche === "patisserie" && (
                <label style={{ display: "flex", alignItems: "center", gap: 10, cursor: "pointer" }}>
                  <input
                    type="checkbox"
                    checked={shop.show_nutrition}
                    onChange={(e) => handlePatchShop({ show_nutrition: e.target.checked })}
                  />
                  <span>Afficher les valeurs nutritionnelles sur les fiches produits (désactivé par défaut)</span>
                </label>
              )}
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10, paddingTop: 10, borderTop: "1px solid var(--border)" }}>
              <label>
                <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Code promo</div>
                <input className="input" defaultValue={shop.promo_code} onBlur={(e) => handlePatchShop({ promo_code: e.target.value })} />
              </label>
              <label>
                <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Remise (%)</div>
                <input className="input" type="number" min="0" max="90" defaultValue={shop.promo_pct} onBlur={(e) => handlePatchShop({ promo_pct: Number(e.target.value) })} />
              </label>
              <label>
                <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Livraison offerte dès (€)</div>
                <input className="input" type="number" min="0" defaultValue={shop.free_shipping_at} onBlur={(e) => handlePatchShop({ free_shipping_at: Number(e.target.value) })} />
              </label>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
