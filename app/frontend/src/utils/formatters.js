const POLISH_MONTHS = [
  'stycznia',
  'lutego',
  'marca',
  'kwietnia',
  'maja',
  'czerwca',
  'lipca',
  'sierpnia',
  'września',
  'października',
  'listopada',
  'grudnia',
];

export function formatPolishDate(isoDate) {
  if (!isoDate || typeof isoDate !== 'string') return '';
  const match = isoDate.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return isoDate;
  const year = Number(match[1]);
  const monthIdx = Number(match[2]) - 1;
  const day = Number(match[3]);
  if (monthIdx < 0 || monthIdx > 11 || day < 1 || day > 31) {
    return isoDate;
  }
  return `${day} ${POLISH_MONTHS[monthIdx]} ${year}`;
}

export function isDateOverdue(isoDate, referenceDate = new Date()) {
  if (!isoDate || typeof isoDate !== 'string') return false;
  const match = isoDate.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return false;
  const target = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  const today = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate()
  );
  return target < today;
}

export function calculateProgress(purchased, total) {
  const safeTotal = Number(total) || 0;
  const safePurchased = Math.max(0, Math.min(Number(purchased) || 0, safeTotal));
  if (safeTotal === 0) {
    return { percent: 0, label: '0 / 0 kupionych' };
  }
  const percent = Math.round((safePurchased / safeTotal) * 100);
  return {
    percent,
    label: `${safePurchased} / ${safeTotal} kupionych`,
  };
}

export function formatQuantity(quantity, unit) {
  const num = Number(quantity);
  const formatted = Number.isInteger(num) ? String(num) : String(num).replace('.', ',');
  return unit ? `${formatted} ${unit}` : formatted;
}
