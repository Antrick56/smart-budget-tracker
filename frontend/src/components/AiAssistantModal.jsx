import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';
import {
  HiOutlineSparkles,
  HiOutlineX,
  HiOutlinePaperAirplane,
  HiOutlineArrowRight,
  HiOutlineCheck,
  HiOutlineTrash,
  HiOutlineInformationCircle,
} from 'react-icons/hi';
import toast from 'react-hot-toast';
import { StatusBadge } from './ui';

const WELCOME_MESSAGE = {
  id: 'welcome',
  sender: 'ai',
  text: 'Hello! I am your BudgetTracker Financial Assistant. I analyze your authenticated transactions, category budgets, and ledger insights to answer your financial questions. What would you like to explore?',
};

/**
 * Safely render simple inline **bold** and *italic* segments as React nodes
 * without introducing any HTML injection risk.
 */
function renderFormattedText(text) {
  const source = String(text || '');
  const parts = source.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-[#F8FAFC]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return (
        <em key={idx} className="italic text-[#B4B4C0]">
          {part.slice(1, -1)}
        </em>
      );
    }
    return part;
  });
}

export default function AiAssistantModal({
  isOpen,
  onClose,
  initialQuery = '',
  onTriggerAction,
}) {
  const navigate = useNavigate();
  const [messages, setMessages] = useState([WELCOME_MESSAGE]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [actionConfirming, setActionConfirming] = useState(false);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);
  const lastInitialQueryRef = useRef('');

  useEffect(() => {
    if (!isOpen) {
      lastInitialQueryRef.current = '';
      return;
    }

    const focusTimer = setTimeout(() => inputRef.current?.focus(), 80);

    function handleKeyDown(e) {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose?.();
      }
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      clearTimeout(focusTimer);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  useEffect(() => {
    if (isOpen && initialQuery && initialQuery.trim() && lastInitialQueryRef.current !== initialQuery) {
      lastInitialQueryRef.current = initialQuery;
      handleSend(initialQuery);
    }
  }, [isOpen, initialQuery]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const suggestions = [
    'How much did I spend this month?',
    'Am I within my budget?',
    'What is my highest spending category?',
    'Show my goals',
    'How can I save more?',
    'What changed compared with last month?',
  ];

  async function handleSend(textToSend) {
    const query = (textToSend || input).trim();
    if (!query || loading) return;

    setInput('');
    const userMsg = {
      id: `usr_${Date.now()}`,
      sender: 'user',
      text: query,
    };
    setMessages((prev) => [...prev, userMsg]);
    setLoading(true);

    try {
      const res = await api.post('/ai/chat', { message: query });
      if (res.data?.success && res.data.data) {
        const aiData = res.data.data;
        const aiMsg = {
          id: `ai_${Date.now()}`,
          sender: 'ai',
          text: aiData.text || 'I have analyzed your financial ledger.',
          action: aiData.action || null,
          proposal: aiData.proposal || null,
        };
        setMessages((prev) => [...prev, aiMsg]);
      } else {
        setMessages((prev) => [
          ...prev,
          {
            id: `ai_err_${Date.now()}`,
            sender: 'ai',
            text: 'I was unable to process that query. Please try asking again.',
          },
        ]);
      }
    } catch (err) {
      console.error('AI chat error:', err);
      setMessages((prev) => [
        ...prev,
        {
          id: `ai_err_${Date.now()}`,
          sender: 'ai',
          text: 'Encountered a connection issue while fetching your authenticated financial data.',
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  async function handleConfirmProposal(msgId, proposal) {
    if (!proposal || actionConfirming) return;
    setActionConfirming(true);
    try {
      const res = await api.post('/ai/confirm-action', {
        actionType: proposal.actionType,
        details: proposal.details,
      });

      if (res.data?.success) {
        toast.success(res.data.message || 'Action executed successfully');
        setMessages((prev) =>
          prev.map((m) =>
            m.id === msgId
              ? {
                  ...m,
                  proposal: { ...m.proposal, status: 'EXECUTED' },
                  text: `${m.text}\n\n**Confirmed & Completed:** ${res.data.message}`,
                }
              : m
          )
        );
        if (onTriggerAction) onTriggerAction(proposal.actionType);
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to execute proposed action.';
      toast.error(msg);
    } finally {
      setActionConfirming(false);
    }
  }

  function handleCancelProposal(msgId) {
    setMessages((prev) =>
      prev.map((m) =>
        m.id === msgId
          ? {
              ...m,
              proposal: { ...m.proposal, status: 'CANCELLED' },
              text: `${m.text}\n\n*Action cancelled by user.*`,
            }
          : m
      )
    );
  }

  function handleActionClick(action) {
    if (!action) return;
    onClose();
    if (action.type === 'navigate' && action.route) {
      navigate(action.route);
    } else if (action.type === 'open_modal') {
      if (onTriggerAction) onTriggerAction(action.target);
    }
  }

  function handleClearChat() {
    setMessages([{ ...WELCOME_MESSAGE, id: `welcome_${Date.now()}` }]);
    inputRef.current?.focus();
  }

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#08060D]/80 flex justify-end backdrop-blur-md animate-fade-in"
      onClick={onClose}
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="ai-assistant-title"
        onClick={(e) => e.stopPropagation()}
        className="bg-[#0D0915] border-l border-[#2A2038] w-full max-w-md h-full flex flex-col shadow-2xl animate-dropdown text-xs sm:text-sm"
      >
        {/* Chat Header */}
        <div className="p-4 bg-[#14101F] border-b border-[#2A2038] flex items-center justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-[#8B5CF6] via-[#A855F7] to-[#DB2777] flex items-center justify-center text-white shadow-glow-purple flex-shrink-0">
              <HiOutlineSparkles size={18} aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 id="ai-assistant-title" className="font-bold text-[#F8FAFC] text-sm truncate">
                  BudgetTracker AI
                </h2>
                <StatusBadge status="HEALTHY" label="Secure" />
              </div>
              <p className="text-xs text-[#B4B4C0] truncate">
                Personal financial advisor & ledger insights
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1 flex-shrink-0">
            {messages.length > 1 && (
              <button
                type="button"
                onClick={handleClearChat}
                aria-label="Clear conversation"
                title="Clear conversation"
                className="text-[#9494A6] hover:text-[#F8FAFC] p-2 rounded-xl hover:bg-[#1B1429] transition-colors"
              >
                <HiOutlineTrash size={17} aria-hidden="true" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close AI Assistant"
              className="text-[#9494A6] hover:text-[#F8FAFC] p-2 rounded-xl hover:bg-[#1B1429] transition-colors"
            >
              <HiOutlineX size={18} aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Conversation Message List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3.5" aria-live="polite">
          {messages.map((m) => {
            const isAi = m.sender === 'ai';
            return (
              <div
                key={m.id}
                className={`flex flex-col ${isAi ? 'items-start' : 'items-end'}`}
              >
                <div
                  className={`max-w-[85%] p-3.5 rounded-2xl leading-relaxed whitespace-pre-wrap ${
                    isAi
                      ? 'bg-[#14101F] text-[#F8FAFC] border border-[#2A2038] shadow-card rounded-tl-sm'
                      : 'bg-gradient-to-r from-[#8B5CF6] to-[#DB2777] text-white shadow-glow-purple rounded-tr-sm font-medium'
                  }`}
                >
                  {isAi ? renderFormattedText(m.text) : m.text}

                  {/* Proposal Card with Confirmation */}
                  {m.proposal && m.proposal.status !== 'EXECUTED' && m.proposal.status !== 'CANCELLED' && (
                    <div className="mt-3 p-3 bg-[#08060D] rounded-xl border border-[#8B5CF6]/40 space-y-2">
                      <div className="flex items-center gap-1.5 text-[#C084FC] font-bold text-xs">
                        <HiOutlineInformationCircle size={15} aria-hidden="true" />
                        <span>{m.proposal.title}</span>
                      </div>
                      <p className="text-xs text-[#B4B4C0]">{m.proposal.summary}</p>
                      <div className="flex items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => handleCancelProposal(m.id)}
                          className="px-2.5 py-1.5 rounded-lg bg-[#14101F] text-[#B4B4C0] hover:text-[#F8FAFC] border border-[#2A2038] text-xs font-semibold"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          disabled={actionConfirming}
                          onClick={() => handleConfirmProposal(m.id, m.proposal)}
                          className="px-3 py-1.5 rounded-lg bg-[#8B5CF6] hover:bg-[#7C3AED] text-white text-xs font-bold shadow-sm transition active:scale-95 flex items-center gap-1 disabled:opacity-50"
                        >
                          <HiOutlineCheck size={13} aria-hidden="true" />
                          {actionConfirming ? 'Confirming...' : 'Confirm Action'}
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Direct Action Link */}
                  {m.action && (
                    <div className="mt-2.5 pt-2 border-t border-[#2A2038]">
                      <button
                        type="button"
                        onClick={() => handleActionClick(m.action)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#2A1747] text-[#C084FC] hover:bg-[#8B5CF6] hover:text-white border border-[#8B5CF6]/30 text-xs font-semibold transition"
                      >
                        {m.action.label || 'Proceed'} <HiOutlineArrowRight size={13} aria-hidden="true" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          {loading && (
            <div className="flex items-center gap-2 p-3 bg-[#14101F] border border-[#2A2038] rounded-2xl w-fit text-[#A855F7]">
              <div className="w-2 h-2 rounded-full bg-[#A855F7] animate-ping" />
              <span className="text-xs text-[#B4B4C0]">Analyzing your financial data...</span>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Suggestion Chips */}
        <div className="px-4 py-2 bg-[#08060D] border-t border-[#2A2038]/60 overflow-x-auto flex gap-2 no-scrollbar">
          {suggestions.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => handleSend(s)}
              className="px-2.5 py-1 rounded-full bg-[#14101F] hover:bg-[#2A1747] text-[#B4B4C0] hover:text-[#F8FAFC] border border-[#2A2038] hover:border-[#8B5CF6]/40 text-xs whitespace-nowrap transition active:scale-95"
            >
              {s}
            </button>
          ))}
        </div>

        {/* Input Bar */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="p-3 bg-[#14101F] border-t border-[#2A2038] flex items-center gap-2"
        >
          <label htmlFor="ai-chat-input" className="sr-only">
            Ask a financial question
          </label>
          <input
            id="ai-chat-input"
            ref={inputRef}
            type="text"
            placeholder="Ask about expenses, budgets, savings goals..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={loading}
            className="flex-1 min-h-[42px] bg-[#0D0915] border border-[#2A2038] rounded-xl px-3.5 py-2 text-xs sm:text-sm text-[#F8FAFC] placeholder-[#9494A6] focus:border-[#8B5CF6] transition font-medium"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#DB2777] hover:opacity-95 text-white disabled:opacity-40 shadow-glow-purple transition active:scale-95"
            aria-label="Send query"
          >
            <HiOutlinePaperAirplane size={17} className="rotate-90" aria-hidden="true" />
          </button>
        </form>
      </div>
    </div>
  );
}
