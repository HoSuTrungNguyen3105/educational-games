import { IconCalendar } from '../layout/Icon.jsx';
import { useState, useMemo, useRef, useEffect } from "react";
import { ChevronLeft, ChevronRight, Clock, X } from "lucide-react";
import { VI_MONTHS, VI_WEEKDAYS, formatDate, formatTime } from "../../../lib/reminderUtils.js";
import { Select } from "./Select.jsx";

const pad = (n) => String(n).padStart(2, "0");

/**
 * Parse giá trị datetime-local "2026-10-07T09:00" thành {y,m,d,hh,mm} (giờ địa phương).
 */
function parseValue(value) {
  const now = new Date();
  if (!value) {
    return { y: now.getFullYear(), m: now.getMonth(), d: now.getDate(), hh: now.getHours(), mm: now.getMinutes() };
  }
  const [datePart, timePart = "00:00"] = value.split("T");
  const [y, m, d] = datePart.split("-").map(Number);
  const [hh, mm] = timePart.split(":").map(Number);
  return { y, m: m - 1, d, hh: hh || 0, mm: mm || 0 };
}

function toValue({ y, m, d, hh, mm }) {
  return `${y}-${pad(m + 1)}-${pad(d)}T${pad(hh)}:${pad(mm)}`;
}

/**
 * DateTimePicker — bộ chọn ngày giờ đẹp kiểu app nhắc nhở chuẩn.
 * Hiện calendar tháng + chọn giờ/phút + phím tắt nhanh.
 *
 * Props: value (chuỗi "YYYY-MM-DDTHH:mm" giờ địa phương), onChange(value), placeholder
 */
