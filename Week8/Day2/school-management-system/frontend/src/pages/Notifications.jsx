import React, {
  useCallback,
  useEffect,
  useState
} from 'react';

import api, { getErrorMessage } from '../api.js';

export default function Notifications() {
  const [items, setItems] = useState([]);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const { data } = await api.get('/notifications');
      setItems(data);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }, []);

  useEffect(() => {
    load();

    const timer = window.setInterval(load, 20000);

    return () => window.clearInterval(timer);
  }, [load]);

  async function markRead(id) {
    try {
      await api.patch(`/notifications/${id}/read`);
      await load();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  return (
    <div className="page">
      <div className="page-heading">
        <div>
          <p className="eyebrow">CENTRE D'ACTIVITÉ</p>
          <h1>Notifications</h1>
          <p className="muted">
            Messages liés aux actions de gestion.
          </p>
        </div>

        <button
          className="button secondary"
          onClick={load}
        >
          Actualiser
        </button>
      </div>

      {error && (
        <div className="flash error">{error}</div>
      )}

      <div className="notification-list">
        {items.map(item => (
          <article
            className={`panel notification-item ${item.read ? 'is-read' : ''}`}
            key={item._id}
          >
            <div className={`notification-dot ${item.type}`} />

            <div className="notification-content">
              <strong>{item.message}</strong>

              <small>
                {new Date(item.createdAt).toLocaleString('fr-FR')}
              </small>
            </div>

            {!item.read && (
              <button
                className="button secondary small-button"
                onClick={() => markRead(item._id)}
              >
                Marquer comme lue
              </button>
            )}
          </article>
        ))}

        {items.length === 0 && (
          <div className="panel empty-state">
            Aucune notification pour le moment.
          </div>
        )}
      </div>
    </div>
  );
}