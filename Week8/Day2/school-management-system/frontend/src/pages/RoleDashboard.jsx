import React from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

const dashboards = {
  admin: {
    title: "Espace administrateur",
    description: "Gérez votre établissement scolaire.",
    cards: [
      { title: "Étudiants", description: "Gérer les étudiants", path: "/students", icon: "🎓" },
      { title: "Enseignants", description: "Gérer les enseignants", path: "/teachers", icon: "👨‍🏫" },
      { title: "Cours", description: "Gérer les cours", path: "/courses", icon: "📚" },
      { title: "Notes", description: "Gérer les résultats", path: "/grades", icon: "📝" },
      { title: "Avis", description: "Consulter les avis", path: "/reviews", icon: "⭐" },
      { title: "Notifications", description: "Gérer les notifications", path: "/notifications", icon: "🔔" }
    ]
  },

  teacher: {
    title: "Espace enseignant",
    description: "Bienvenue dans votre espace pédagogique.",
    cards: [
      { title: "Mes cours", description: "Consulter mes cours", path: "/courses", icon: "📚" },
      { title: "Mes notes", description: "Consulter les notes autorisées", path: "/grades", icon: "📝" },
      { title: "Notifications", description: "Consulter mes notifications", path: "/notifications", icon: "🔔" }
    ]
  },

  student: {
    title: "Espace étudiant",
    description: "Bienvenue dans votre espace étudiant.",
    cards: [
      { title: "Mes cours", description: "Consulter mes cours", path: "/courses", icon: "📚" },
      { title: "Mes résultats", description: "Consulter mes résultats", path: "/grades", icon: "📝" },
      { title: "Notifications", description: "Consulter mes notifications", path: "/notifications", icon: "🔔" }
    ]
  }
};

export default function RoleDashboard() {
  const { user } = useAuth();
  const config = dashboards[user?.role];

  if (!config) {
    return <h2>Rôle utilisateur non reconnu.</h2>;
  }

  return (
    <div className="role-dashboard">
      <div className="dashboard-heading">
        <p className="eyebrow">SCHOOLDESK</p>
        <h1>{config.title}</h1>
        <p>{config.description}</p>
        <h2>Bienvenue, {user?.name || user?.email}</h2>
      </div>

      <div className="role-dashboard-grid">
        {config.cards.map((card) => (
          <Link
            to={card.path}
            className="role-dashboard-card"
            key={card.path}
          >
            <span className="role-card-icon">{card.icon}</span>
            <h3>{card.title}</h3>
            <p>{card.description}</p>
            <span className="role-card-link">Accéder →</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
