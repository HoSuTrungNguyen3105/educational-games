import { Search, X } from "lucide-react";

/** Ô tìm trò chơi — dùng cho header mobile, header desktop và bản dưới hero. */
export default function GameSearchInput({
  value, onChange, className = "gq-search", iconClass = "w-5 h-5", type = "search", clearClass = "gq-search__x",
  placeholder = "Tìm trò chơi… (ví dụ: toán, mê cung, xếp hình)",
}) {
  return (
    <label className={className}>
      <Search className={iconClass} aria-hidden="true" />
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label="Tìm trò chơi"
      />
      {value && (
        <button type="button" className={clearClass} onClick={() => onChange("")} aria-label="Xoá tìm kiếm">
          <X className="w-4 h-4" />
        </button>
      )}
    </label>
  );
}
