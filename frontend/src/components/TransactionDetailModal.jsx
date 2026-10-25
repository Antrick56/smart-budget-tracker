import {
  HiOutlineX,
  HiOutlineShieldCheck,
  HiOutlineCalendar,
  HiOutlineTag,
  HiOutlineCash,
  HiOutlineCreditCard,
  HiOutlineDocumentText,
  HiOutlinePencil,
  HiOutlineTrash,
} from 'react-icons/hi';
import { usePreferences } from '../context/PreferencesContext';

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
  if (!isOpen || !transaction) return null;

  const isIncome = transaction.type === 'income';
  const status = integrityRecord?.status || 'PENDING';

  return (
    <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4 backdrop-blur-sm animate-fade-in">
      <div className="bg-[#14101F] rounded-3xl max-w-lg w-full p-6 shadow-2xl relative border border-[#2A2038] animate-modal space-y-5">
        {/* Header */}
        <div className="flex items-center justify-between pb-3.5 border-b border-[#2A2038]">
          <div className="flex items-center gap-3">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center text-white ${
                isIncome ? 'bg-[#34D399]/20 text-[#34D399] border border-[#34D399]/30' : 'bg-[#FB7185]/20 text-[#FB7185] border border-[#FB7185]/30'
              }`}
            >
              {isIncome ? <HiOutlineCash size={22} /> : <HiOutlineCreditCard size={22} />}
            </div>
            <div>
              <h3 className="text-base font-bold text-[#F8FAFC]">Transaction Audit Details</h3>
              <p className="text-xs text-[#A1A1AA]">Ledger entry #{transaction.id}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-[#71717A] hover:text-[#F8FAFC] p-1.5 rounded-xl hover:bg-[#1B1429] transition"
          >
            <HiOutlineX size={18} />
          </button>
        </div>

        {/* Amount Card */}
        <div className="p-4 bg-[#0D0915] rounded-2xl border border-[#2A2038] flex items-center justify-between">
          <div>
            <span className="text-xs text-[#71717A] font-semibold uppercase tracking-wider">
              {isIncome ? 'Income Receipt' : 'Debit Outflow'}
            </span>
            <div
              className={`text-2xl font-black mt-0.5 ${
                isIncome ? 'text-[#34D399]' : 'text-[#FB7185]'
              }`}
            >
              {isIncome ? '+' : '-'}{formatCurrency(transaction.amount || 0)}
            </div>
          </div>
          <span
            className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider border ${
              isIncome
                ? 'bg-[#34D399]/15 text-[#34D399] border-[#34D399]/30'
                : 'bg-[#FB7185]/15 text-[#FB7185] border-[#FB7185]/30'
            }`}
          >
            {transaction.type}
          </span>
        </div>

        {/* Metadata Grid */}
        <div className="space-y-2.5 text-xs">
          <div className="p-3 bg-[#0D0915] rounded-xl border border-[#2A2038] flex items-center justify-between">
            <span className="text-[#71717A] flex items-center gap-1.5">
              <HiOutlineCalendar size={15} /> Booking Date
            </span>
            <span className="font-semibold text-[#F8FAFC]">
              {transaction.date ? formatDate(transaction.date) : '—'}
            </span>
          </div>

          <div className="p-3 bg-[#0D0915] rounded-xl border border-[#2A2038] flex items-center justify-between">
            <span className="text-[#71717A] flex items-center gap-1.5">
              <HiOutlineTag size={15} /> Category
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-[#2A1747] text-[#A855F7] font-semibold border border-[#8B5CF6]/30">
              {transaction.category_name || 'General'}
            </span>
          </div>

          <div className="p-3 bg-[#0D0915] rounded-xl border border-[#2A2038] space-y-1">
            <span className="text-[#71717A] flex items-center gap-1.5">
              <HiOutlineDocumentText size={15} /> Description / Note
            </span>
            <p className="text-[#F8FAFC] font-medium pt-0.5">
              {transaction.note || <span className="text-[#71717A] italic">No note provided</span>}
            </p>
          </div>

          {/* Blockchain proof preview */}
          <div className="p-3 bg-[#0D0915] rounded-xl border border-[#2A2038] flex items-center justify-between">
            <span className="text-[#71717A] flex items-center gap-1.5">
              <HiOutlineShieldCheck size={16} className="text-[#34D399]" /> On-Chain Status
            </span>
            <div className="flex items-center gap-2">
              <span
                className={`font-semibold text-[11px] px-2 py-0.5 rounded-full ${
                  status === 'CONFIRMED' || status === 'VERIFIED'
                    ? 'bg-[#34D399]/15 text-[#34D399] border border-[#34D399]/30'
                    : 'bg-[#FBBF24]/15 text-[#FBBF24] border border-[#FBBF24]/30'
                }`}
              >
                {status}
              </span>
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
        <div className="pt-3 border-t border-[#2A2038] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onClose();
                onEdit?.(transaction);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-[#2A1747] text-[#A855F7] hover:bg-[#8B5CF6] hover:text-white rounded-xl text-xs font-semibold transition"
            >
              <HiOutlinePencil size={15} /> Edit
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onDelete?.(transaction.id);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-[#FB7185]/15 text-[#FB7185] hover:bg-[#FB7185] hover:text-white rounded-xl text-xs font-semibold transition"
            >
              <HiOutlineTrash size={15} /> Delete
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-[#1B1429] hover:bg-[#2A1747] text-[#A1A1AA] hover:text-[#F8FAFC] rounded-xl text-xs font-semibold transition"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
