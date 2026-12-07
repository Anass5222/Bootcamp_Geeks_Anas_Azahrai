
import React, { useCallback, useEffect, useState } from 'react';
import api, { getErrorMessage } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';

export default function CrudPage({
  title,
  resource,
  fields,
  columns,
  description
}) {
  const { isAdmin } = useAuth();

  const [items, setItems] = useState([]);
  const [options, setOptions] = useState({
    students: [],
    teachers: [],
    courses: []
  });

  const [search, setSearch] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');

  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({});
  const [busy, setBusy] = useState(false);

  const [flash, setFlash] = useState({
    type: '',
    text: ''
  });

  const showMessage = (text, type = 'success') => {
    setFlash({ type, text });

    window.setTimeout(() => {
      setFlash({ type: '', text: '' });
    }, 4500);
  };

  // Extraction compatible avec les réponses paginées du backend.
  const extractList = (response) => {
    const body = response?.data;

    if (Array.isArray(body)) return body;

    if (Array.isArray(body?.data)) return body.data;

    return [];
  };

  const loadList = useCallback(async () => {
    setLoading(true);

    try {
      const response = await api.get(`/${resource}`, {
        params: {
          page,
          search,
          from,
          to
        }
      });

      const data = response?.data;

      setItems(extractList(response));
      setTotal(Number(data?.total) || 0);
      setTotalPages(
        Math.max(1, Number(data?.totalPages) || 1)
      );
    } catch (error) {
      showMessage(getErrorMessage(error), 'error');
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [resource, page, search, from, to]);

  useEffect(() => {
    loadList();
  }, [loadList]);

  // Charger les données des listes déroulantes.
  useEffect(() => {
    let active = true;

    async function loadOptions() {
      if (!fields.some((field) => field.optionsKey)) {
        return;
      }

      try {
        const response = await api.get('/options');

        if (active) {
          setOptions(response?.data || {
            students: [],
            teachers: [],
            courses: []
          });
        }
      } catch (error) {
        if (active) {
          showMessage(getErrorMessage(error), 'error');
        }
      }
    }

    loadOptions();

    return () => {
      active = false;
    };
  }, [fields]);

  function initialForm() {
    const values = {};

    fields.forEach((field) => {
      if (field.type === 'multiselect') {
        values[field.name] = [];
      } else if (field.defaultValue !== undefined) {
        values[field.name] = field.defaultValue;
      } else {
        values[field.name] = '';
      }
    });

    return values;
  }

  function openCreate() {
    setEditingId(null);
    setForm(initialForm());
    setFormOpen(true);
  }

  function openEdit(item) {
    const values = {};

    fields.forEach((field) => {
      let value = item[field.name];

      if (
        value &&
        typeof value === 'object' &&
        !Array.isArray(value) &&
        ['teacher', 'student', 'course'].includes(field.name)
      ) {
        value = value._id;
      }

      if (field.type === 'multiselect') {
        value = (value || []).map((entry) =>
          typeof entry === 'object' ? entry._id : entry
        );
      }

      if (field.type === 'tags') {
        value = (value || []).join(', ');
      }

      if (field.type === 'date' && value) {
        value = new Date(value).toISOString().slice(0, 10);
      }

      if (field.type === 'file') {
        value = null;
      }

      values[field.name] = value ?? '';
    });

    setEditingId(item._id);
    setForm(values);
    setFormOpen(true);
  }

  function handleFieldChange(field, event) {
    const target = event.target;

    if (field.type === 'multiselect') {
      const values = Array.from(
        target.selectedOptions,
        (option) => option.value
      );

      setForm((current) => ({
        ...current,
        [field.name]: values
      }));

      return;
    }

    setForm((current) => ({
      ...current,
      [field.name]:
        field.type === 'file'
          ? target.files?.[0] || null
          : target.value
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (!isAdmin) return;

    setBusy(true);

    try {
      const payload = {};

      for (const field of fields) {
        let value = form[field.name];

        if (field.type === 'file') continue;

        if (field.type === 'number' && value !== '') {
          value = Number(value);
        }

        if (field.type === 'tags') {
          value = String(value || '')
            .split(',')
            .map((tag) => tag.trim())
            .filter(Boolean);
        }

        if (field.type === 'multiselect') {
          value = Array.isArray(value) ? value : [];
        }

        payload[field.name] = value;
      }

      // Upload de l'image du cours.
      const selectedFile =
        form.image instanceof File ? form.image : null;

      if (selectedFile) {
        const imageForm = new FormData();
        imageForm.append('image', selectedFile);

        const imageResponse = await api.post(
          '/upload',
          imageForm,
          {
            headers: {
              'Content-Type': 'multipart/form-data'
            }
          }
        );

        payload.image = imageResponse?.data?.url;
      }

      if (editingId) {
        await api.put(
          `/${resource}/${editingId}`,
          payload
        );
      } else {
        await api.post(`/${resource}`, payload);
      }

      setFormOpen(false);
      setEditingId(null);

      showMessage(
        editingId
          ? 'Modification enregistrée.'
          : 'Nouvel élément créé.'
      );

      await loadList();
    } catch (error) {
      showMessage(getErrorMessage(error), 'error');
    } finally {
      setBusy(false);
    }
  }

  async function removeItem(item) {
    if (!isAdmin) return;

    const label =
      item.title ||
      `${item.firstName || ''} ${item.lastName || ''}`.trim() ||
      'cet élément';

    const confirmed = window.confirm(
      `Supprimer « ${label} » ? Cette action peut aussi supprimer des données liées.`
    );

    if (!confirmed) return;

    try {
      await api.delete(`/${resource}/${item._id}`);

      showMessage('Élément supprimé.');

      if (items.length === 1 && page > 1) {
        setPage((current) => current - 1);
      } else {
        await loadList();
      }
    } catch (error) {
      showMessage(getErrorMessage(error), 'error');
    }
  }

  async function exportCSV() {
    try {
      const response = await api.get(
        '/import-export/students.csv',
        { responseType: 'blob' }
      );

      const blob = response.data;
      const url = URL.createObjectURL(blob);

      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = 'students.csv';
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();

      URL.revokeObjectURL(url);
    } catch (error) {
      showMessage(getErrorMessage(error), 'error');
    }
  }

  async function importCSV(event) {
    const file = event.target.files?.[0];

    if (!file) return;

    try {
      const csv = await file.text();

      const response = await api.post(
        '/import-export/students.csv',
        { csv }
      );

      const imported = response?.data?.imported || 0;

      showMessage(`${imported} étudiant(s) importé(s).`);

      await loadList();
    } catch (error) {
      showMessage(getErrorMessage(error), 'error');
    } finally {
      event.target.value = '';
    }
  }

  return (
    <div className="page">
      <div className="page-heading">
        <div>
          <p className="eyebrow">GESTION DES DONNÉES</p>
          <h1>{title}</h1>
          <p className="muted">{description}</p>
        </div>

        {isAdmin && (
          <button
            className="button primary"
            onClick={openCreate}
          >
            ＋ Ajouter
          </button>
        )}
      </div>

      {flash.text && (
        <div className={`flash ${flash.type}`}>
          {flash.text}
        </div>
      )}

      <section className="panel filters-panel">
        <div className="search-box">
          <span>⌕</span>

          <input
            type="search"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
            placeholder={`Rechercher ${title.toLowerCase()}...`}
          />
        </div>

        <label className="filter-field">
          Créé à partir du

          <input
            type="date"
            value={from}
            onChange={(event) => {
              setFrom(event.target.value);
              setPage(1);
            }}
          />
        </label>

        <label className="filter-field">
          Jusqu'au

          <input
            type="date"
            value={to}
            onChange={(event) => {
              setTo(event.target.value);
              setPage(1);
            }}
          />
        </label>

        {resource === 'students' && isAdmin && (
          <div className="file-actions">
            <button
              className="button secondary"
              onClick={exportCSV}
            >
              Exporter CSV
            </button>

            <label className="button secondary file-label">
              Importer CSV

              <input
                type="file"
                accept=".csv,text/csv"
                onChange={importCSV}
                hidden
              />
            </label>
          </div>
        )}
      </section>

      {formOpen && isAdmin && (
        <form
          className="panel editor-panel"
          onSubmit={handleSubmit}
        >
          <div className="panel-heading">
            <div>
              <p className="eyebrow">FORMULAIRE</p>

              <h3>
                {editingId ? 'Modifier' : 'Ajouter'} — {title}
              </h3>
            </div>

            <button
              type="button"
              className="icon-button"
              onClick={() => setFormOpen(false)}
            >
              ✕
            </button>
          </div>

          <div className="form-grid">
            {fields.map((field) => (
              <label
                key={field.name}
                className={field.wide ? 'wide-field' : ''}
              >
                {field.label}

                {field.required && (
                  <span className="required-mark"> *</span>
                )}

                {field.type === 'textarea' ? (
                  <textarea
                    required={field.required}
                    value={form[field.name] ?? ''}
                    maxLength={field.maxLength || undefined}
                    onChange={(event) =>
                      handleFieldChange(field, event)
                    }
                    rows="3"
                  />
                ) : field.type === 'select' ? (
                  <select
                    required={field.required}
                    value={form[field.name] ?? ''}
                    onChange={(event) =>
                      handleFieldChange(field, event)
                    }
                  >
                    <option value="">Sélectionner...</option>

                    {(options[field.optionsKey] || []).map(
                      (option) => (
                        <option
                          key={option._id}
                          value={option._id}
                        >
                          {field.optionLabel
                            ? field.optionLabel(option)
                            : `${option.firstName || ''} ${option.lastName || ''}`.trim() ||
                              option.title}
                        </option>
                      )
                    )}
                  </select>
                ) : field.type === 'multiselect' ? (
                  <select
                    multiple
                    value={form[field.name] || []}
                    onChange={(event) =>
                      handleFieldChange(field, event)
                    }
                  >
                    {(options[field.optionsKey] || []).map(
                      (option) => (
                        <option
                          key={option._id}
                          value={option._id}
                        >
                          {field.optionLabel
                            ? field.optionLabel(option)
                            : `${option.firstName || ''} ${option.lastName || ''}`.trim() ||
                              option.title}
                        </option>
                      )
                    )}
                  </select>
                ) : (
                  <input
                    required={field.required}
                    type={
                      field.type === 'tags'
                        ? 'text'
                        : field.type
                    }
                    min={field.min}
                    max={field.max}
                    maxLength={field.maxLength || undefined}
                    step={field.step}
                    accept={
                      field.type === 'file'
                        ? 'image/*'
                        : undefined
                    }
                    onChange={(event) =>
                      handleFieldChange(field, event)
                    }
                    value={
                      field.type === 'file'
                        ? undefined
                        : form[field.name] ?? ''
                    }
                    placeholder={field.placeholder || ''}
                  />
                )}

                {field.help && (
                  <small className="field-help">
                    {field.help}
                  </small>
                )}
              </label>
            ))}
          </div>

          <div className="form-actions">
            <button
              className="button primary"
              disabled={busy}
            >
              {busy ? 'Enregistrement...' : 'Enregistrer'}
            </button>

            <button
              type="button"
              className="button secondary"
              onClick={() => setFormOpen(false)}
            >
              Annuler
            </button>
          </div>
        </form>
      )}

      <section className="panel table-panel">
        <div className="table-meta">
          <span>
            <strong>{total}</strong> résultat(s)
          </span>

          <span>6 éléments par page</span>
        </div>

        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                {columns.map((column) => (
                  <th key={column.label}>{column.label}</th>
                ))}

                {isAdmin && <th>Actions</th>}
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td
                    colSpan={columns.length + (isAdmin ? 1 : 0)}
                    className="empty-state"
                  >
                    Chargement...
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td
                    colSpan={columns.length + (isAdmin ? 1 : 0)}
                    className="empty-state"
                  >
                    Aucun résultat trouvé.
                  </td>
                </tr>
              ) : (
                items.map((item) => (
                  <tr key={item._id}>
                    {columns.map((column) => (
                      <td key={column.label}>
                        {column.render
                          ? column.render(item)
                          : item[column.key]}
                      </td>
                    ))}

                    {isAdmin && (
                      <td>
                        <div className="row-actions">
                          <button
                            className="text-action edit"
                            onClick={() => openEdit(item)}
                          >
                            Modifier
                          </button>

                          <button
                            className="text-action delete"
                            onClick={() => removeItem(item)}
                          >
                            Supprimer
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="pagination">
          <span>
            Page {page} sur {totalPages}
          </span>

          <div>
            <button
              className="button secondary small-button"
              disabled={page <= 1}
              onClick={() =>
                setPage((value) => value - 1)
              }
            >
              ← Précédent
            </button>

            <button
              className="button secondary small-button"
              disabled={page >= totalPages}
              onClick={() =>
                setPage((value) => value + 1)
              }
            >
              Suivant →
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
