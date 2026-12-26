import { to12h, to24h } from "./timeFormat.js";

export default function Time12Field({ value, disabled, onChange, label }) {
  const { hour, minute, period } = to12h(value);
  const isChieu = period === "chieu";
  const selectCls =
    "time12-field__select admin-bg-surface";
  return (
    <span className="time12-field__text">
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
      <span className="time12-field__text--2">:</span>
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
        className={`time12-field__button admin-relative admin-pill ${
          isChieu ? "time12-field__button--2 admin-bg-surface" : "time12-field__button--3 admin-bg-surface admin-accent-surface"
        }`}
      >
        <span className={`time12-field__period-label ${isChieu ? "is-chieu" : "is-sang"}`}>
          {isChieu ? "Chiều" : "Sáng"}
        </span>
        <span
          className={`time12-field__badge admin-flat-shadow admin-bg-surface admin-pill ${
            isChieu ? "time12-field__text--9" : "time12-field__text--10"
          }`}
        />
      </button>
    </span>
  );
}
