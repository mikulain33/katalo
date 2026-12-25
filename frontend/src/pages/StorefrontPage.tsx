import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../api";
import { StorefrontView } from "../components/StorefrontView";
import type { PublicShopPayload } from "../types";

export function StorefrontPage() {
  const { slug = "atelier-sillage" } = useParams();
  const [data, setData] = useState<PublicShopPayload | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    setError("");
    setData(null);
    api
      .getPublicShop(slug)
      .then(setData)
      .catch((e) => setError(e instanceof Error ? e.message : "Boutique introuvable"));
  }, [slug]);

  if (error) {
    return (
      <div style={{ padding: 64, textAlign: "center" }}>
        <h2 style={{ fontFamily: "var(--font-serif)" }}>{error}</h2>
        <p style={{ color: "var(--muted)", marginBottom: 20 }}>
          Vérifiez le lien ou découvrez nos vitrines de démonstration.
        </p>
        <div style={{ display: "flex", gap: 10, justifyContent: "center", flexWrap: "wrap" }}>
          <Link to="/" className="btn">Accueil Katalo</Link>
          <Link to="/s/atelier-sillage" className="btn btn-primary">Démo Parfums</Link>
          <Link to="/s/maison-noisette" className="btn">Démo Pâtisserie</Link>
        </div>
      </div>
    );
  }

  if (!data) {
    return <div style={{ padding: 64, textAlign: "center", color: "var(--muted)" }}>Chargement du catalogue...</div>;
  }

  return <StorefrontView shop={data.shop} products={data.products} />;
}
