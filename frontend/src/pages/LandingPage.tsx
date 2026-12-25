import { Link } from "react-router-dom";

export function LandingPage() {
  return (
    <div style={{ maxWidth: 980, margin: "0 auto", padding: "36px 20px 80px" }}>
      <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 64 }}>
        <span style={{ fontFamily: "var(--font-serif)", fontSize: 26, fontWeight: 700 }}>Katalo</span>
        <div style={{ display: "flex", gap: 10 }}>
          <Link to="/login" className="btn">Connexion</Link>
          <Link to="/register" className="btn btn-primary">Créer ma boutique</Link>
        </div>
      </header>

      <section style={{ maxWidth: 680, marginBottom: 56 }}>
        <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", color: "var(--accent)", marginBottom: 12 }}>
          Catalogue vers WhatsApp & Instagram DM
        </div>
        <h1 style={{ fontFamily: "var(--font-serif)", fontSize: 44, lineHeight: 1.12, margin: "0 0 18px" }}>
          Arrêtez de répondre 50 fois par jour « t'as quoi en stock ? »
        </h1>
        <p style={{ fontSize: 17, lineHeight: 1.6, color: "var(--muted)", margin: "0 0 28px" }}>
          Publiez un lien catalogue propre avec vos produits, vos prix et votre stock discret.
          Vos clients composent leur panier et vous envoient directement un message WhatsApp pré-rempli — sans paiement en ligne obligatoire.
        </p>
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
          <Link to="/register" className="btn btn-primary">Lancer ma boutique gratuitement</Link>
          <Link to="/login" className="btn">Tester le dashboard démo</Link>
        </div>
      </section>

      <section style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(290px, 1fr))", gap: 20 }}>
        <div className="card-box">
          <div style={{ fontSize: 12, fontWeight: 600, color: "var(--accent)", textTransform: "uppercase" }}>Démo Niche 1 · Parfums</div>
          <h3 style={{ fontFamily: "var(--font-serif)", fontSize: 24, margin: "8px 0 8px" }}>Atelier Sillage</h3>
          <p style={{ color: "var(--muted)", fontSize: 14, lineHeight: 1.5, margin: "0 0 18px" }}>
            Parfums de niche & décants 10 ml, accords olfactifs, stock discret (« Plus que 2 ») et panier WhatsApp.
          </p>
          <Link to="/s/atelier-sillage" className="btn btn-primary">Ouvrir la vitrine Parfums →</Link>
        </div>

        <div className="card-box">
          <div style={{ fontSize: 12, fontWeight: 600, color: "var(--accent)", textTransform: "uppercase" }}>Démo Niche 2 · Pâtisserie / Traiteur</div>
          <h3 style={{ fontFamily: "var(--font-serif)", fontSize: 24, margin: "8px 0 8px" }}>Maison Noisette</h3>
          <p style={{ color: "var(--muted)", fontSize: 14, lineHeight: 1.5, margin: "0 0 18px" }}>
            Lots dégressifs (boîtes de 5/10/20, plateaux cocktails), affichage éditorial et commande sur mesure.
          </p>
          <Link to="/s/maison-noisette" className="btn btn-primary">Ouvrir la vitrine Pâtisserie →</Link>
        </div>
      </section>
    </div>
  );
}
