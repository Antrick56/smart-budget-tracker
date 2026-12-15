import Button from './Button';
import { HiOutlineExclamationCircle, HiOutlineRefresh } from 'react-icons/hi';

export default function StatePanel({
  variant = 'empty', // 'loading' | 'empty' | 'error'
  icon: Icon,
  title,
  description,
  actionLabel,
  onAction,
  compact = false,
}) {
  if (variant === 'loading') {
    return (
      <div
        className={`bg-[#14101F] border border-[#2A2038] rounded-2xl animate-pulse flex flex-col items-center justify-center gap-3 ${
          compact ? 'min-h-[220px] p-6' : 'min-h-[280px] p-10'
        }`}
        aria-busy="true"
      >
        <div className="w-8 h-8 border-2 border-[#8B5CF6] border-t-transparent rounded-full animate-spin" />
        <p className="text-sm text-[#B4B4C0] font-medium">{title || 'Loading financial data...'}</p>
      </div>
    );
  }

  if (variant === 'error') {
    return (
      <div
        role="alert"
        className={`bg-[#14101F] border border-[#FB7185]/35 rounded-2xl flex flex-col items-center justify-center text-center ${
          compact ? 'min-h-[220px] p-6' : 'min-h-[260px] p-10'
        }`}
      >
        <div className="w-12 h-12 rounded-2xl bg-[#FB7185]/15 text-[#FB7185] border border-[#FB7185]/30 flex items-center justify-center mb-3">
          <HiOutlineExclamationCircle size={24} aria-hidden="true" />
        </div>
        <h3 className="text-base font-bold text-[#F8FAFC]">{title || 'Unable to load data'}</h3>
        {description && (
          <p className="text-sm text-[#B4B4C0] mt-1 max-w-md">{description}</p>
        )}
        {onAction && (
          <Button variant="secondary" size="sm" onClick={onAction} className="mt-4">
            <HiOutlineRefresh size={16} aria-hidden="true" />
            {actionLabel || 'Try Again'}
          </Button>
        )}
      </div>
    );
  }

  return (
    <div
      className={`bg-[#14101F] border border-dashed border-[#2A2038] rounded-2xl flex flex-col items-center justify-center text-center ${
        compact ? 'min-h-[220px] p-6' : 'min-h-[260px] p-10'
      }`}
    >
      {Icon && (
        <div className="w-12 h-12 rounded-2xl bg-[#2A1747] text-[#A855F7] border border-[#8B5CF6]/30 flex items-center justify-center mb-3">
          <Icon size={24} aria-hidden="true" />
        </div>
      )}
      <h3 className="text-base font-bold text-[#F8FAFC]">{title || 'No records yet'}</h3>
      {description && (
        <p className="text-sm text-[#B4B4C0] mt-1 max-w-md leading-relaxed">{description}</p>
      )}
      {actionLabel && onAction && (
        <Button variant="primary" size="sm" onClick={onAction} className="mt-4">
          {actionLabel}
        </Button>
      )}
    </div>
  );
}
