import { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '../api';
import { useAuth } from '../context/AuthContext';
import { ShoppingListCard } from '../components/ShoppingListCard';

function getTodayIso() {
  return new Date().toISOString().slice(0, 10);
}

export function DashboardPage() {
  const { lastListEvent } = useAuth();
  const [owned, setOwned] = useState([]);
  const [shared, setShared] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [editingId, setEditingId] = useState(null);
  const [title, setTitle] = useState('');
  const [plannedDate, setPlannedDate] = useState(getTodayIso());
  const [description, setDescription] = useState('');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadLists = useCallback(async () => {
    try {
      const data = await apiRequest('/api/lists');
      setOwned(data.owned || []);
      setShared(data.shared || []);
      setError('');
    } catch (err) {
      setError(err.message || 'Nie udało się pobrać list zakupów.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadLists();
  }, [loadLists]);

  useEffect(() => {
    if (lastListEvent) {
      loadLists();
    }
  }, [lastListEvent, loadLists]);

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setPlannedDate(getTodayIso());
    setDescription('');
    setFormError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    if (!title.trim()) {
      setFormError('Nazwa listy jest wymagana.');
      return;
    }
    if (!plannedDate) {
      setFormError('Podaj sugerowaną datę zakupu.');
      return;
    }

    setSubmitting(true);
    try {
      if (editingId) {
        await apiRequest(`/api/lists/${editingId}`, {
          method: 'PUT',
          body: { title: title.trim(), plannedDate, description: description.trim() },
        });
      } else {
        await apiRequest('/api/lists', {
          method: 'POST',
          body: { title: title.trim(), plannedDate, description: description.trim() },
        });
      }
      resetForm();
      await loadLists();
    } catch (err) {
      setFormError(err.message || 'Nie udało się zapisać listy.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = (list) => {
    setEditingId(list.id);
    setTitle(list.title);
    setPlannedDate(list.plannedDate);
    setDescription(list.description || '');
    setFormError('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (list) => {
    if (!window.confirm(`Czy na pewno chcesz usunąć listę „${list.title}”?`)) {
      return;
    }
    try {
      await apiRequest(`/api/lists/${list.id}`, { method: 'DELETE' });
      if (editingId === list.id) {
        resetForm();
      }
      await loadLists();
    } catch (err) {
      setError(err.message || 'Nie udało się usunąć listy.');
    }
  };

  return (
    <main className="container">
      <section className="card">
        <h2 style={{ margin: '0 0 12px', fontSize: '1.15rem' }}>
          {editingId ? 'Edytuj listę zakupów' : 'Nowa lista zakupów'}
        </h2>

        {formError && (
          <div className="alert alert-error" role="alert" data-testid="list-form-error">
            {formError}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate data-testid="list-form">
          <div className="form-row-2">
            <div className="form-group">
              <label htmlFor="list-title">Nazwa listy</label>
              <input
                id="list-title"
                type="text"
                className="form-control"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="np. Zakupy na weekend"
                data-testid="list-title-input"
              />
            </div>

            <div className="form-group">
              <label htmlFor="list-date">Sugerowana data zakupu</label>
              <input
                id="list-date"
                type="date"
                className="form-control"
                value={plannedDate}
                onChange={(e) => setPlannedDate(e.target.value)}
                data-testid="list-date-input"
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="list-desc">Opis (opcjonalnie)</label>
            <input
              id="list-desc"
              type="text"
              className="form-control"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Krótka notatka dotycząca zakupów"
              data-testid="list-desc-input"
            />
          </div>

          <div style={{ display: 'flex', gap: 8 }}>
            <button type="submit" className="btn" disabled={submitting} data-testid="list-submit">
              {editingId ? 'Zapisz zmiany' : 'Utwórz listę'}
            </button>
            {editingId && (
              <button type="button" className="btn btn-secondary" onClick={resetForm}>
                Anuluj
              </button>
            )}
          </div>
        </form>
      </section>

      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}

      <h2 className="section-heading">Moje listy zakupów</h2>
      {loading ? (
        <p className="muted">Ładowanie list...</p>
      ) : owned.length === 0 ? (
        <p className="empty-state">Nie masz jeszcze własnych list zakupów.</p>
      ) : (
        <div className="list-grid" data-testid="owned-lists">
          {owned.map((list) => (
            <ShoppingListCard
              key={list.id}
              list={list}
              onEdit={handleEdit}
              onDelete={handleDelete}
            />
          ))}
        </div>
      )}

      <h2 className="section-heading">Udostępnione dla mnie</h2>
      {loading ? (
        <p className="muted">Ładowanie list...</p>
      ) : shared.length === 0 ? (
        <p className="empty-state">Nikt nie udostępnił Ci jeszcze listy zakupów.</p>
      ) : (
        <div className="list-grid" data-testid="shared-lists">
          {shared.map((list) => (
            <ShoppingListCard key={list.id} list={list} />
          ))}
        </div>
      )}
    </main>
  );
}
