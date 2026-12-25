import { to12h, to24h } from "./timeFormat.js";

export default function Time12Field({ value, disabled, onChange, label }) {
  const { hour, minute, period } = to12h(value);
  const isChieu = period === "chieu";
  const selectCls =
    "px-2 py-2 rounded-xl border border-slate-200 text-sm font-semibold bg-white disabled:opacity-50";
  return (
    <span className="inline-flex items-center gap-1.5">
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
      <span className="font-bold text-[#64748B]">:</span>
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
        className={`relative w-[84px] h-9 rounded-full transition-colors shrink-0 disabled:opacity-50 ${
          isChieu ? "bg-[#6366F1]" : "bg-amber-200"
        }`}
      >
        <span className={`absolute inset-y-0 left-2.5 flex items-center text-[11px] font-bold ${isChieu ? "text-white/70" : "text-amber-800"}`}>
          Sáng
        </span>
        <span className={`absolute inset-y-0 right-2 flex items-center text-[11px] font-bold ${isChieu ? "text-white" : "text-amber-800/50"}`}>
          Chiều
        </span>
        <span
          className={`absolute top-1 w-7 h-7 rounded-full bg-white shadow transition-all ${
            isChieu ? "left-[52px]" : "left-1"
          }`}
        />
      </button>
    </span>
  );
}
