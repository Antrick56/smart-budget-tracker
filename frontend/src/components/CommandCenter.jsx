import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  HiOutlineSearch,
  HiOutlineViewGrid,
  HiOutlineCreditCard,
  HiOutlineTag,
  HiOutlineChartPie,
  HiOutlineFlag,
  HiOutlineDocumentReport,
  HiOutlinePlus,
  HiOutlineSparkles,
  HiOutlineX,
  HiOutlineArrowRight,
  HiOutlineCog,
} from 'react-icons/hi';
import { usePreferences } from '../context/PreferencesContext';

export default function CommandCenter({
  isOpen,
  onClose,
  onOpenAiChat,
  onQuickAddTransaction,
  recentTransactions = [],
  categories = [],
}) {
  const navigate = useNavigate();
  const { formatCurrency } = usePreferences();
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [isOpen]);

  // Define static navigation & action entries
  const navItems = [
    { id: 'nav-dash', label: 'Go to Dashboard', category: 'Navigation', icon: HiOutlineViewGrid, path: '/dashboard' },
    { id: 'nav-tx', label: 'Go to Transactions Ledger', category: 'Navigation', icon: HiOutlineCreditCard, path: '/transactions' },
    { id: 'nav-cat', label: 'Go to Categories', category: 'Navigation', icon: HiOutlineTag, path: '/categories' },
    { id: 'nav-budgets', label: 'Go to Monthly Budgets', category: 'Navigation', icon: HiOutlineChartPie, path: '/budgets' },
    { id: 'nav-goals', label: 'Go to Financial Goals', category: 'Navigation', icon: HiOutlineFlag, path: '/goals' },
    { id: 'nav-reports', label: 'Go to Reports & Analytics', category: 'Navigation', icon: HiOutlineDocumentReport, path: '/reports' },
    { id: 'nav-settings', label: 'Go to Settings & Preferences', category: 'Navigation', icon: HiOutlineCog, path: '/settings' },
  ];

  const actionItems = [
    {
      id: 'act-add-tx',
      label: 'Record New Transaction',
      category: 'Actions',
      icon: HiOutlinePlus,
      action: () => {
        onClose();
        if (onQuickAddTransaction) onQuickAddTransaction();
        else navigate('/transactions');
      },
    },
    {
      id: 'act-create-budget',
      label: 'Set Category Budget Cap',
      category: 'Actions',
      icon: HiOutlineChartPie,
      action: () => {
        onClose();
        navigate('/budgets');
      },
    },
    {
      id: 'act-create-goal',
      label: 'Create Savings Target Milestone',
      category: 'Actions',
      icon: HiOutlineFlag,
      action: () => {
        onClose();
        navigate('/goals');
      },
    },
  ];

  // Dynamic search matching
  const q = query.trim().toLowerCase();

  const filteredNav = navItems.filter((i) => !q || i.label.toLowerCase().includes(q));
  const filteredActions = actionItems.filter((i) => !q || i.label.toLowerCase().includes(q));

  const filteredCategories = (categories || [])
    .filter((c) => q && c.name.toLowerCase().includes(q))
    .slice(0, 4)
    .map((c) => ({
      id: `cat-${c.id}`,
      label: `Category: ${c.name} (${c.type})`,
      category: 'Categories',
      icon: HiOutlineTag,
      action: () => {
        onClose();
        navigate('/categories');
      },
    }));

  const filteredTransactions = (recentTransactions || [])
    .filter(
      (t) =>
        q &&
        ((t.note && t.note.toLowerCase().includes(q)) ||
          (t.category_name && t.category_name.toLowerCase().includes(q)) ||
          String(t.amount).includes(q))
    )
    .slice(0, 5)
    .map((t) => ({
      id: `tx-${t.id}`,
      label: `${t.type === 'income' ? '+' : '-'}${formatCurrency(t.amount || 0)} — ${t.note || t.category_name}`,
      category: 'Transactions',
      icon: HiOutlineCreditCard,
      action: () => {
        onClose();
        navigate('/transactions');
      },
    }));

  // Combine options
  const allResults = [
    ...(q
      ? [
          {
            id: 'ai-prompt',
            label: `Ask AI: "${query}"`,
            category: 'AI Assistant',
            icon: HiOutlineSparkles,
            action: () => {
              onClose();
              if (onOpenAiChat) onOpenAiChat(query);
            },
          },
        ]
      : []),
    ...filteredNav,
    ...filteredActions,
    ...filteredCategories,
    ...filteredTransactions,
  ];

  // Keyboard navigation
  useEffect(() => {
    function handleKeyDown(e) {
      if (!isOpen) return;

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((prev) => (prev + 1) % (allResults.length || 1));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((prev) => (prev - 1 + (allResults.length || 1)) % (allResults.length || 1));
      } else if (e.key === 'Enter') {
        e.preventDefault();
        const selected = allResults[selectedIndex];
        if (selected) {
          if (selected.path) {
            onClose();
            navigate(selected.path);
          } else if (selected.action) {
            selected.action();
          }
        }
      } else if (e.key === 'Escape') {
        onClose();
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, selectedIndex, allResults, navigate, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#08060D]/80 flex items-start justify-center pt-16 sm:pt-20 p-4 backdrop-blur-md animate-fade-in"
      onClick={onClose}
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Command Center Search"
        onClick={(e) => e.stopPropagation()}
        className="bg-[#14101F] rounded-3xl max-w-xl w-full shadow-2xl border border-[#2A2038] overflow-hidden animate-modal"
      >
        {/* Search Input Bar */}
        <div className="p-4 border-b border-[#2A2038] flex items-center gap-3 bg-[#0D0915]">
          <HiOutlineSearch className="text-[#A855F7] flex-shrink-0" size={20} aria-hidden="true" />
          <label htmlFor="command-center-search" className="sr-only">
            Search commands, categories, or transactions
          </label>
          <input
            id="command-center-search"
            ref={inputRef}
            type="text"
            placeholder="Type a command, search transactions, or ask AI... (e.g., 'Food', 'Budgets')"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            className="w-full bg-transparent text-sm text-[#F8FAFC] placeholder-[#9494A6] focus:outline-none font-medium"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search query"
              className="text-[#9494A6] hover:text-[#F8FAFC] p-1 rounded-lg"
            >
              <HiOutlineX size={16} aria-hidden="true" />
            </button>
          )}
          <span className="hidden sm:inline-block text-xs font-semibold text-[#9494A6] bg-[#14101F] border border-[#2A2038] px-2 py-0.5 rounded-lg">
            ESC to close
          </span>
        </div>

        {/* Results List */}
        <div className="max-h-96 overflow-y-auto p-2 space-y-1">
          {allResults.length === 0 ? (
            <div className="py-12 text-center text-[#9494A6] text-xs">
              <p>No matching commands or financial records found.</p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  if (onOpenAiChat) onOpenAiChat(query);
                }}
                className="mt-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#2A1747] text-[#C084FC] hover:bg-[#8B5CF6] hover:text-white transition text-xs font-semibold"
              >
                <HiOutlineSparkles size={14} aria-hidden="true" /> Ask BudgetTracker AI about &ldquo;{query}&rdquo;
              </button>
            </div>
          ) : (
            allResults.map((item, index) => {
              const Icon = item.icon;
              const isSelected = index === selectedIndex;
              return (
                <button
                  type="button"
                  key={item.id}
                  onClick={() => {
                    if (item.path) {
                      onClose();
                      navigate(item.path);
                    } else if (item.action) {
                      item.action();
                    }
                  }}
                  onMouseEnter={() => setSelectedIndex(index)}
                  className={`w-full text-left px-3.5 py-2.5 rounded-xl flex items-center justify-between text-xs cursor-pointer transition-colors ${
                    isSelected
                      ? 'bg-[#2A1747] text-[#F8FAFC] border border-[#8B5CF6]/40 shadow-glow-purple'
                      : 'text-[#B4B4C0] hover:bg-[#1B1429] hover:text-[#F8FAFC] border border-transparent'
                  }`}
                >
                  <div className="flex items-center gap-3 truncate">
                    <div
                      className={`p-1.5 rounded-lg ${
                        isSelected
                          ? 'bg-[#8B5CF6] text-white'
                          : 'bg-[#0D0915] text-[#A855F7] border border-[#2A2038]'
                      }`}
                    >
                      <Icon size={16} aria-hidden="true" />
                    </div>
                    <span className="font-semibold truncate tabular-nums">{item.label}</span>
                  </div>

                  <div className="flex items-center gap-2 flex-shrink-0">
                    <span className="text-xs text-[#9494A6] uppercase font-semibold">
                      {item.category}
                    </span>
                    {isSelected && <HiOutlineArrowRight size={13} className="text-[#A855F7]" aria-hidden="true" />}
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Footer shortcuts */}
        <div className="p-3 border-t border-[#2A2038] bg-[#0D0915] flex items-center justify-between text-xs text-[#9494A6]">
          <div className="flex items-center gap-3">
            <span>↑↓ Navigate</span>
            <span>↵ Select</span>
          </div>
          <span className="text-[#C084FC] font-semibold">Ctrl + K Command Center</span>
        </div>
      </div>
    </div>
  );
}
