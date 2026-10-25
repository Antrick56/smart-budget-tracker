import { createContext, useContext, useState, useEffect, useMemo, useCallback } from 'react';
import { useAuth } from './AuthContext';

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

export const SUPPORTED_DATE_FORMATS = [
  { id: 'DD/MM/YYYY', label: 'DD/MM/YYYY', example: '21/10/2026' },
  { id: 'YYYY-MM-DD', label: 'YYYY-MM-DD (ISO)', example: '2026-10-21' },
  { id: 'MM/DD/YYYY', label: 'MM/DD/YYYY', example: '10/21/2026' },
  { id: 'DD MMM YYYY', label: 'DD MMM YYYY', example: '21 Oct 2026' },
];

const PreferencesContext = createContext(null);

export function PreferencesProvider({ children }) {
  const { user } = useAuth();
  const storageKey = user?.id ? `budgettracker_prefs_u${user.id}` : 'budgettracker_prefs_guest';

  // Read initial preferences from storage
  const [preferences, setPreferences] = useState(() => {
    try {
      // Check user-scoped preference
      const savedUser = user?.id ? localStorage.getItem(`budgettracker_prefs_u${user.id}`) : null;
      if (savedUser) {
        const parsed = JSON.parse(savedUser);
        return {
          currency: parsed.currency || 'INR',
          dateFormat: parsed.dateFormat || 'DD/MM/YYYY',
        };
      }
      // Check legacy global preferences
      const legacyCurr = localStorage.getItem('budgettracker_currency');
      const legacyDate = localStorage.getItem('budgettracker_date_format');
      return {
        currency: legacyCurr && SUPPORTED_CURRENCIES[legacyCurr.toUpperCase()] ? legacyCurr.toUpperCase() : 'INR',
        dateFormat: legacyDate || 'DD/MM/YYYY',
      };
    } catch {
      return { currency: 'INR', dateFormat: 'DD/MM/YYYY' };
    }
  });

  // Re-sync when user changes (e.g. login or switch user)
  useEffect(() => {
    if (!user?.id) return;
    try {
      const saved = localStorage.getItem(`budgettracker_prefs_u${user.id}`);
      if (saved) {
        const parsed = JSON.parse(saved);
        setPreferences({
          currency: parsed.currency || 'INR',
          dateFormat: parsed.dateFormat || 'DD/MM/YYYY',
        });
      } else {
        // Fall back to legacy or current
        const legacyCurr = localStorage.getItem('budgettracker_currency');
        const legacyDate = localStorage.getItem('budgettracker_date_format');
        if (legacyCurr || legacyDate) {
          const newPrefs = {
            currency: legacyCurr && SUPPORTED_CURRENCIES[legacyCurr.toUpperCase()] ? legacyCurr.toUpperCase() : 'INR',
            dateFormat: legacyDate || 'DD/MM/YYYY',
          };
          setPreferences(newPrefs);
          localStorage.setItem(`budgettracker_prefs_u${user.id}`, JSON.stringify(newPrefs));
        }
      }
    } catch {
      // ignore storage errors
    }
  }, [user?.id]);

  const setCurrency = useCallback((newCurrency) => {
    const code = (newCurrency || 'INR').toUpperCase();
    if (!SUPPORTED_CURRENCIES[code]) return;
    setPreferences((prev) => {
      const next = { ...prev, currency: code };
      try {
        localStorage.setItem(storageKey, JSON.stringify(next));
        localStorage.setItem('budgettracker_currency', code);
      } catch {}
      return next;
    });
  }, [storageKey]);

  const setDateFormat = useCallback((newFormat) => {
    if (!SUPPORTED_DATE_FORMATS.some((f) => f.id === newFormat)) return;
    setPreferences((prev) => {
      const next = { ...prev, dateFormat: newFormat };
      try {
        localStorage.setItem(storageKey, JSON.stringify(next));
        localStorage.setItem('budgettracker_date_format', newFormat);
      } catch {}
      return next;
    });
  }, [storageKey]);

  const updatePreferences = useCallback((newPrefs) => {
    setPreferences((prev) => {
      const next = { ...prev, ...newPrefs };
      try {
        localStorage.setItem(storageKey, JSON.stringify(next));
        if (next.currency) localStorage.setItem('budgettracker_currency', next.currency);
        if (next.dateFormat) localStorage.setItem('budgettracker_date_format', next.dateFormat);
      } catch {}
      return next;
    });
  }, [storageKey]);

  const currencyConfig = useMemo(() => {
    return SUPPORTED_CURRENCIES[preferences.currency] || SUPPORTED_CURRENCIES.INR;
  }, [preferences.currency]);

  const currencySymbol = currencyConfig.symbol;

  /**
   * Format a numeric amount using the active currency preference.
   */
  const formatCurrency = useCallback((amount, overrideCurrency, options = {}) => {
    const num = typeof amount === 'number' ? amount : parseFloat(amount) || 0;
    const currCode = (overrideCurrency || preferences.currency).toUpperCase();
    const config = SUPPORTED_CURRENCIES[currCode] || SUPPORTED_CURRENCIES.INR;

    try {
      return new Intl.NumberFormat(config.locale, {
        style: 'currency',
        currency: config.code,
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
        ...options,
      }).format(num);
    } catch (err) {
      const sym = config.symbol || '₹';
      return `${sym}${num.toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })}`;
    }
  }, [preferences.currency]);

  /**
   * Format a date string using the active date format preference.
   */
  const formatDate = useCallback((dateInput, overrideFormat) => {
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

    const format = overrideFormat || preferences.dateFormat;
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
  }, [preferences.dateFormat]);

  const value = useMemo(() => ({
    currency: preferences.currency,
    dateFormat: preferences.dateFormat,
    currencySymbol,
    currencyConfig,
    setCurrency,
    setDateFormat,
    updatePreferences,
    formatCurrency,
    formatDate,
    SUPPORTED_CURRENCIES,
    SUPPORTED_DATE_FORMATS,
  }), [
    preferences.currency,
    preferences.dateFormat,
    currencySymbol,
    currencyConfig,
    setCurrency,
    setDateFormat,
    updatePreferences,
    formatCurrency,
    formatDate,
  ]);

  return (
    <PreferencesContext.Provider value={value}>
      {children}
    </PreferencesContext.Provider>
  );
}

export function usePreferences() {
  const ctx = useContext(PreferencesContext);
  if (!ctx) {
    throw new Error('usePreferences must be used within a PreferencesProvider');
  }
  return ctx;
}
