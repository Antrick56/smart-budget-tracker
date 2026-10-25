import { useState, useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  HiOutlineViewGrid,
  HiOutlineCreditCard,
  HiOutlineTag,
  HiOutlineChartPie,
  HiOutlineFlag,
  HiOutlineDocumentReport,
  HiOutlineLogout,
  HiOutlineChevronDown,
  HiOutlineChevronLeft,
  HiOutlineCog,
  HiOutlineX,
  HiOutlineShieldCheck,
} from 'react-icons/hi';
import toast from 'react-hot-toast';

export default function Sidebar({
  isCollapsed,
  setIsCollapsed,
  toggleSidebar,
  isMobileOpen,
  setIsMobileOpen,
  collapsed,
  setCollapsed,
  mobileOpen,
  setMobileOpen,
}) {
  const collapsedState = isCollapsed !== undefined ? isCollapsed : collapsed;
  const setCollapsedState = setIsCollapsed || setCollapsed;
  const handleToggle = toggleSidebar || (() => setCollapsedState(!collapsedState));
  const mobileOpenState = isMobileOpen !== undefined ? isMobileOpen : mobileOpen;
  const setMobileOpenState = setIsMobileOpen || setMobileOpen;

  const { pathname } = useLocation();
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  // Submenu states for expanded sidebar (default collapsed unless active child route or persisted preference)
  const isFinancialActive = ['/budgets', '/goals'].includes(pathname);
  const isAnalyticsActive = pathname === '/reports';

  const [financialOpen, setFinancialOpen] = useState(() => {
    if (isFinancialActive) return true;
    try {
      const saved = localStorage.getItem('budgettracker_sidebar_financial_expanded');
      return saved !== null ? JSON.parse(saved) : false;
    } catch {
      return false;
    }
  });

  const [analyticsOpen, setAnalyticsOpen] = useState(() => {
    if (isAnalyticsActive) return true;
    try {
      const saved = localStorage.getItem('budgettracker_sidebar_analytics_expanded');
      return saved !== null ? JSON.parse(saved) : false;
    } catch {
      return false;
    }
  });

  const toggleFinancial = () => {
    setFinancialOpen((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('budgettracker_sidebar_financial_expanded', JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const toggleAnalytics = () => {
    setAnalyticsOpen((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('budgettracker_sidebar_analytics_expanded', JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  // Floating flyout submenu states for collapsed sidebar
  const [floatingMenu, setFloatingMenu] = useState(null); // 'financial' | 'analytics' | null
  const [settingsModalOpen, setSettingsModalOpen] = useState(false);

  const flyoutTimeoutRef = useRef(null);

  // Auto-expand parents if currently on an active child route
  useEffect(() => {
    if (isFinancialActive) setFinancialOpen(true);
    if (isAnalyticsActive) setAnalyticsOpen(true);
  }, [pathname, isFinancialActive, isAnalyticsActive]);

  // Handle escape key to close mobile drawer or modals
  useEffect(() => {
    function handleKeyDown(e) {
      if (e.key === 'Escape') {
        if (mobileOpenState) setMobileOpenState(false);
        if (settingsModalOpen) setSettingsModalOpen(false);
        setFloatingMenu(null);
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileOpenState, settingsModalOpen, setMobileOpenState]);

  function handleLogout() {
    logout();
    toast.success('Signed out successfully');
    navigate('/login');
  }

  function handleLinkClick() {
    if (mobileOpenState) setMobileOpenState(false);
    setFloatingMenu(null);
  }

  // Floating flyout hover handlers with 150ms buffer
  const handleFlyoutEnter = (name) => {
    if (!collapsedState) return;
    if (flyoutTimeoutRef.current) clearTimeout(flyoutTimeoutRef.current);
    setFloatingMenu(name);
  };

  const handleFlyoutLeave = () => {
    if (!collapsedState) return;
    flyoutTimeoutRef.current = setTimeout(() => {
      setFloatingMenu(null);
    }, 150);
  };

  return (
    <>
      {/* Mobile Backdrop Overlay */}
      {mobileOpenState && (
        <div
          className="md:hidden fixed inset-0 bg-black/60 backdrop-blur-sm z-40 transition-opacity duration-300 animate-fadeIn"
          onClick={() => setMobileOpenState(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar Container */}
      <aside
        className={`
          fixed top-0 bottom-0 left-0 z-50 flex flex-col
          bg-[#0D0915] border-r border-[#2A2038] text-[#F8FAFC]
          transition-all duration-300 ease-in-out select-none
          ${
            mobileOpenState
              ? 'translate-x-0 w-[270px]'
              : '-translate-x-full md:translate-x-0'
          }
          ${collapsedState ? 'md:w-[72px]' : 'md:w-[270px]'}
        `}
      >
        {/* Top Header / Branding */}
        <div className="h-16 flex items-center justify-between px-3.5 border-b border-[#2A2038]/70 flex-shrink-0">
          <Link
            to="/dashboard"
            onClick={handleLinkClick}
            className={`flex items-center overflow-hidden transition-all duration-300 ${
              collapsedState ? 'justify-center w-full' : 'gap-2.5 max-w-[210px]'
            }`}
            title="BudgetTracker — Fintech Suite"
          >
            {collapsedState ? (
              <img
                src="/images/budgettracker-icon.png"
                alt="BudgetTracker"
                className="w-9 h-9 object-contain rounded-xl hover:scale-105 transition-transform"
              />
            ) : (
              <img
                src="/images/budgettracker-logo-wordmark.png"
                alt="BudgetTracker — Fintech Suite"
                className="h-8 max-w-[195px] object-contain hover:opacity-95 transition-opacity"
              />
            )}
          </Link>

          {/* Desktop collapse toggle button inside header when expanded */}
          {!collapsedState && (
            <button
              type="button"
              onClick={handleToggle}
              className="hidden md:flex p-1.5 rounded-lg text-[#A1A1AA] hover:text-[#F8FAFC] hover:bg-[#1A1224] border border-transparent hover:border-[#2A2038] transition-all flex-shrink-0"
              title="Collapse sidebar"
              aria-label="Collapse sidebar"
            >
              <HiOutlineChevronLeft size={16} />
            </button>
          )}

          {/* Mobile close button */}
          <button
            type="button"
            onClick={() => setMobileOpenState(false)}
            className="md:hidden p-1.5 rounded-lg text-[#A1A1AA] hover:text-[#F8FAFC] hover:bg-[#1A1224] transition-all flex-shrink-0"
            aria-label="Close navigation"
          >
            <HiOutlineX size={20} />
          </button>
        </div>

        {/* Navigation List */}
        <nav className="flex-1 px-2.5 py-4 space-y-1.5 overflow-y-auto overflow-x-hidden">
          {/* Dashboard */}
          <div className="relative group">
            <Link
              to="/dashboard"
              onClick={handleLinkClick}
              className={`
                flex items-center rounded-xl text-sm font-medium transition-all duration-200
                ${
                  collapsedState
                    ? 'justify-center w-11 h-11 mx-auto px-0'
                    : 'w-full px-3 py-2.5 gap-3'
                }
                ${
                  pathname === '/dashboard'
                    ? 'bg-[#2A1747] text-[#F8FAFC] border border-[#8B5CF6]/40 shadow-glow-purple font-semibold'
                    : 'text-[#A1A1AA] hover:text-[#F8FAFC] hover:bg-[#1A1224] border border-transparent'
                }
              `}
            >
              <HiOutlineViewGrid
                size={20}
                className={`flex-shrink-0 transition-colors ${
                  pathname === '/dashboard' ? 'text-[#A855F7]' : 'text-[#71717A] group-hover:text-[#A1A1AA]'
                }`}
              />
              <span
                className={`whitespace-nowrap transition-all duration-300 ease-in-out ${
                  collapsedState
                    ? 'opacity-0 max-w-0 overflow-hidden pointer-events-none'
                    : 'opacity-100 max-w-[180px]'
                }`}
              >
                Dashboard
              </span>
            </Link>

            {/* Tooltip for collapsed state */}
            {collapsedState && (
              <div
                role="tooltip"
                className="
                  absolute left-full top-1/2 -translate-y-1/2 ml-3 px-2.5 py-1.5
                  bg-[#14101F] text-[#F8FAFC] text-xs font-semibold rounded-lg
                  shadow-2xl border border-[#2A2038] whitespace-nowrap
                  opacity-0 -translate-x-1.5 pointer-events-none
                  group-hover:opacity-100 group-hover:translate-x-0
                  transition-all duration-200 ease-out z-50
                "
              >
                Dashboard
              </div>
            )}
          </div>

          {/* Transactions */}
          <div className="relative group">
            <Link
              to="/transactions"
              onClick={handleLinkClick}
              className={`
                flex items-center rounded-xl text-sm font-medium transition-all duration-200
                ${
                  collapsedState
                    ? 'justify-center w-11 h-11 mx-auto px-0'
                    : 'w-full px-3 py-2.5 gap-3'
                }
                ${
                  pathname === '/transactions'
                    ? 'bg-[#2A1747] text-[#F8FAFC] border border-[#8B5CF6]/40 shadow-glow-purple font-semibold'
                    : 'text-[#A1A1AA] hover:text-[#F8FAFC] hover:bg-[#1A1224] border border-transparent'
                }
              `}
            >
              <HiOutlineCreditCard
                size={20}
                className={`flex-shrink-0 transition-colors ${
                  pathname === '/transactions' ? 'text-[#A855F7]' : 'text-[#71717A] group-hover:text-[#A1A1AA]'
                }`}
              />
              <span
                className={`whitespace-nowrap transition-all duration-300 ease-in-out ${
                  collapsedState
                    ? 'opacity-0 max-w-0 overflow-hidden pointer-events-none'
                    : 'opacity-100 max-w-[180px]'
                }`}
              >
                Transactions
              </span>
            </Link>

            {/* Tooltip for collapsed state */}
            {collapsedState && (
              <div
                role="tooltip"
                className="
                  absolute left-full top-1/2 -translate-y-1/2 ml-3 px-2.5 py-1.5
                  bg-[#14101F] text-[#F8FAFC] text-xs font-semibold rounded-lg
                  shadow-2xl border border-[#2A2038] whitespace-nowrap
                  opacity-0 -translate-x-1.5 pointer-events-none
                  group-hover:opacity-100 group-hover:translate-x-0
                  transition-all duration-200 ease-out z-50
                "
              >
                Transactions
              </div>
            )}
          </div>

          {/* Categories */}
          <div className="relative group">
            <Link
              to="/categories"
              onClick={handleLinkClick}
              className={`
                flex items-center rounded-xl text-sm font-medium transition-all duration-200
                ${
                  collapsedState
                    ? 'justify-center w-11 h-11 mx-auto px-0'
                    : 'w-full px-3 py-2.5 gap-3'
                }
                ${
                  pathname === '/categories'
                    ? 'bg-[#2A1747] text-[#F8FAFC] border border-[#8B5CF6]/40 shadow-glow-purple font-semibold'
                    : 'text-[#A1A1AA] hover:text-[#F8FAFC] hover:bg-[#1A1224] border border-transparent'
                }
              `}
            >
              <HiOutlineTag
                size={20}
                className={`flex-shrink-0 transition-colors ${
                  pathname === '/categories' ? 'text-[#A855F7]' : 'text-[#71717A] group-hover:text-[#A1A1AA]'
                }`}
              />
              <span
                className={`whitespace-nowrap transition-all duration-300 ease-in-out ${
                  collapsedState
                    ? 'opacity-0 max-w-0 overflow-hidden pointer-events-none'
                    : 'opacity-100 max-w-[180px]'
                }`}
              >
                Categories
              </span>
            </Link>

            {/* Tooltip for collapsed state */}
            {collapsedState && (
              <div
                role="tooltip"
                className="
                  absolute left-full top-1/2 -translate-y-1/2 ml-3 px-2.5 py-1.5
                  bg-[#14101F] text-[#F8FAFC] text-xs font-semibold rounded-lg
                  shadow-2xl border border-[#2A2038] whitespace-nowrap
                  opacity-0 -translate-x-1.5 pointer-events-none
                  group-hover:opacity-100 group-hover:translate-x-0
                  transition-all duration-200 ease-out z-50
                "
              >
                Categories
              </div>
            )}
          </div>

          {/* Financial Dropdown (Budgets & Goals) */}
          <div
            className="relative"
            onMouseEnter={() => handleFlyoutEnter('financial')}
            onMouseLeave={handleFlyoutLeave}
          >
            {collapsedState ? (
              // Collapsed trigger + Flyout
              <div className="relative group">
                <button
                  type="button"
                  onClick={() => setFloatingMenu(floatingMenu === 'financial' ? null : 'financial')}
                  className={`
                    w-11 h-11 mx-auto flex items-center justify-center rounded-xl text-sm font-medium transition-all duration-200
                    ${
                      isFinancialActive
                        ? 'bg-[#2A1747] text-[#F8FAFC] border border-[#8B5CF6]/40 shadow-glow-purple font-semibold'
                        : 'text-[#A1A1AA] hover:text-[#F8FAFC] hover:bg-[#1A1224] border border-transparent'
                    }
                  `}
                  aria-label="Financial module"
                  aria-expanded={floatingMenu === 'financial'}
                >
                  <HiOutlineChartPie
                    size={20}
                    className={`flex-shrink-0 ${isFinancialActive ? 'text-[#A855F7]' : 'text-[#71717A] group-hover:text-[#A1A1AA]'}`}
                  />
                </button>

                {/* Submenu flyout or Tooltip */}
                {floatingMenu === 'financial' ? (
                  <div
                    role="menu"
                    className="absolute left-full top-0 ml-3 w-48 bg-[#14101F] border border-[#2A2038] rounded-xl shadow-2xl p-1.5 z-50 animate-dropdown"
                    onMouseEnter={() => handleFlyoutEnter('financial')}
                    onMouseLeave={handleFlyoutLeave}
                  >
                    <div className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#A855F7] border-b border-[#2A2038] mb-1">
                      Financial Planning
                    </div>
                    <Link
                      to="/budgets"
                      onClick={handleLinkClick}
                      className={`
                        flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium transition-all
                        ${
                          pathname === '/budgets'
                            ? 'bg-[#2A1747] text-[#F8FAFC] font-semibold border border-[#8B5CF6]/30'
                            : 'text-[#A1A1AA] hover:text-[#F8FAFC] hover:bg-[#1B1429]'
                        }
                      `}
                    >
                      <HiOutlineChartPie size={16} className="text-[#A855F7]" />
                      <span>Budgets</span>
                    </Link>
                    <Link
                      to="/goals"
                      onClick={handleLinkClick}
                      className={`
                        flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium transition-all
                        ${
                          pathname === '/goals'
                            ? 'bg-[#2A1747] text-[#F8FAFC] font-semibold border border-[#EC4899]/30'
                            : 'text-[#A1A1AA] hover:text-[#F8FAFC] hover:bg-[#1B1429]'
                        }
                      `}
                    >
                      <HiOutlineFlag size={16} className="text-[#EC4899]" />
                      <span>Goals</span>
                    </Link>
                  </div>
                ) : (
                  <div
                    role="tooltip"
                    className="
                      absolute left-full top-1/2 -translate-y-1/2 ml-3 px-2.5 py-1.5
                      bg-[#14101F] text-[#F8FAFC] text-xs font-semibold rounded-lg
                      shadow-2xl border border-[#2A2038] whitespace-nowrap
                      opacity-0 -translate-x-1.5 pointer-events-none
                      group-hover:opacity-100 group-hover:translate-x-0
                      transition-all duration-200 ease-out z-50
                    "
                  >
                    Financial
                  </div>
                )}
              </div>
            ) : (
              // Expanded accordion
              <div>
                <button
                  type="button"
                  onClick={toggleFinancial}
                  aria-expanded={financialOpen}
                  aria-controls="financial-submenu"
                  className={`
                    w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium
                    transition-all duration-200 outline-none
                    focus-visible:ring-2 focus-visible:ring-[#8B5CF6] focus-visible:ring-offset-1 focus-visible:ring-offset-[#0D0915]
                    ${
                      isFinancialActive && !financialOpen
                        ? 'bg-[#2A1747] text-[#F8FAFC] border border-[#8B5CF6]/40 font-semibold'
                        : 'text-[#A1A1AA] hover:text-[#F8FAFC] hover:bg-[#1A1224] border border-transparent'
                    }
                  `}
                >
                  <div className="flex items-center gap-3">
                    <HiOutlineChartPie
                      size={20}
                      className={`flex-shrink-0 transition-colors duration-200 ${
                        isFinancialActive ? 'text-[#A855F7]' : 'text-[#71717A] group-hover:text-[#A1A1AA]'
                      }`}
                    />
                    <span className="truncate">Financial</span>
                  </div>
                  <HiOutlineChevronDown
                    size={14}
                    className={`transition-transform duration-250 ease-in-out flex-shrink-0 ${
                      financialOpen ? 'rotate-180 text-[#A855F7]' : 'text-[#71717A]'
                    }`}
                  />
                </button>

                {/* Expanded Submenu items with smooth 250ms slide and fade animation */}
                <div
                  id="financial-submenu"
                  role="region"
                  aria-label="Financial planning navigation"
                  className={`overflow-hidden transition-all duration-250 ease-in-out ${
                    financialOpen ? 'max-h-36 opacity-100 mt-1' : 'max-h-0 opacity-0 pointer-events-none'
                  }`}
                >
                  <div className="ml-4 pl-3 border-l border-[#2A2038] space-y-1 py-0.5">
                    <Link
                      to="/budgets"
                      tabIndex={financialOpen ? 0 : -1}
                      onClick={handleLinkClick}
                      className={`
                        flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition-all duration-150 outline-none
                        focus-visible:ring-2 focus-visible:ring-[#8B5CF6]
                        ${
                          pathname === '/budgets'
                            ? 'bg-[#2A1747] text-[#F8FAFC] font-semibold text-[#A855F7] border border-[#8B5CF6]/30 shadow-xs'
                            : 'text-[#A1A1AA] hover:text-[#F8FAFC] hover:bg-[#1A1224]'
                        }
                      `}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full transition-transform ${pathname === '/budgets' ? 'bg-[#A855F7] scale-125' : 'bg-[#71717A]'}`} />
                      <span>Budgets</span>
                    </Link>

                    <Link
                      to="/goals"
                      tabIndex={financialOpen ? 0 : -1}
                      onClick={handleLinkClick}
                      className={`
                        flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition-all duration-150 outline-none
                        focus-visible:ring-2 focus-visible:ring-[#EC4899]
                        ${
                          pathname === '/goals'
                            ? 'bg-[#2A1747] text-[#F8FAFC] font-semibold text-[#EC4899] border border-[#EC4899]/30 shadow-xs'
                            : 'text-[#A1A1AA] hover:text-[#F8FAFC] hover:bg-[#1A1224]'
                        }
                      `}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full transition-transform ${pathname === '/goals' ? 'bg-[#EC4899] scale-125' : 'bg-[#71717A]'}`} />
                      <span>Goals</span>
                    </Link>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Analytics Dropdown (Reports) */}
          <div
            className="relative"
            onMouseEnter={() => handleFlyoutEnter('analytics')}
            onMouseLeave={handleFlyoutLeave}
          >
            {collapsedState ? (
              // Collapsed trigger + Flyout
              <div className="relative group">
                <button
                  type="button"
                  onClick={() => setFloatingMenu(floatingMenu === 'analytics' ? null : 'analytics')}
                  className={`
                    w-11 h-11 mx-auto flex items-center justify-center rounded-xl text-sm font-medium transition-all duration-200
                    ${
                      isAnalyticsActive
                        ? 'bg-[#2A1747] text-[#F8FAFC] border border-[#8B5CF6]/40 shadow-glow-purple font-semibold'
                        : 'text-[#A1A1AA] hover:text-[#F8FAFC] hover:bg-[#1A1224] border border-transparent'
                    }
                  `}
                  aria-label="Analytics module"
                  aria-expanded={floatingMenu === 'analytics'}
                >
                  <HiOutlineDocumentReport
                    size={20}
                    className={`flex-shrink-0 ${isAnalyticsActive ? 'text-[#A855F7]' : 'text-[#71717A] group-hover:text-[#A1A1AA]'}`}
                  />
                </button>

                {/* Submenu flyout or Tooltip */}
                {floatingMenu === 'analytics' ? (
                  <div
                    role="menu"
                    className="absolute left-full top-0 ml-3 w-48 bg-[#14101F] border border-[#2A2038] rounded-xl shadow-2xl p-1.5 z-50 animate-dropdown"
                    onMouseEnter={() => handleFlyoutEnter('analytics')}
                    onMouseLeave={handleFlyoutLeave}
                  >
                    <div className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#A855F7] border-b border-[#2A2038] mb-1">
                      Analytics & Trends
                    </div>
                    <Link
                      to="/reports"
                      onClick={handleLinkClick}
                      className={`
                        flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium transition-all
                        ${
                          pathname === '/reports'
                            ? 'bg-[#2A1747] text-[#F8FAFC] font-semibold border border-[#8B5CF6]/30'
                            : 'text-[#A1A1AA] hover:text-[#F8FAFC] hover:bg-[#1B1429]'
                        }
                      `}
                    >
                      <HiOutlineDocumentReport size={16} className="text-[#8B5CF6]" />
                      <span>Reports</span>
                    </Link>
                  </div>
                ) : (
                  <div
                    role="tooltip"
                    className="
                      absolute left-full top-1/2 -translate-y-1/2 ml-3 px-2.5 py-1.5
                      bg-[#14101F] text-[#F8FAFC] text-xs font-semibold rounded-lg
                      shadow-2xl border border-[#2A2038] whitespace-nowrap
                      opacity-0 -translate-x-1.5 pointer-events-none
                      group-hover:opacity-100 group-hover:translate-x-0
                      transition-all duration-200 ease-out z-50
                    "
                  >
                    Analytics
                  </div>
                )}
              </div>
            ) : (
              // Expanded accordion
              <div>
                <button
                  type="button"
                  onClick={toggleAnalytics}
                  aria-expanded={analyticsOpen}
                  aria-controls="analytics-submenu"
                  className={`
                    w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium
                    transition-all duration-200 outline-none
                    focus-visible:ring-2 focus-visible:ring-[#8B5CF6] focus-visible:ring-offset-1 focus-visible:ring-offset-[#0D0915]
                    ${
                      isAnalyticsActive && !analyticsOpen
                        ? 'bg-[#2A1747] text-[#F8FAFC] border border-[#8B5CF6]/40 font-semibold'
                        : 'text-[#A1A1AA] hover:text-[#F8FAFC] hover:bg-[#1A1224] border border-transparent'
                    }
                  `}
                >
                  <div className="flex items-center gap-3">
                    <HiOutlineDocumentReport
                      size={20}
                      className={`flex-shrink-0 transition-colors duration-200 ${
                        isAnalyticsActive ? 'text-[#A855F7]' : 'text-[#71717A] group-hover:text-[#A1A1AA]'
                      }`}
                    />
                    <span className="truncate">Analytics</span>
                  </div>
                  <HiOutlineChevronDown
                    size={14}
                    className={`transition-transform duration-250 ease-in-out flex-shrink-0 ${
                      analyticsOpen ? 'rotate-180 text-[#A855F7]' : 'text-[#71717A]'
                    }`}
                  />
                </button>

                {/* Expanded Submenu items with smooth 250ms slide and fade animation */}
                <div
                  id="analytics-submenu"
                  role="region"
                  aria-label="Analytics & Reports navigation"
                  className={`overflow-hidden transition-all duration-250 ease-in-out ${
                    analyticsOpen ? 'max-h-24 opacity-100 mt-1' : 'max-h-0 opacity-0 pointer-events-none'
                  }`}
                >
                  <div className="ml-4 pl-3 border-l border-[#2A2038] space-y-1 py-0.5">
                    <Link
                      to="/reports"
                      tabIndex={analyticsOpen ? 0 : -1}
                      onClick={handleLinkClick}
                      className={`
                        flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition-all duration-150 outline-none
                        focus-visible:ring-2 focus-visible:ring-[#8B5CF6]
                        ${
                          pathname === '/reports'
                            ? 'bg-[#2A1747] text-[#F8FAFC] font-semibold text-[#8B5CF6] border border-[#8B5CF6]/30 shadow-xs'
                            : 'text-[#A1A1AA] hover:text-[#F8FAFC] hover:bg-[#1A1224]'
                        }
                      `}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full transition-transform ${pathname === '/reports' ? 'bg-[#8B5CF6] scale-125' : 'bg-[#71717A]'}`} />
                      <span>Reports</span>
                    </Link>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Settings Trigger */}
          <div className="relative group">
            <Link
              to="/settings"
              onClick={handleLinkClick}
              className={`
                flex items-center rounded-xl text-sm font-medium transition-all duration-200 outline-none
                focus-visible:ring-2 focus-visible:ring-[#8B5CF6]
                ${
                  collapsedState
                    ? 'justify-center w-11 h-11 mx-auto px-0'
                    : 'w-full px-3 py-2.5 gap-3'
                }
                ${
                  pathname === '/settings'
                    ? 'bg-[#2A1747] text-[#F8FAFC] border border-[#8B5CF6]/40 shadow-glow-purple font-semibold'
                    : 'text-[#A1A1AA] hover:text-[#F8FAFC] hover:bg-[#1A1224] border border-transparent'
                }
              `}
              aria-label="Settings"
            >
              <HiOutlineCog
                size={20}
                className={`flex-shrink-0 transition-colors ${
                  pathname === '/settings' ? 'text-[#A855F7]' : 'text-[#71717A] group-hover:text-[#A1A1AA]'
                }`}
              />
              <span
                className={`whitespace-nowrap transition-all duration-300 ease-in-out ${
                  collapsedState
                    ? 'opacity-0 max-w-0 overflow-hidden pointer-events-none'
                    : 'opacity-100 max-w-[180px]'
                }`}
              >
                Settings
              </span>
            </Link>

            {/* Tooltip for collapsed state */}
            {collapsedState && (
              <div
                role="tooltip"
                className="
                  absolute left-full top-1/2 -translate-y-1/2 ml-3 px-2.5 py-1.5
                  bg-[#14101F] text-[#F8FAFC] text-xs font-semibold rounded-lg
                  shadow-2xl border border-[#2A2038] whitespace-nowrap
                  opacity-0 -translate-x-1.5 pointer-events-none
                  group-hover:opacity-100 group-hover:translate-x-0
                  transition-all duration-200 ease-out z-50
                "
              >
                Settings
              </div>
            )}
          </div>
        </nav>

        {/* Sidebar Footer / User Profile & Logout */}
        <div className="p-3 border-t border-[#2A2038]/80 space-y-2 flex-shrink-0">
          {/* User Profile info */}
          {user && (
            <div className="relative group">
              {collapsedState ? (
                <div className="flex items-center justify-center">
                  <div
                    className="w-10 h-10 rounded-xl bg-gradient-to-tr from-[#8B5CF6] to-[#DB2777] flex items-center justify-center text-white text-sm font-bold shadow-sm cursor-pointer hover:scale-105 transition-transform"
                    title={user?.name || 'User Profile'}
                  >
                    {user?.name?.charAt(0).toUpperCase() || 'U'}
                  </div>
                  <div
                    role="tooltip"
                    className="
                      absolute left-full top-1/2 -translate-y-1/2 ml-3 px-3 py-1.5
                      bg-[#14101F] text-[#F8FAFC] rounded-lg shadow-2xl border border-[#2A2038]
                      whitespace-nowrap opacity-0 -translate-x-1.5 pointer-events-none
                      group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-200 z-50
                    "
                  >
                    <div className="text-xs font-bold text-[#F8FAFC]">{user?.name || 'User'}</div>
                    <div className="text-[10px] text-[#A1A1AA]">{user?.email}</div>
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-2.5 px-2.5 py-2 bg-[#14101F]/80 rounded-xl border border-[#2A2038] transition-all duration-300">
                  <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-[#8B5CF6] to-[#DB2777] flex items-center justify-center text-white text-xs font-bold flex-shrink-0 shadow-sm">
                    {user?.name?.charAt(0).toUpperCase() || 'U'}
                  </div>
                  <div className="flex flex-col truncate flex-1 min-w-0">
                    <span className="text-xs font-bold text-[#F8FAFC] truncate leading-tight">
                      {user?.name || 'User'}
                    </span>
                    <span className="text-[10px] text-[#A1A1AA] truncate">
                      {user?.email || 'Active Account'}
                    </span>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Logout Button */}
          <div className="relative group">
            <button
              type="button"
              onClick={handleLogout}
              className={`
                flex items-center rounded-xl text-xs font-semibold
                text-[#FB7185] hover:text-white hover:bg-[#FB7185]/20 border border-transparent hover:border-[#FB7185]/40 transition-all duration-200
                ${
                  collapsedState
                    ? 'justify-center w-11 h-11 mx-auto px-0'
                    : 'w-full px-3 py-2 gap-3'
                }
              `}
              title="Sign Out"
              aria-label="Logout"
            >
              <HiOutlineLogout size={18} className="flex-shrink-0" />
              <span
                className={`whitespace-nowrap transition-all duration-300 ease-in-out ${
                  collapsedState
                    ? 'opacity-0 max-w-0 overflow-hidden pointer-events-none'
                    : 'opacity-100 max-w-[180px]'
                }`}
              >
                Logout
              </span>
            </button>

            {collapsedState && (
              <div
                role="tooltip"
                className="
                  absolute left-full top-1/2 -translate-y-1/2 ml-3 px-2.5 py-1.5
                  bg-[#14101F] text-[#FB7185] text-xs font-semibold rounded-lg shadow-2xl border border-[#2A2038]
                  whitespace-nowrap opacity-0 -translate-x-1.5 pointer-events-none
                  group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-200 z-50
                "
              >
                Logout
              </div>
            )}
          </div>
        </div>
      </aside>

      {/* Settings Modal */}
      {settingsModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4 backdrop-blur-sm animate-fadeIn">
          <div className="bg-[#14101F] rounded-3xl max-w-md w-full p-6 shadow-2xl relative border border-[#2A2038] animate-modal">
            <div className="flex justify-between items-center pb-4 border-b border-[#2A2038]">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-xl bg-[#2A1747] text-[#A855F7] border border-[#8B5CF6]/30">
                  <HiOutlineCog size={20} />
                </div>
                <div>
                  <h3 className="text-base font-bold text-[#F8FAFC]">System & Account Settings</h3>
                  <p className="text-xs text-[#A1A1AA]">Application preferences & session integrity</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSettingsModalOpen(false)}
                className="text-[#A1A1AA] hover:text-[#F8FAFC] p-1.5 rounded-xl hover:bg-[#1B1429] transition-all"
                aria-label="Close settings"
              >
                <HiOutlineX size={18} />
              </button>
            </div>

            <div className="py-4 space-y-4 text-xs">
              <div className="p-3.5 bg-[#0D0915] rounded-2xl border border-[#2A2038] space-y-2">
                <div className="flex justify-between items-center text-slate-400">
                  <span>Current User</span>
                  <span className="font-semibold text-[#F8FAFC]">{user?.name}</span>
                </div>
                <div className="flex justify-between items-center text-slate-400">
                  <span>Registered Email</span>
                  <span className="font-mono text-[#A1A1AA]">{user?.email}</span>
                </div>
                <div className="flex justify-between items-center text-slate-400">
                  <span>Theme Identity</span>
                  <span className="px-2 py-0.5 rounded-full bg-[#2A1747] text-[#A855F7] font-semibold text-[10px] border border-[#8B5CF6]/30">
                    Black / Deep Purple / Dark Pink
                  </span>
                </div>
              </div>

              <div className="p-3.5 bg-[#0D0915] rounded-2xl border border-[#2A2038] flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <HiOutlineShieldCheck size={18} className="text-[#34D399]" />
                  <div>
                    <p className="font-bold text-[#F8FAFC]">Hardhat Blockchain Engine</p>
                    <p className="text-[10px] text-[#A1A1AA]">Immutable audit hashing active</p>
                  </div>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-[#34D399]/15 text-[#34D399] font-bold text-[10px] border border-[#34D399]/30">
                  Connected
                </span>
              </div>
            </div>

            <div className="pt-3 border-t border-[#2A2038] flex justify-end">
              <button
                type="button"
                onClick={() => setSettingsModalOpen(false)}
                className="px-4 py-2 bg-[#8B5CF6] hover:bg-[#7C3AED] text-white rounded-xl text-xs font-semibold shadow-glow-purple transition-all"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
