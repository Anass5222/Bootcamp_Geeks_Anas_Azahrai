
import React, { useState } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

export default function Login() {
  const { user, login, signup } = useAuth();

  const [mode, setMode] = useState("login");

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    role: "student"
  });

  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  // Redirection selon le rôle
  if (user) {
    const destination = {
      admin: "/admin/dashboard",
      teacher: "/teacher/dashboard",
      student: "/student/dashboard"
    };

    return (
      <Navigate
        to={destination[user.role] || "/dashboard"}
        replace
      />
    );
  }

  function handleChange(event) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value
    }));
  }

  async function submit(event) {
    event.preventDefault();
    setError("");
    setBusy(true);

    try {
      if (mode === "login") {
        await login({
          email: form.email,
          password: form.password
        });
      } else {
        await signup({
          name: form.name,
          email: form.email,
          password: form.password,
          role: form.role
        });
      }
    } catch (err) {
      setError(err.message || "Une erreur est survenue.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-screen">

      <section className="auth-intro">
        <div className="auth-logo">S</div>

        <p className="eyebrow">
          SCHOOL MANAGEMENT PLATFORM
        </p>

        <h1>Une gestion scolaire plus simple.</h1>

        <p>
          Centralisez les étudiants, les enseignants,
          les cours et les résultats dans un seul espace.
        </p>

        <div className="auth-points">
          <span>✓ Gestion des inscriptions</span>
          <span>✓ Suivi des résultats</span>
          <span>✓ Statistiques en temps réel</span>
        </div>
      </section>

      <section className="auth-panel-wrap">
        <form className="auth-card" onSubmit={submit}>

          <p className="eyebrow">ESPACE ÉCOLE</p>

          <h2>
            {mode === "login"
              ? "Bienvenue"
              : "Créer un compte"}
          </h2>

          <p className="muted">
            {mode === "login"
              ? "Connectez-vous pour continuer."
              : "Choisissez votre profil pour vous inscrire."}
          </p>

          <div className="auth-switch">
            <button
              type="button"
              className={mode === "login" ? "selected" : ""}
              onClick={() => {
                setMode("login");
                setError("");
              }}
            >
              Login
            </button>

            <button
              type="button"
              className={mode === "signup" ? "selected" : ""}
              onClick={() => {
                setMode("signup");
                setError("");
              }}
            >
              Sign up
            </button>
          </div>

          {mode === "signup" && (
            <>
              <label>
                Nom complet
                <input
                  name="name"
                  required
                  maxLength="100"
                  value={form.name}
                  onChange={handleChange}
                  placeholder="Ex. Youssef Amrani"
                />
              </label>

              <label>
                Type de compte
                <select
                  name="role"
                  value={form.role}
                  onChange={handleChange}
                >
                  <option value="student">Student</option>
                  <option value="teacher">Teacher</option>
                </select>
              </label>
            </>
          )}

          <label>
            Adresse email
            <input
              name="email"
              required
              type="email"
              value={form.email}
              onChange={handleChange}
              placeholder="nom@exemple.com"
              autoComplete="email"
            />
          </label>

          <label>
            Mot de passe
            <input
              name="password"
              required
              minLength="8"
              type="password"
              value={form.password}
              onChange={handleChange}
              placeholder="8 caractères minimum"
              autoComplete={
                mode === "login"
                  ? "current-password"
                  : "new-password"
              }
            />
          </label>

          {error && (
            <div className="flash error">
              {error}
            </div>
          )}

          <button
            type="submit"
            className="button primary wide"
            disabled={busy}
          >
            {busy
              ? "Veuillez patienter..."
              : mode === "login"
                ? "Se connecter"
                : "Créer mon compte"}
          </button>

          {mode === "login" && (
            <p className="demo-hint">
              Démo administrateur :
              <strong> admin@school.test</strong>
              <br />
              Mot de passe :
              <strong> SchoolDemo2026!</strong>
            </p>
          )}

        </form>
      </section>
    </div>
  );
}
