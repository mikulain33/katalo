import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { onAuthStateChanged } from "firebase/auth";
import { auth, signInWithGoogle } from "../firebase";

interface Props {
  mode: "login" | "register";
}

export function AuthPage({ mode }: Props) {
  const navigate = useNavigate();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [needsBrowserTab, setNeedsBrowserTab] = useState(false);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      if (user) navigate("/dashboard");
    });
    return () => unsub();
  }, [navigate]);

  const handleGoogleSignIn = async () => {
    setError("");
    setNeedsBrowserTab(false);
    setLoading(true);
    try {
      const res = await signInWithGoogle();
      if (res) navigate("/dashboard");
    } catch (e: unknown) {
      const code = (e as { code?: string })?.code || "";
      if (
        code === "auth/popup-blocked" ||
        code === "auth/popup-closed-by-user" ||
        code === "auth/cancelled-popup-request" ||
        code === "auth/unauthorized-domain"
      ) {
        setNeedsBrowserTab(true);
      }
      setError(e instanceof Error ? e.message : "Erreur de connexion Google");
    } finally {
      setLoading(false);
    }
  };

  const standaloneUrl = new URL(window.location.href);
  if (standaloneUrl.hostname === "127.0.0.1") standaloneUrl.hostname = "localhost";
  const isEmbedded = window.self !== window.top;

  return (
    <div style={{ maxWidth: 460, margin: "64px auto", padding: "0 20px" }}>
      <Link to="/" style={{ fontFamily: "var(--font-serif)", fontSize: 24, fontWeight: 700, display: "inline-block", marginBottom: 24 }}>
        ← Katalo
      </Link>

      <div className="card-box">
        <div style={{ fontSize: 12, fontWeight: 700, textTransform: "uppercase", color: "var(--accent)", marginBottom: 6 }}>
          {mode === "register" ? "Essai gratuit 14 jours · Sans carte bancaire" : "Espace vendeur"}
        </div>
        <h2 style={{ margin: "0 0 8px", fontFamily: "var(--font-serif)", fontSize: 28 }}>
          {mode === "login" ? "Connexion à votre boutique" : "Démarrez votre essai gratuit"}
        </h2>
        <p style={{ margin: "0 0 20px", fontSize: 14, color: "var(--muted)", lineHeight: 1.55 }}>
          {mode === "register"
            ? "Connectez votre compte Google pour sauvegarder votre boutique et obtenir votre lien public WhatsApp. Zéro prélèvement pendant 14 jours."
            : "Retrouvez votre catalogue, vos réglages de livraison et vos commandes."}
        </p>

        <button
          className="btn btn-primary"
          style={{ width: "100%", padding: "12px 16px", fontSize: 15 }}
          onClick={handleGoogleSignIn}
          disabled={loading}
        >
          {loading ? "Connexion en cours..." : "Continuer avec Google"}
        </button>

        <Link
          to="/dashboard"
          className="btn"
          style={{ width: "100%", marginTop: 10, padding: "11px 16px" }}
        >
          Ou tester tout le dashboard sans compte →
        </Link>

        {(isEmbedded || needsBrowserTab) && (
          <div style={{ marginTop: 14, padding: 12, borderRadius: 10, background: "var(--surface-alt)", fontSize: 13 }}>
            Si la fenêtre Google est bloquée dans un aperçu intégré :{" "}
            <a
              href={standaloneUrl.toString()}
              target="_blank"
              rel="noopener noreferrer"
              style={{ color: "var(--accent)", fontWeight: 600, textDecoration: "underline" }}
            >
              Open in Browser to Sign In
            </a>
          </div>
        )}

        {error && <div style={{ color: "var(--danger)", fontSize: 13, marginTop: 12 }}>{error}</div>}
      </div>
    </div>
  );
}
