import { useState, useEffect } from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import Sidebar from './Sidebar';
import Navbar from './Navbar';
import CommandCenter from './CommandCenter';
import AiAssistantModal from './AiAssistantModal';
import api from '../api/axios';
import { HiOutlineSparkles } from 'react-icons/hi';

export default function Layout() {
  const navigate = useNavigate();
  const [isCollapsed, setIsCollapsed] = useState(() => {
    const saved = localStorage.getItem('budgettracker-sidebar-collapsed');
    return saved === 'true';
  });
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  // Sync collapse state with local storage
  useEffect(() => {
    localStorage.setItem('budgettracker-sidebar-collapsed', String(isCollapsed));
  }, [isCollapsed]);

  const toggleSidebar = () => {
    setIsCollapsed((prev) => {
      const next = !prev;
      localStorage.setItem('budgettracker-sidebar-collapsed', String(next));
      return next;
    });
  };

  // Command Center state
  const [commandCenterOpen, setCommandCenterOpen] = useState(false);

  // AI Assistant state
  const [aiModalOpen, setAiModalOpen] = useState(false);
  const [aiInitialQuery, setAiInitialQuery] = useState('');

  // Cached recent transactions and categories for instant command center lookup
  const [recentTransactions, setRecentTransactions] = useState([]);
  const [categories, setCategories] = useState([]);

  // Global Ctrl + K / Cmd + K keyboard shortcut listener
  useEffect(() => {
    function handleKeyDown(e) {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        setCommandCenterOpen((prev) => !prev);
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Refresh lightweight list whenever Command Center opens (or on mount)
  useEffect(() => {
    let cancelled = false;
    async function loadSearchData() {
      try {
        const [txRes, catRes] = await Promise.all([
          api.get('/transactions?limit=25'),
          api.get('/categories'),
        ]);
        if (cancelled) return;
        if (txRes.data?.data) setRecentTransactions(txRes.data.data);
        if (catRes.data?.data) setCategories(catRes.data.data);
      } catch (err) {
        // Silently tolerate if offline or session initializing
      }
    }
    loadSearchData();
    return () => {
      cancelled = true;
    };
  }, [commandCenterOpen]);

  const handleOpenAiChat = (query = '') => {
    setAiInitialQuery(query || '');
    setAiModalOpen(true);
  };

  return (
    <div className="min-h-screen bg-[#08060D] flex text-[#F8FAFC] antialiased selection:bg-[#8B5CF6] selection:text-white relative">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:px-4 focus:py-2 focus:rounded-xl focus:bg-[#8B5CF6] focus:text-white focus:text-xs focus:font-semibold"
      >
        Skip to main content
      </a>
      {/* Collapsible Left Sidebar */}
      <Sidebar
        isCollapsed={isCollapsed}
        setIsCollapsed={setIsCollapsed}
        toggleSidebar={toggleSidebar}
        isMobileOpen={isMobileOpen}
        setIsMobileOpen={setIsMobileOpen}
        collapsed={isCollapsed}
        setCollapsed={setIsCollapsed}
        mobileOpen={isMobileOpen}
        setMobileOpen={setIsMobileOpen}
      />

      {/* Main Content Area - dynamically adapts to sidebar state */}
      <div
        className={`flex-1 flex flex-col min-w-0 transition-all duration-300 ease-in-out ${
          isCollapsed ? 'md:ml-[72px]' : 'md:ml-[270px]'
        }`}
      >
        <Navbar
          isCollapsed={isCollapsed}
          setIsCollapsed={setIsCollapsed}
          toggleSidebar={toggleSidebar}
          isMobileOpen={isMobileOpen}
          setIsMobileOpen={setIsMobileOpen}
          collapsed={isCollapsed}
          setCollapsed={setIsCollapsed}
          setMobileOpen={setIsMobileOpen}
          onOpenCommandCenter={() => setCommandCenterOpen(true)}
          onOpenAiChat={() => handleOpenAiChat('')}
        />
        <main id="main-content" tabIndex={-1} className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 md:py-8 animate-fade-in">
          <Outlet />
        </main>
        <footer className="border-t border-[#2A2038] bg-[#0D0915]/40 py-4 px-4 text-center text-xs text-[#9494A6]">
          Smart Budget Tracker &bull; BudgetTracker Fintech Suite
        </footer>
      </div>

      {/* Global Command Center (Ctrl + K) */}
      <CommandCenter
        isOpen={commandCenterOpen}
        onClose={() => setCommandCenterOpen(false)}
        onOpenAiChat={handleOpenAiChat}
        onQuickAddTransaction={() => navigate('/transactions', { state: { openAddModal: true } })}
        recentTransactions={recentTransactions}
        categories={categories}
      />

      {/* Floating AI Assistant Action Button */}
      <button
        type="button"
        onClick={() => handleOpenAiChat('')}
        className="no-print fixed bottom-6 right-6 z-40 group flex items-center gap-2.5 px-4 py-3 bg-gradient-to-r from-[#8B5CF6] via-[#A855F7] to-[#DB2777] hover:from-[#7C3AED] hover:to-[#BE185D] text-white rounded-2xl shadow-glow-purple border border-[#8B5CF6]/40 transition-all duration-300 hover:scale-105 active:scale-95"
        title="Open BudgetTracker AI Financial Assistant"
        aria-label="Ask Budget AI"
      >
        <div className="w-5 h-5 rounded-lg bg-white/20 flex items-center justify-center">
          <HiOutlineSparkles size={14} className="text-white group-hover:rotate-12 transition-transform" />
        </div>
        <span className="text-xs font-bold tracking-tight">✦ Budget AI</span>
      </button>

      {/* AI Assistant Modal / Slide-out */}
      <AiAssistantModal
        isOpen={aiModalOpen}
        onClose={() => setAiModalOpen(false)}
        initialQuery={aiInitialQuery}
        onTriggerAction={(target) => {
          if (target === 'transaction') navigate('/transactions', { state: { openAddModal: true } });
        }}
      />
    </div>
  );
}
