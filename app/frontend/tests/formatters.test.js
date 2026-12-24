import {
  formatPolishDate,
  isDateOverdue,
  calculateProgress,
  formatQuantity,
} from '../src/utils/formatters';

describe('formatters', () => {
  test('formats ISO dates into Polish month names', () => {
    expect(formatPolishDate('2026-12-15')).toBe('15 grudnia 2026');
    expect(formatPolishDate('2026-01-05')).toBe('5 stycznia 2026');
    expect(formatPolishDate('')).toBe('');
    expect(formatPolishDate('invalid')).toBe('invalid');
  });

  test('detects overdue dates relative to reference date', () => {
    const ref = new Date(2026, 11, 24); // 2026-12-24
    expect(isDateOverdue('2026-12-23', ref)).toBe(true);
    expect(isDateOverdue('2026-12-24', ref)).toBe(false);
    expect(isDateOverdue('2026-12-25', ref)).toBe(false);
    expect(isDateOverdue('', ref)).toBe(false);
  });

  test('calculates progress percentage and Polish label', () => {
    expect(calculateProgress(0, 0)).toEqual({ percent: 0, label: '0 / 0 kupionych' });
    expect(calculateProgress(2, 4)).toEqual({ percent: 50, label: '2 / 4 kupionych' });
    expect(calculateProgress(5, 4)).toEqual({ percent: 100, label: '4 / 4 kupionych' });
  });

  test('formats integer and decimal quantities with Polish comma', () => {
    expect(formatQuantity(2, 'l')).toBe('2 l');
    expect(formatQuantity(1.5, 'kg')).toBe('1,5 kg');
    expect(formatQuantity(3)).toBe('3');
  });
});
