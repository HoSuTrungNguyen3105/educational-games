import { IconCalendar } from '../layout/Icon.jsx';
import { useState, useMemo, useRef, useEffect } from "react";
import { ChevronLeft, ChevronRight, Clock, X } from "lucide-react";
import { VI_MONTHS, VI_WEEKDAYS, formatDate, formatTime } from "../../../lib/reminderUtils.js";
import { Select } from "./Select.jsx";

import { Button } from "../buttons/Button.jsx";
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
    <div className="forms-date-time-picker__block admin-relative" ref={panelRef}>
      <Button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="forms-date-time-picker__button admin-flex-row admin-bg-surface"
      >
        <IconCalendar className="forms-date-time-picker__icon-calendar" />
        <span className={display ? "forms-date-time-picker__text" : "forms-date-time-picker__text--2"}>{display || placeholder}</span>
      </Button>

      {open && (
        <div className="forms-date-time-picker__panel admin-flat-shadow admin-bg-surface anim-pop">
          {/* Header tháng */}
          <div className="forms-date-time-picker__layout admin-flex-row">
            <Button type="button" onClick={() => shiftMonth(-1)} className="forms-date-time-picker__button--2">
              <ChevronLeft className="forms-date-time-picker__chevron-left admin-muted-text" />
            </Button>
            <p className="forms-date-time-picker__text--3">
              {VI_MONTHS[view.m]} {view.y}
            </p>
            <Button type="button" onClick={() => shiftMonth(1)} className="forms-date-time-picker__button--2">
              <ChevronRight className="forms-date-time-picker__chevron-right admin-muted-text" />
            </Button>
          </div>

          {/* Lưới ngày */}
          <div className="forms-date-time-picker__grid">
            {VI_WEEKDAYS.map((w) => (
              <div key={w} className="forms-date-time-picker__text--4 admin-muted-text">{w}</div>
            ))}
          </div>
          <div className="forms-date-time-picker__grid--2">
            {days.map((d, i) => (
              <Button
                key={i}
                type="button"
                disabled={!d}
                onClick={() => pickDay(d)}
                className={`forms-date-time-picker__button--3 admin-flex-row ${
                  !d ? "forms-date-time-picker__button--4"
                  : isSelected(d) ? "forms-date-time-picker__button--5 admin-flat-shadow admin-white-text admin-bg-surface admin-accent-surface"
                  : isToday(d) ? "forms-date-time-picker__button--6 admin-bg-surface admin-accent-surface"
                  : "forms-date-time-picker__button--7 admin-muted-text"
                }`}
              >
                {d}
              </Button>
            ))}
          </div>

          {/* Chọn giờ */}
          <div className="forms-date-time-picker__layout--2 admin-flex-row">
            <Clock className="forms-date-time-picker__clock" />
            <div className="forms-date-time-picker__layout--3 admin-flex-row admin-flex-grow">
              <Select
                value={pad(sel.hh)}
                onChange={(v) => setSel((s) => ({ ...s, hh: parseInt(v, 10) }))}
                options={Array.from({ length: 24 }, (_, h) => ({ value: pad(h), label: pad(h) }))}
                className="forms-date-time-picker__select admin-flex-grow admin-bg-surface"
              />
              <span className="forms-date-time-picker__text--5 admin-muted-text">:</span>
              <Select
                value={pad(sel.mm)}
                onChange={(v) => setSel((s) => ({ ...s, mm: parseInt(v, 10) }))}
                options={Array.from({ length: 12 }, (_, i) => i * 5).map((m) => ({ value: pad(m), label: pad(m) }))}
                className="forms-date-time-picker__select admin-flex-grow admin-bg-surface"
              />
            </div>
          </div>

          {/* Phím tắt */}
          <div className="forms-date-time-picker__layout--4 admin-flex-row">
            {[
              { label: "Bây giờ", fn: (n) => n },
              { label: "+1 giờ", fn: (n) => new Date(n.getTime() + 3600000) },
              { label: "Ngày mai 8:00", fn: (n) => { const t = new Date(n); t.setDate(t.getDate() + 1); t.setHours(8, 0, 0, 0); return t; } },
              { label: "Tối nay 20:00", fn: (n) => { const t = new Date(n); t.setHours(20, 0, 0, 0); return t; } },
            ].map((q) => (
              <Button
                key={q.label}
                type="button"
                onClick={() => applyQuick(q.fn)}
                className="forms-date-time-picker__button--8 admin-muted-text admin-bg-surface admin-accent-surface admin-pill"
              >
                {q.label}
              </Button>
            ))}
          </div>

          {/* Actions */}
          <div className="forms-date-time-picker__layout--5 admin-flex-row">
            <Button
              type="button"
              onClick={() => setOpen(false)}
              className="forms-date-time-picker__button--9 admin-flex-grow"
            >
              Hủy
            </Button>
            <Button
              type="button"
              onClick={confirm}
              className="forms-date-time-picker__button--10 admin-flat-shadow admin-flex-grow admin-white-text admin-bg-surface admin-accent-surface"
            >
              Xong
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
