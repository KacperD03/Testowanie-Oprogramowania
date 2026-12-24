import { Link } from 'react-router-dom';
import { calculateProgress, formatPolishDate, isDateOverdue } from '../utils/formatters';

export function ShoppingListCard({ list, onEdit, onDelete }) {
  const isOwner = list.role === 'owner';
  const progress = calculateProgress(list.purchasedItems, list.totalItems);
  const overdue =
    list.totalItems > list.purchasedItems && isDateOverdue(list.plannedDate);

  return (
    <article className="list-card" data-testid={`list-card-${list.id}`}>
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'start' }}>
          <h3 className="list-card-title">
            <Link to={`/lists/${list.id}`}>{list.title}</Link>
          </h3>
          {isOwner ? (
            list.sharedCount > 0 ? (
              <span className="badge badge-blue">Współdzielona ({list.sharedCount})</span>
            ) : (
              <span className="badge badge-gray">Prywatna</span>
            )
          ) : (
            <span className="badge badge-warn">Udostępniona</span>
          )}
        </div>

        <div className="list-card-meta">
          <span>
            Planowana data: <strong>{formatPolishDate(list.plannedDate)}</strong>{' '}
            {overdue && <span className="badge badge-danger">Po terminie</span>}
          </span>
          {!isOwner && <span>Właściciel: {list.ownerName}</span>}
          {list.description && <span>{list.description}</span>}
          <span>{progress.label}</span>
        </div>

        <div className="progress-bar">
          <div className="progress-fill" style={{ width: `${progress.percent}%` }} />
        </div>
      </div>

      <div className="list-card-actions">
        <Link to={`/lists/${list.id}`} className="btn btn-sm" data-testid={`open-list-${list.id}`}>
          Otwórz
        </Link>
        {isOwner && (
          <>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => onEdit && onEdit(list)}
              data-testid={`edit-list-${list.id}`}
            >
              Edytuj
            </button>
            <button
              type="button"
              className="btn btn-danger btn-sm"
              onClick={() => onDelete && onDelete(list)}
              data-testid={`delete-list-${list.id}`}
            >
              Usuń
            </button>
          </>
        )}
      </div>
    </article>
  );
}
