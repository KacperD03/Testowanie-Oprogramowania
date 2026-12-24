import { useState } from 'react';
import { Link } from 'react-router-dom';

export function Header({
  user,
  notifications = [],
  unreadCount = 0,
  onLogout,
  onMarkAllRead,
}) {
  const [open, setOpen] = useState(false);

  const toggleDropdown = () => {
    const next = !open;
    setOpen(next);
    if (next && unreadCount > 0 && onMarkAllRead) {
      onMarkAllRead();
    }
  };

  return (
    <header className="header">
      <div className="header-inner">
        <Link to="/" className="brand" data-testid="app-brand">
          Lista Zakupów
        </Link>

        {user && (
          <div className="header-actions">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={toggleDropdown}
              data-testid="notifications-toggle"
              aria-label="Powiadomienia"
            >
              Powiadomienia
              {unreadCount > 0 && (
                <span className="badge-count" data-testid="notifications-count">
                  {unreadCount}
                </span>
              )}
            </button>

            {open && (
              <div className="notif-dropdown" data-testid="notifications-dropdown">
                <div className="notif-header">
                  <strong>Ostatnie zmiany</strong>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => setOpen(false)}
                  >
                    Zamknij
                  </button>
                </div>
                {notifications.length === 0 ? (
                  <p className="empty-state">Brak powiadomień.</p>
                ) : (
                  notifications.map((n) => (
                    <div
                      key={n.id}
                      className={`notif-item${n.read ? '' : ' unread'}`}
                      data-testid="notification-item"
                    >
                      <div>{n.message}</div>
                      {n.createdAt && (
                        <div className="notif-time">
                          {new Date(n.createdAt).toLocaleString('pl-PL')}
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            )}

            <div className="user-info">
              <div className="user-name">{user.name}</div>
              <div className="user-email" data-testid="header-user-email">
                {user.email}
              </div>
            </div>

            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={onLogout}
              data-testid="logout-button"
            >
              Wyloguj
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
