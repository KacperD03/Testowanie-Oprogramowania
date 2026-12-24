import { useRef, useState } from 'react';

const DEFAULT_POPULAR = ['Chleb', 'Mleko', 'Woda', 'Ser', 'Masło', 'Jajka'];
const DEFAULT_UNITS = ['szt.', 'kg', 'g', 'l', 'ml', 'opak.', 'but.', 'pęczek'];

export function AddItemForm({
  popularProducts = DEFAULT_POPULAR,
  units = DEFAULT_UNITS,
  onSubmit,
  submitting = false,
  serverError = '',
}) {
  const [name, setName] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [unit, setUnit] = useState(units[0] || 'szt.');
  const [imageFile, setImageFile] = useState(null);
  const [localError, setLocalError] = useState('');
  const fileInputRef = useRef(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLocalError('');

    const trimmedName = name.trim();
    if (!trimmedName) {
      setLocalError('Nazwa produktu jest wymagana.');
      return;
    }

    const numQty = Number(quantity);
    if (quantity === '' || Number.isNaN(numQty) || numQty <= 0) {
      setLocalError('Ilość musi być większa od zera.');
      return;
    }

    if (numQty > 10000) {
      setLocalError('Ilość nie może przekraczać 10000.');
      return;
    }

    const formData = new FormData();
    formData.append('name', trimmedName);
    formData.append('quantity', String(numQty));
    formData.append('unit', unit);
    if (imageFile) {
      formData.append('image', imageFile);
    }

    const ok = await onSubmit(formData, {
      name: trimmedName,
      quantity: numQty,
      unit,
      imageFile,
    });

    if (ok !== false) {
      setName('');
      setQuantity('1');
      setUnit(units[0] || 'szt.');
      setImageFile(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const error = localError || serverError;

  return (
    <form onSubmit={handleSubmit} noValidate data-testid="add-item-form">
      <div className="muted" style={{ fontSize: '0.84rem', marginBottom: 6 }}>
        Popularne produkty:
      </div>
      <div className="chips">
        {popularProducts.map((product) => (
          <button
            key={product}
            type="button"
            className="chip"
            onClick={() => setName(product)}
            data-testid={`popular-chip-${product}`}
          >
            {product}
          </button>
        ))}
      </div>

      {error && (
        <div className="alert alert-error" role="alert" data-testid="item-form-error">
          {error}
        </div>
      )}

      <div className="form-row">
        <div className="form-group">
          <label htmlFor="item-name">Produkt</label>
          <input
            id="item-name"
            type="text"
            className="form-control"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="np. Chleb razowy"
            data-testid="item-name-input"
          />
        </div>

        <div className="form-group">
          <label htmlFor="item-quantity">Ilość</label>
          <input
            id="item-quantity"
            type="number"
            step="any"
            min="0.01"
            className="form-control"
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            data-testid="item-quantity-input"
          />
        </div>

        <div className="form-group">
          <label htmlFor="item-unit">Jednostka</label>
          <select
            id="item-unit"
            className="form-control"
            value={unit}
            onChange={(e) => setUnit(e.target.value)}
            data-testid="item-unit-select"
          >
            {units.map((u) => (
              <option key={u} value={u}>
                {u}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'end', gap: 12, flexWrap: 'wrap' }}>
        <div className="form-group" style={{ marginBottom: 0, flex: '1 1 240px' }}>
          <label htmlFor="item-image">Zdjęcie referencyjne (opcjonalnie)</label>
          <input
            id="item-image"
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif"
            className="form-control"
            onChange={(e) => setImageFile(e.target.files && e.target.files[0] ? e.target.files[0] : null)}
            data-testid="item-image-input"
          />
        </div>

        <button type="submit" className="btn" disabled={submitting} data-testid="add-item-submit">
          {submitting ? 'Dodawanie...' : 'Dodaj produkt'}
        </button>
      </div>
    </form>
  );
}
