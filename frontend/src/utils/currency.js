/**
 * currency.js
 * Centralized currency formatting utility for BudgetTracker — Fintech Suite.
 * Built on standard Intl.NumberFormat to support multi-currency formatting worldwide,
 * defaulting to INR (₹) for new users.
 */

// Common currency definitions with optimal locale pairings
export const SUPPORTED_CURRENCIES = {
  INR: { code: 'INR', locale: 'en-IN', symbol: '₹', name: 'Indian Rupee' },
  USD: { code: 'USD', locale: 'en-US', symbol: '$', name: 'US Dollar' },
  EUR: { code: 'EUR', locale: 'de-DE', symbol: '€', name: 'Euro' },
  GBP: { code: 'GBP', locale: 'en-GB', symbol: '£', name: 'British Pound' },
  AED: { code: 'AED', locale: 'ar-AE', symbol: 'د.إ', name: 'UAE Dirham' },
  SGD: { code: 'SGD', locale: 'en-SG', symbol: 'S$', name: 'Singapore Dollar' },
  CAD: { code: 'CAD', locale: 'en-CA', symbol: 'CA$', name: 'Canadian Dollar' },
  AUD: { code: 'AUD', locale: 'en-AU', symbol: 'A$', name: 'Australian Dollar' },
  JPY: { code: 'JPY', locale: 'ja-JP', symbol: '¥', name: 'Japanese Yen' },
};

/**
 * Retrieve the active user display currency preference from localStorage.
 * Defaults to 'INR'.
 */
export function getUserCurrency() {
  try {
    const saved = localStorage.getItem('budgettracker_currency');
    if (saved && SUPPORTED_CURRENCIES[saved.toUpperCase()]) {
      return saved.toUpperCase();
    }
  } catch {
    // fallback if localStorage not accessible
  }
  return 'INR';
}

/**
 * Persist user display currency preference.
 */
export function setUserCurrency(currencyCode) {
  try {
    if (currencyCode && SUPPORTED_CURRENCIES[currencyCode.toUpperCase()]) {
      localStorage.setItem('budgettracker_currency', currencyCode.toUpperCase());
    }
  } catch {
    // silent fallback
  }
}

/**
 * Format a numeric amount using Intl.NumberFormat.
 * @param {number|string} amount - The numeric value to format
 * @param {string} [currency] - Currency code (e.g. 'INR', 'USD'). If omitted, uses user's preference (defaulting to 'INR').
 * @param {Intl.NumberFormatOptions} [options] - Optional custom Intl parameters (e.g. maximumFractionDigits)
 * @returns {string} Formatted currency string
 */
export function formatCurrency(amount, currency, options = {}) {
  const num = typeof amount === 'number' ? amount : parseFloat(amount) || 0;
  const currCode = (currency || getUserCurrency()).toUpperCase();
  const config = SUPPORTED_CURRENCIES[currCode] || {
    code: currCode,
    locale: 'en-US',
    symbol: currCode,
  };

  try {
    return new Intl.NumberFormat(config.locale, {
      style: 'currency',
      currency: config.code,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
      ...options,
    }).format(num);
  } catch (err) {
    // Graceful fallback if Intl fails
    const sym = config.symbol || '₹';
    return `${sym}${num.toLocaleString('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  }
}

/**
 * Get the symbol for a given currency code.
 */
export function getCurrencySymbol(currency) {
  const currCode = (currency || getUserCurrency()).toUpperCase();
  return SUPPORTED_CURRENCIES[currCode]?.symbol || '₹';
}
