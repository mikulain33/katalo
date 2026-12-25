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
    <div style={{ maxWidth: 440, margin: "64px auto", padding: "0 20px" }}>
      <Link to="/" style={{ fontFamily: "var(--font-serif)", fontSize: 24, fontWeight: 700, display: "inline-block", marginBottom: 24 }}>
        ← Katalo
      </Link>

      <div className="card-box">
        <h2 style={{ margin: "0 0 6px", fontFamily: "var(--font-serif)", fontSize: 26 }}>
          {mode === "login" ? "Espace vendeur" : "Créer ma boutique"}
        </h2>
        <p style={{ margin: "0 0 20px", fontSize: 14, color: "var(--muted)", lineHeight: 1.5 }}>
          Connectez-vous avec votre compte Google pour créer et gérer votre catalogue WhatsApp en temps réel.
        </p>

        <button
          className="btn btn-primary"
          style={{ width: "100%", padding: "12px 16px", fontSize: 15 }}
          onClick={handleGoogleSignIn}
          disabled={loading}
        >
          {loading ? "Connexion en cours..." : "Continuer avec Google"}
        </button>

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

        <div style={{ marginTop: 20, paddingTop: 16, borderTop: "1px solid var(--border)", fontSize: 13, color: "var(--muted)" }}>
          Ou explorez directement les boutiques démo publiques :
          <div style={{ display: "flex", gap: 8, marginTop: 10, flexWrap: "wrap" }}>
            <Link to="/s/atelier-sillage" className="btn btn-sm">Démo Parfums</Link>
            <Link to="/s/maison-noisette" className="btn btn-sm">Démo Pâtisserie</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
