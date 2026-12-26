import { Search, X } from "lucide-react";

export function SearchInput({ value, onChange, placeholder = "Tìm kiếm...", className = "", ...rest }) {
  return (
    <div className={`edu-relative ${className}`}>
      <Search className="edu-absolute edu-left-3 edu-top-1-2 edu-translate-y-1-2 edu-w-4 edu-h-4 edu-text-ink-30 edu-pointer-events-none" />
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="edu-w-full edu-pl-9 edu-pr-8 edu-py-2 edu-rounded-xl edu-border edu-border-ink-10 edu-bg-paper2 edu-text-ink edu-font-body edu-text-sm edu-focus-outline-none edu-focus-ring-2 edu-focus-ring-gold-40"
        {...rest}
      />
      {value && (
        <button
          onClick={() => onChange("")}
          className="edu-absolute edu-right-2-5 edu-top-1-2 edu-translate-y-1-2 edu-text-ink-30 edu-hover-text-ink edu-transition"
          title="Xóa tìm kiếm"
        >
          <X className="edu-w-4 edu-h-4" />
        </button>
      )}
    </div>
  );
}
