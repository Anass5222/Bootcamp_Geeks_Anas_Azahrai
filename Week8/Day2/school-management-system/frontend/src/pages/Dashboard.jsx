
import React from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

const dashboardConfig = {
  admin: {
    title: "Espace administrateur",
    description: "Gérez l'ensemble de votre établissement.",
    cards: [
      {
        title: "Étudiants",
        description: "Ajouter, modifier et gérer les étudiants.",
        path: "/students",
        icon: "🎓"
      },
      {
        title: "Enseignants",
        description: "Gérer les enseignants.",
        path: "/teachers",
        icon: "👨‍🏫"
      },
      {
        title: "Cours",
        description: "Gérer les cours de l'établissement.",
        path: "/courses",
        icon: "📚"
      },
      {
        title: "Notes",
        description: "Consulter et gérer les résultats.",
        path: "/grades",
        icon: "📝"
      },
      {
        title: "Avis",
        description: "Consulter les avis.",
        path: "/reviews",
        icon: "⭐"
      },
      {
        title: "Notifications",
        description: "Gérer les notifications.",
        path: "/notifications",
        icon: "🔔"
      }
    ]
  },

  teacher: {
    title: "Espace enseignant",
    description: "Retrouvez vos cours et votre activité pédagogique.",
    cards: [
      {
        title: "Mes cours",
        description: "Accéder à vos cours attribués.",
        path: "/courses",
        icon: "📚"
      },
      {
        title: "Mes notes",
        description: "Gérer les résultats de vos cours autorisés.",
        path: "/grades",
        icon: "📝"
      },
      {
        title: "Notifications",
        description: "Consulter vos notifications.",
        path: "/notifications",
        icon: "🔔"
      }
    ]
  },

  student: {
    title: "Espace étudiant",
    description: "Consultez vos informations scolaires.",
    cards: [
      {
        title: "Mes cours",
        description: "Consulter vos cours et inscriptions.",
        path: "/courses",
        icon: "📚"
      },
      {
        title: "Mes résultats",
        description: "Consulter vos notes.",
        path: "/grades",
        icon: "📝"
      },
      {
        title: "Notifications",
        description: "Consulter vos notifications.",
        path: "/notifications",
        icon: "🔔"
      }
    ]
  }
};

export default function RoleDashboard() {
  const { user } = useAuth();

  const config = dashboardConfig[user?.role];

  if (!config) {
    return <p>Rôle utilisateur non reconnu.</p>;
  }

  return (
    <section className="role-dashboard">
      <div className="dashboard-heading">
        <p className="eyebrow">SCHOOLDESK</p>

        <h1>{config.title}</h1>

        <p>{config.description}</p>

        <h2>
          Bienvenue, {user?.name || user?.email}
        </h2>
      </div>

      <div className="role-dashboard-grid">
        {config.cards.map((card) => (
          <Link
            to={card.path}
            className="role-dashboard-card"
            key={card.path}
          >
            <span className="role-card-icon">
              {card.icon}
            </span>

            <h3>{card.title}</h3>

            <p>{card.description}</p>

            <span className="role-card-link">
              Accéder →
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}
