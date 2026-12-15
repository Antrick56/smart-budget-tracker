import { useState, useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { usePreferences } from '../context/PreferencesContext';
import api from '../api/axios';
import Breadcrumbs from './Breadcrumbs';
import {
  HiOutlineLogout,
  HiOutlineChevronDown,
  HiOutlineChevronLeft,
  HiOutlineChevronRight,
  HiOutlineBell,
  HiOutlineMenu,
  HiOutlineShieldCheck,
  HiOutlineSparkles,
  HiOutlineUser,
  HiOutlineSearch,
  HiOutlineCheck,
  HiOutlineTrash,
  HiOutlineExclamation,
  HiOutlineClock,
  HiOutlineCog,
  HiOutlineTag,
} from 'react-icons/hi';
import toast from 'react-hot-toast';

export default function Navbar({
  isCollapsed,
  setIsCollapsed,
  toggleSidebar,
  isMobileOpen,
  setIsMobileOpen,
  collapsed,
  setCollapsed,
  setMobileOpen,
  onOpenCommandCenter,
  onOpenAiChat,
}) {
  const isSidebarCollapsed = isCollapsed !== undefined ? isCollapsed : collapsed;
  const handleToggle = toggleSidebar || (setIsCollapsed ? () => setIsCollapsed(!isSidebarCollapsed) : () => setCollapsed(!isSidebarCollapsed));
  const openMobile = setIsMobileOpen || setMobileOpen;
  const { pathname } = useLocation();
  const { user, logout } = useAuth();
  const { formatDate } = usePreferences();
  const navigate = useNavigate();

  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const navRef = useRef(null);
  const storageReadPrefix = `read_notifs_${user?.email || 'guest'}`;
  const storageDismissedPrefix = `dismissed_notifs_${user?.email || 'guest'}`;

  function safeReadStorageArray(key) {
    try {
      const parsed = JSON.parse(localStorage.getItem(key) || '[]');
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  // Fetch alerts, insights, and live integrity node status for notifications
  useEffect(() => {
    async function loadNotifications() {
      try {
        const [insightsRes, nodeRes] = await Promise.all([
          api.get('/ai/insights'),
          api.get('/integrity/status').catch(() => ({ data: { data: { status: 'unconfigured' } } })),
        ]);
        const readIds = safeReadStorageArray(storageReadPrefix);
        const dismissedIds = safeReadStorageArray(storageDismissedPrefix);
        const nodeData = nodeRes.data?.data;

        const { alerts = [], insights = [] } = insightsRes.data?.data || {};
        const list = [
          ...alerts.map((a) => ({
            id: a.id,
            title: a.title,
            message: a.message,
            type: a.type || 'warning',
            category: a.category,
            time: 'Current Period',
            read: readIds.includes(a.id),
          })),
          ...(nodeData?.status === 'online'
            ? [
                {
                  id: `node_${nodeData.chainId || 'evm'}`,
                  title: 'Blockchain Node Active',
                  message: `${nodeData.networkName || 'EVM Node'} (Chain ${nodeData.chainId}) anchoring SHA-256 hashes.`,
                  type: 'success',
                  time: 'Node Online',
                  read: readIds.includes(`node_${nodeData.chainId || 'evm'}`),
                },
              ]
            : []),
          ...insights.slice(0, 2).map((ins, i) => ({
            id: `insight_${i}`,
            title: ins.title,
            message: ins.message,
            type: ins.type || 'info',
            time: 'Smart Insight',
            read: readIds.includes(`insight_${i}`),
          })),
        ].filter((item) => !dismissedIds.includes(item.id));

        setNotifications(list);
        setUnreadCount(list.filter((n) => !n.read).length);
      } catch (err) {
        setNotifications([]);
        setUnreadCount(0);
      }
    }

    if (user) {
      loadNotifications();
    } else {
      setNotifications([]);
      setUnreadCount(0);
    }
  }, [user, pathname, storageReadPrefix, storageDismissedPrefix]);

  // Close popovers on click outside or escape
  useEffect(() => {
    function handleClickOutside(event) {
      if (navRef.current && !navRef.current.contains(event.target)) {
        setUserMenuOpen(false);
        setNotificationsOpen(false);
      }
    }

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        setUserMenuOpen(false);
        setNotificationsOpen(false);
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  // Close popovers on route change
  useEffect(() => {
    setUserMenuOpen(false);
    setNotificationsOpen(false);
  }, [pathname]);

  function handleLogout() {
    logout();
    toast.success('Signed out successfully');
    navigate('/login');
  }

  function markAllAsRead() {
    const existing = safeReadStorageArray(storageReadPrefix);
    const allIds = notifications.map((n) => n.id);
    const merged = Array.from(new Set([...existing, ...allIds]));
    try {
      localStorage.setItem(storageReadPrefix, JSON.stringify(merged));
    } catch {}
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    setUnreadCount(0);
    toast.success('All notifications marked as read');
  }

  function clearNotifications() {
    const existingRead = safeReadStorageArray(storageReadPrefix);
    const existingDismissed = safeReadStorageArray(storageDismissedPrefix);
    const allIds = notifications.map((n) => n.id);
    try {
      localStorage.setItem(storageReadPrefix, JSON.stringify(Array.from(new Set([...existingRead, ...allIds]))));
      localStorage.setItem(storageDismissedPrefix, JSON.stringify(Array.from(new Set([...existingDismissed, ...allIds]))));
    } catch {}
    setNotifications([]);
    setUnreadCount(0);
  }

  const getPageTitle = () => {
    switch (pathname) {
      case '/dashboard':
        return 'Dashboard Overview';
      case '/transactions':
        return 'Financial Transactions';
      case '/categories':
        return 'Category Management';
      case '/budgets':
        return 'Monthly Budgets';
      case '/goals':
        return 'Financial Goals';
      case '/reports':
        return 'Reports & Analytics';
      case '/settings':
        return 'Settings & Preferences';
      default:
        return 'Financial Management';
    }
  };

  return (
    <header
      ref={navRef}
      className="sticky top-0 z-30 bg-[#0D0915]/95 backdrop-blur-md border-b border-[#2A2038] text-[#F8FAFC] transition-all"
    >
      <div className="w-full px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-3">
          {/* Left: Sidebar Toggle Control & Breadcrumbs */}
          <div className="flex items-center gap-3 sm:gap-4 min-w-0">
            {/* Desktop Collapse / Expand Toggle Button at sidebar boundary */}
            <button
              type="button"
              onClick={handleToggle}
              className="hidden md:flex items-center justify-center w-8 h-8 rounded-lg text-[#B4B4C0] hover:text-[#F8FAFC] hover:bg-[#1A1224] border border-[#2A2038] hover:border-[#8B5CF6]/40 transition-all duration-200 active:scale-95 flex-shrink-0"
              title={isSidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              aria-label={isSidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              aria-expanded={!isSidebarCollapsed}
            >
              <HiOutlineChevronLeft
                size={16}
                aria-hidden="true"
                className={`transition-transform duration-300 ease-in-out ${
                  isSidebarCollapsed ? 'rotate-180' : 'rotate-0'
                }`}
              />
            </button>

            {/* Mobile Menu Button */}
            <button
              type="button"
              onClick={() => openMobile(true)}
              className="md:hidden flex items-center justify-center w-8 h-8 rounded-lg text-[#B4B4C0] hover:text-[#F8FAFC] hover:bg-[#1A1224] border border-[#2A2038] transition-all flex-shrink-0"
              aria-label="Open navigation menu"
              aria-expanded={Boolean(isMobileOpen)}
            >
              <HiOutlineMenu size={20} aria-hidden="true" />
            </button>

            {/* Breadcrumb / Title */}
            <div className="flex flex-col min-w-0 truncate">
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold text-[#F8FAFC] tracking-tight truncate">
                  {getPageTitle()}
                </span>
                <span className="hidden sm:inline-block text-[10px] font-semibold text-[#A855F7] bg-[#2A1747] border border-[#8B5CF6]/30 px-2 py-0.5 rounded-full uppercase tracking-wider flex-shrink-0">
                  Live
                </span>
              </div>
              <div className="hidden lg:block mt-0.5">
                <Breadcrumbs />
              </div>
            </div>
          </div>

          {/* Center / Search: Command Center Trigger */}
          <div className="hidden md:flex items-center justify-center flex-1 max-w-sm">
            <button
              type="button"
              onClick={onOpenCommandCenter}
              className="w-full flex items-center justify-between px-3.5 py-1.5 rounded-xl bg-[#14101F] hover:bg-[#1B1429] border border-[#2A2038] hover:border-[#8B5CF6]/40 text-xs text-[#9494A6] hover:text-[#B4B4C0] transition-all shadow-card group"
              aria-label="Open Command Center search (Ctrl + K)"
            >
              <div className="flex items-center gap-2">
                <HiOutlineSearch className="text-[#A855F7] group-hover:scale-110 transition-transform" size={16} aria-hidden="true" />
                <span>Search records or commands...</span>
              </div>
              <kbd className="hidden sm:inline-block px-1.5 py-0.5 text-xs font-mono bg-[#0D0915] border border-[#2A2038] rounded text-[#B4B4C0]">
                Ctrl + K
              </kbd>
            </button>
          </div>

          {/* Right Action Controls: AI trigger, Notifications, User Profile */}
          <div className="flex items-center gap-2 sm:gap-3 flex-shrink-0">
            {/* Mobile Search Button */}
            <button
              type="button"
              onClick={onOpenCommandCenter}
              className="md:hidden p-2 rounded-xl text-[#A1A1AA] hover:text-[#F8FAFC] hover:bg-[#1A1224] border border-[#2A2038] transition-all"
              title="Command Center (Ctrl+K)"
              aria-label="Search"
            >
              <HiOutlineSearch size={18} />
            </button>

            {/* AI Assistant Quick Trigger */}
            <button
              type="button"
              onClick={onOpenAiChat}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-[#8B5CF6]/20 to-[#DB2777]/20 hover:from-[#8B5CF6]/30 hover:to-[#DB2777]/30 border border-[#8B5CF6]/40 text-[#E9D5FF] text-xs font-semibold shadow-glow-purple transition active:scale-95"
              title="Open BudgetTracker AI Assistant"
            >
              <HiOutlineSparkles size={14} className="text-[#EC4899] animate-pulse" />
              <span>Budget AI</span>
            </button>

            {/* Notification Bell with Badge */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotificationsOpen(!notificationsOpen);
                  setUserMenuOpen(false);
                }}
                className="relative p-2 rounded-xl text-[#B4B4C0] hover:text-[#F8FAFC] hover:bg-[#1A1224] border border-[#2A2038] transition-all"
                title="Notification Center & Alerts"
                aria-label={`Notifications${unreadCount > 0 ? ` (${unreadCount} unread)` : ''}`}
                aria-expanded={notificationsOpen}
                aria-haspopup="menu"
              >
                <HiOutlineBell size={19} aria-hidden="true" />
                {unreadCount > 0 ? (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#EC4899] text-white font-bold text-[10px] tabular-nums flex items-center justify-center ring-2 ring-[#0D0915] animate-pulse">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                ) : (
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#34D399] ring-2 ring-[#0D0915]" />
                )}
              </button>

              {/* Notification Popover Panel */}
              {notificationsOpen && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-[#14101F] rounded-2xl shadow-2xl border border-[#2A2038] p-4 animate-dropdown z-50 text-xs">
                  <div className="flex items-center justify-between pb-3 border-b border-[#2A2038]">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-[#F8FAFC] text-sm">Notifications</span>
                      {unreadCount > 0 && (
                        <span className="px-2 py-0.5 bg-[#EC4899]/15 text-[#EC4899] font-bold rounded-full text-xs border border-[#EC4899]/30 tabular-nums">
                          {unreadCount} unread
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={markAllAsRead}
                          className="text-xs text-[#C084FC] hover:underline font-semibold"
                        >
                          Mark all read
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={clearNotifications}
                        className="p-1 text-[#9494A6] hover:text-[#FB7185] rounded transition"
                        title="Clear all notifications"
                        aria-label="Clear all notifications"
                      >
                        <HiOutlineTrash size={14} aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  <div className="max-h-72 overflow-y-auto space-y-2.5 pt-3">
                    {notifications.length === 0 ? (
                      <div className="py-6 text-center text-[#9494A6]">
                        No active notifications or alerts.
                      </div>
                    ) : (
                      notifications.map((item) => (
                        <div
                          key={item.id}
                          className={`p-3 rounded-xl border transition-all flex items-start gap-2.5 ${
                            item.read
                              ? 'bg-[#0D0915]/50 border-[#2A2038] text-[#B4B4C0]'
                              : 'bg-[#0D0915] border-[#8B5CF6]/30 text-[#F8FAFC]'
                          }`}
                        >
                          <div
                            className={`p-1.5 rounded-lg flex-shrink-0 mt-0.5 ${
                              item.type === 'danger'
                                ? 'bg-[#FB7185]/15 text-[#FB7185]'
                                : item.type === 'warning'
                                ? 'bg-[#FBBF24]/15 text-[#FBBF24]'
                                : 'bg-[#34D399]/15 text-[#34D399]'
                            }`}
                          >
                            {item.type === 'danger' || item.type === 'warning' ? (
                              <HiOutlineExclamation size={15} aria-hidden="true" />
                            ) : (
                              <HiOutlineShieldCheck size={15} aria-hidden="true" />
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-1">
                              <p className="font-bold text-xs truncate">{item.title}</p>
                              <span className="text-xs text-[#9494A6] flex-shrink-0">
                                {item.time}
                              </span>
                            </div>
                            <p className="text-xs text-[#B4B4C0] mt-0.5 leading-snug">
                              {item.message}
                            </p>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* User Profile Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setUserMenuOpen(!userMenuOpen);
                  setNotificationsOpen(false);
                }}
                className="flex items-center gap-2.5 p-1 sm:px-3 sm:py-1.5 rounded-xl hover:bg-[#1A1224] border border-[#2A2038] transition-all group"
                aria-expanded={userMenuOpen}
              >
                <div className="w-7 h-7 rounded-lg bg-gradient-to-tr from-[#8B5CF6] to-[#DB2777] flex items-center justify-center text-white text-xs font-bold shadow-sm">
                  {user?.name?.charAt(0).toUpperCase() || 'U'}
                </div>
                <div className="hidden sm:flex flex-col text-left">
                  <span className="text-xs font-semibold text-[#F8FAFC] group-hover:text-[#A855F7] transition leading-tight">
                    {user?.name || 'User'}
                  </span>
                  <span className="text-[10px] text-[#A1A1AA] truncate max-w-[110px]">
                    {user?.email || 'Logged in'}
                  </span>
                </div>
                <HiOutlineChevronDown
                  size={14}
                  className={`hidden sm:block text-[#71717A] transition-transform duration-200 ${
                    userMenuOpen ? 'rotate-180 text-[#A855F7]' : ''
                  }`}
                />
              </button>

              {/* User Dropdown Menu */}
              {userMenuOpen && (
                <div className="absolute right-0 mt-2 w-64 bg-[#14101F] rounded-2xl shadow-2xl border border-[#2A2038] py-2 animate-dropdown z-50">
                  <div className="px-4 py-3 border-b border-[#2A2038] bg-[#0D0915] rounded-t-2xl">
                    <p className="text-[11px] text-[#71717A] font-medium uppercase tracking-wider">Signed in as</p>
                    <p className="text-sm font-bold text-[#F8FAFC] truncate mt-0.5">{user?.name || 'User'}</p>
                    <p className="text-xs text-[#A1A1AA] truncate font-mono">{user?.email}</p>
                    <div className="mt-2.5 flex items-center justify-between gap-2">
                      <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-[#34D399]/15 text-[#34D399] text-[10px] font-semibold border border-[#34D399]/30">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#34D399]" />
                        {user?.is_email_verified !== false ? 'Verified Account' : 'Pending Verification'}
                      </div>
                      {user?.created_at && (
                        <span className="text-[10px] text-[#71717A]">
                          Joined {formatDate(user.created_at)}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="p-1 space-y-0.5">
                    <Link
                      to="/settings"
                      onClick={() => setUserMenuOpen(false)}
                      className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-[#A1A1AA] hover:text-[#F8FAFC] hover:bg-[#1B1429] transition"
                    >
                      <HiOutlineCog size={15} className="text-[#A855F7]" />
                      <span>Account & Preferences</span>
                    </Link>
                    <Link
                      to="/categories"
                      onClick={() => setUserMenuOpen(false)}
                      className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-[#A1A1AA] hover:text-[#F8FAFC] hover:bg-[#1B1429] transition"
                    >
                      <HiOutlineTag size={15} className="text-[#A855F7]" />
                      <span>Manage Categories</span>
                    </Link>
                  </div>

                  <div className="pt-1 mt-1 border-t border-[#2A2038] p-1">
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-[#FB7185] hover:bg-[#FB7185]/15 transition w-full text-left"
                    >
                      <HiOutlineLogout size={16} />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
