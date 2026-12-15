import { useState, useEffect, useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { getIntegrityRecord } from '../api/integrityApi';
import TransactionTable from '../components/TransactionTable';
import TransactionForm from '../components/TransactionForm';
import BlockchainIntegrityModal from '../components/BlockchainIntegrityModal';
import TransactionDetailModal from '../components/TransactionDetailModal';
import BackButton from '../components/BackButton';
import { Modal, ConfirmDialog } from '../components/ui';
import {
  HiOutlinePlus,
  HiOutlineDownload,
  HiOutlineSearch,
  HiOutlineX,
  HiOutlineFilter,
  HiOutlineCreditCard,
} from 'react-icons/hi';
import toast from 'react-hot-toast';

export default function TransactionsPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const [transactions, setTransactions] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(false);
  const [totalCount, setTotalCount] = useState(0);

  // Filters & Pagination
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [type, setType] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [page, setPage] = useState(1);
  const [limit] = useState(10);

  // Modal State for Add / Edit
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState(null);

  // Detail & Delete Confirm State
  const [detailTransaction, setDetailTransaction] = useState(null);
  const [deletingTxId, setDeletingTxId] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Blockchain Integrity State
  const [integrityRecords, setIntegrityRecords] = useState({});
  const [selectedIntegrityTx, setSelectedIntegrityTx] = useState(null);
  const [isIntegrityModalOpen, setIsIntegrityModalOpen] = useState(false);

  const fetchCategories = async () => {
    try {
      const res = await api.get('/categories');
      setCategories(res.data.data || []);
    } catch (err) {
      console.error(err);
    }
  };

  // Open Add Transaction modal automatically when triggered via Command Center or AI Assistant
  useEffect(() => {
    if (location.state?.openAddModal) {
      setEditingTransaction(null);
      setIsModalOpen(true);
      navigate(location.pathname, { replace: true, state: {} });
    }
  }, [location.state, location.pathname, navigate]);

  // Debounce search text to prevent rapid out-of-order fetches
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
    }, 250);
    return () => clearTimeout(timer);
  }, [search]);

  const fetchTransactions = useCallback(async (signal) => {
    setLoading(true);
    try {
      const params = {
        page,
        limit,
      };
      if (debouncedSearch) params.search = debouncedSearch;
      if (type) params.type = type;
      if (categoryId) params.category_id = categoryId;
      if (startDate) params.start_date = startDate;
      if (endDate) params.end_date = endDate;

      const res = await api.get('/transactions', { params, signal });
      if (signal?.aborted) return;
      const rows = res.data.data || [];
      const total = res.data.pagination?.total || 0;
      setTransactions(rows);
      setTotalCount(total);

      const maxPages = Math.max(1, Math.ceil(total / limit));
      if (page > maxPages) {
        setPage(maxPages);
      }
    } catch (err) {
      if (signal?.aborted || err.name === 'CanceledError') return;
      toast.error('Failed to load transactions');
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
      }
    }
  }, [page, limit, debouncedSearch, type, categoryId, startDate, endDate]);

  useEffect(() => {
    fetchCategories();
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    fetchTransactions(controller.signal);
    return () => controller.abort();
  }, [fetchTransactions]);

  // Dismiss Add / Edit modal on Escape key press
  useEffect(() => {
    if (!isModalOpen) return;
    function handleKeyDown(e) {
      if (e.key === 'Escape') {
        setIsModalOpen(false);
        setEditingTransaction(null);
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isModalOpen]);

  // Fetch fresh integrity records for displayed transactions
  useEffect(() => {
    if (!transactions || transactions.length === 0) return;

    let isMounted = true;
    const fetchRecords = async () => {
      setIntegrityRecords((prev) => {
        const next = { ...prev };
        transactions.forEach((tx) => {
          next[tx.id] = { ...(prev[tx.id] || {}), loading: true };
        });
        return next;
      });

      await Promise.allSettled(
        transactions.map(async (tx) => {
          try {
            const res = await getIntegrityRecord(tx.id);
            if (isMounted && res.success && res.data) {
              setIntegrityRecords((prev) => ({
                ...prev,
                [tx.id]: res.data,
              }));
            }
          } catch (err) {
            if (isMounted) {
              const status = err.response?.status === 404 ? 'NOT_ANCHORED' : 'ERROR';
              setIntegrityRecords((prev) => ({
                ...prev,
                [tx.id]: { status },
              }));
            }
          }
        })
      );
    };

    fetchRecords();

    return () => {
      isMounted = false;
    };
  }, [transactions]);

  const handleEdit = (tx) => {
    setEditingTransaction(tx);
    setIsModalOpen(true);
  };

  const handleDelete = (id) => {
    setDeletingTxId(id);
  };

  const confirmDelete = async () => {
    if (!deletingTxId) return;
    setIsDeleting(true);
    try {
      await api.delete(`/transactions/${deletingTxId}`);
      toast.success('Transaction deleted');
      setDeletingTxId(null);
      if (transactions.length === 1 && page > 1) {
        setPage((p) => Math.max(1, p - 1));
      } else {
        fetchTransactions();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete transaction');
    } finally {
      setIsDeleting(false);
    }
  };

  const handleVerifyIntegrity = (tx) => {
    setSelectedIntegrityTx(tx);
    setIsIntegrityModalOpen(true);
  };

  const handleRecordUpdated = (txId, updatedData) => {
    setIntegrityRecords((prev) => ({
      ...prev,
      [txId]: {
        ...prev[txId],
        ...updatedData,
      },
    }));
  };

  const handleExportCsv = async () => {
    try {
      const params = {};
      if (search) params.search = search;
      if (type) params.type = type;
      if (categoryId) params.category_id = categoryId;
      if (startDate) params.start_date = startDate;
      if (endDate) params.end_date = endDate;

      const response = await api.get('/transactions/export/csv', {
        params,
        responseType: 'blob',
      });

      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'transactions.csv');
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      toast.success('CSV downloaded successfully');
    } catch (err) {
      toast.error('Failed to export CSV');
    }
  };

  const totalPages = Math.ceil(totalCount / limit) || 1;
  const hasActiveFilters = Boolean(search || type || categoryId || startDate || endDate);

  return (
    <div className="space-y-6">
      {/* Back Navigation */}
      <div className="flex items-center">
        <BackButton fallback="/dashboard" />
      </div>

      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-extrabold text-[#F8FAFC] tracking-tight">Transactions Ledger</h1>
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[#2A1747] text-[#A855F7] border border-[#8B5CF6]/30">
              {totalCount} total
            </span>
          </div>
          <p className="text-sm text-[#A1A1AA] mt-0.5">
            Audit personal financial records anchored with SHA-256 cryptographic proofs
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#14101F] border border-[#2A2038] text-[#F8FAFC] hover:bg-[#1B1429] rounded-xl text-xs md:text-sm font-semibold shadow-card transition active:scale-95"
          >
            <HiOutlineDownload size={18} className="text-[#A855F7]" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={() => {
              setEditingTransaction(null);
              setIsModalOpen(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-[#8B5CF6] to-[#DB2777] hover:from-[#7C3AED] hover:to-[#BE185D] text-white rounded-xl text-xs md:text-sm font-semibold shadow-glow-purple transition-all hover:scale-[1.02] active:scale-95"
          >
            <HiOutlinePlus size={18} />
            Record Transaction
          </button>
        </div>
      </div>

      {/* Filter Controls Card */}
      <div className="bg-[#14101F] rounded-2xl border border-[#2A2038] shadow-card p-4 space-y-3">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#A1A1AA] mb-1">
          <HiOutlineFilter size={15} className="text-[#A855F7]" />
          <span>Filters & Search</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {/* Search input */}
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-[#71717A]">
              <HiOutlineSearch size={18} />
            </div>
            <input
              type="text"
              aria-label="Search transaction descriptions"
              placeholder="Search description..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="w-full min-h-[40px] pl-9 pr-3 py-2 text-xs sm:text-sm bg-[#0D0915] border border-[#2A2038] text-[#F8FAFC] placeholder-[#9494A6] rounded-xl focus:border-[#8B5CF6] transition"
            />
          </div>

          {/* Type Filter */}
          <div>
            <select
              aria-label="Filter by transaction type"
              value={type}
              onChange={(e) => {
                setType(e.target.value);
                setPage(1);
              }}
              className="w-full min-h-[40px] px-3 py-2 text-xs sm:text-sm bg-[#0D0915] border border-[#2A2038] text-[#F8FAFC] rounded-xl focus:border-[#8B5CF6] transition"
            >
              <option value="">All Types (Income &amp; Expense)</option>
              <option value="income">Income Only</option>
              <option value="expense">Expense Only</option>
            </select>
          </div>

          {/* Category Filter */}
          <div>
            <select
              aria-label="Filter by category"
              value={categoryId}
              onChange={(e) => {
                setCategoryId(e.target.value);
                setPage(1);
              }}
              className="w-full min-h-[40px] px-3 py-2 text-xs sm:text-sm bg-[#0D0915] border border-[#2A2038] text-[#F8FAFC] rounded-xl focus:border-[#8B5CF6] transition"
            >
              <option value="">All Categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.type})
                </option>
              ))}
            </select>
          </div>

          {/* Start Date */}
          <div>
            <input
              type="date"
              aria-label="Filter from start date"
              value={startDate}
              onChange={(e) => {
                setStartDate(e.target.value);
                setPage(1);
              }}
              className="w-full min-h-[40px] px-3 py-2 text-xs sm:text-sm bg-[#0D0915] border border-[#2A2038] text-[#F8FAFC] rounded-xl focus:border-[#8B5CF6] transition"
            />
          </div>

          {/* End Date */}
          <div>
            <input
              type="date"
              aria-label="Filter to end date"
              value={endDate}
              onChange={(e) => {
                setEndDate(e.target.value);
                setPage(1);
              }}
              className="w-full min-h-[40px] px-3 py-2 text-xs sm:text-sm bg-[#0D0915] border border-[#2A2038] text-[#F8FAFC] rounded-xl focus:border-[#8B5CF6] transition"
            />
          </div>
        </div>

        {hasActiveFilters && (
          <div className="flex justify-end pt-1">
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setType('');
                setCategoryId('');
                setStartDate('');
                setEndDate('');
                setPage(1);
              }}
              className="text-xs text-[#FB7185] hover:text-[#EC4899] font-semibold flex items-center gap-1.5 hover:underline transition-colors"
            >
              <HiOutlineX size={15} /> Clear all active filters
            </button>
          </div>
        )}
      </div>

      {/* Transaction Table */}
      <TransactionTable
        transactions={transactions}
        loading={loading}
        onEdit={handleEdit}
        onDelete={handleDelete}
        integrityRecords={integrityRecords}
        onVerifyIntegrity={handleVerifyIntegrity}
        onViewDetail={(tx) => setDetailTransaction(tx)}
        onAddTransaction={() => {
          setEditingTransaction(null);
          setIsModalOpen(true);
        }}
      />

      {/* Pagination Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 py-2">
        <div className="text-xs font-medium text-[#A1A1AA]">
          Showing {transactions.length > 0 ? (page - 1) * limit + 1 : 0} to{' '}
          {Math.min(page * limit, totalCount)} of {totalCount} records
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="px-3.5 py-1.5 text-xs font-semibold bg-[#14101F] border border-[#2A2038] rounded-xl text-[#A1A1AA] hover:text-[#F8FAFC] hover:bg-[#1B1429] disabled:opacity-30 disabled:cursor-not-allowed transition shadow-card"
          >
            Previous
          </button>
          <span className="text-xs font-semibold text-[#F8FAFC] px-3">
            Page {page} of {totalPages}
          </span>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="px-3.5 py-1.5 text-xs font-semibold bg-[#14101F] border border-[#2A2038] rounded-xl text-[#A1A1AA] hover:text-[#F8FAFC] hover:bg-[#1B1429] disabled:opacity-30 disabled:cursor-not-allowed transition shadow-card"
          >
            Next
          </button>
        </div>
      </div>

      {/* Modal for Add / Edit Transaction */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingTransaction(null);
        }}
        title={editingTransaction ? 'Edit Transaction' : 'Record New Transaction'}
        subtitle="Changes automatically recalculate dashboard, budget, and report metrics"
        icon={HiOutlineCreditCard}
        size="lg"
      >
        <TransactionForm
          editData={editingTransaction}
          onSaved={() => {
            setIsModalOpen(false);
            setEditingTransaction(null);
            fetchTransactions();
          }}
          onCancel={() => {
            setIsModalOpen(false);
            setEditingTransaction(null);
          }}
        />
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deletingTxId)}
        onClose={() => setDeletingTxId(null)}
        onConfirm={confirmDelete}
        title="Delete Transaction"
        message="Are you sure you want to delete this transaction record? Dependent budgets and reports will recalculate automatically."
        confirmLabel="Delete Transaction"
        loading={isDeleting}
      />

      {/* Transaction Detail Panel Modal */}
      {detailTransaction && (
        <TransactionDetailModal
          isOpen={Boolean(detailTransaction)}
          transaction={detailTransaction}
          integrityRecord={integrityRecords[detailTransaction.id]}
          onClose={() => setDetailTransaction(null)}
          onEdit={(tx) => {
            setDetailTransaction(null);
            handleEdit(tx);
          }}
          onDelete={(id) => {
            setDetailTransaction(null);
            handleDelete(id);
          }}
          onVerify={(tx) => {
            setDetailTransaction(null);
            handleVerifyIntegrity(tx);
          }}
        />
      )}

      {/* Blockchain Integrity Verification Modal */}
      <BlockchainIntegrityModal
        isOpen={isIntegrityModalOpen}
        transaction={selectedIntegrityTx}
        initialRecord={selectedIntegrityTx ? integrityRecords[selectedIntegrityTx.id] : null}
        onClose={() => {
          setIsIntegrityModalOpen(false);
          setSelectedIntegrityTx(null);
        }}
        onRecordUpdated={handleRecordUpdated}
      />
    </div>
  );
}
