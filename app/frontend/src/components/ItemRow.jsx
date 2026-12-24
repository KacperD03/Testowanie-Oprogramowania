import { useState } from 'react';
import { formatQuantity } from '../utils/formatters';

export function ItemRow({
  item,
  isOwner,
  units = ['szt.', 'kg', 'g', 'l', 'ml', 'opak.', 'but.', 'pęczek'],
  onToggle,
  onUpdate,
  onDelete,
  onPreviewImage,
}) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(item.name);
  const [quantity, setQuantity] = useState(String(item.quantity));
  const [unit, setUnit] = useState(item.unit);

  const handleSave = async (e) => {
    e.preventDefault();
    if (!name.trim() || Number(quantity) <= 0) return;
    await onUpdate(item.id, {
      name: name.trim(),
      quantity: Number(quantity),
      unit,
    });
    setEditing(false);
  };

  if (editing && isOwner) {
    return (
      <li className="item-row" data-testid={`item-edit-row-${item.id}`}>
        <form onSubmit={handleSave} style={{ display: 'flex', gap: 8, width: '100%', flexWrap: 'wrap' }}>
          <input
            type="text"
            className="form-control"
            style={{ flex: '2 1 160px' }}
            value={name}
            onChange={(e) => setName(e.target.value)}
            aria-label="Nazwa produktu"
            data-testid={`edit-item-name-${item.id}`}
          />
          <input
            type="number"
            step="any"
            min="0.01"
            className="form-control"
            style={{ width: 90 }}
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            aria-label="Ilość"
            data-testid={`edit-item-quantity-${item.id}`}
          />
          <select
            className="form-control"
            style={{ width: 100 }}
            value={unit}
            onChange={(e) => setUnit(e.target.value)}
            aria-label="Jednostka"
            data-testid={`edit-item-unit-${item.id}`}
          >
            {units.map((u) => (
              <option key={u} value={u}>
                {u}
              </option>
            ))}
          </select>
          <button type="submit" className="btn btn-sm" data-testid={`save-item-${item.id}`}>
            Zapisz
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => {
              setName(item.name);
              setQuantity(String(item.quantity));
              setUnit(item.unit);
              setEditing(false);
            }}
          >
            Anuluj
          </button>
        </form>
      </li>
    );
  }

  return (
    <li
      className={`item-row${item.purchased ? ' item-purchased' : ''}`}
      data-testid={`item-row-${item.id}`}
      data-purchased={item.purchased ? 'true' : 'false'}
    >
      <div className="item-main">
        <input
          type="checkbox"
          className="item-checkbox"
          checked={Boolean(item.purchased)}
          onChange={() => onToggle(item)}
          aria-label={`Oznacz jako kupione: ${item.name}`}
          data-testid={`item-checkbox-${item.id}`}
        />

        {item.imageUrl && (
          <img
            src={item.imageUrl}
            alt={item.name}
            className="item-thumb"
            onClick={() => onPreviewImage && onPreviewImage(item)}
            data-testid={`item-image-${item.id}`}
          />
        )}

        <div className="item-text">
          <span
            className="item-name"
            style={{ textDecoration: item.purchased ? 'line-through' : 'none' }}
            data-testid={`item-name-${item.id}`}
          >
            {item.name}
          </span>
          <span className="item-qty">{formatQuantity(item.quantity, item.unit)}</span>
        </div>
      </div>

      {isOwner && (
        <div className="item-actions">
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setEditing(true)}
            data-testid={`edit-item-${item.id}`}
          >
            Edytuj
          </button>
          <button
            type="button"
            className="btn btn-danger btn-sm"
            onClick={() => onDelete(item)}
            data-testid={`delete-item-${item.id}`}
          >
            Usuń
          </button>
        </div>
      )}
    </li>
  );
}
