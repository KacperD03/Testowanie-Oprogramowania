import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ItemRow } from '../src/components/ItemRow';

describe('ItemRow', () => {
  const baseItem = {
    id: 7,
    name: 'Mleko',
    quantity: 2,
    unit: 'l',
    purchased: false,
    imageUrl: null,
  };

  test('renders edit and delete buttons for owner and allows toggling and editing', async () => {
    const onToggle = jest.fn();
    const onUpdate = jest.fn();
    const onDelete = jest.fn();

    render(
      <ul>
        <ItemRow
          item={baseItem}
          isOwner={true}
          onToggle={onToggle}
          onUpdate={onUpdate}
          onDelete={onDelete}
        />
      </ul>
    );

    expect(screen.getByTestId('edit-item-7')).toBeInTheDocument();
    expect(screen.getByTestId('delete-item-7')).toBeInTheDocument();

    await userEvent.click(screen.getByTestId('item-checkbox-7'));
    expect(onToggle).toHaveBeenCalledWith(baseItem);

    await userEvent.click(screen.getByTestId('edit-item-7'));
    const qtyInput = screen.getByTestId('edit-item-quantity-7');
    await userEvent.clear(qtyInput);
    await userEvent.type(qtyInput, '3');
    await userEvent.click(screen.getByTestId('save-item-7'));
    expect(onUpdate).toHaveBeenCalledWith(7, { name: 'Mleko', quantity: 3, unit: 'l' });

    await userEvent.click(screen.getByTestId('delete-item-7'));
    expect(onDelete).toHaveBeenCalledWith(baseItem);
  });

  test('hides edit and delete buttons for shared user and renders strikethrough when purchased', () => {
    render(
      <ul>
        <ItemRow
          item={{ ...baseItem, purchased: true, imageUrl: '/uploads/mleko.png' }}
          isOwner={false}
          onToggle={jest.fn()}
          onUpdate={jest.fn()}
          onDelete={jest.fn()}
        />
      </ul>
    );

    expect(screen.queryByTestId('edit-item-7')).not.toBeInTheDocument();
    expect(screen.queryByTestId('delete-item-7')).not.toBeInTheDocument();
    expect(screen.getByTestId('item-row-7')).toHaveAttribute('data-purchased', 'true');
    expect(screen.getByTestId('item-name-7')).toHaveStyle('text-decoration: line-through');
    expect(screen.getByTestId('item-image-7')).toBeInTheDocument();
  });
});
