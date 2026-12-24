import { useState } from 'react';

export function ShareModal({ list, onShare, onUnshare, onClose }) {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !email.includes('@')) {
      setError('Podaj poprawny adres e-mail użytkownika.');
      return;
    }
    setSubmitting(true);
    try {
      await onShare(email.trim());
      setEmail('');
    } catch (err) {
      setError(err.message || 'Nie udało się udostępnić listy.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" data-testid="share-modal">
      <div className="modal">
        <div className="modal-header">
          <h3>Udostępnij listę</h3>
          <button type="button" className="btn btn-secondary btn-sm" onClick={onClose}>
            Zamknij
          </button>
        </div>

        <p className="muted" style={{ fontSize: '0.88rem', marginTop: 0 }}>
          Osoby współdzielące mogą oznaczać zakupione produkty, ale nie mogą dodawać ani usuwać
          pozycji.
        </p>

        {error && (
          <div className="alert alert-error" role="alert" data-testid="share-error">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
          <input
            type="email"
            className="form-control"
            placeholder="Adres e-mail znajomego"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            data-testid="share-email-input"
          />
          <button type="submit" className="btn" disabled={submitting} data-testid="share-submit">
            Dodaj
          </button>
        </form>

        <div>
          <strong style={{ fontSize: '0.9rem' }}>Osoby z dostępem:</strong>
          {(!list.sharedWith || list.sharedWith.length === 0) ? (
            <p className="empty-state">Lista nie jest jeszcze nikomu udostępniona.</p>
          ) : (
            list.sharedWith.map((person) => (
              <div key={person.id} className="share-user-row">
                <div>
                  <strong>{person.name}</strong>{' '}
                  <span className="muted">({person.email})</span>
                </div>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => onUnshare(person.id)}
                  data-testid={`unshare-user-${person.id}`}
                >
                  Cofnij
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
