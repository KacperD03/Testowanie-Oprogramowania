import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { apiRequest } from '../api';
import { useAuth } from '../context/AuthContext';
import { AddItemForm } from '../components/AddItemForm';
import { ItemRow } from '../components/ItemRow';
import { ShareModal } from '../components/ShareModal';
import { calculateProgress, formatPolishDate } from '../utils/formatters';

export function ListDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { lastListEvent } = useAuth();

  const [list, setList] = useState(null);
  const [meta, setMeta] = useState({ popularProducts: [], units: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [itemError, setItemError] = useState('');
  const [addingItem, setAddingItem] = useState(false);
  const [showShare, setShowShare] = useState(false);
  const [previewItem, setPreviewItem] = useState(null);

  const loadList = useCallback(async () => {
    try {
      const data = await apiRequest(`/api/lists/${id}`);
      setList(data);
      setError('');
    } catch (err) {
      setError(err.message || 'Nie udało się załadować listy.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadList();
  }, [loadList]);

  useEffect(() => {
    apiRequest('/api/meta/products')
      .then((data) => setMeta(data))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!lastListEvent) return;
    if (Number(lastListEvent.listId) === Number(id)) {
      if (lastListEvent.eventType === 'list_deleted') {
        navigate('/', { replace: true });
      } else {
        loadList();
      }
    }
  }, [lastListEvent, id, loadList, navigate]);

  const handleAddItem = async (formData) => {
    setItemError('');
    setAddingItem(true);
    try {
      await apiRequest(`/api/lists/${id}/items`, {
        method: 'POST',
        body: formData,
      });
      await loadList();
      return true;
    } catch (err) {
      setItemError(err.message || 'Nie udało się dodać produktu.');
      return false;
    } finally {
      setAddingItem(false);
    }
  };

  const handleToggleItem = async (item) => {
    try {
      await apiRequest(`/api/lists/${id}/items/${item.id}/toggle`, {
        method: 'PATCH',
        body: { purchased: !item.purchased },
      });
      await loadList();
    } catch (err) {
      setError(err.message || 'Nie udało się zmienić statusu produktu.');
    }
  };

  const handleUpdateItem = async (itemId, payload) => {
    try {
      await apiRequest(`/api/lists/${id}/items/${itemId}`, {
        method: 'PUT',
        body: payload,
      });
      await loadList();
    } catch (err) {
      setError(err.message || 'Nie udało się zaktualizować produktu.');
    }
  };

  const handleDeleteItem = async (item) => {
    try {
      await apiRequest(`/api/lists/${id}/items/${item.id}`, {
        method: 'DELETE',
      });
      await loadList();
    } catch (err) {
      setError(err.message || 'Nie udało się usunąć produktu.');
    }
  };

  const handleShare = async (email) => {
    const updated = await apiRequest(`/api/lists/${id}/shares`, {
      method: 'POST',
      body: { email },
    });
    setList(updated);
  };

  const handleUnshare = async (userId) => {
    const updated = await apiRequest(`/api/lists/${id}/shares/${userId}`, {
      method: 'DELETE',
    });
    setList(updated);
  };

  if (loading) {
    return (
      <main className="container">
        <p className="muted">Ładowanie szczegółów listy...</p>
      </main>
    );
  }

  if (!list) {
    return (
      <main className="container">
        <div className="alert alert-error">{error || 'Nie znaleziono listy.'}</div>
        <Link to="/" className="btn btn-secondary">
          Wróć do list
        </Link>
      </main>
    );
  }

  const isOwner = list.role === 'owner';
  const progress = calculateProgress(list.purchasedItems, list.totalItems);

  return (
    <main className="container">
      <div style={{ marginBottom: 12 }}>
        <Link to="/">&larr; Wróć do moich list</Link>
      </div>

      <section className="card">
        <div className="detail-header">
          <div>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <span className={`badge ${isOwner ? 'badge-blue' : 'badge-warn'}`}>
                {isOwner ? 'Właściciel' : 'Udostępniona'}
              </span>
              <span className="muted" style={{ fontSize: '0.88rem' }}>
                Planowana data: <strong>{formatPolishDate(list.plannedDate)}</strong>
              </span>
            </div>
            <h1 data-testid="detail-list-title">{list.title}</h1>
            {list.description && <p className="muted" style={{ margin: '0 0 6px' }}>{list.description}</p>}
            {!isOwner && (
              <p className="muted" style={{ fontSize: '0.88rem', margin: 0 }}>
                Właściciel listy: {list.ownerName} ({list.ownerEmail})
              </p>
            )}
          </div>

          {isOwner && (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setShowShare(true)}
              data-testid="open-share-modal"
            >
              Udostępnij ({list.sharedWith ? list.sharedWith.length : 0})
            </button>
          )}
        </div>

        <div style={{ marginTop: 14 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.86rem' }}>
            <span>Postęp zakupów</span>
            <strong>{progress.label}</strong>
          </div>
          <div className="progress-bar">
            <div className="progress-fill" style={{ width: `${progress.percent}%` }} />
          </div>
        </div>
      </section>

      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}

      {isOwner ? (
        <section className="card">
          <h2 style={{ margin: '0 0 12px', fontSize: '1.1rem' }}>Dodaj produkt</h2>
          <AddItemForm
            popularProducts={meta.popularProducts.length ? meta.popularProducts : undefined}
            units={meta.units.length ? meta.units : undefined}
            onSubmit={handleAddItem}
            submitting={addingItem}
            serverError={itemError}
          />
        </section>
      ) : (
        <div className="alert alert-info" data-testid="shared-user-notice">
          Lista udostępniona – możesz oznaczać zrealizowane zakupy (bez możliwości dodawania ani
          usuwania pozycji).
        </div>
      )}

      <section className="card">
        <h2 style={{ margin: '0 0 8px', fontSize: '1.1rem' }}>Produkty na liście</h2>
        {list.items.length === 0 ? (
          <p className="empty-state">Ta lista nie zawiera jeszcze żadnych produktów.</p>
        ) : (
          <ul className="item-list" data-testid="items-list">
            {list.items.map((item) => (
              <ItemRow
                key={item.id}
                item={item}
                isOwner={isOwner}
                units={meta.units.length ? meta.units : undefined}
                onToggle={handleToggleItem}
                onUpdate={handleUpdateItem}
                onDelete={handleDeleteItem}
                onPreviewImage={setPreviewItem}
              />
            ))}
          </ul>
        )}
      </section>

      {showShare && (
        <ShareModal
          list={list}
          onShare={handleShare}
          onUnshare={handleUnshare}
          onClose={() => setShowShare(false)}
        />
      )}

      {previewItem && (
        <div
          className="modal-backdrop"
          onClick={() => setPreviewItem(null)}
          role="dialog"
          aria-modal="true"
        >
          <div className="modal" onClick={(e) => e.stopPropagation()} style={{ textAlign: 'center' }}>
            <div className="modal-header">
              <h3>{previewItem.name}</h3>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setPreviewItem(null)}
              >
                Zamknij
              </button>
            </div>
            <img
              src={previewItem.imageUrl}
              alt={previewItem.name}
              style={{ maxWidth: '100%', maxHeight: '65vh', borderRadius: 6 }}
            />
          </div>
        </div>
      )}
    </main>
  );
}
