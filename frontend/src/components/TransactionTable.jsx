import {
  HiOutlinePencil,
  HiOutlineTrash,
  HiOutlineShieldCheck,
  HiOutlineEye,
} from 'react-icons/hi';
import EmptyState from './EmptyState';
import SkeletonLoader from './SkeletonLoader';
import { StatusBadge } from './ui';
import { usePreferences } from '../context/PreferencesContext';

function IntegrityCell({ tx, record, onVerifyIntegrity }) {
  if (record?.loading) {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs text-[#B4B4C0] bg-[#0D0915] border border-[#2A2038] animate-pulse">
        <span className="w-1.5 h-1.5 rounded-full bg-[#8B5CF6]" aria-hidden="true" />
        Auditing...
      </span>
    );
  }

  const status = record?.status || 'NOT_ANCHORED';
  const actionLabel =
    status === 'VERIFIED'
      ? 'Proof'
      : status === 'TAMPERED'
      ? 'Audit'
      : status === 'CONFIRMED'
      ? 'Verify'
      : status === 'BLOCKCHAIN_UNAVAILABLE' || status === 'ERROR'
      ? 'Retry'
      : status === 'PENDING' || status === 'FAILED'
      ? 'Details'
      : null;

  return (
    <div className="inline-flex items-center justify-center gap-1.5 flex-wrap">
      <StatusBadge status={status} />
      {actionLabel && (
        <button
          type="button"
          onClick={() => onVerifyIntegrity?.(tx)}
          className={`text-xs font-semibold hover:underline px-1 py-0.5 transition-colors ${
            status === 'TAMPERED' || status === 'FAILED'
              ? 'text-[#FB7185] hover:text-white'
              : status === 'PENDING' || status === 'BLOCKCHAIN_UNAVAILABLE'
              ? 'text-[#FBBF24] hover:text-white'
              : 'text-[#A855F7] hover:text-[#EC4899]'
          }`}
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}

export default function TransactionTable({
  transactions,
  onEdit,
  onDelete,
  loading,
  integrityRecords = {},
  onVerifyIntegrity,
  onViewDetail,
  onAddTransaction,
}) {
  const { formatCurrency, formatDate } = usePreferences();

  if (loading) {
    return <SkeletonLoader type="table" />;
  }

  if (!transactions || transactions.length === 0) {
    return (
      <EmptyState
        icon={HiOutlineShieldCheck}
        title="No transactions yet"
        description="Start tracking your finances by recording your first income receipt or expense debit entry."
        actionLabel="Record Transaction"
        onAction={onAddTransaction}
      />
    );
  }

  return (
    <div className="bg-[#14101F] rounded-2xl shadow-card border border-[#2A2038] overflow-hidden">
      {/* Mobile Card List (< 640px) */}
      <div className="sm:hidden divide-y divide-[#2A2038]">
        {transactions.map((tx) => {
          const isIncome = tx.type === 'income';
          return (
            <div
              key={tx.id}
              onClick={() => onViewDetail?.(tx)}
              className="p-4 space-y-3 hover:bg-[#1B1429] transition-colors cursor-pointer"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="px-2 py-0.5 rounded-lg text-xs font-semibold bg-[#2A1747] text-[#E9D5FF] border border-[#8B5CF6]/30">
                      {tx.category_name || 'Uncategorized'}
                    </span>
                    <span className="text-xs text-[#9494A6] tabular-nums">{formatDate(tx.date)}</span>
                  </div>
                  <p className="text-sm text-[#B4B4C0] mt-1.5 truncate">
                    {tx.note || <span className="italic text-[#9494A6]">No note</span>}
                  </p>
                </div>
                <span
                  className={`text-base font-bold tabular-nums whitespace-nowrap ${
                    isIncome ? 'text-[#34D399]' : 'text-[#FB7185]'
                  }`}
                >
                  {isIncome ? '+' : '-'}
                  {formatCurrency(tx.amount)}
                </span>
              </div>

              <div
                className="flex items-center justify-between gap-2 pt-2 border-t border-[#2A2038]/60"
                onClick={(e) => e.stopPropagation()}
              >
                <IntegrityCell
                  tx={tx}
                  record={integrityRecords[tx.id]}
                  onVerifyIntegrity={onVerifyIntegrity}
                />
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onViewDetail?.(tx)}
                    aria-label={`View transaction ${tx.id}`}
                    className="p-2 rounded-lg text-[#9494A6] hover:text-[#F8FAFC] hover:bg-[#1A1224] transition"
                  >
                    <HiOutlineEye size={17} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onEdit?.(tx)}
                    aria-label={`Edit transaction ${tx.id}`}
                    className="p-2 rounded-lg text-[#9494A6] hover:text-[#A855F7] hover:bg-[#2A1747] transition"
                  >
                    <HiOutlinePencil size={17} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete?.(tx.id)}
                    aria-label={`Delete transaction ${tx.id}`}
                    className="p-2 rounded-lg text-[#9494A6] hover:text-[#FB7185] hover:bg-[#FB7185]/15 transition"
                  >
                    <HiOutlineTrash size={17} aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Desktop Table (>= 640px) */}
      <div className="hidden sm:block overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-[#0D0915] border-b border-[#2A2038] text-[#B4B4C0] text-left text-xs font-semibold uppercase tracking-wider">
              <th className="px-5 py-3.5">Date</th>
              <th className="px-5 py-3.5">Category</th>
              <th className="px-5 py-3.5">Type</th>
              <th className="px-5 py-3.5 text-right">Amount</th>
              <th className="px-5 py-3.5">Description</th>
              <th className="px-5 py-3.5 text-center">Integrity</th>
              <th className="px-5 py-3.5 text-center">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#2A2038]">
            {transactions.map((tx) => {
              const isIncome = tx.type === 'income';
              return (
                <tr
                  key={tx.id}
                  className="hover:bg-[#1B1429] transition-colors duration-150 group cursor-pointer"
                  onClick={() => onViewDetail?.(tx)}
                >
                  <td className="px-5 py-3.5 text-[#B4B4C0] whitespace-nowrap text-xs font-medium tabular-nums">
                    {formatDate(tx.date)}
                  </td>
                  <td className="px-5 py-3.5 text-[#F8FAFC] font-semibold whitespace-nowrap">
                    <span className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-[#2A1747] text-[#E9D5FF] border border-[#8B5CF6]/30">
                      {tx.category_name || 'Uncategorized'}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 whitespace-nowrap">
                    <StatusBadge status={tx.type} />
                  </td>
                  <td
                    className={`px-5 py-3.5 text-right font-bold whitespace-nowrap tabular-nums ${
                      isIncome ? 'text-[#34D399]' : 'text-[#FB7185]'
                    }`}
                  >
                    {isIncome ? '+' : '-'}
                    {formatCurrency(tx.amount)}
                  </td>
                  <td className="px-5 py-3.5 text-[#B4B4C0] max-w-[220px] truncate text-xs">
                    {tx.note || <span className="text-[#9494A6] italic">No note</span>}
                  </td>
                  <td
                    className="px-5 py-3.5 text-center whitespace-nowrap"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <IntegrityCell
                      tx={tx}
                      record={integrityRecords[tx.id]}
                      onVerifyIntegrity={onVerifyIntegrity}
                    />
                  </td>
                  <td
                    className="px-5 py-3.5 text-center"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="flex items-center justify-center gap-1">
                      <button
                        type="button"
                        onClick={() => onViewDetail?.(tx)}
                        className="p-2 rounded-lg text-[#9494A6] hover:text-[#F8FAFC] hover:bg-[#1A1224] transition-all"
                        title="View transaction details"
                        aria-label={`View transaction ${tx.id} details`}
                      >
                        <HiOutlineEye size={17} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onEdit?.(tx)}
                        className="p-2 rounded-lg text-[#9494A6] hover:text-[#A855F7] hover:bg-[#2A1747] transition-all"
                        title="Edit transaction"
                        aria-label={`Edit transaction ${tx.id}`}
                      >
                        <HiOutlinePencil size={17} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete?.(tx.id)}
                        className="p-2 rounded-lg text-[#9494A6] hover:text-[#FB7185] hover:bg-[#FB7185]/15 transition-all"
                        title="Delete transaction"
                        aria-label={`Delete transaction ${tx.id}`}
                      >
                        <HiOutlineTrash size={17} aria-hidden="true" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
