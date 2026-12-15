import {
  HiOutlineCalendar,
  HiOutlineTag,
  HiOutlineDocumentText,
  HiOutlineShieldCheck,
  HiOutlinePencil,
  HiOutlineTrash,
  HiOutlineCreditCard,
  HiOutlineCash,
} from 'react-icons/hi';
import { usePreferences } from '../context/PreferencesContext';
import { Modal, StatusBadge, Button } from './ui';

export default function TransactionDetailModal({
  isOpen,
  transaction,
  integrityRecord,
  onClose,
  onEdit,
  onDelete,
  onVerify,
}) {
  const { formatCurrency, formatDate } = usePreferences();
  if (!transaction) return null;

  const isIncome = transaction.type === 'income';
  const status = integrityRecord?.status || 'NOT_ANCHORED';

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Transaction Audit Details"
      subtitle={`Ledger entry #${transaction.id}`}
      icon={isIncome ? HiOutlineCash : HiOutlineCreditCard}
      size="lg"
    >
      <div className="space-y-5">
        {/* Amount Card */}
        <div className="p-4 bg-[#0D0915] rounded-2xl border border-[#2A2038] flex items-center justify-between gap-3">
          <div>
            <span className="text-xs text-[#9494A6] font-semibold uppercase tracking-wider">
              {isIncome ? 'Income Receipt' : 'Debit Outflow'}
            </span>
            <div
              className={`text-2xl font-black mt-0.5 tabular-nums ${
                isIncome ? 'text-[#34D399]' : 'text-[#FB7185]'
              }`}
            >
              {isIncome ? '+' : '-'}
              {formatCurrency(transaction.amount || 0)}
            </div>
          </div>
          <StatusBadge status={transaction.type} />
        </div>

        {/* Metadata Grid */}
        <div className="space-y-2.5 text-xs">
          <div className="p-3 bg-[#0D0915] rounded-xl border border-[#2A2038] flex items-center justify-between">
            <span className="text-[#9494A6] flex items-center gap-1.5">
              <HiOutlineCalendar size={15} aria-hidden="true" /> Booking Date
            </span>
            <span className="font-semibold text-[#F8FAFC] tabular-nums">
              {transaction.date ? formatDate(transaction.date) : '—'}
            </span>
          </div>

          <div className="p-3 bg-[#0D0915] rounded-xl border border-[#2A2038] flex items-center justify-between">
            <span className="text-[#9494A6] flex items-center gap-1.5">
              <HiOutlineTag size={15} aria-hidden="true" /> Category
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-[#2A1747] text-[#E9D5FF] font-semibold border border-[#8B5CF6]/30">
              {transaction.category_name || 'General'}
            </span>
          </div>

          <div className="p-3 bg-[#0D0915] rounded-xl border border-[#2A2038] space-y-1">
            <span className="text-[#9494A6] flex items-center gap-1.5">
              <HiOutlineDocumentText size={15} aria-hidden="true" /> Description / Note
            </span>
            <p className="text-[#F8FAFC] font-medium pt-0.5">
              {transaction.note || <span className="text-[#9494A6] italic">No note provided</span>}
            </p>
          </div>

          <div className="p-3 bg-[#0D0915] rounded-xl border border-[#2A2038] flex items-center justify-between gap-2">
            <span className="text-[#9494A6] flex items-center gap-1.5">
              <HiOutlineShieldCheck size={16} className="text-[#34D399]" aria-hidden="true" /> Integrity Status
            </span>
            <div className="flex items-center gap-2">
              <StatusBadge status={status} />
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onVerify?.(transaction);
                }}
                className="text-[#A855F7] hover:text-[#EC4899] font-bold text-xs underline"
              >
                Inspect Hash
              </button>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="pt-3 border-t border-[#2A2038] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                onClose();
                onEdit?.(transaction);
              }}
            >
              <HiOutlinePencil size={15} aria-hidden="true" /> Edit
            </Button>
            <Button
              variant="danger-outline"
              size="sm"
              onClick={() => {
                onClose();
                onDelete?.(transaction.id);
              }}
            >
              <HiOutlineTrash size={15} aria-hidden="true" /> Delete
            </Button>
          </div>

          <Button variant="ghost" size="sm" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
    </Modal>
  );
}
