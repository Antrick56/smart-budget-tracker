import { useEffect, useId, useRef } from 'react';
import { HiOutlineX } from 'react-icons/hi';

const WIDTH_CLASSES = {
  sm: 'max-w-sm',
  md: 'max-w-md',
  lg: 'max-w-lg',
  xl: 'max-w-2xl',
};

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export default function Modal({
  isOpen,
  onClose,
  title,
  subtitle,
  icon: Icon,
  size = 'md',
  children,
}) {
  const titleId = useId();
  const dialogRef = useRef(null);
  const previousFocusRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return;
    previousFocusRef.current = document.activeElement;

    const timer = setTimeout(() => {
      const container = dialogRef.current;
      if (!container) return;
      const firstFocusable = container.querySelector(FOCUSABLE_SELECTOR);
      if (firstFocusable) firstFocusable.focus();
      else container.focus();
    }, 10);

    function handleKeyDown(e) {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose?.();
        return;
      }

      if (e.key === 'Tab' && dialogRef.current) {
        const focusables = Array.from(dialogRef.current.querySelectorAll(FOCUSABLE_SELECTOR));
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];

        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('keydown', handleKeyDown);
      if (previousFocusRef.current && typeof previousFocusRef.current.focus === 'function') {
        previousFocusRef.current.focus();
      }
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#08060D]/80 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in"
      onClick={onClose}
      role="presentation"
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        className={`w-full ${WIDTH_CLASSES[size] || WIDTH_CLASSES.md} bg-[#14101F] border border-[#2A2038] rounded-3xl p-5 sm:p-6 shadow-2xl max-h-[90vh] overflow-y-auto animate-modal`}
      >
        <div className="flex items-start justify-between gap-3 pb-4 mb-5 border-b border-[#2A2038]">
          <div className="flex items-center gap-3 min-w-0">
            {Icon && (
              <div className="w-10 h-10 rounded-xl bg-[#2A1747] text-[#A855F7] border border-[#8B5CF6]/30 flex items-center justify-center flex-shrink-0">
                <Icon size={20} aria-hidden="true" />
              </div>
            )}
            <div className="min-w-0">
              <h2 id={titleId} className="text-lg font-bold text-[#F8FAFC] tracking-tight truncate">
                {title}
              </h2>
              {subtitle && (
                <p className="text-xs text-[#B4B4C0] mt-0.5">{subtitle}</p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="text-[#9494A6] hover:text-[#F8FAFC] p-2 rounded-xl hover:bg-[#1B1429] transition-colors flex-shrink-0"
          >
            <HiOutlineX size={18} aria-hidden="true" />
          </button>
        </div>

        {children}
      </div>
    </div>
  );
}
