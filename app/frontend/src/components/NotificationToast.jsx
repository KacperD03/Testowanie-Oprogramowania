export function NotificationToast({ message, onClose }) {
  if (!message) return null;
  return (
    <div className="toast" role="status" data-testid="notification-toast">
      <span>{message}</span>
      {onClose && (
        <button
          type="button"
          className="toast-close"
          onClick={onClose}
          aria-label="Zamknij powiadomienie"
        >
          ×
        </button>
      )}
    </div>
  );
}
