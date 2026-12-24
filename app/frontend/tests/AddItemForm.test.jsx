import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AddItemForm } from '../src/components/AddItemForm';

describe('AddItemForm', () => {
  test('fills product name when clicking popular product chip and submits FormData', async () => {
    const onSubmit = jest.fn().mockResolvedValue(true);
    render(
      <AddItemForm
        popularProducts={['Chleb', 'Mleko']}
        units={['szt.', 'l']}
        onSubmit={onSubmit}
      />
    );

    await userEvent.click(screen.getByTestId('popular-chip-Mleko'));
    expect(screen.getByTestId('item-name-input')).toHaveValue('Mleko');

    await userEvent.clear(screen.getByTestId('item-quantity-input'));
    await userEvent.type(screen.getByTestId('item-quantity-input'), '2');
    await userEvent.selectOptions(screen.getByTestId('item-unit-select'), 'l');
    await userEvent.click(screen.getByTestId('add-item-submit'));

    expect(onSubmit).toHaveBeenCalledTimes(1);
    const [formData, meta] = onSubmit.mock.calls[0];
    expect(formData).toBeInstanceOf(FormData);
    expect(formData.get('name')).toBe('Mleko');
    expect(formData.get('quantity')).toBe('2');
    expect(formData.get('unit')).toBe('l');
    expect(meta.name).toBe('Mleko');
  });

  test('validates empty name and non-positive quantity', async () => {
    const onSubmit = jest.fn();
    render(<AddItemForm onSubmit={onSubmit} />);

    await userEvent.click(screen.getByTestId('add-item-submit'));
    expect(screen.getByTestId('item-form-error')).toHaveTextContent(/Nazwa produktu/);

    await userEvent.type(screen.getByTestId('item-name-input'), 'Chleb');
    await userEvent.clear(screen.getByTestId('item-quantity-input'));
    await userEvent.type(screen.getByTestId('item-quantity-input'), '0');
    await userEvent.click(screen.getByTestId('add-item-submit'));
    expect(screen.getByTestId('item-form-error')).toHaveTextContent(/większa od zera/);
    expect(onSubmit).not.toHaveBeenCalled();
  });
});
