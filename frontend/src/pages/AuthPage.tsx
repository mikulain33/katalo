import { Link } from "react-router-dom";

interface Props {
  mode: "login" | "register";
}

export function AuthPage({ mode }: Props) {
  return (
    <div style={{ maxWidth: 490, margin: "64px auto", padding: "0 20px" }}>
      <Link to="/" style={{ fontFamily: "var(--font-serif)", fontSize: 24, fontWeight: 700, display: "inline-block", marginBottom: 24 }}>
        ← Katalo
      </Link>

      <div className="card-box">
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 6,
            fontSize: 12,
            fontWeight: 700,
            textTransform: "uppercase",
            letterSpacing: "0.05em",
            color: "var(--accent)",
            background: "var(--accent-soft)",
            padding: "5px 11px",
            borderRadius: 99,
            marginBottom: 14,
          }}
        >
          🔒 Accès anticipé · Avant-première
        </div>

        <h2 style={{ margin: "0 0 10px", fontFamily: "var(--font-serif)", fontSize: 28, lineHeight: 1.2 }}>
          {mode === "register"
            ? "Création de compte bientôt ouverte (sortie v1)"
            : "Connexion vendeur bientôt ouverte (sortie v1)"}
        </h2>

        <p style={{ margin: "0 0 18px", fontSize: 14, color: "var(--muted)", lineHeight: 1.6 }}>
          La création de boutiques publiques et les comptes vendeurs sont volontairement verrouillés jusqu'au lancement officiel de la <strong>v1 de Katalo</strong>.
          En attendant, vous pouvez déjà tester 100 % du dashboard, des imports, de la gestion de stock et des vitrines clients en mode bac à sable interactif.
        </p>

        <div
          style={{
            padding: 14,
            borderRadius: 12,
            background: "var(--surface-alt)",
            border: "1px solid var(--border)",
            marginBottom: 18,
            fontSize: 13,
            color: "var(--muted)",
            lineHeight: 1.55,
          }}
        >
          <strong style={{ color: "var(--text)", display: "block", marginBottom: 4 }}>Ce qui ouvrira dès la v1 :</strong>
          • Connexion sécurisée Google & lien boutique dédié <code>/s/votre-boutique</code><br />
          • Essai gratuit 14 jours sans carte bancaire<br />
          • Synchronisation Google Sheet / CSV & Scan IA (Plan Pro)
        </div>

        <button
          className="btn"
          disabled
          style={{ width: "100%", padding: "12px 16px", opacity: 0.55, cursor: "not-allowed", marginBottom: 10 }}
        >
          🔒 Création de compte verrouillée — Ouverture à la v1
        </button>

        <Link
          to="/dashboard"
          className="btn btn-primary"
          style={{ width: "100%", padding: "12px 16px", fontSize: 15 }}
        >
          Tester le Dashboard interactif dès maintenant →
        </Link>

        <div style={{ marginTop: 18, paddingTop: 16, borderTop: "1px solid var(--border)", display: "flex", gap: 8, flexWrap: "wrap" }}>
          <Link to="/s/atelier-sillage" className="btn btn-sm" style={{ flex: 1 }}>
            Vitrine Parfums
          </Link>
          <Link to="/s/maison-noisette" className="btn btn-sm" style={{ flex: 1 }}>
            Vitrine Pâtisserie
          </Link>
        </div>
      </div>
    </div>
  );
}
