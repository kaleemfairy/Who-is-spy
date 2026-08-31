const SYMBOLS = { USD: '$', EUR: '€', GBP: '£', INR: '₹', NGN: '₦', KES: 'KSh', PKR: 'Rs' };

export function money(amount, currency = 'USD') {
  const symbol = SYMBOLS[currency] || `${currency} `;
  const formatted = Number(amount).toLocaleString(undefined, {
    minimumFractionDigits: Number.isInteger(Number(amount)) ? 0 : 2,
    maximumFractionDigits: 2,
  });
  return `${symbol}${formatted}`;
}

const UNITS = [
  ['year', 31536000],
  ['month', 2592000],
  ['week', 604800],
  ['day', 86400],
  ['hour', 3600],
  ['minute', 60],
];

/** "3 days ago" for an API timestamp (SQLite UTC, no zone suffix). */
export function timeAgo(value) {
  if (!value) return '';
  const then = new Date(value.includes('T') ? value : `${value.replace(' ', 'T')}Z`);
  const seconds = Math.max((Date.now() - then.getTime()) / 1000, 0);
  for (const [unit, size] of UNITS) {
    if (seconds >= size) {
      const n = Math.floor(seconds / size);
      return `${n} ${unit}${n > 1 ? 's' : ''} ago`;
    }
  }
  return 'just now';
}

export const monthYear = (value) =>
  value
    ? new Date(value.replace(' ', 'T')).toLocaleDateString(undefined, {
        month: 'long',
        year: 'numeric',
      })
    : '';

export const CATEGORY_ART = {
  electronics: ['💻', '#3b82f6'],
  mobiles: ['📱', '#8b5cf6'],
  vehicles: ['🚗', '#ef4444'],
  furniture: ['🛋️', '#f59e0b'],
  fashion: ['👗', '#ec4899'],
  books: ['📚', '#14b8a6'],
  sports: ['🚴', '#22c55e'],
  appliances: ['🔌', '#6366f1'],
  kids: ['🧸', '#f97316'],
  property: ['🏠', '#0ea5e9'],
  services: ['🛠️', '#64748b'],
  other: ['📦', '#78716c'],
};
