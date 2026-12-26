import { to12h, to24h } from "./timeFormat.js";

export default function Time12Field({ value, disabled, onChange, label }) {
  const { hour, minute, period } = to12h(value);
  const isChieu = period === "chieu";
  const selectCls =
    "edu-px-2 edu-py-2 edu-rounded-xl edu-border edu-border-slate-200 edu-text-sm edu-font-semibold edu-bg-white edu-disabled-opacity-50";
  return (
    <span className="edu-inline-flex edu-items-center edu-gap-1-5">
      <select
        aria-label={`${label} — giờ`}
        value={hour}
        disabled={disabled}
        onChange={(e) => onChange(to24h({ hour: e.target.value, minute, period }))}
        className={selectCls}
      >
        {Array.from({ length: 12 }, (_, i) => i + 1).map((h) => (
          <option key={h} value={h}>{String(h).padStart(2, "0")}</option>
        ))}
      </select>
      <span className="edu-font-bold edu-text-64748b">:</span>
      <select
        aria-label={`${label} — phút`}
        value={minute}
        disabled={disabled}
        onChange={(e) => onChange(to24h({ hour, minute: e.target.value, period }))}
        className={selectCls}
      >
        {Array.from({ length: 60 }, (_, i) => i).map((mi) => (
          <option key={mi} value={mi}>{String(mi).padStart(2, "0")}</option>
        ))}
      </select>
      {/* Switch gạt Sáng ⇄ Chiều */}
      <button
        type="button"
        role="switch"
        aria-checked={isChieu}
        aria-label={`${label} — buổi ${isChieu ? "chiều" : "sáng"}, gạt để đổi`}
        disabled={disabled}
        onClick={() => onChange(to24h({ hour, minute, period: isChieu ? "sang" : "chieu" }))}
        className={`edu-relative edu-w-84px edu-h-9 edu-rounded-full edu-transition-colors edu-shrink-0 edu-disabled-opacity-50 ${
          isChieu ? "edu-bg-6366f1" : "edu-bg-amber-200"
        }`}
      >
        <span className={`edu-absolute edu-inset-y-0 edu-left-2-5 edu-flex edu-items-center edu-text-11px edu-font-bold ${isChieu ? "edu-text-white-70" : "edu-text-amber-800"}`}>
          Sáng
        </span>
        <span className={`edu-absolute edu-inset-y-0 edu-right-2 edu-flex edu-items-center edu-text-11px edu-font-bold ${isChieu ? "edu-text-white" : "edu-text-amber-800-50"}`}>
          Chiều
        </span>
        <span
          className={`edu-absolute edu-top-1-6ddb0f edu-w-7 edu-h-7 edu-rounded-full edu-bg-white edu-shadow edu-transition-all ${
            isChieu ? "edu-left-52px" : "edu-left-1"
          }`}
        />
      </button>
    </span>
  );
}