export default function DateTimePicker({ value, onChange, placeholder = "Chọn ngày giờ" }) {
  const [open, setOpen] = useState(false);
  const [view, setView] = useState(() => {
    const p = parseValue(value);
    return { y: p.y, m: p.m };
  });
  const [sel, setSel] = useState(() => parseValue(value));
  const panelRef = useRef(null);

  // Đồng bộ khi value từ ngoài thay đổi (vd khi mở form sửa)
  useEffect(() => {
    if (value) {
      const p = parseValue(value);
      setSel(p);
      setView({ y: p.y, m: p.m });
    }
  }, [value, open]);

  // Đóng khi bấm ra ngoài
  useEffect(() => {
    if (!open) return;
    const handler = (e) => {
      if (panelRef.current && !panelRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open ]);

  const days = useMemo(() => {
    const { y, m } = view;
    const first = new Date(y, m, 1);
    // Thứ 2 = 0 ... Chủ nhật = 6
    const lead = (first.getDay() + 6) % 7;
    const count = new Date(y, m + 1, 0).getDate();
    const cells = [];
    for (let i = 0; i < lead; i++) cells.push(null);
    for (let d = 1; d <= count; d++) cells.push(d);
    return cells;
  }, [view]);

  const today = new Date();
  const isToday = (d) => d && view.y === today.getFullYear() && view.m === today.getMonth() && d === today.getDate();
  const isSelected = (d) => d && sel.y === view.y && sel.m === view.m && sel.d === d;

  const pickDay = (d) => {
    if (!d) return;
    setSel((s) => ({ ...s, y: view.y, m: view.m, d }));
  };

  const shiftMonth = (dir) => {
    setView((v) => {
      const nd = new Date(v.y, v.m + dir, 1);
      return { y: nd.getFullYear(), m: nd.getMonth() };
    });
  };

  const applyQuick = (fn) => {
    const n = new Date();
    const t = fn(n);
    const p = { y: t.getFullYear(), m: t.getMonth(), d: t.getDate(), hh: t.getHours(), mm: t.getMinutes() };
    setSel(p);
    setView({ y: p.y, m: p.m });
  };

  const confirm = () => {
    onChange(toValue(sel));
    setOpen(false);
  };

  const display = value ? `${formatDate(value + ":00")} · ${formatTime(value + ":00")}` : "";

  return (
    <div className="edu-relative" ref={panelRef}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="edu-w-full edu-flex edu-items-center edu-gap-2 edu-px-3 edu-py-2 edu-border edu-border-ink-10 edu-rounded-xl edu-text-sm edu-bg-white edu-hover-border-gold-60 edu-transition edu-text-left"
      >
        <IconCalendar className="edu-w-4 edu-h-4 edu-text-gold edu-flex-shrink-0" />
        <span className={display ? "edu-text-ink edu-font-medium" : "edu-text-gray-400"}>{display || placeholder}</span>
      </button>

      {open && (
        <div className="edu-absolute edu-z-50 edu-mt-2-2c9310 edu-w-300px edu-max-w-calc-100vw-3rem edu-bg-white edu-rounded-2xl edu-shadow-2xl edu-border edu-border-ink-10 edu-p-4 anim-pop">
          {/* Header tháng */}
          <div className="edu-flex edu-items-center edu-justify-between edu-mb-3">
            <button type="button" onClick={() => shiftMonth(-1)} className="edu-p-1-5 edu-rounded-lg edu-hover-bg-ink-5 edu-transition">
              <ChevronLeft className="edu-w-4 edu-h-4 edu-text-ink-60" />
            </button>
            <p className="edu-font-display edu-font-bold edu-text-ink edu-text-sm">
              {VI_MONTHS[view.m]} {view.y}
            </p>
            <button type="button" onClick={() => shiftMonth(1)} className="edu-p-1-5 edu-rounded-lg edu-hover-bg-ink-5 edu-transition">
              <ChevronRight className="edu-w-4 edu-h-4 edu-text-ink-60" />
            </button>
          </div>

          {/* Lưới ngày */}
          <div className="edu-grid edu-grid-cols-7 edu-gap-1 edu-mb-1">
            {VI_WEEKDAYS.map((w) => (
              <div key={w} className="edu-text-center edu-text-10px edu-font-bold edu-text-ink-40 edu-py-1">{w}</div>
            ))}
          </div>
          <div className="edu-grid edu-grid-cols-7 edu-gap-1">
            {days.map((d, i) => (
              <button
                key={i}
                type="button"
                disabled={!d}
                onClick={() => pickDay(d)}
                className={`edu-aspect-square edu-rounded-xl edu-text-xs edu-font-semibold edu-transition edu-flex edu-items-center edu-justify-center ${
                  !d ? "edu-invisible"
                  : isSelected(d) ? "edu-bg-gold edu-text-white edu-shadow-md edu-shadow-gold-30"
                  : isToday(d) ? "edu-bg-gold-15 edu-text-gold edu-border edu-border-gold-40"
                  : "edu-text-ink-70 edu-hover-bg-ink-5"
                }`}
              >
                {d}
              </button>
            ))}
          </div>

          {/* Chọn giờ */}
          <div className="edu-flex edu-items-center edu-gap-2 edu-mt-4 edu-pt-3 edu-border-t edu-border-ink-10">
            <Clock className="edu-w-4 edu-h-4 edu-text-gold edu-flex-shrink-0" />
            <div className="edu-flex edu-items-center edu-gap-1 edu-flex-1">
              <Select
                value={pad(sel.hh)}
                onChange={(v) => setSel((s) => ({ ...s, hh: parseInt(v, 10) }))}
                options={Array.from({ length: 24 }, (_, h) => ({ value: pad(h), label: pad(h) }))}
                className="edu-flex-1 edu-px-2 edu-py-1-5 edu-border edu-border-ink-10 edu-rounded-lg edu-text-sm edu-font-bold edu-text-ink edu-bg-white edu-focus-border-gold edu-outline-none edu-text-center"
              />
              <span className="edu-font-bold edu-text-ink-40">:</span>
              <Select
                value={pad(sel.mm)}
                onChange={(v) => setSel((s) => ({ ...s, mm: parseInt(v, 10) }))}
                options={Array.from({ length: 12 }, (_, i) => i * 5).map((m) => ({ value: pad(m), label: pad(m) }))}
                className="edu-flex-1 edu-px-2 edu-py-1-5 edu-border edu-border-ink-10 edu-rounded-lg edu-text-sm edu-font-bold edu-text-ink edu-bg-white edu-focus-border-gold edu-outline-none edu-text-center"
              />
            </div>
          </div>

          {/* Phím tắt */}
          <div className="edu-flex edu-flex-wrap edu-gap-1-5 edu-mt-3">
            {[
              { label: "Bây giờ", fn: (n) => n },
              { label: "+1 giờ", fn: (n) => new Date(n.getTime() + 3600000) },
              { label: "Ngày mai 8:00", fn: (n) => { const t = new Date(n); t.setDate(t.getDate() + 1); t.setHours(8, 0, 0, 0); return t; } },
              { label: "Tối nay 20:00", fn: (n) => { const t = new Date(n); t.setHours(20, 0, 0, 0); return t; } },
            ].map((q) => (
              <button
                key={q.label}
                type="button"
                onClick={() => applyQuick(q.fn)}
                className="edu-px-2-5 edu-py-1 edu-rounded-full edu-text-11px edu-font-semibold edu-bg-ink-5 edu-text-ink-60 edu-hover-bg-gold-15 edu-hover-text-gold edu-transition"
              >
                {q.label}
              </button>
            ))}
          </div>

          {/* Actions */}
          <div className="edu-flex edu-gap-2 edu-mt-4">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="edu-flex-1 edu-py-2 edu-rounded-xl edu-text-sm edu-font-semibold edu-text-gray-500 edu-hover-bg-ink-5 edu-transition"
            >
              Hủy
            </button>
            <button
              type="button"
              onClick={confirm}
              className="edu-flex-1 edu-py-2 edu-rounded-xl edu-text-sm edu-font-bold edu-bg-gold edu-text-white edu-hover-bg-gold-90 edu-transition edu-shadow-md edu-shadow-gold-20"
            >
              Xong
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
