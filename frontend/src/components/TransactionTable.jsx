import {
  HiOutlinePencil,
  HiOutlineTrash,
  HiOutlineShieldCheck,
  HiOutlineClock,
  HiOutlineExclamationCircle,
  HiOutlineEye,
} from 'react-icons/hi';
import EmptyState from './EmptyState';
import SkeletonLoader from './SkeletonLoader';
import { usePreferences } from '../context/PreferencesContext';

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
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-[#0D0915] border-b border-[#2A2038] text-[#71717A] text-left text-xs font-semibold uppercase tracking-wider">
              <th className="px-5 py-3.5">Date</th>
              <th className="px-5 py-3.5">Category</th>
              <th className="px-5 py-3.5">Type</th>
              <th className="px-5 py-3.5 text-right">Amount</th>
              <th className="px-5 py-3.5">Description</th>
              <th className="px-5 py-3.5 text-center">Cryptographic Integrity</th>
              <th className="px-5 py-3.5 text-center">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#2A2038]">
            {transactions.map((tx) => {
              const record = integrityRecords[tx.id];
              const status = record?.status;

              return (
                <tr
                  key={tx.id}
                  className="hover:bg-[#1B1429] transition-colors duration-150 group cursor-pointer"
                  onClick={() => onViewDetail?.(tx)}
                >
                  {/* Date */}
                  <td className="px-5 py-3.5 text-[#A1A1AA] whitespace-nowrap text-xs font-medium">
                    {formatDate(tx.date)}
                  </td>

                  {/* Category */}
                  <td className="px-5 py-3.5 text-[#F8FAFC] font-semibold whitespace-nowrap">
                    <span className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-[#2A1747] text-[#A855F7] border border-[#8B5CF6]/30">
                      {tx.category_name || 'Uncategorized'}
                    </span>
                  </td>

                  {/* Type */}
                  <td className="px-5 py-3.5 whitespace-nowrap">
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold capitalize border ${
                        tx.type === 'income'
                          ? 'bg-[#34D399]/15 text-[#34D399] border-[#34D399]/30'
                          : 'bg-[#FB7185]/15 text-[#FB7185] border-[#FB7185]/30'
                      }`}
                    >
                      {tx.type}
                    </span>
                  </td>

                  {/* Amount */}
                  <td
                    className={`px-5 py-3.5 text-right font-bold whitespace-nowrap ${
                      tx.type === 'income' ? 'text-[#34D399]' : 'text-[#FB7185]'
                    }`}
                  >
                    {tx.type === 'income' ? '+' : '-'}
                    {formatCurrency(tx.amount)}
                  </td>

                  {/* Note */}
                  <td className="px-5 py-3.5 text-[#A1A1AA] max-w-[220px] truncate text-xs">
                    {tx.note || <span className="text-[#71717A] italic">No note</span>}
                  </td>

                  {/* Blockchain Integrity Column */}
                  <td
                    className="px-5 py-3.5 text-center whitespace-nowrap"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {record?.loading ? (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs text-[#A1A1AA] bg-[#0D0915] border border-[#2A2038] animate-pulse">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#8B5CF6]" />
                        Auditing...
                      </span>
                    ) : status === 'VERIFIED' ? (
                      <div className="inline-flex items-center justify-center gap-1.5">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-[#34D399]/20 text-[#34D399] border border-[#34D399]/40 shadow-xs">
                          <HiOutlineShieldCheck className="w-4 h-4 text-[#34D399]" />
                          Verified
                        </span>
                        <button
                          type="button"
                          onClick={() => onVerifyIntegrity?.(tx)}
                          className="text-xs text-[#A855F7] hover:text-[#EC4899] font-bold hover:underline px-1.5 py-0.5 transition-colors"
                          title="View cryptographic proof receipt"
                        >
                          Proof
                        </button>
                      </div>
                    ) : status === 'TAMPERED' ? (
                      <div className="inline-flex items-center justify-center gap-1.5">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-[#FB7185]/20 text-[#FB7185] border border-[#FB7185]/40 shadow-xs animate-pulse">
                          <HiOutlineExclamationCircle className="w-4 h-4 text-[#FB7185]" />
                          Tampered
                        </span>
                        <button
                          type="button"
                          onClick={() => onVerifyIntegrity?.(tx)}
                          className="text-xs text-[#FB7185] hover:text-white font-bold hover:underline px-1.5 py-0.5 transition-colors"
                          title="View hash mismatch alert"
                        >
                          Audit
                        </button>
                      </div>
                    ) : status === 'CONFIRMED' ? (
                      <div className="inline-flex items-center justify-center gap-1.5">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-[#34D399]/15 text-[#34D399] border border-[#34D399]/30 shadow-xs">
                          <HiOutlineShieldCheck className="w-4 h-4 text-[#34D399]" />
                          Confirmed
                        </span>
                        <button
                          type="button"
                          onClick={() => onVerifyIntegrity?.(tx)}
                          className="text-xs text-[#A855F7] hover:text-[#EC4899] font-bold hover:underline px-1.5 py-0.5 transition-colors"
                          title="Verify cryptographic proof on blockchain"
                        >
                          Verify
                        </button>
                      </div>
                    ) : status === 'PENDING' ? (
                      <div className="inline-flex items-center justify-center gap-1.5">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-[#FBBF24]/15 text-[#FBBF24] border border-[#FBBF24]/30">
                          <HiOutlineClock className="w-4 h-4 text-[#FBBF24]" />
                          Pending
                        </span>
                        <button
                          type="button"
                          onClick={() => onVerifyIntegrity?.(tx)}
                          className="text-xs text-[#FBBF24] hover:text-white font-semibold hover:underline px-1.5 py-0.5"
                          title="View anchoring status"
                        >
                          Details
                        </button>
                      </div>
                    ) : status === 'FAILED' ? (
                      <div className="inline-flex items-center justify-center gap-1.5">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-[#FB7185]/15 text-[#FB7185] border border-[#FB7185]/30">
                          <HiOutlineExclamationCircle className="w-4 h-4 text-[#FB7185]" />
                          Failed
                        </span>
                        <button
                          type="button"
                          onClick={() => onVerifyIntegrity?.(tx)}
                          className="text-xs text-[#FB7185] hover:text-white font-semibold hover:underline px-1.5 py-0.5"
                          title="View failure details"
                        >
                          Details
                        </button>
                      </div>
                    ) : status === 'BLOCKCHAIN_UNAVAILABLE' ? (
                      <div className="inline-flex items-center justify-center gap-1.5">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-[#FBBF24]/15 text-[#FBBF24] border border-[#FBBF24]/30">
                          <HiOutlineClock className="w-4 h-4 text-[#FBBF24]" />
                          Offline
                        </span>
                        <button
                          type="button"
                          onClick={() => onVerifyIntegrity?.(tx)}
                          className="text-xs text-[#FBBF24] hover:text-white font-bold hover:underline px-1.5 py-0.5"
                        >
                          Retry
                        </button>
                      </div>
                    ) : (
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs text-[#71717A] bg-[#0D0915] border border-[#2A2038] font-medium">
                        Not Anchored
                      </span>
                    )}
                  </td>

                  {/* Actions Column */}
                  <td
                    className="px-5 py-3.5 text-center"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="flex items-center justify-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onViewDetail?.(tx)}
                        className="p-1.5 rounded-lg text-[#71717A] hover:text-[#F8FAFC] hover:bg-[#1A1224] transition-all"
                        title="View transaction details"
                        aria-label="View details"
                      >
                        <HiOutlineEye size={17} />
                      </button>
                      <button
                        type="button"
                        onClick={() => onEdit?.(tx)}
                        className="p-1.5 rounded-lg text-[#71717A] hover:text-[#A855F7] hover:bg-[#2A1747] transition-all"
                        title="Edit transaction"
                        aria-label="Edit transaction"
                      >
                        <HiOutlinePencil size={17} />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete?.(tx.id)}
                        className="p-1.5 rounded-lg text-[#71717A] hover:text-[#FB7185] hover:bg-[#FB7185]/15 transition-all"
                        title="Delete transaction"
                        aria-label="Delete transaction"
                      >
                        <HiOutlineTrash size={17} />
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
