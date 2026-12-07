
import React, { useState } from "react";
import {
  NavLink,
  Outlet,
  useNavigate
} from "react-router-dom";

import { useAuth } from "../context/AuthContext.jsx";
import { getDashboardPath } from "./ProtectedRoute.jsx";

const links = [
  {
    to: "/admin/dashboard",
    label: "Tableau de bord",
    icon: "▦",
    roles: ["admin"]
  },
  {
    to: "/teacher/dashboard",
    label: "Tableau de bord",
    icon: "▦",
    roles: ["teacher"]
  },
  {
    to: "/student/dashboard",
    label: "Tableau de bord",
    icon: "▦",
    roles: ["student"]
  },
  {
    to: "/students",
    label: "Étudiants",
    icon: "🎓",
    roles: ["admin"]
  },
  {
    to: "/teachers",
    label: "Enseignants",
    icon: "👨‍🏫",
    roles: ["admin"]
  },
  {
    to: "/courses",
    label: "Cours",
    icon: "📚",
    roles: ["admin", "teacher", "student"]
  },
  {
    to: "/grades",
    label: "Notes",
    icon: "📝",
    roles: ["admin", "teacher", "student"]
  },
  {
    to: "/reviews",
    label: "Avis",
    icon: "⭐",
    roles: ["admin"]
  },
  {
    to: "/notifications",
    label: "Notifications",
    icon: "🔔",
    roles: ["admin", "teacher", "student"]
  }
];

export default function Layout() {
  const { user, logout } = useAuth();

  const [open, setOpen] = useState(false);

  const navigate = useNavigate();

  const visibleLinks = links.filter((link) =>
    link.roles.includes(user?.role)
  );

  function handleLogout() {
    logout();
    navigate("/login", { replace: true });
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <NavLink
          to={getDashboardPath(user?.role)}
          className="brand"
        >
          <span className="brand-mark">S</span>
          <span>
            School<span className="brand-light">Desk</span>
          </span>
        </NavLink>

        <button
          className="mobile-menu"
          onClick={() => setOpen((value) => !value)}
          aria-label="Ouvrir le menu"
        >
          ☰
        </button>

        <nav className={`main-nav ${open ? "is-open" : ""}`}>
          {visibleLinks.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              onClick={() => setOpen(false)}
              className={({ isActive }) =>
                `nav-link ${isActive ? "active" : ""}`
              }
            >
              <span>{link.icon}</span>
              {link.label}
            </NavLink>
          ))}
        </nav>

        <div className="user-menu">
          <div className="user-avatar">
            {(user?.name || user?.email || "U")
              .slice(0, 1)
              .toUpperCase()}
          </div>

          <div className="user-copy">
            <strong>{user?.name || user?.email}</strong>
            <small>{user?.role}</small>
          </div>

          <button
            className="logout-button"
            onClick={handleLogout}
          >
            Déconnexion
          </button>
        </div>
      </header>

      <main className="content">
        <Outlet />
      </main>

      <footer className="footer">
        SchoolDesk · Gestion scolaire
      </footer>
    </div>
  );
}
