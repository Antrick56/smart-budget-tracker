/**
 * date.js
 * Centralized date formatting utility for BudgetTracker — Fintech Suite.
 */

export function getUserDateFormat() {
  try {
    const saved = localStorage.getItem('budgettracker_date_format');
    if (saved) return saved;
  } catch {}
  return 'DD/MM/YYYY';
}

export function setUserDateFormat(format) {
  try {
    if (format) {
      localStorage.setItem('budgettracker_date_format', format);
    }
  } catch {}
}

export function formatDate(dateInput, formatOverride) {
  if (!dateInput) return '—';

  let dateObj;
  if (typeof dateInput === 'string' && dateInput.includes('T')) {
    dateObj = new Date(dateInput);
  } else if (typeof dateInput === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dateInput)) {
    const [year, month, day] = dateInput.split('-').map(Number);
    dateObj = new Date(year, month - 1, day);
  } else {
    dateObj = new Date(dateInput);
  }

  if (isNaN(dateObj.getTime())) return String(dateInput);

  const format = formatOverride || getUserDateFormat();
  const day = String(dateObj.getDate()).padStart(2, '0');
  const monthNum = String(dateObj.getMonth() + 1).padStart(2, '0');
  const year = dateObj.getFullYear();

  const shortMonths = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const monthShort = shortMonths[dateObj.getMonth()];

  switch (format) {
    case 'YYYY-MM-DD':
      return `${year}-${monthNum}-${day}`;
    case 'MM/DD/YYYY':
      return `${monthNum}/${day}/${year}`;
    case 'DD MMM YYYY':
      return `${day} ${monthShort} ${year}`;
    case 'DD/MM/YYYY':
    default:
      return `${day}/${monthNum}/${year}`;
  }
}
