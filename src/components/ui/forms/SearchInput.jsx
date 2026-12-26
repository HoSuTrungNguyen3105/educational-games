import { Search, X } from "lucide-react";

export function SearchInput({ value, onChange, placeholder = "Tìm kiếm...", className = "", ...rest }) {
  return (
    <div className={`forms-search-input__block admin-relative ${className}`}>
      <Search className="forms-search-input__search admin-muted-text" />
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="forms-search-input__field admin-panel-surface admin-bg-surface"
        {...rest}
      />
      {value && (
        <button
          onClick={() => onChange("")}
          className="forms-search-input__button admin-muted-text"
          title="Xóa tìm kiếm"
        >
          <X className="forms-search-input__x" />
        </button>
      )}
    </div>
  );
}
