import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { onAuthStateChanged, type User } from "firebase/auth";
import { api } from "../api";
import { StorefrontView } from "../components/StorefrontView";
import { getDemoMerchantBundle, merchantToPublicProduct } from "../demoData";
import { auth, signOutMerchant } from "../firebase";
import { getNoteIcon, KNOWN_PERFUME_NOTES } from "../noteIcons";
import { DISPLAY_STYLES, PALETTES } from "../types";
import type { DisplayStyle, Niche, OrderRecord, PaletteKey, ProductMerchant, Shop } from "../types";

type Tab = "apparence" | "preview" | "catalogue" | "imports" | "commandes" | "parametres";

interface ImportDraftRow {
  id: string;
  name: string;
  brand_or_tag: string;
  family: string;
  price: number;
  unit_label: string;
  stock: number;
  short_description: string;
  source: "csv" | "ia_photo" | "ia_pdf";
  notes_top?: string[];
  notes_heart?: string[];
  notes_base?: string[];
}

export function DashboardPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialNiche: Niche = searchParams.get("niche") === "patisserie" ? "patisserie" : "parfum";
  const initialDisplay = (searchParams.get("display") || "") as DisplayStyle | "";
  const initialTabParam = searchParams.get("tab") as Tab | null;

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isSandbox, setIsSandbox] = useState(true);
  const [tab, setTab] = useState<Tab>(
    initialTabParam && ["apparence", "preview", "catalogue", "imports", "commandes", "parametres"].includes(initialTabParam)
      ? initialTabParam
      : "apparence"
  );
  const [previewDevice, setPreviewDevice] = useState<"desktop" | "mobile">("desktop");

  const [shop, setShop] = useState<Shop>(() => {
    const bundle = getDemoMerchantBundle(initialNiche);
    if (initialDisplay && DISPLAY_STYLES.some((d) => d.id === initialDisplay)) {
      bundle.shop.display_style = initialDisplay;
    }
    return bundle.shop;
  });
  const [products, setProducts] = useState<ProductMerchant[]>(() => getDemoMerchantBundle(initialNiche).products);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  // Locked until v1 launch modal
  const [showPublishModal, setShowPublishModal] = useState(false);

  // Interactive CSV / AI scan import review queue
  const [importDrafts, setImportDrafts] = useState<ImportDraftRow[]>([]);
  const [importLabel, setImportLabel] = useState("");

  // New product form
  const [newName, setNewName] = useState("");
  const [newBrand, setNewBrand] = useState("");
  const [newFamily, setNewFamily] = useState("");
  const [newPrice, setNewPrice] = useState(initialNiche === "patisserie" ? "24" : "120");
  const [newUnit, setNewUnit] = useState(initialNiche === "patisserie" ? "Boîte de 6" : "100 ml");
  const [newStock, setNewStock] = useState("5");
  const [newDesc, setNewDesc] = useState("");
  const [newDecantPrice, setNewDecantPrice] = useState("22");
  const [activeNoteTier, setActiveNoteTier] = useState<"top" | "heart" | "base">("top");
  const [noteFilter, setNoteFilter] = useState("");
  const [newNotes, setNewNotes] = useState<{ top: string[]; heart: string[]; base: string[] }>({
    top: [],
    heart: [],
    base: [],
  });
  const [extraKnownNotes, setExtraKnownNotes] = useState<string[]>([]);

  const flash = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(""), 2800);
  };

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      setAuthReady(true);
      if (!u) {
        setIsSandbox(true);
        return;
      }
      try {
        const existingShop = await api.getMyShop();
        if (existingShop) {
          setIsSandbox(false);
          setShop(existingShop);
          const [p, o] = await Promise.all([api.listProducts(existingShop.slug), api.listOrders(existingShop)]);
          setProducts(p);
          setOrders(o);
          if (existingShop.niche === "patisserie") {
            setNewPrice("24");
            setNewUnit("Boîte de 6");
          }
        } else {
          setIsSandbox(true);
        }
      } catch (e) {
        setError(e instanceof Error ? e.message : "Erreur de chargement Firestore");
      }
    });
    return () => unsub();
  }, []);

  const publicProducts = useMemo(
    () => products.map((p) => merchantToPublicProduct(p, shop)),
    [products, shop]
  );

  const switchSandboxNiche = (niche: Niche) => {
    const bundle = getDemoMerchantBundle(niche);
    setShop(bundle.shop);
    setProducts(bundle.products);
    setOrders([]);
    setImportDrafts([]);
    setNewPrice(niche === "patisserie" ? "24" : "120");
    setNewUnit(niche === "patisserie" ? "Boîte de 6" : "100 ml");
    flash(niche === "parfum" ? "Démo Parfums chargée" : "Démo Pâtisserie / Traiteur chargée");
  };

  const handleStartPublish = () => {
    setShowPublishModal(true);
  };

  const handleCsvFileUpload = async (file: File | undefined) => {
    if (!file) return;
    setError("");
    const text = await file.text();
    const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    if (lines.length < 2) {
      setError("Le fichier CSV doit contenir une ligne d'en-tête et au moins 1 produit.");
      return;
    }
    const sep = lines[0].includes(";") ? ";" : ",";
    const rows: ImportDraftRow[] = [];
    for (let i = 1; i < lines.length; i++) {
      const cols = lines[i].split(sep).map((c) => c.trim().replace(/^"|"$/g, ""));
      if (!cols[0]) continue;
      rows.push({
        id: `csv-${Date.now()}-${i}`,
        name: cols[0],
        brand_or_tag: cols[1] || (shop.niche === "parfum" ? "Maison" : "Artisanal"),
        family: cols[2] || (shop.niche === "parfum" ? "Ambré" : "Biscuits"),
        price: Number((cols[3] || "0").replace(",", ".")) || 0,
        unit_label: cols[4] || (shop.niche === "parfum" ? "100 ml" : "Boîte de 6"),
        stock: Number(cols[5]) || 5,
        short_description: cols[6] || "",
        source: "csv",
      });
    }
    setImportLabel(`Fichier CSV : ${file.name} (${rows.length} lignes détectées)`);
    setImportDrafts(rows);
    flash(`${rows.length} produits lus depuis le CSV — vérifiez puis validez`);
  };

  const loadSampleImport = (kind: "csv" | "ia_perfume_boxes" | "ia_pastry_pdf") => {
    if (kind === "csv") {
      setImportLabel("Import Google Sheet / CSV (exemple)");
      setImportDrafts(
        shop.niche === "parfum"
          ? [
              {
                id: `demo-csv-1-${Date.now()}`,
                name: "Althaïr",
                brand_or_tag: "Parfums de Marly",
                family: "Ambré",
                price: 245,
                unit_label: "125 ml",
                stock: 4,
                short_description: "Vanille Bourbon, fleur d'oranger, cannelle et praliné boisé.",
                source: "csv",
                notes_top: ["Cannelle", "Cardamome", "Fleur d'oranger", "Bergamote"],
                notes_heart: ["Vanille", "Élémi"],
                notes_base: ["Praliné", "Musc", "Ambroxan", "Bois de gaïac"],
              },
              {
                id: `demo-csv-2-${Date.now()}`,
                name: "Bois d'Argent",
                brand_or_tag: "Dior Privé",
                family: "Boisé",
                price: 265,
                unit_label: "125 ml",
                stock: 2,
                short_description: "Iris poudré, encens doux, myrrhe et miel ambré.",
                source: "csv",
                notes_top: ["Iris", "Cyprès"],
                notes_heart: ["Myrrhe", "Patchouli d'Indonésie"],
                notes_base: ["Miel", "Vanille", "Ambre", "Musc"],
              },
              {
                id: `demo-csv-3-${Date.now()}`,
                name: "Cedrat Boise",
                brand_or_tag: "Mancera",
                family: "Hespéridé",
                price: 115,
                unit_label: "120 ml",
                stock: 7,
                short_description: "Citron de Sicile, cassis, bois de cèdre et cuir léger.",
                source: "csv",
                notes_top: ["Citron", "Bergamote", "Cassis"],
                notes_heart: ["Notes fruitées", "Jasmin", "Patchouli d'Indonésie"],
                notes_base: ["Cèdre", "Cuir", "Bois de santal", "Vanille"],
              },
            ]
          : [
              {
                id: `demo-csv-p1-${Date.now()}`,
                name: "Tartelette Citron Meringuée",
                brand_or_tag: "Pâtisserie",
                family: "Entremets",
                price: 22,
                unit_label: "Boîte de 4",
                stock: 10,
                short_description: "Crème citron jaune de Menton et meringue italienne légèrement brûlée.",
                source: "csv",
              },
              {
                id: `demo-csv-p2-${Date.now()}`,
                name: "Paris-Brest Praliné Coulant",
                brand_or_tag: "Gâteau signature",
                family: "Entremets",
                price: 38,
                unit_label: "6 parts",
                stock: 3,
                short_description: "Pâte à choux craquelin, mousseline noisette et cœur praliné pur.",
                source: "csv",
              },
            ]
      );
      flash("Aperçu CSV chargé — vérifiez les colonnes puis cliquez Importer");
      return;
    }

    if (kind === "ia_perfume_boxes") {
      setImportLabel("Scan IA Photo de boîtes (Plan Pro — extraction auto + pyramides)");
      setImportDrafts([
        {
          id: `demo-ia-1-${Date.now()}`,
          name: "Angels' Share",
          brand_or_tag: "By Kilian",
          family: "Ambré",
          price: 215,
          unit_label: "50 ml",
          stock: 2,
          short_description: "Cognac vieilli en fût de chêne, cannelle, fève tonka et praliné chaud.",
          source: "ia_photo",
          notes_top: ["Cognac"],
          notes_heart: ["Cannelle", "Fève tonka", "Chêne"],
          notes_base: ["Praliné", "Vanille", "Bois de santal"],
        },
        {
          id: `demo-ia-2-${Date.now()}`,
          name: "Baccarat Rouge 540",
          brand_or_tag: "Maison Francis Kurkdjian",
          family: "Ambré",
          price: 250,
          unit_label: "70 ml",
          stock: 3,
          short_description: "Safran lumineux, jasmin, ambre gris minéral et résine de cèdre.",
          source: "ia_photo",
          notes_top: ["Safran", "Jasmin"],
          notes_heart: ["Ambre gris", "Ambre"],
          notes_base: ["Cèdre", "Résine de sapin"],
        },
      ]);
      flash("2 boîtes détectées par l'IA + pyramides reconstruites !");
      return;
    }

    setImportLabel("Scan IA Carte Traiteur PDF (Plan Pro)");
    setImportDrafts([
      {
        id: `demo-pdf-1-${Date.now()}`,
        name: "Plateau Verrines Salées (24 pièces)",
        brand_or_tag: "Cocktail",
        family: "Salé",
        price: 48,
        unit_label: "Plateau 24",
        stock: 15,
        short_description: "Avocat-crevette, velouté potimarron-noisette, burrata-tomate confite.",
        source: "ia_pdf",
      },
      {
        id: `demo-pdf-2-${Date.now()}`,
        name: "Choux Craquelin Vanille & Pistache",
        brand_or_tag: "Mignardises",
        family: "Biscuits",
        price: 26,
        unit_label: "Boîte de 12",
        stock: 8,
        short_description: "Garnis minute de crème diplomate vanille Bourbon et pistache torréfiée.",
        source: "ia_pdf",
      },
    ]);
    flash("Carte PDF analysée — vérifiez les produits extraits avant import !");
  };

  const commitImportDrafts = async () => {
    if (importDrafts.length === 0) return;
    const toAdd: ProductMerchant[] = importDrafts.map((row, idx) => ({
      id: `imp-${Date.now()}-${idx}`,
      name: row.name,
      brand_or_tag: row.brand_or_tag,
      family: row.family,
      short_description: row.short_description,
      price: row.price,
      unit_label: row.unit_label,
      price_per_100ml: null,
      stock: row.stock,
      available: true,
      image_url:
        shop.niche === "parfum"
          ? row.family.toLowerCase().includes("boise")
            ? "/uploads/studio/perfume_wood.jpg"
            : row.family.toLowerCase().includes("hesperid")
            ? "/uploads/studio/perfume_citrus.jpg"
            : "/uploads/studio/perfume_amber.jpg"
          : row.family.toLowerCase().includes("sal")
          ? "/uploads/studio/catering_savory.jpg"
          : "/uploads/studio/pastry_pistachio_raspberry.jpg",
      position: products.length + idx + 1,
      metadata_json:
        row.notes_top || row.notes_heart || row.notes_base
          ? {
              decant_price: Math.max(12, Math.round(row.price * 0.11)),
              notes: {
                top: row.notes_top || [],
                heart: row.notes_heart || [],
                base: row.notes_base || [],
              },
            }
          : {},
    }));

    if (isSandbox) {
      setProducts((prev) => [...prev, ...toAdd]);
      setImportDrafts([]);
      flash(`${toAdd.length} produits importés dans votre catalogue & vue client !`);
      return;
    }

    try {
      const created: ProductMerchant[] = [];
      for (const item of toAdd) {
        created.push(await api.createProduct(shop.slug, item));
      }
      setProducts((prev) => [...prev, ...created]);
      setImportDrafts([]);
      flash(`${created.length} produits importés dans Firestore !`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur lors de l'import");
    }
  };

  const handlePatchShop = async (patch: Partial<Shop>, msg = "Réglages mis à jour") => {
    setError("");
    if (isSandbox) {
      setShop((prev) => ({ ...prev, ...patch }));
      flash(msg);
      return;
    }
    try {
      const updated = await api.updateMyShop(shop.slug, patch);
      setShop(updated);
      flash(msg);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur de sauvegarde");
    }
  };

  const allKnownNotes = useMemo(() => {
    const set = new Set<string>([...KNOWN_PERFUME_NOTES, ...extraKnownNotes]);
    products.forEach((p) => {
      p.metadata_json?.notes?.top?.forEach((n) => set.add(n));
      p.metadata_json?.notes?.heart?.forEach((n) => set.add(n));
      p.metadata_json?.notes?.base?.forEach((n) => set.add(n));
    });
    return Array.from(set);
  }, [products, extraKnownNotes]);

  const toggleNoteInTier = (tier: "top" | "heart" | "base", note: string) => {
    setNewNotes((prev) => {
      const exists = prev[tier].includes(note);
      return {
        ...prev,
        [tier]: exists ? prev[tier].filter((x) => x !== note) : [...prev[tier], note],
      };
    });
  };

  const addCustomNote = () => {
    const clean = noteFilter.trim();
    if (!clean) return;
    if (!allKnownNotes.some((n) => n.toLowerCase() === clean.toLowerCase())) {
      setExtraKnownNotes((prev) => [...prev, clean]);
    }
    setNewNotes((prev) =>
      prev[activeNoteTier].includes(clean)
        ? prev
        : { ...prev, [activeNoteTier]: [...prev[activeNoteTier], clean] }
    );
    setNoteFilter("");
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    setError("");
    const hasNotes = newNotes.top.length > 0 || newNotes.heart.length > 0 || newNotes.base.length > 0;
    const parfumMeta =
      shop.niche === "parfum"
        ? {
            ...(Number(newDecantPrice) > 0 ? { decant_price: Number(newDecantPrice) } : {}),
            ...(hasNotes ? { notes: newNotes } : {}),
          }
        : {};
    const baseProd: Omit<ProductMerchant, "id"> = {
      name: newName.trim(),
      brand_or_tag: newBrand.trim() || (shop.niche === "parfum" ? "Maison" : "Artisanal"),
      family: newFamily.trim() || (shop.niche === "parfum" ? "Ambré" : "Biscuits"),
      price: Number(newPrice) || 0,
      unit_label: newUnit.trim() || "Unité",
      price_per_100ml: null,
      stock: Number(newStock) || 0,
      short_description: newDesc.trim(),
      available: true,
      image_url:
        shop.niche === "parfum"
          ? "/uploads/studio/perfume_amber.jpg"
          : "/uploads/studio/pastry_cookies.jpg",
      position: products.length + 1,
      metadata_json: parfumMeta,
    };

    if (isSandbox) {
      setProducts((prev) => [...prev, { ...baseProd, id: `local-${Date.now()}` }]);
      setNewName("");
      setNewBrand("");
      setNewDesc("");
      setNewNotes({ top: [], heart: [], base: [] });
      flash("Produit ajouté (visible en direct dans la vue client)");
      return;
    }

    try {
      const created = await api.createProduct(shop.slug, baseProd);
      setProducts((prev) => [...prev, created]);
      setNewName("");
      setNewBrand("");
      setNewDesc("");
      setNewNotes({ top: [], heart: [], base: [] });
      flash("Produit ajouté au catalogue");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur création produit");
    }
  };

  const handleUpdateProduct = async (id: string, patch: Partial<ProductMerchant>) => {
    if (isSandbox) {
      setProducts((prev) => prev.map((p) => (p.id === id ? { ...p, ...patch } : p)));
      return;
    }
    try {
      const updated = await api.updateProduct(shop.slug, id, patch);
      setProducts((prev) => prev.map((p) => (p.id === id ? updated : p)));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur mise à jour");
    }
  };

  const handleUploadImage = async (id: string, file: File | undefined) => {
    if (!file) return;
    setError("");
    try {
      if (isSandbox) {
        const dataUrl = await api.compressLocalImage(file);
        setProducts((prev) => prev.map((p) => (p.id === id ? { ...p, image_url: dataUrl } : p)));
        flash("Photo mise à jour dans l'aperçu");
        return;
      }
      const updated = await api.uploadProductImage(shop.slug, id, file);
      setProducts((prev) => prev.map((p) => (p.id === id ? updated : p)));
      flash("Photo mise à jour");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur upload photo");
    }
  };

  const handleDeleteProduct = async (id: string) => {
    if (isSandbox) {
      setProducts((prev) => prev.filter((p) => p.id !== id));
      flash("Produit supprimé");
      return;
    }
    try {
      await api.deleteProduct(shop.slug, id);
      setProducts((prev) => prev.filter((p) => p.id !== id));
      flash("Produit supprimé");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur suppression");
    }
  };

  const handlePreviewOrderCreated = (order: OrderRecord) => {
    setOrders((prev) => [order, ...prev]);
    flash(`Commande test #${order.id} ajoutée dans l'onglet Commandes !`);
  };

  const handleOrderStatus = async (order: OrderRecord, status: "pending" | "confirmed" | "cancelled") => {
    if (isSandbox) {
      setOrders((prev) => prev.map((o) => (o.id === order.id ? { ...o, status } : o)));
      if (shop.inventory_enabled && order.status !== status) {
        setProducts((prev) =>
          prev.map((prod) => {
            const matched = order.items_json.find((it) => it.product_id === prod.id);
            if (!matched) return prod;
            if (status === "confirmed" && order.status !== "confirmed") {
              return { ...prod, stock: Math.max(0, prod.stock - matched.qty) };
            }
            if (order.status === "confirmed" && status !== "confirmed") {
              return { ...prod, stock: prod.stock + matched.qty };
            }
            return prod;
          })
        );
      }
      flash(status === "confirmed" ? "Commande confirmée (stock déduit en direct !)" : "Statut mis à jour");
      return;
    }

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

  if (!authReady) {
    return <div style={{ padding: 48, textAlign: "center", color: "var(--muted)" }}>Chargement de Katalo...</div>;
  }

  const publicUrl = `${window.location.origin}/s/${shop.slug}`;

  return (
    <div className="dash-shell">
      <aside className="dash-sidebar">
        <div style={{ padding: "4px 10px 14px" }}>
          <Link to="/" style={{ fontFamily: "var(--font-serif)", fontSize: 22, fontWeight: 700, display: "block" }}>
            Katalo
          </Link>
          <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 2 }}>{shop.name}</div>
          <div
            style={{
              marginTop: 8,
              display: "inline-block",
              fontSize: 11,
              fontWeight: 700,
              padding: "3px 8px",
              borderRadius: 99,
              background: isSandbox ? "rgba(184,115,42,0.15)" : "rgba(21,128,61,0.14)",
              color: isSandbox ? "var(--accent)" : "var(--success)",
            }}
          >
            {isSandbox ? "Mode Essai Interactif" : `Essai gratuit · ${shop.trial_days_left ?? 14}j restants`}
          </div>
        </div>

        <button className={`dash-nav-btn ${tab === "apparence" ? "active" : ""}`} onClick={() => setTab("apparence")}>
          1. Apparence & Displays
        </button>
        <button className={`dash-nav-btn ${tab === "preview" ? "active" : ""}`} onClick={() => setTab("preview")}>
          2. Tester vue client
        </button>
        <button className={`dash-nav-btn ${tab === "catalogue" ? "active" : ""}`} onClick={() => setTab("catalogue")}>
          3. Catalogue ({products.length})
        </button>
        <button className={`dash-nav-btn ${tab === "imports" ? "active" : ""}`} onClick={() => setTab("imports")}>
          4. Imports & Stock (CSV / IA)
        </button>
        <button className={`dash-nav-btn ${tab === "commandes" ? "active" : ""}`} onClick={() => setTab("commandes")}>
          5. Commandes ({orders.length})
        </button>
        <button className={`dash-nav-btn ${tab === "parametres" ? "active" : ""}`} onClick={() => setTab("parametres")}>
          6. Livraison & Options
        </button>

        <div style={{ marginTop: "auto", paddingTop: 18, display: "flex", flexDirection: "column", gap: 8 }}>
          {isSandbox ? (
            <button className="btn btn-sm" onClick={handleStartPublish}>
              🔒 Publier (sortie v1)
            </button>
          ) : (
            <>
              <Link to={`/s/${shop.slug}`} target="_blank" className="btn btn-primary btn-sm">
                Ouvrir ma boutique ↗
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
            </>
          )}

          {user ? (
            <button
              className="btn btn-sm"
              onClick={async () => {
                await signOutMerchant();
                navigate("/");
              }}
            >
              Déconnexion
            </button>
          ) : (
            <Link to="/login" className="btn btn-sm">
              🔒 Compte vendeur (v1)
            </Link>
          )}
        </div>
      </aside>

      <main className="dash-main" style={{ maxWidth: 1220 }}>
        {/* Sandbox / Trial top banner */}
        {isSandbox && (
          <div className="dash-sandbox-bar">
            <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
              <span style={{ fontWeight: 700, fontSize: 13 }}>Bac à sable interactif :</span>
              <button
                className={`btn btn-sm ${shop.niche === "parfum" ? "btn-primary" : ""}`}
                onClick={() => switchSandboxNiche("parfum")}
              >
                Parfums (Atelier Sillage)
              </button>
              <button
                className={`btn btn-sm ${shop.niche === "patisserie" ? "btn-primary" : ""}`}
                onClick={() => switchSandboxNiche("patisserie")}
              >
                Pâtisserie (Maison Noisette)
              </button>
            </div>
            <button className="btn btn-sm" onClick={handleStartPublish}>
              🔒 Créer mon compte — Ouverture à la sortie v1
            </button>
          </div>
        )}

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20, flexWrap: "wrap", gap: 10 }}>
          <div>
            <h1 style={{ margin: 0, fontFamily: "var(--font-serif)", fontSize: 28 }}>
              {tab === "apparence" && "Apparence, Displays & Aperçu en direct"}
              {tab === "preview" && "Simulation complète côté client"}
              {tab === "catalogue" && "Mon Catalogue produits"}
              {tab === "imports" && "Imports (CSV / Google Sheet / Scan IA) & Gestion de stock"}
              {tab === "commandes" && "Commandes reçues & suivi stock"}
              {tab === "parametres" && "Livraison, Stock discret & Options métier"}
            </h1>
            <div style={{ fontSize: 13, color: "var(--muted)", marginTop: 4 }}>
              {isSandbox ? (
                <>Testez chaque display, modifiez les prix et passez une commande test dans l'aperçu avant de publier.</>
              ) : (
                <>
                  Lien public :{" "}
                  <Link to={`/s/${shop.slug}`} target="_blank" style={{ color: "var(--accent)", fontWeight: 600 }}>
                    /s/{shop.slug} ↗
                  </Link>
                </>
              )}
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

        {/* TAB 1: APPARENCE + LIVE STOREFRONT PREVIEW */}
        {tab === "apparence" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            <div className="card-box">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10, marginBottom: 12 }}>
                <h3 style={{ margin: 0, fontSize: 16 }}>1. Choisissez un style d'affichage (cliquez pour voir le rendu immédiat)</h3>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(195px, 1fr))", gap: 10 }}>
                {DISPLAY_STYLES.map((st) => {
                  const active = shop.display_style === st.id;
                  return (
                    <button
                      key={st.id}
                      onClick={() => handlePatchShop({ display_style: st.id as DisplayStyle }, `Display « ${st.label} » appliqué`)}
                      style={{
                        textAlign: "left",
                        padding: 12,
                        borderRadius: 11,
                        border: active ? "2px solid var(--accent)" : "1px solid var(--border)",
                        background: active ? "var(--accent-soft)" : "var(--surface)",
                        cursor: "pointer",
                      }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 6 }}>
                        <strong style={{ fontSize: 14 }}>{st.label}</strong>
                        {st.badge && <span style={{ fontSize: 10, color: "var(--muted)" }}>{st.badge}</span>}
                      </div>
                      <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 4, lineHeight: 1.35 }}>{st.desc}</div>
                    </button>
                  );
                })}
              </div>

              <div style={{ marginTop: 18, paddingTop: 16, borderTop: "1px solid var(--border)", display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                <span style={{ fontSize: 13, fontWeight: 600 }}>2. Colorimétrie :</span>
                {PALETTES.map((pal) => {
                  const active = shop.palette === pal.id && !shop.custom_accent;
                  return (
                    <button
                      key={pal.id}
                      className="btn btn-sm"
                      style={{
                        borderColor: active ? pal.swatch : undefined,
                        borderWidth: active ? 2 : 1,
                      }}
                      onClick={() => handlePatchShop({ palette: pal.id as PaletteKey, custom_accent: "" }, `Palette ${pal.label} appliquée`)}
                    >
                      <span style={{ width: 12, height: 12, borderRadius: "50%", background: pal.swatch, display: "inline-block" }} />
                      {pal.label}
                    </button>
                  );
                })}
                <label style={{ fontSize: 12, color: "var(--muted)", display: "inline-flex", alignItems: "center", gap: 6, marginLeft: 4 }}>
                  Libre :
                  <input
                    type="color"
                    value={shop.custom_accent || "#b8732a"}
                    onChange={(e) => handlePatchShop({ custom_accent: e.target.value }, "Couleur personnalisée appliquée")}
                  />
                </label>
              </div>
            </div>

            {/* Live interactive storefront preview directly below */}
            <div className="card-box" style={{ padding: 14 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12, flexWrap: "wrap", gap: 10 }}>
                <div>
                  <strong style={{ fontSize: 14 }}>Aperçu interactif en direct (côté client)</strong>
                  <span style={{ fontSize: 12, color: "var(--muted)", marginLeft: 10 }}>
                    Cliquez sur un produit, testez la recherche, le mode Clair/Sombre et le panier WhatsApp
                  </span>
                </div>
                <div style={{ display: "flex", gap: 6 }}>
                  <button
                    className={`btn btn-sm ${previewDevice === "desktop" ? "btn-primary" : ""}`}
                    onClick={() => setPreviewDevice("desktop")}
                  >
                    Desktop
                  </button>
                  <button
                    className={`btn btn-sm ${previewDevice === "mobile" ? "btn-primary" : ""}`}
                    onClick={() => setPreviewDevice("mobile")}
                  >
                    Mobile (390px)
                  </button>
                </div>
              </div>

              <div
                style={{
                  maxWidth: previewDevice === "mobile" ? 390 : "100%",
                  margin: "0 auto",
                  border: "1px solid var(--border)",
                  borderRadius: 14,
                  overflow: "hidden",
                  boxShadow: previewDevice === "mobile" ? "0 18px 40px rgba(0,0,0,0.12)" : "none",
                }}
              >
                <StorefrontView
                  shop={shop}
                  products={publicProducts}
                  embedded
                  onOrderCreated={handlePreviewOrderCreated}
                />
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: FULL CLIENT SIMULATION */}
        {tab === "preview" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                {DISPLAY_STYLES.map((st) => (
                  <button
                    key={st.id}
                    className={`btn btn-sm ${shop.display_style === st.id ? "btn-primary" : ""}`}
                    onClick={() => handlePatchShop({ display_style: st.id as DisplayStyle }, `Display « ${st.label} »`)}
                  >
                    {st.label}
                  </button>
                ))}
              </div>
              <div style={{ display: "flex", gap: 6 }}>
                <button className={`btn btn-sm ${previewDevice === "desktop" ? "btn-primary" : ""}`} onClick={() => setPreviewDevice("desktop")}>
                  Desktop
                </button>
                <button className={`btn btn-sm ${previewDevice === "mobile" ? "btn-primary" : ""}`} onClick={() => setPreviewDevice("mobile")}>
                  Mobile (390px)
                </button>
              </div>
            </div>

            <div
              style={{
                maxWidth: previewDevice === "mobile" ? 390 : "100%",
                margin: "0 auto",
                width: "100%",
                border: "1px solid var(--border)",
                borderRadius: 14,
                overflow: "hidden",
              }}
            >
              <StorefrontView
                shop={shop}
                products={publicProducts}
                embedded
                onOrderCreated={handlePreviewOrderCreated}
              />
            </div>
          </div>
        )}

        {/* TAB 3: CATALOGUE */}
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
                {shop.niche === "parfum" && (
                  <input className="input" type="number" step="1" min="0" placeholder="Décant 10 ml (€, opt.)" value={newDecantPrice} onChange={(e) => setNewDecantPrice(e.target.value)} />
                )}
                {shop.inventory_enabled && (
                  <input className="input" type="number" min="0" placeholder="Stock" value={newStock} onChange={(e) => setNewStock(e.target.value)} />
                )}
              </div>
              <div style={{ display: "flex", gap: 10, marginTop: 10, flexWrap: "wrap" }}>
                <input className="input" style={{ flex: 1, minWidth: 220 }} placeholder="Histoire / description courte du produit" value={newDesc} onChange={(e) => setNewDesc(e.target.value)} />
                <button className="btn btn-primary" type="submit">+ Ajouter</button>
              </div>

              {shop.niche === "parfum" && (
                <div style={{ marginTop: 14, paddingTop: 14, borderTop: "1px solid var(--border)" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 10 }}>
                    <div style={{ fontSize: 13, fontWeight: 600 }}>
                      Pyramide olfactive (Standard : choix parmi les {allKnownNotes.length} notes connues ou ajout libre)
                    </div>
                    <span
                      style={{
                        fontSize: 11,
                        fontWeight: 600,
                        padding: "3px 9px",
                        borderRadius: 99,
                        background: "var(--accent-soft)",
                        color: "var(--accent)",
                      }}
                    >
                      Plan Pro : auto-reconstruction IA via FastAPI
                    </span>
                  </div>

                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 10 }}>
                    {(["top", "heart", "base"] as const).map((tier) => (
                      <button
                        type="button"
                        key={tier}
                        className={`btn btn-sm ${activeNoteTier === tier ? "btn-primary" : ""}`}
                        onClick={() => setActiveNoteTier(tier)}
                      >
                        {tier === "top" ? `Tête (${newNotes.top.length})` : tier === "heart" ? `Cœur (${newNotes.heart.length})` : `Fond (${newNotes.base.length})`}
                      </button>
                    ))}
                  </div>

                  {/* Selected summary */}
                  {(newNotes.top.length > 0 || newNotes.heart.length > 0 || newNotes.base.length > 0) && (
                    <div style={{ fontSize: 12, color: "var(--muted)", marginBottom: 10, display: "flex", flexDirection: "column", gap: 4 }}>
                      {newNotes.top.length > 0 && <div><strong>Tête :</strong> {newNotes.top.map((n) => `${getNoteIcon(n)} ${n}`).join(" · ")}</div>}
                      {newNotes.heart.length > 0 && <div><strong>Cœur :</strong> {newNotes.heart.map((n) => `${getNoteIcon(n)} ${n}`).join(" · ")}</div>}
                      {newNotes.base.length > 0 && <div><strong>Fond :</strong> {newNotes.base.map((n) => `${getNoteIcon(n)} ${n}`).join(" · ")}</div>}
                    </div>
                  )}

                  {/* Search or add custom note */}
                  <div style={{ display: "flex", gap: 8, marginBottom: 8 }}>
                    <input
                      className="input"
                      style={{ padding: "7px 10px", fontSize: 13 }}
                      placeholder={`Filtrer ou ajouter une nouvelle note en ${activeNoteTier === "top" ? "Tête" : activeNoteTier === "heart" ? "Cœur" : "Fond"} (ex: Café, Lavande)...`}
                      value={noteFilter}
                      onChange={(e) => setNoteFilter(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          addCustomNote();
                        }
                      }}
                    />
                    {noteFilter.trim() && (
                      <button type="button" className="btn btn-sm" onClick={addCustomNote}>
                        + Créer « {noteFilter.trim()} »
                      </button>
                    )}
                  </div>

                  <div style={{ display: "flex", flexWrap: "wrap", gap: 6, maxHeight: 112, overflowY: "auto" }}>
                    {allKnownNotes
                      .filter((n) => !noteFilter.trim() || n.toLowerCase().includes(noteFilter.trim().toLowerCase()))
                      .slice(0, 28)
                      .map((note) => {
                        const selected = newNotes[activeNoteTier].includes(note);
                        return (
                          <button
                            type="button"
                            key={note}
                            onClick={() => toggleNoteInTier(activeNoteTier, note)}
                            style={{
                              padding: "4px 9px",
                              borderRadius: 99,
                              fontSize: 12,
                              cursor: "pointer",
                              border: selected ? "1px solid var(--accent)" : "1px solid var(--border)",
                              background: selected ? "var(--accent-soft)" : "var(--surface-alt)",
                              color: selected ? "var(--accent)" : "var(--text)",
                              fontWeight: selected ? 600 : 400,
                            }}
                          >
                            {shop.show_note_icons !== false ? `${getNoteIcon(note)} ` : ""}
                            {note}
                          </button>
                        );
                      })}
                  </div>
                </div>
              )}
            </form>

            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {products.map((p) => (
                <div
                  key={p.id}
                  className="card-box"
                  style={{ display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap", padding: 14 }}
                >
                  <label style={{ cursor: "pointer" }} title="Cliquer pour changer la photo">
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

        {/* TAB 4: IMPORTS & GESTION DE STOCK */}
        {tab === "imports" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            {/* 2 Import Methods Cards */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: 16 }}>
              <div className="card-box" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                <div style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", color: "var(--accent)" }}>
                  Standard · Inclus
                </div>
                <h3 style={{ margin: 0, fontFamily: "var(--font-serif)", fontSize: 22 }}>
                  Import CSV / Google Sheet
                </h3>
                <p style={{ margin: 0, fontSize: 13, color: "var(--muted)", lineHeight: 1.55 }}>
                  Importez tout votre inventaire depuis Excel ou Google Sheets. Colonnes attendues :{" "}
                  <code>Nom;Marque;Famille;Prix;Format;Stock;Description</code>.
                </p>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: "auto", paddingTop: 6 }}>
                  <label className="btn btn-primary btn-sm" style={{ cursor: "pointer" }}>
                    Importer un fichier .csv
                    <input
                      type="file"
                      accept=".csv,text/csv"
                      style={{ display: "none" }}
                      onChange={(e) => handleCsvFileUpload(e.target.files?.[0])}
                    />
                  </label>
                  <button className="btn btn-sm" onClick={() => loadSampleImport("csv")}>
                    Tester un CSV exemple
                  </button>
                </div>
              </div>

              <div className="card-box" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                <div style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", color: "var(--accent)" }}>
                  Plan Pro · Vision IA (FastAPI)
                </div>
                <h3 style={{ margin: 0, fontFamily: "var(--font-serif)", fontSize: 22 }}>
                  Scan Photo de boîtes ou PDF
                </h3>
                <p style={{ margin: 0, fontSize: 13, color: "var(--muted)", lineHeight: 1.55 }}>
                  Photographiez vos flacons/boîtes ou déposez un PDF fournisseur : l'IA détecte chaque référence, reconstruit la pyramide olfactive + l'histoire et prépare le tableau de validation.
                </p>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: "auto", paddingTop: 6 }}>
                  <button className="btn btn-primary btn-sm" onClick={() => loadSampleImport("ia_perfume_boxes")}>
                    Simuler scan boîtes Parfums
                  </button>
                  <button className="btn btn-sm" onClick={() => loadSampleImport("ia_pastry_pdf")}>
                    Simuler scan carte PDF Pâtisserie
                  </button>
                </div>
              </div>
            </div>

            {/* Editable Pre-Import Verification Table (Desktop table + Mobile labeled cards) */}
            {importDrafts.length > 0 && (() => {
              const isPerfumeImport =
                importDrafts.some((r) => r.source === "ia_photo") ||
                (shop.niche === "parfum" && !importDrafts.some((r) => r.source === "ia_pdf"));
              const colLabels = isPerfumeImport
                ? {
                    name: "Parfum",
                    brand: "Maison / Marque",
                    family: "Famille",
                    price: "Prix (€)",
                    unit: "Contenance",
                    stock: "Stock / Qté",
                  }
                : {
                    name: "Produit",
                    brand: "Type",
                    family: "Catégorie",
                    price: "Prix (€)",
                    unit: "Format / Lot",
                    stock: "Stock / Qté",
                  };

              return (
                <div className="card-box" style={{ borderColor: "var(--accent)", borderWidth: 2 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10, marginBottom: 14 }}>
                    <div>
                      <div style={{ fontSize: 12, fontWeight: 700, color: "var(--accent)" }}>Validation avant import</div>
                      <strong style={{ fontSize: 15 }}>{importLabel}</strong>
                    </div>
                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                      <button className="btn btn-sm" onClick={() => setImportDrafts([])}>Annuler</button>
                      <button className="btn btn-primary btn-sm" onClick={commitImportDrafts}>
                        Importer {importDrafts.length} produit{importDrafts.length > 1 ? "s" : ""} dans le catalogue →
                      </button>
                    </div>
                  </div>

                  {/* Desktop column headers */}
                  <div className="import-head">
                    <span>{colLabels.name}</span>
                    <span>{colLabels.brand}</span>
                    <span>{colLabels.family}</span>
                    <span>{colLabels.price}</span>
                    <span>{colLabels.unit}</span>
                    <span>{colLabels.stock}</span>
                    <span />
                  </div>

                  <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                    {importDrafts.map((row) => (
                      <div key={row.id} className="import-row-card">
                        <div className="import-row">
                          <label className="import-field import-field-wide">
                            <span className="import-label">{colLabels.name}</span>
                            <input
                              className="input"
                              style={{ padding: "7px 9px", fontSize: 13 }}
                              value={row.name}
                              onChange={(e) =>
                                setImportDrafts((prev) => prev.map((r) => (r.id === row.id ? { ...r, name: e.target.value } : r)))
                              }
                            />
                          </label>

                          <label className="import-field">
                            <span className="import-label">{colLabels.brand}</span>
                            <input
                              className="input"
                              style={{ padding: "7px 9px", fontSize: 13 }}
                              value={row.brand_or_tag}
                              onChange={(e) =>
                                setImportDrafts((prev) => prev.map((r) => (r.id === row.id ? { ...r, brand_or_tag: e.target.value } : r)))
                              }
                            />
                          </label>

                          <label className="import-field">
                            <span className="import-label">{colLabels.family}</span>
                            <input
                              className="input"
                              style={{ padding: "7px 9px", fontSize: 13 }}
                              value={row.family}
                              onChange={(e) =>
                                setImportDrafts((prev) => prev.map((r) => (r.id === row.id ? { ...r, family: e.target.value } : r)))
                              }
                            />
                          </label>

                          <label className="import-field">
                            <span className="import-label">{colLabels.price}</span>
                            <input
                              className="input"
                              type="number"
                              step="0.5"
                              min="0"
                              style={{ padding: "7px 9px", fontSize: 13 }}
                              value={row.price}
                              onChange={(e) =>
                                setImportDrafts((prev) => prev.map((r) => (r.id === row.id ? { ...r, price: Number(e.target.value) } : r)))
                              }
                            />
                          </label>

                          <label className="import-field">
                            <span className="import-label">{colLabels.unit}</span>
                            <input
                              className="input"
                              style={{ padding: "7px 9px", fontSize: 13 }}
                              value={row.unit_label}
                              onChange={(e) =>
                                setImportDrafts((prev) => prev.map((r) => (r.id === row.id ? { ...r, unit_label: e.target.value } : r)))
                              }
                            />
                          </label>

                          <label className="import-field">
                            <span className="import-label">{colLabels.stock}</span>
                            <input
                              className="input"
                              type="number"
                              min="0"
                              style={{ padding: "7px 9px", fontSize: 13 }}
                              value={row.stock}
                              onChange={(e) =>
                                setImportDrafts((prev) => prev.map((r) => (r.id === row.id ? { ...r, stock: Math.max(0, Number(e.target.value)) } : r)))
                              }
                            />
                          </label>

                          <button
                            className="btn btn-sm btn-danger import-remove-btn"
                            onClick={() => setImportDrafts((prev) => prev.filter((r) => r.id !== row.id))}
                            aria-label="Retirer cette ligne"
                            title="Retirer"
                          >
                            ✕
                          </button>
                        </div>

                        {(row.notes_top?.length || row.notes_heart?.length || row.notes_base?.length) ? (
                          <div style={{ fontSize: 12, color: "var(--muted)", paddingTop: 2 }}>
                            <strong>Pyramide détectée :</strong>{" "}
                            {[...(row.notes_top || []), ...(row.notes_heart || []), ...(row.notes_base || [])]
                              .map((n) => `${shop.show_note_icons !== false ? `${getNoteIcon(n)} ` : ""}${n}`)
                              .join(" · ")}
                          </div>
                        ) : null}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })()}

            {/* Live Discreet Inventory Control & Presentation */}
            <div className="card-box">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10, marginBottom: 14 }}>
                <div>
                  <h3 style={{ margin: 0, fontFamily: "var(--font-serif)", fontSize: 22 }}>
                    Gestion de stock discrète en direct
                  </h3>
                  <div style={{ fontSize: 13, color: "var(--muted)", marginTop: 3 }}>
                    Seuil actuel : <strong>≤ {shop.low_stock_threshold}</strong> ·{" "}
                    {shop.inventory_enabled ? "Activé (visible uniquement sous le seuil)" : "Désactivé (mode fait-minute sur commande)"}
                  </div>
                </div>
                <label style={{ display: "inline-flex", alignItems: "center", gap: 8, fontSize: 13, fontWeight: 600, cursor: "pointer" }}>
                  <input
                    type="checkbox"
                    checked={shop.inventory_enabled}
                    onChange={(e) => handlePatchShop({ inventory_enabled: e.target.checked })}
                  />
                  Activer la gestion de stock
                </label>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 10, marginBottom: 16 }}>
                <div style={{ padding: 12, borderRadius: 10, background: "var(--surface-alt)", fontSize: 12 }}>
                  <strong style={{ color: "var(--success)" }}>Stock &gt; {shop.low_stock_threshold}</strong>
                  <div style={{ color: "var(--muted)", marginTop: 2 }}>Côté client : aucune quantité affichée (discret).</div>
                </div>
                <div style={{ padding: 12, borderRadius: 10, background: "var(--surface-alt)", fontSize: 12 }}>
                  <strong style={{ color: "var(--accent)" }}>Stock entre 1 et {shop.low_stock_threshold}</strong>
                  <div style={{ color: "var(--muted)", marginTop: 2 }}>Côté client : badge « Plus que X » (urgence).</div>
                </div>
                <div style={{ padding: 12, borderRadius: 10, background: "var(--surface-alt)", fontSize: 12 }}>
                  <strong style={{ color: "var(--danger)" }}>Stock = 0</strong>
                  <div style={{ color: "var(--muted)", marginTop: 2 }}>Côté client : carte grisée « Épuisé », ajout bloqué.</div>
                </div>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {products.map((p) => {
                  const statusLabel = !shop.inventory_enabled
                    ? "Fait sur commande (stock masqué)"
                    : p.stock <= 0
                    ? "Client voit : Épuisé"
                    : p.stock <= shop.low_stock_threshold
                    ? `Client voit : « Plus que ${p.stock} »`
                    : "Client voit : Disponible (quantité masquée)";
                  const statusColor = !shop.inventory_enabled
                    ? "var(--muted)"
                    : p.stock <= 0
                    ? "var(--danger)"
                    : p.stock <= shop.low_stock_threshold
                    ? "var(--accent)"
                    : "var(--success)";
                  return (
                    <div
                      key={p.id}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: 12,
                        flexWrap: "wrap",
                        padding: "10px 12px",
                        borderRadius: 10,
                        background: "var(--surface-alt)",
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 600, fontSize: 14 }}>{p.name}</div>
                        <div style={{ fontSize: 12, color: statusColor, fontWeight: 600 }}>{statusLabel}</div>
                      </div>
                      <div style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                        <button
                          className="btn btn-sm"
                          onClick={() => handleUpdateProduct(p.id, { stock: Math.max(0, p.stock - 1) })}
                        >
                          −1
                        </button>
                        <span style={{ minWidth: 32, textAlign: "center", fontWeight: 700 }}>{p.stock}</span>
                        <button
                          className="btn btn-sm"
                          onClick={() => handleUpdateProduct(p.id, { stock: p.stock + 1 })}
                        >
                          +1
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* TAB 5: COMMANDES */}
        {tab === "commandes" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {orders.length === 0 ? (
              <div className="card-box" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
                <div style={{ color: "var(--muted)", fontSize: 14 }}>
                  Aucune commande encore. Passez une commande test dans l'onglet <strong>Tester vue client</strong> pour voir le récapitulatif et la déduction automatique du stock !
                </div>
                <button className="btn btn-primary btn-sm" onClick={() => setTab("preview")}>
                  Tester une commande client →
                </button>
              </div>
            ) : (
              orders.map((o) => (
                <div key={o.id} className="card-box" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
                    <div>
                      <strong>Commande #{o.id.slice(0, 8).toUpperCase()}</strong> — {o.customer_name || "Client sans nom"}
                      {o.customer_postal_code && <span style={{ color: "var(--muted)", fontSize: 13 }}> · CP {o.customer_postal_code}</span>}
                      {o.customer_contact && <span style={{ color: "var(--muted)", fontSize: 13 }}> ({o.customer_contact})</span>}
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
                    {o.delivery_label && (
                      <div style={{ marginTop: 4 }}>
                        <strong>Livraison :</strong> {o.delivery_label}
                      </div>
                    )}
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

        {/* TAB 5: PARAMETRES & LIVRAISON */}
        {tab === "parametres" && (
          <div className="card-box" style={{ display: "flex", flexDirection: "column", gap: 16, maxWidth: 680 }}>
            <label>
              <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 4 }}>Nom de la boutique</div>
              <input className="input" defaultValue={shop.name} key={`name-${shop.id}`} onBlur={(e) => handlePatchShop({ name: e.target.value })} />
            </label>

            <label>
              <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 4 }}>Description / Bio</div>
              <textarea className="textarea" rows={2} defaultValue={shop.bio} key={`bio-${shop.id}`} onBlur={(e) => handlePatchShop({ bio: e.target.value })} />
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
                <input className="input" defaultValue={shop.contact_handle} key={`handle-${shop.id}`} onBlur={(e) => handlePatchShop({ contact_handle: e.target.value })} />
              </label>
            </div>

            {/* Delivery config */}
            <div style={{ paddingTop: 12, borderTop: "1px solid var(--border)", display: "flex", flexDirection: "column", gap: 10 }}>
              <h3 style={{ margin: 0, fontSize: 15 }}>Modes de livraison & frais</h3>
              <label>
                <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Zone remise en main propre (gratuit)</div>
                <input
                  className="input"
                  defaultValue={shop.hand_delivery_zone || "Île-de-France (IDF)"}
                  key={`zone-${shop.id}`}
                  onBlur={(e) => handlePatchShop({ hand_delivery_zone: e.target.value })}
                />
              </label>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10 }}>
                <label>
                  <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Mondial Relay (€)</div>
                  <input
                    className="input"
                    type="number"
                    step="0.01"
                    min="0"
                    defaultValue={shop.mondial_relay_fee ?? 3.99}
                    key={`mr-${shop.id}`}
                    onBlur={(e) => handlePatchShop({ mondial_relay_fee: Number(e.target.value) })}
                  />
                </label>
                <label>
                  <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Colissimo (€)</div>
                  <input
                    className="input"
                    type="number"
                    step="0.01"
                    min="0"
                    defaultValue={shop.colissimo_fee ?? 6.9}
                    key={`col-${shop.id}`}
                    onBlur={(e) => handlePatchShop({ colissimo_fee: Number(e.target.value) })}
                  />
                </label>
                <label>
                  <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Livraison offerte dès (€)</div>
                  <input
                    className="input"
                    type="number"
                    min="0"
                    defaultValue={shop.free_shipping_at}
                    key={`free-${shop.id}`}
                    onBlur={(e) => handlePatchShop({ free_shipping_at: Number(e.target.value) })}
                  />
                </label>
              </div>
            </div>

            {/* Options métier & Stock discret */}
            <div style={{ paddingTop: 12, borderTop: "1px solid var(--border)", display: "flex", flexDirection: "column", gap: 12 }}>
              <h3 style={{ margin: 0, fontSize: 15 }}>
                Options métier ({shop.niche === "parfum" ? "Parfumerie" : "Pâtisserie / Traiteur"}) & Stock
              </h3>

              <label style={{ display: "flex", alignItems: "flex-start", gap: 10, cursor: "pointer" }}>
                <input
                  type="checkbox"
                  checked={shop.inventory_enabled}
                  onChange={(e) => handlePatchShop({ inventory_enabled: e.target.checked })}
                  style={{ marginTop: 3 }}
                />
                <span>
                  <strong>Gestion de stock discrète</strong>
                  <div style={{ fontSize: 12, color: "var(--muted)" }}>
                    {shop.niche === "patisserie"
                      ? "Facultative pour le fait-minute sur commande. Invisible au client tant que le stock dépasse votre seuil."
                      : "Invisible au client tant que le stock dépasse votre seuil, puis affiche « Plus que X restants »."}
                  </div>
                </span>
              </label>

              {shop.inventory_enabled && (
                <label style={{ maxWidth: 280, marginLeft: 24 }}>
                  <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Seuil d'alerte « Plus que X restants »</div>
                  <input
                    className="input"
                    type="number"
                    min="1"
                    max="50"
                    defaultValue={shop.low_stock_threshold}
                    key={`thr-${shop.id}`}
                    onBlur={(e) => handlePatchShop({ low_stock_threshold: Math.max(1, Number(e.target.value)) })}
                  />
                </label>
              )}

              {shop.niche === "parfum" && (
                <label style={{ display: "flex", alignItems: "flex-start", gap: 10, cursor: "pointer" }}>
                  <input
                    type="checkbox"
                    checked={shop.show_note_icons !== false}
                    onChange={(e) => handlePatchShop({ show_note_icons: e.target.checked }, e.target.checked ? "Icônes de pyramide activées" : "Icônes de pyramide désactivées")}
                    style={{ marginTop: 3 }}
                  />
                  <span>
                    <strong>Icônes à côté des notes dans la pyramide olfactive</strong> (activé par défaut)
                    <div style={{ fontSize: 12, color: "var(--muted)" }}>
                      Affiche un pictogramme (🍋, 🪻, 🍯, 🪵…) devant chaque note de tête, cœur et fond. Désactivez pour un rendu 100 % texte.
                    </div>
                  </span>
                </label>
              )}

              {shop.niche === "patisserie" && (
                <>
                  <label style={{ display: "flex", alignItems: "flex-start", gap: 10, cursor: "pointer" }}>
                    <input
                      type="checkbox"
                      checked={shop.show_nutrition}
                      onChange={(e) => handlePatchShop({ show_nutrition: e.target.checked }, e.target.checked ? "Valeurs nutritionnelles affichées" : "Valeurs nutritionnelles masquées")}
                      style={{ marginTop: 3 }}
                    />
                    <span>
                      <strong>Afficher les valeurs nutritionnelles (kcal, sucres, protéines)</strong> — désactivé par défaut
                      <div style={{ fontSize: 12, color: "var(--muted)" }}>
                        Active un encart nutritionnel propre dans la fiche produit de chaque pâtisserie / box.
                      </div>
                    </span>
                  </label>

                  <label style={{ display: "flex", alignItems: "flex-start", gap: 10, cursor: "pointer" }}>
                    <input
                      type="checkbox"
                      checked={shop.show_allergens !== false}
                      onChange={(e) => handlePatchShop({ show_allergens: e.target.checked })}
                      style={{ marginTop: 3 }}
                    />
                    <span>
                      <strong>Afficher la mention des allergènes</strong> (activé par défaut)
                      <div style={{ fontSize: 12, color: "var(--muted)" }}>
                        Indique gluten, œufs, lait, fruits à coque… sur les fiches produits.
                      </div>
                    </span>
                  </label>
                </>
              )}
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, paddingTop: 12, borderTop: "1px solid var(--border)" }}>
              <label>
                <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Code promo</div>
                <input className="input" defaultValue={shop.promo_code} key={`pc-${shop.id}`} onBlur={(e) => handlePatchShop({ promo_code: e.target.value })} />
              </label>
              <label>
                <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Remise (%)</div>
                <input className="input" type="number" min="0" max="90" defaultValue={shop.promo_pct} key={`pp-${shop.id}`} onBlur={(e) => handlePatchShop({ promo_pct: Number(e.target.value) })} />
              </label>
            </div>
          </div>
        )}
      </main>

      {/* Locked until v1 Modal */}
      {showPublishModal && (
        <div className="sf-modal-backdrop" onClick={() => setShowPublishModal(false)}>
          <div className="sf-modal" style={{ maxWidth: 460 }} onClick={(e) => e.stopPropagation()}>
            <div style={{ fontSize: 12, fontWeight: 700, textTransform: "uppercase", color: "var(--accent)" }}>
              🔒 Avant-première Katalo
            </div>
            <h2 style={{ fontFamily: "var(--font-serif)", fontSize: 26, margin: "6px 0 10px" }}>
              Création de compte ouverte à la sortie de la v1
            </h2>
            <p style={{ margin: "0 0 16px", fontSize: 14, color: "var(--muted)", lineHeight: 1.6 }}>
              L'ouverture des comptes vendeurs et la publication de boutiques publiques sont temporairement verrouillées en attendant le lancement officiel de la <strong>v1</strong>.
            </p>
            <div
              style={{
                padding: 12,
                borderRadius: 10,
                background: "var(--surface-alt)",
                fontSize: 13,
                color: "var(--muted)",
                marginBottom: 18,
              }}
            >
              Vous pouvez continuer à tout tester librement ici : les 7 displays, les 6 palettes, les imports CSV / Scan IA, la gestion de stock discret et la commande WhatsApp côté client.
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              <button type="button" className="btn btn-primary" style={{ flex: 1 }} onClick={() => setShowPublishModal(false)}>
                Continuer le test dans le bac à sable
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
