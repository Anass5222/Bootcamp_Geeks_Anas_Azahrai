
import React, { useEffect, useState } from 'react';

import api, { getErrorMessage } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';

export default function Portal() {
  const { user, isAdmin } = useAuth();

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');

  // Déterminer les données à afficher selon le rôle
  const getResource = () => {
    if (user?.role === 'admin') {
      return {
        endpoint: '/students',
        title: 'Gestion des étudiants',
        type: 'students'
      };
    }

    if (user?.role === 'teacher') {
      return {
        endpoint: '/courses',
        title: 'Mes cours',
        type: 'courses'
      };
    }

    return {
      endpoint: '/courses',
      title: 'Mes cours',
      type: 'courses'
    };
  };

  const resource = getResource();

  // Normaliser les différentes réponses REST
  const extractList = (response, type) => {
    const body = response?.data;

    if (!body) {
      return [];
    }

    // Réponse directe sous forme de tableau
    if (Array.isArray(body)) {
      return body;
    }

    // Réponse enveloppée dans data
    if (Array.isArray(body.data)) {
      return body.data;
    }

    // Réponses paginées de tes contrôleurs
    if (Array.isArray(body[type])) {
      return body[type];
    }

    return [];
  };

  // Charger les données
  const fetchItems = async () => {
    try {
      setLoading(true);
      setError('');

      const response = await api.get(resource.endpoint);

      console.log('Portal API response:', response);
      console.log('Portal API data:', response?.data);

      const list = extractList(response, resource.type);

      setItems(list);

    } catch (err) {
      console.error('Portal API error:', err);
      setError(getErrorMessage(err));
      setItems([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user?.role) {
      fetchItems();
    } else {
      setLoading(false);
    }
  }, [user?.role]);

  // Recherche
  const filteredItems = items.filter((item) => {
    const text = [
      item.firstName,
      item.lastName,
      item.name,
      item.title,
      item.code,
      item.email
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();

    return text.includes(search.toLowerCase());
  });

  // Affichage du nom
  const getItemName = (item) => {
    if (item.firstName || item.lastName) {
      return `${item.firstName || ''} ${item.lastName || ''}`.trim();
    }

    return item.title || item.name || item.code || 'Sans titre';
  };

  if (loading) {
    return (
      <div className="page">
        <h2>Chargement...</h2>
        <p>Récupération des données depuis le serveur.</p>
      </div>
    );
  }

  return (
    <div className="page">

      {/* En-tête */}
      <div className="page-heading">
        <div>
          <p className="eyebrow">ESPACE PERSONNEL</p>

          <h1>{resource.title}</h1>

          <p className="muted">
            Bienvenue {user?.name || 'Utilisateur'}.
          </p>
        </div>

        <button
          type="button"
          className="btn btn-primary"
          onClick={fetchItems}
        >
          Actualiser
        </button>
      </div>

      {/* Erreur */}
      {error && (
        <div className="flash error">
          {error}
        </div>
      )}

      {/* Recherche */}
      <div className="panel">
        <label htmlFor="portal-search">
          Rechercher
        </label>

        <input
          id="portal-search"
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Rechercher..."
        />

        <p className="muted">
          {filteredItems.length} résultat(s)
        </p>
      </div>

      {/* Liste */}
      <section className="portal-list">

        {filteredItems.length === 0 ? (
          <div className="panel">
            <h3>Aucune donnée disponible</h3>

            <p className="muted">
              Aucun résultat trouvé pour cette recherche.
            </p>
          </div>
        ) : (
          filteredItems.map((item) => (
            <article
              className="panel portal-item"
              key={item._id}
            >
              <div>
                <h3>{getItemName(item)}</h3>

                {item.email && (
                  <p>{item.email}</p>
                )}

                {item.code && (
                  <p>Code : {item.code}</p>
                )}

                {item.level && (
                  <p>Niveau : {item.level}</p>
                )}

                {item.specialization && (
                  <p>
                    Spécialité : {item.specialization}
                  </p>
                )}

                {item.description && (
                  <p>{item.description}</p>
                )}
              </div>

              <span className="status-badge">
                {item.status || 'Actif'}
              </span>
            </article>
          ))
        )}

      </section>

    </div>
  );
}
