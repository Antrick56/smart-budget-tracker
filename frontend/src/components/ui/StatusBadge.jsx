import {
  HiOutlineCheckCircle,
  HiOutlineExclamation,
  HiOutlineExclamationCircle,
  HiOutlineClock,
  HiOutlineShieldCheck,
  HiOutlineMinusCircle,
} from 'react-icons/hi';

const STATUS_MAP = {
  INCOME: {
    label: 'Income',
    classes: 'bg-[#34D399]/15 text-[#34D399] border-[#34D399]/30',
    icon: HiOutlineCheckCircle,
  },
  EXPENSE: {
    label: 'Expense',
    classes: 'bg-[#FB7185]/15 text-[#FB7185] border-[#FB7185]/30',
    icon: HiOutlineExclamationCircle,
  },
  VERIFIED: {
    label: 'Verified',
    classes: 'bg-[#34D399]/15 text-[#34D399] border-[#34D399]/30',
    icon: HiOutlineShieldCheck,
  },
  CONFIRMED: {
    label: 'Confirmed',
    classes: 'bg-[#34D399]/15 text-[#34D399] border-[#34D399]/30',
    icon: HiOutlineShieldCheck,
  },
  TAMPERED: {
    label: 'Tampered',
    classes: 'bg-[#FB7185]/15 text-[#FB7185] border-[#FB7185]/30',
    icon: HiOutlineExclamationCircle,
  },
  FAILED: {
    label: 'Failed',
    classes: 'bg-[#FB7185]/15 text-[#FB7185] border-[#FB7185]/30',
    icon: HiOutlineExclamationCircle,
  },
  ERROR: {
    label: 'Check Failed',
    classes: 'bg-[#FB7185]/15 text-[#FB7185] border-[#FB7185]/30',
    icon: HiOutlineExclamationCircle,
  },
  PENDING: {
    label: 'Pending',
    classes: 'bg-[#FBBF24]/15 text-[#FBBF24] border-[#FBBF24]/30',
    icon: HiOutlineClock,
  },
  BLOCKCHAIN_UNAVAILABLE: {
    label: 'Offline',
    classes: 'bg-[#FBBF24]/15 text-[#FBBF24] border-[#FBBF24]/30',
    icon: HiOutlineExclamation,
  },
  NOT_ANCHORED: {
    label: 'Not Anchored',
    classes: 'bg-[#0D0915] text-[#9494A6] border-[#2A2038]',
    icon: HiOutlineMinusCircle,
  },
  HEALTHY: {
    label: 'Healthy',
    classes: 'bg-[#34D399]/15 text-[#34D399] border-[#34D399]/30',
    icon: HiOutlineCheckCircle,
  },
  WARNING: {
    label: 'Warning',
    classes: 'bg-[#FBBF24]/15 text-[#FBBF24] border-[#FBBF24]/30',
    icon: HiOutlineExclamation,
  },
  EXCEEDED: {
    label: 'Exceeded',
    classes: 'bg-[#FB7185]/15 text-[#FB7185] border-[#FB7185]/30',
    icon: HiOutlineExclamationCircle,
  },
};

export default function StatusBadge({ status, label, className = '' }) {
  const key = String(status || '').toUpperCase();
  const cfg = STATUS_MAP[key] || {
    label: label || status || 'Unknown',
    classes: 'bg-[#1B1429] text-[#B4B4C0] border-[#2A2038]',
    icon: HiOutlineMinusCircle,
  };
  const Icon = cfg.icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border whitespace-nowrap ${cfg.classes} ${className}`}
    >
      <Icon size={13} aria-hidden="true" className="flex-shrink-0" />
      <span>{label || cfg.label}</span>
    </span>
  );
}
