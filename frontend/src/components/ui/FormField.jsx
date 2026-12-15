import { useId, useState } from 'react';
import { HiOutlineEye, HiOutlineEyeOff } from 'react-icons/hi';

export function FormField({
  label,
  htmlFor,
  error,
  hint,
  required = false,
  rightSlot,
  children,
}) {
  return (
    <div className="space-y-1.5">
      {label && (
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor={htmlFor}
            className="block text-xs font-semibold uppercase tracking-wider text-[#B4B4C0]"
          >
            {label}
            {required && <span className="text-[#FB7185] ml-0.5" aria-hidden="true">*</span>}
          </label>
          {rightSlot}
        </div>
      )}
      {children}
      {error && (
        <p role="alert" className="text-xs font-medium text-[#FB7185]">
          {error}
        </p>
      )}
      {!error && hint && <p className="text-xs text-[#9494A6]">{hint}</p>}
    </div>
  );
}

export function Input({
  id,
  type = 'text',
  icon: Icon,
  prefix,
  error,
  className = '',
  ...rest
}) {
  const autoId = useId();
  const inputId = id || autoId;
  const [showPassword, setShowPassword] = useState(false);
  const isPassword = type === 'password';
  const resolvedType = isPassword && showPassword ? 'text' : type;

  const hasLeftAdornment = Boolean(Icon || prefix);

  return (
    <div className="relative">
      {Icon && (
        <div
          className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#9494A6]"
          aria-hidden="true"
        >
          <Icon size={17} />
        </div>
      )}
      {!Icon && prefix && (
        <span
          className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#9494A6] font-semibold text-sm tabular-nums"
          aria-hidden="true"
        >
          {prefix}
        </span>
      )}
      <input
        id={inputId}
        type={resolvedType}
        aria-invalid={error ? 'true' : undefined}
        className={`w-full min-h-[42px] bg-[#0D0915] border ${
          error ? 'border-[#FB7185]/70' : 'border-[#2A2038]'
        } rounded-xl ${hasLeftAdornment ? 'pl-10' : 'px-3.5'} ${
          isPassword ? 'pr-10' : 'pr-3.5'
        } py-2.5 text-sm text-[#F8FAFC] placeholder-[#9494A6] focus:border-[#8B5CF6] transition-all tabular-nums ${className}`}
        {...rest}
      />
      {isPassword && (
        <button
          type="button"
          onClick={() => setShowPassword((s) => !s)}
          aria-label={showPassword ? 'Hide password' : 'Show password'}
          className="absolute inset-y-0 right-0 pr-3 flex items-center text-[#9494A6] hover:text-[#F8FAFC] transition-colors rounded-r-xl"
        >
          {showPassword ? <HiOutlineEyeOff size={17} /> : <HiOutlineEye size={17} />}
        </button>
      )}
    </div>
  );
}

export function Select({ id, error, className = '', children, ...rest }) {
  const autoId = useId();
  return (
    <select
      id={id || autoId}
      aria-invalid={error ? 'true' : undefined}
      className={`w-full min-h-[42px] bg-[#0D0915] border ${
        error ? 'border-[#FB7185]/70' : 'border-[#2A2038]'
      } rounded-xl px-3.5 py-2.5 text-sm text-[#F8FAFC] focus:border-[#8B5CF6] transition-all font-medium ${className}`}
      {...rest}
    >
      {children}
    </select>
  );
}
