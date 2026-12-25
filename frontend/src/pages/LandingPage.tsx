import { Link } from "react-router-dom";
import { DISPLAY_STYLES, PALETTES } from "../types";

export function LandingPage() {
  return (
    <div className="lp-wrap">
      {/* Top Navbar */}
      <header className="lp-nav">
        <div className="lp-container lp-nav-inner">
          <Link to="/" className="lp-logo">
            Katalo
            <span className="lp-logo-dot" />
          </Link>
          <nav className="lp-nav-links">
            <a href="#cas-usage">Cas d'usage</a>
            <a href="#imports-stock">Imports & Stock</a>
            <a href="#possibilites">Displays</a>
            <a href="#livraison">Livraison</a>
            <a href="#essai">Sortie v1</a>
          </nav>
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <Link to="/dashboard" className="btn btn-primary btn-sm">Tester le dashboard</Link>
            <Link to="/register" className="btn btn-sm">🔒 Compte (v1)</Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="lp-hero">
        <div className="lp-container lp-hero-grid">
          <div>
            <div className="lp-eyebrow">Avant-première · Catalogue vers WhatsApp & Instagram DM</div>
            <h1 className="lp-h1">
              Transformez vos ventes WhatsApp en une vraie boutique claire et rapide.
            </h1>
            <p className="lp-lead">
              Arrêtez de répondre 50 fois par jour « t'as quoi en stock ? c'est combien ? ».
              Partagez un lien catalogue sécurisé (HTTPS) avec vos photos, prix, stock discret et frais de livraison.
              Vos clients composent leur panier et vous envoient une commande WhatsApp déjà prête.
            </p>

            <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginBottom: 22 }}>
              <Link to="/dashboard" className="btn btn-primary lp-cta">
                Tester tout le dashboard en direct →
              </Link>
              <Link to="/register" className="btn lp-cta">
                🔒 Création de compte à la v1
              </Link>
            </div>

            <div className="lp-trust-row">
              <span>✓ Démo complète sans inscription</span>
              <span>✓ Zéro commission sur vos ventes</span>
              <span>✓ 7 designs × 6 couleurs</span>
            </div>
          </div>

          {/* Right visual: Live WhatsApp Checkout Card Preview */}
          <div className="lp-hero-card">
            <div className="lp-hero-card-top">
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <img
                  src="/uploads/studio/perfume_amber.jpg"
                  alt="Atelier Sillage"
                  style={{ width: 52, height: 52, borderRadius: 10, objectFit: "cover" }}
                />
                <div>
                  <div style={{ fontWeight: 700, fontSize: 15 }}>Atelier Sillage</div>
                  <div style={{ fontSize: 12, color: "var(--muted)" }}>🔒 https://…/s/atelier-sillage · Mode Éditorial</div>
                </div>
              </div>
              <span className="lp-pill-green">En ligne</span>
            </div>

            <div className="lp-wa-bubble">
              <div style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em", color: "var(--accent)", marginBottom: 6 }}>
                Aperçu du message WhatsApp reçu
              </div>
              <div style={{ fontSize: 13, lineHeight: 1.55 }}>
                Bonjour Atelier Sillage, voici ma commande :<br />
                - 1x <strong>XJ 1861 Naxos (100 ml)</strong> : 215,00 €<br />
                - 1x <strong>Gris Charnel (Décant 10 ml)</strong> : 25,00 €<br />
                Livraison : <strong>Mondial Relay (Offert dès 180 €)</strong><br />
                Total estimé : <strong>240,00 €</strong><br />
                Client : Karim Benali (CP : 75011)
              </div>
            </div>

            <div className="lp-hero-card-foot">
              <Link to="/s/atelier-sillage" className="btn btn-sm" style={{ flex: 1 }}>
                Voir démo Parfums ↗
              </Link>
              <Link to="/s/maison-noisette" className="btn btn-sm" style={{ flex: 1 }}>
                Voir démo Pâtisserie ↗
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Before / After Strip */}
      <section className="lp-band">
        <div className="lp-container">
          <div className="lp-grid-3">
            <div className="card-box">
              <div className="lp-step-num">01</div>
              <h3 className="lp-h3">Fini les DM répétitifs</h3>
              <p className="lp-p">
                Un seul lien sécurisé dans votre bio Insta, Snap ou statut WhatsApp. Vos clients filtrent par famille, budget ou disponibilité sans vous relancer.
              </p>
            </div>
            <div className="card-box">
              <div className="lp-step-num">02</div>
              <h3 className="lp-h3">Gardez votre façon de vendre</h3>
              <p className="lp-p">
                Pas de Stripe imposé ni de tunnel bancaire lourd : la commande arrive proprement dans votre conversation WhatsApp ou Instagram DM.
              </p>
            </div>
            <div className="card-box">
              <div className="lp-step-num">03</div>
              <h3 className="lp-h3">Stock discret qui fait vendre</h3>
              <p className="lp-p">
                Votre inventaire reste invisible tant qu'il est plein, puis affiche automatiquement « Plus que 2 restants » sous votre seuil d'alerte.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Use Cases */}
      <section id="cas-usage" className="lp-section">
        <div className="lp-container">
          <div className="lp-section-head">
            <div className="lp-eyebrow">Cas d'usage concrets</div>
            <h2 className="lp-h2">Pensé pour les commerçants qui vendent par messagerie</h2>
            <p className="lp-p" style={{ maxWidth: 640 }}>
              Chaque niche bénéficie d'options adaptées dès la création : testez chaque vitrine ou ouvrez-la directement dans le dashboard interactif.
            </p>
          </div>

          <div className="lp-grid-3">
            <article className="card-box lp-usecase">
              <img src="/uploads/studio/perfume_burgundy.jpg" alt="Parfums de niche" className="lp-usecase-img" />
              <div className="lp-tag">Niche 1 · Parfumeurs & Décants</div>
              <h3 className="lp-h3">Atelier Sillage</h3>
              <ul className="lp-list">
                <li>Flacons complets + décants 10 ml au choix</li>
                <li>Accords olfactifs & vraies pyramides avec icônes</li>
                <li>Stock discret (« Plus que 2 ») + déduction auto</li>
                <li>Remise main propre IDF ou Mondial Relay / Colissimo</li>
              </ul>
              <div style={{ display: "flex", gap: 8, marginTop: "auto", paddingTop: 12 }}>
                <Link to="/s/atelier-sillage" className="btn btn-primary btn-sm" style={{ flex: 1 }}>
                  Voir la vitrine
                </Link>
                <Link to="/dashboard?niche=parfum" className="btn btn-sm" style={{ flex: 1 }}>
                  Tester le dashboard
                </Link>
              </div>
            </article>

            <article className="card-box lp-usecase">
              <img src="/uploads/studio/pastry_pistachio_raspberry.jpg" alt="Pâtisserie artisanale" className="lp-usecase-img" />
              <div className="lp-tag">Niche 2 · Pâtisserie & Traiteur</div>
              <h3 className="lp-h3">Maison Noisette</h3>
              <ul className="lp-list">
                <li>Lots dégressifs (boîtes 5 / 10 / 20, plateaux)</li>
                <li>Stock facultatif pour le fait-minute sur commande</li>
                <li>Allergènes + valeurs nutritionnelles en option</li>
                <li>Précision date d'événement & retrait IDF</li>
              </ul>
              <div style={{ display: "flex", gap: 8, marginTop: "auto", paddingTop: 12 }}>
                <Link to="/s/maison-noisette" className="btn btn-primary btn-sm" style={{ flex: 1 }}>
                  Voir la vitrine
                </Link>
                <Link to="/dashboard?niche=patisserie" className="btn btn-sm" style={{ flex: 1 }}>
                  Tester le dashboard
                </Link>
              </div>
            </article>

            <article className="card-box lp-usecase">
              <img src="/uploads/studio/catering_brunch.jpg" alt="Commerces locaux" className="lp-usecase-img" />
              <div className="lp-tag">Aussi idéal pour</div>
              <h3 className="lp-h3">Friperies, Sneakers & Artisans</h3>
              <ul className="lp-list">
                <li>Pièces uniques : passez le stock à 0 en 1 clic</li>
                <li>Codes promos (ex: BIENVENUE10) intégrés au panier</li>
                <li>Mode clair & sombre automatique pour le client</li>
                <li>Partage immédiat sur Instagram, Snap & TikTok</li>
              </ul>
              <div style={{ display: "flex", gap: 8, marginTop: "auto", paddingTop: 12 }}>
                <Link to="/dashboard" className="btn btn-primary btn-sm" style={{ flex: 1 }}>
                  Personnaliser en direct →
                </Link>
              </div>
            </article>
          </div>
        </div>
      </section>

      {/* NEW: Côté vendeur — Imports & Gestion de stock */}
      <section id="imports-stock" className="lp-band">
        <div className="lp-container">
          <div className="lp-section-head">
            <div className="lp-eyebrow">Côté vendeur · Zéro perte de temps</div>
            <h2 className="lp-h2">Importez votre stock en 30 secondes & gérez vos quantités sans stress</h2>
            <p className="lp-p" style={{ maxWidth: 680 }}>
              Vous avez déjà votre inventaire dans un tableau Excel, un Google Sheet, un PDF fournisseur ou même en photo ?
              Importez-le en un clic et laissez Katalo gérer l'affichage discret du stock.
            </p>
          </div>

          <div className="lp-grid-3" style={{ marginBottom: 24 }}>
            <div className="card-box" style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              <div className="lp-tag">Méthode 1 · Inclus Standard</div>
              <h3 className="lp-h3">Import CSV / Google Sheet</h3>
              <p className="lp-p">
                Glissez votre fichier CSV ou collez votre tableau (Nom, Marque, Famille, Prix, Format, Stock). Toute votre vitrine se met à jour d'un seul coup.
              </p>
              <div style={{ marginTop: "auto", paddingTop: 10 }}>
                <Link to="/dashboard?tab=imports" className="btn btn-sm">
                  Tester l'import CSV →
                </Link>
              </div>
            </div>

            <div className="card-box" style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              <div className="lp-tag">Méthode 2 · Plan Pro (IA)</div>
              <h3 className="lp-h3">Scan Photo de boîtes ou PDF</h3>
              <p className="lp-p">
                Prenez en photo vos flacons / boîtes ou déposez votre carte traiteur PDF : l'IA extrait les références, reconstruit la pyramide olfactive et l'histoire, avec tableau de validation avant import.
              </p>
              <div style={{ marginTop: "auto", paddingTop: 10 }}>
                <Link to="/dashboard?tab=imports" className="btn btn-primary btn-sm">
                  Simuler un scan IA →
                </Link>
              </div>
            </div>

            <div className="card-box" style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              <div className="lp-tag">Méthode 3 · Manuel assisté</div>
              <h3 className="lp-h3">Notes connues & fiches rapides</h3>
              <p className="lp-p">
                Ajoutez un produit à la main en piochant dans les 60+ notes olfactives déjà disponibles (avec icônes automatiques) ou en créant vos propres notes pour enrichir la base.
              </p>
              <div style={{ marginTop: "auto", paddingTop: 10 }}>
                <Link to="/dashboard?tab=catalogue" className="btn btn-sm">
                  Ouvrir l'éditeur Catalogue →
                </Link>
              </div>
            </div>
          </div>

          {/* Visual Discreet Inventory Flow */}
          <div className="card-box" style={{ padding: 24 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10, marginBottom: 16 }}>
              <div>
                <div className="lp-tag">Gestion d'inventaire intelligente</div>
                <h3 className="lp-h3" style={{ margin: "4px 0 0" }}>Comment fonctionne le stock discret côté client ?</h3>
              </div>
              <Link to="/dashboard?tab=imports" className="btn btn-sm">
                Tester la démo stock →
              </Link>
            </div>
            <div className="lp-grid-3">
              <div style={{ padding: 14, borderRadius: 12, background: "var(--surface-alt)", border: "1px solid var(--border)" }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: "var(--success)", marginBottom: 4 }}>1. Stock &gt; seuil (ex : 8 restants)</div>
                <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 4 }}>Totalement invisible au client</div>
                <div style={{ fontSize: 13, color: "var(--muted)" }}>Vos concurrents et acheteurs ne voient jamais vos quantités réelles tant que le stock est confortable.</div>
              </div>
              <div style={{ padding: 14, borderRadius: 12, background: "var(--surface-alt)", border: "1px solid var(--border)" }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: "var(--accent)", marginBottom: 4 }}>2. Sous le seuil (ex : ≤ 3 restants)</div>
                <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 4 }}>Badge « Plus que 2 » affiché</div>
                <div style={{ fontSize: 13, color: "var(--muted)" }}>Crée automatiquement un sentiment d'urgence qui accélère la prise de commande sur WhatsApp.</div>
              </div>
              <div style={{ padding: 14, borderRadius: 12, background: "var(--surface-alt)", border: "1px solid var(--border)" }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: "var(--danger)", marginBottom: 4 }}>3. Stock à 0 ou commande validée</div>
                <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 4 }}>Déduction auto & « Épuisé »</div>
                <div style={{ fontSize: 13, color: "var(--muted)" }}>Confirmez la commande dans le dashboard : le stock baisse automatiquement (et reste désactivable en 1 clic pour les pâtissiers).</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Possibilités: 7 Displays x 6 Palettes */}
      <section id="possibilites" className="lp-section">
        <div className="lp-container">
          <div className="lp-section-head">
            <div className="lp-eyebrow">Possibilités visuelles</div>
            <h2 className="lp-h2">7 mises en page × 6 palettes + mode Clair/Sombre</h2>
            <p className="lp-p" style={{ maxWidth: 660 }}>
              Changez l'identité complète de votre boutique en un clic sans toucher au code. Testez toutes les combinaisons dans le dashboard en direct.
            </p>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: 12, marginBottom: 20 }}>
            {DISPLAY_STYLES.map((d) => (
              <Link
                key={d.id}
                to={`/dashboard?display=${d.id}`}
                className="card-box lp-display-card"
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                  <strong style={{ fontSize: 15 }}>{d.label}</strong>
                  {d.badge ? (
                    <span style={{ fontSize: 11, color: "var(--muted)", background: "var(--surface-alt)", padding: "2px 7px", borderRadius: 99 }}>
                      {d.badge}
                    </span>
                  ) : (
                    <span style={{ fontSize: 12, color: "var(--accent)" }}>Essayer →</span>
                  )}
                </div>
                <p style={{ margin: "6px 0 0", fontSize: 13, color: "var(--muted)", lineHeight: 1.45 }}>{d.desc}</p>
              </Link>
            ))}
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            <span style={{ fontSize: 13, fontWeight: 600, color: "var(--muted)" }}>Palettes incluses :</span>
            {PALETTES.map((p) => (
              <span
                key={p.id}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  padding: "6px 12px",
                  borderRadius: 99,
                  background: "var(--surface)",
                  border: "1px solid var(--border)",
                  fontSize: 13,
                }}
              >
                <span style={{ width: 12, height: 12, borderRadius: "50%", background: p.swatch }} />
                {p.label}
              </span>
            ))}
            <span style={{ fontSize: 13, color: "var(--muted)" }}>+ sélecteur de couleur libre</span>
          </div>
        </div>
      </section>

      {/* Commande & Livraison */}
      <section id="livraison" className="lp-band">
        <div className="lp-container">
          <div className="card-box" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 24, padding: 28 }}>
            <div>
              <div className="lp-eyebrow">Panier intelligent</div>
              <h2 className="lp-h2" style={{ marginTop: 6 }}>Livraison & coordonnées structurées dès la commande</h2>
              <p className="lp-p">
                Nom, prénom, code postal et mode de livraison sont collectés proprement avant d'ouvrir WhatsApp. La livraison offerte se déclenche automatiquement dès votre seuil.
              </p>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <div className="lp-ship-row">
                <div>
                  <strong>Remise en main propre (Île-de-France)</strong>
                  <div style={{ fontSize: 12, color: "var(--muted)" }}>Zone personnalisable dans vos paramètres</div>
                </div>
                <strong style={{ color: "var(--accent)" }}>Gratuit</strong>
              </div>
              <div className="lp-ship-row">
                <div>
                  <strong>Mondial Relay (Point Relais)</strong>
                  <div style={{ fontSize: 12, color: "var(--muted)" }}>Tarif modifiable, offert dès votre seuil</div>
                </div>
                <strong>+3,99 €</strong>
              </div>
              <div className="lp-ship-row">
                <div>
                  <strong>Colissimo (Domicile 48h)</strong>
                  <div style={{ fontSize: 12, color: "var(--muted)" }}>Calcul auto + barre de progression livraison offerte</div>
                </div>
                <strong>+6,90 €</strong>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Pre-launch v1 CTA */}
      <section id="essai" className="lp-section">
        <div className="lp-container">
          <div className="lp-trial-box">
            <div>
              <div className="lp-eyebrow" style={{ color: "#fff", opacity: 0.85 }}>Avant-première · Sortie v1 imminente</div>
              <h2 className="lp-h2" style={{ color: "#fff", margin: "6px 0 10px" }}>
                Testez tout dès aujourd'hui — création de compte ouverte à la v1
              </h2>
              <p style={{ margin: 0, color: "rgba(255,255,255,0.88)", fontSize: 15, lineHeight: 1.6, maxWidth: 580 }}>
                Explorez le dashboard interactif en mode bac à sable (vue vendeur + vue client Desktop/Mobile, imports CSV & Scan IA, gestion de stock discret et commande WhatsApp). La création de compte avec 14 jours d'essai gratuit ouvrira officiellement à la sortie de la v1.
              </p>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 10, minWidth: 250 }}>
              <Link
                to="/dashboard"
                className="btn"
                style={{ background: "#fff", color: "#1c1917", borderColor: "#fff", fontWeight: 700, padding: "13px 18px" }}
              >
                Ouvrir le Dashboard Sandbox →
              </Link>
              <Link
                to="/register"
                className="btn"
                style={{ background: "transparent", color: "#fff", borderColor: "rgba(255,255,255,0.45)", padding: "12px 18px" }}
              >
                🔒 Compte vendeur (sortie v1)
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
