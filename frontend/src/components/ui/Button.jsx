const VARIANTS = {
  primary:
    'text-white bg-gradient-to-r from-[#8B5CF6] to-[#DB2777] hover:opacity-95 shadow-glow-purple disabled:opacity-50',
  secondary:
    'text-[#F8FAFC] bg-[#14101F] border border-[#2A2038] hover:border-[#4C376B] hover:bg-[#1B1429] disabled:opacity-50',
  ghost:
    'text-[#B4B4C0] hover:text-[#F8FAFC] hover:bg-[#1B1429] disabled:opacity-50',
  danger:
    'text-white bg-[#FB7185] hover:bg-[#F43F5E] disabled:opacity-50',
  'danger-outline':
    'text-[#FB7185] bg-[#FB7185]/10 border border-[#FB7185]/30 hover:bg-[#FB7185]/20 disabled:opacity-50',
};

const SIZES = {
  sm: 'min-h-[36px] px-3 py-1.5 text-xs rounded-xl',
  md: 'min-h-[40px] px-4 py-2 text-sm rounded-xl',
  lg: 'min-h-[44px] px-5 py-2.5 text-sm rounded-xl',
};

export default function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  className = '',
  type = 'button',
  children,
  ...rest
}) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-2 font-semibold transition-all active:scale-[0.98] disabled:cursor-not-allowed ${
        VARIANTS[variant] || VARIANTS.primary
      } ${SIZES[size] || SIZES.md} ${className}`}
      {...rest}
    >
      {loading && (
        <span
          className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin flex-shrink-0"
          aria-hidden="true"
        />
      )}
      {children}
    </button>
  );
}
