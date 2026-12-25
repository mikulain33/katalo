import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api, setToken } from "../api";
import type { Niche } from "../types";

interface Props {
  mode: "login" | "register";
}

export function AuthPage({ mode }: Props) {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [shopName, setShopName] = useState("");
  const [niche, setNiche] = useState<Niche>("parfum");
  const [contactHandle, setContactHandle] = useState("+33612345678");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const doLogin = async (loginEmail: string, loginPass: string) => {
    setError("");
    setLoading(true);
    try {
      const res = await api.login(loginEmail, loginPass);
      setToken(res.access_token);
      navigate("/dashboard");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur de connexion");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === "login") {
      await doLogin(email, password);
      return;
    }
    setError("");
    setLoading(true);
    try {
      const res = await api.register({
        email,
        password,
        shop_name: shopName,
        niche,
        contact_handle: contactHandle,
      });
      setToken(res.access_token);
      navigate("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur d'inscription");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: 440, margin: "64px auto", padding: "0 20px" }}>
      <Link to="/" style={{ fontFamily: "var(--font-serif)", fontSize: 24, fontWeight: 700, display: "inline-block", marginBottom: 24 }}>
        ← Katalo
      </Link>

      <div className="card-box">
        <h2 style={{ margin: "0 0 6px", fontFamily: "var(--font-serif)", fontSize: 26 }}>
          {mode === "login" ? "Connexion vendeur" : "Créer ma boutique"}
        </h2>
        <p style={{ margin: "0 0 20px", fontSize: 14, color: "var(--muted)" }}>
          {mode === "login"
            ? "Accédez à votre catalogue, vos réglages et vos commandes."
            : "Obtenez votre lien catalogue WhatsApp en 30 secondes."}
        </p>

        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {mode === "register" && (
            <>
              <input
                className="input"
                required
                placeholder="Nom de votre boutique (ex: Maison Sillage)"
                value={shopName}
                onChange={(e) => setShopName(e.target.value)}
              />
              <select className="select" value={niche} onChange={(e) => setNiche(e.target.value as Niche)}>
                <option value="parfum">Parfumerie / Décants</option>
                <option value="patisserie">Pâtisserie / Traiteur</option>
              </select>
              <input
                className="input"
                placeholder="Numéro WhatsApp (ex: +33612345678)"
                value={contactHandle}
                onChange={(e) => setContactHandle(e.target.value)}
              />
            </>
          )}

          <input
            className="input"
            type="email"
            required
            placeholder="Email professionnel"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <input
            className="input"
            type="password"
            required
            minLength={6}
            placeholder="Mot de passe (min. 6 caractères)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />

          {error && <div style={{ color: "var(--danger)", fontSize: 13 }}>{error}</div>}

          <button className="btn btn-primary" type="submit" disabled={loading}>
            {loading ? "Chargement..." : mode === "login" ? "Se connecter" : "Créer ma boutique"}
          </button>
        </form>

        {mode === "login" && (
          <div style={{ marginTop: 20, paddingTop: 16, borderTop: "1px solid var(--border)" }}>
            <div style={{ fontSize: 12, color: "var(--muted)", marginBottom: 8 }}>Accès rapide comptes démo :</div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <button className="btn btn-sm" onClick={() => doLogin("parfums@katalo.demo", "demo1234")}>
                Démo Parfums
              </button>
              <button className="btn btn-sm" onClick={() => doLogin("patisserie@katalo.demo", "demo1234")}>
                Démo Pâtisserie
              </button>
            </div>
          </div>
        )}

        <div style={{ marginTop: 16, fontSize: 13, color: "var(--muted)" }}>
          {mode === "login" ? (
            <>Pas encore de boutique ? <Link to="/register" style={{ color: "var(--accent)", fontWeight: 600 }}>Créer un compte</Link></>
          ) : (
            <>Déjà inscrit ? <Link to="/login" style={{ color: "var(--accent)", fontWeight: 600 }}>Se connecter</Link></>
          )}
        </div>
      </div>
    </div>
  );
}
