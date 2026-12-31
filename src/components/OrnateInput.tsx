import React, { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

interface OrnateInputProps {
  label: string;
  type?: 'text' | 'email' | 'password' | 'tel';
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  icon?: React.ReactNode;
  required?: boolean;
  autoComplete?: string;
  dir?: 'rtl' | 'ltr';
}

export const OrnateInput: React.FC<OrnateInputProps> = ({
  label,
  type = 'text',
  value,
  onChange,
  placeholder,
  icon,
  required,
  autoComplete,
  dir = 'rtl',
}) => {
  const [showPass, setShowPass] = useState(false);
  const isPassword = type === 'password';
  const effectiveType = isPassword ? (showPass ? 'text' : 'password') : type;

  return (
    <div className="space-y-1.5">
      <label className="block text-xs font-semibold text-[#EDD078]/90 tracking-wide pr-2">
        {label}
      </label>
      <div className="ornate-slant-wrap px-4 py-3">
        <div className="ornate-slant-inner flex items-center gap-3">
          {icon ? (
            <span className="text-[#D4AF37] shrink-0">{icon}</span>
          ) : null}
          <input
            type={effectiveType}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            required={required}
            autoComplete={autoComplete}
            dir={dir}
            className="w-full bg-transparent text-[#F7F1E3] placeholder-[#948973]/75 text-sm font-medium focus:outline-none"
          />
          {isPassword ? (
            <button
              type="button"
              onClick={() => setShowPass((prev) => !prev)}
              aria-label={showPass ? 'إخفاء كلمة السر' : 'إظهار كلمة السر'}
              className="text-[#CFC4AD] hover:text-[#F5D061] transition-colors shrink-0 p-1 cursor-pointer"
            >
              {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
};
