import React, { useEffect, useState } from 'react';

import api, { getErrorMessage } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';

export default function Reviews() {
  const { isAdmin } = useAuth();

  const [reviews, setReviews] = useState([]);

  const [options, setOptions] = useState({
    students: [],
    courses: []
  });

  const [form, setForm] = useState({
    student: '',
    course: '',
    rating: '5',
    comment: ''
  });

  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  async function load() {
    try {
      const { data } = await api.get('/reviews');
      setReviews(data);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  useEffect(() => {
    load();

    api.get('/options')
      .then(({ data }) => setOptions(data))
      .catch(err => setError(getErrorMessage(err)));
  }, []);

  async function submit(event) {
    event.preventDefault();

    setError('');
    setMessage('');

    try {
      await api.post('/reviews', {
        ...form,
        rating: Number(form.rating)
      });

      setMessage('Avis enregistré.');

      setForm({
        student: '',
        course: '',
        rating: '5',
        comment: ''
      });

      await load();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  async function remove(id) {
    if (!window.confirm('Supprimer cet avis ?')) {
      return;
    }

    try {
      await api.delete(`/reviews/${id}`);

      setReviews(items =>
        items.filter(item => item._id !== id)
      );

      setMessage('Avis supprimé.');
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  return (
    <div className="page">
      <div className="page-heading">
        <div>
          <p className="eyebrow">RETOURS ET ÉVALUATIONS</p>
          <h1>Avis et évaluations</h1>
          <p className="muted">
            Notes par étoiles et commentaires sur les cours.
          </p>
        </div>
      </div>

      {message && (
        <div className="flash success">{message}</div>
      )}

      {error && (
        <div className="flash error">{error}</div>
      )}

      {isAdmin && (
        <form
          className="panel review-editor"
          onSubmit={submit}
        >
          <div className="panel-heading">
            <div>
              <h3>Ajouter un avis</h3>
              <p>
                Associer un avis à un étudiant et un cours.
              </p>
            </div>
          </div>

          <div className="form-grid">
            <label>
              Étudiant

              <select
                required
                value={form.student}
                onChange={event =>
                  setForm({
                    ...form,
                    student: event.target.value
                  })
                }
              >
                <option value="">Sélectionner...</option>

                {options.students.map(student => (
                  <option
                    key={student._id}
                    value={student._id}
                  >
                    {student.firstName} {student.lastName}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Cours

              <select
                required
                value={form.course}
                onChange={event =>
                  setForm({
                    ...form,
                    course: event.target.value
                  })
                }
              >
                <option value="">Sélectionner...</option>

                {options.courses.map(course => (
                  <option
                    key={course._id}
                    value={course._id}
                  >
                    {course.title}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Note

              <select
                value={form.rating}
                onChange={event =>
                  setForm({
                    ...form,
                    rating: event.target.value
                  })
                }
              >
                {[1, 2, 3, 4, 5].map(number => (
                  <option
                    key={number}
                    value={number}
                  >
                    {number} étoile(s)
                  </option>
                ))}
              </select>
            </label>

            <label className="wide-field">
              Commentaire

              <textarea
                maxLength="1000"
                rows="3"
                value={form.comment}
                onChange={event =>
                  setForm({
                    ...form,
                    comment: event.target.value
                  })
                }
              />
            </label>
          </div>

          <button className="button primary">
            Publier l'avis
          </button>
        </form>
      )}

      <div className="review-grid">
        {reviews.map(review => (
          <article
            className="panel review-card"
            key={review._id}
          >
            <div className="review-top">
              <span className="review-rating">
                {'★'.repeat(review.rating)}
                {'☆'.repeat(5 - review.rating)}
              </span>

              {isAdmin && (
                <button
                  className="text-action delete"
                  onClick={() => remove(review._id)}
                >
                  Supprimer
                </button>
              )}
            </div>

            <h3>{review.course?.title || 'Cours'}</h3>

            <p>
              {review.comment || 'Aucun commentaire.'}
            </p>

            <small>
              {review.student?.firstName} {review.student?.lastName}
              {' · '}
              {new Date(review.createdAt).toLocaleDateString('fr-FR')}
            </small>
          </article>
        ))}

        {reviews.length === 0 && (
          <div className="panel empty-state">
            Aucun avis enregistré.
          </div>
        )}
      </div>
    </div>
  );
}