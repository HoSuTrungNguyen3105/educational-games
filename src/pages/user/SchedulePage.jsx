/* eslint-disable react-hooks/set-state-in-effect */
import { useState, useEffect, useCallback, useMemo } from "react";
import { ArrowLeft, CalendarDays, ChevronLeft, ChevronRight, Plus, Pencil, Trash2, Clock, StickyNote, BookOpen, Users } from "lucide-react";
import { classService } from "../../services/api.js";
import { scheduleApi } from "../../services/scheduleApi.js";
import { Loader, ErrorState, PrimaryButton, Modal, ConfirmModal } from "../../components/ui";
import { useConfirm } from "../../hooks/useConfirm.js";
import { useSubjectOptions } from "../../lib/hooks.js";
import { navigate } from "../../lib/router.js";
import { StudentPageLayout } from "../../components/student/StudentPageHeader.jsx";

// Trang Lịch học: thời khóa biểu lặp lại hằng tuần, hiển thị như lịch.
// - Chế độ Tuần: cột theo thứ, hàng theo giờ. Điện thoại xem từng ngày.
// - Chế độ Tháng: các buổi trong tuần được lặp lại trên từng ngày của tháng.
// - Học sinh chỉ xem; giáo viên thêm/sửa/xóa (nút chỉ hiện khi canEdit).

const WEEKDAYS = [
  { d: 1, label: "Thứ 2", short: "T2" },
  { d: 2, label: "Thứ 3", short: "T3" },
  { d: 3, label: "Thứ 4", short: "T4" },
  { d: 4, label: "Thứ 5", short: "T5" },
  { d: 5, label: "Thứ 6", short: "T6" },
  { d: 6, label: "Thứ 7", short: "T7" },
  { d: 7, label: "Chủ nhật", short: "CN" },
];

const HOUR_HEIGHT = 68; // px cho 1 giờ
const GRID_COLS = "grid grid-cols-[3.5rem_minmax(0,1fr)] md:grid-cols-[3.75rem_repeat(7,minmax(0,1fr))]";

const PALETTE = [
  { card: "bg-sky-100 border-sky-500 text-sky-950", dot: "bg-sky-500" },
  { card: "bg-emerald-100 border-emerald-500 text-emerald-950", dot: "bg-emerald-500" },
  { card: "bg-amber-100 border-amber-500 text-amber-950", dot: "bg-amber-500" },
  { card: "bg-violet-100 border-violet-500 text-violet-950", dot: "bg-violet-500" },
  { card: "bg-pink-100 border-pink-500 text-pink-950", dot: "bg-pink-500" },
  { card: "bg-orange-100 border-orange-500 text-orange-950", dot: "bg-orange-500" },
  { card: "bg-teal-100 border-teal-500 text-teal-950", dot: "bg-teal-500" },
];

const colorIndex = (key) => {
  let hash = 0;
  for (const ch of key) hash = (hash * 31 + ch.codePointAt(0)) % 9973;
  return hash % PALETTE.length;
};

// Cùng môn (hoặc cùng tên buổi nếu chưa chọn môn) thì cùng màu.
const colorOf = (entry) => PALETTE[colorIndex(entry.subject || entry.title || "")].card;

const isoDay = (date) => ((date.getDay() + 6) % 7) + 1; // 1=Thứ 2 … 7=Chủ nhật
const addDays = (date, n) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + n);
const toMinutes = (time) => {
  const [h, m] = String(time || "0:0").split(":").map(Number);
  return h * 60 + (m || 0);
};
const toTime = (min) => `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;

// Xếp các buổi trùng giờ nằm cạnh nhau thay vì đè lên nhau.
function layoutDay(list) {
  const items = list
    .map((entry) => {
      const start = toMinutes(entry.startTime);
      return { entry, start, end: Math.max(toMinutes(entry.endTime), start + 30) };
    })
    .sort((a, b) => a.start - b.start || a.end - b.end);
  const result = [];
  let cluster = [];
  let columns = [];
  let clusterEnd = 0;
  const flush = () => {
    for (const it of cluster) result.push({ ...it, cols: columns.length });
    cluster = [];
    columns = [];
  };
  for (const it of items) {
    if (cluster.length && it.start >= clusterEnd) flush();
    let col = columns.findIndex((end) => end <= it.start);
    if (col === -1) col = columns.length;
    columns[col] = it.end;
    cluster.push({ ...it, col });
    clusterEnd = cluster.length === 1 ? it.end : Math.max(clusterEnd, it.end);
  }
  flush();
  return result;
}

const todayIso = isoDay(new Date());

const inputCls = "w-full px-3.5 py-2.5 rounded-xl border border-[#E7D9BE] bg-white text-sm outline-none focus:border-[#1B998B] transition-colors";
const labelCls = "block text-xs font-bold text-[#8A7C63] uppercase tracking-wide mb-1.5";

const EMPTY_FORM = {
  title: "", subject: "", weekday: todayIso, startTime: "07:00", endTime: "08:00",
  note: "", target: "personal",
};

function EntryFormModal({ initial, classes, isStaff, busy, error, onClose, onSave }) {
  const [form, setForm] = useState(initial);
  const subjectOptions = useSubjectOptions();
  // Tên môn lấy từ API /subjects (không gõ tay nữa). Giá trị cũ gõ tay
  // (nếu có) vẫn được giữ làm một lựa chọn để sửa buổi cũ không mất môn.
  const subjectNames = useMemo(() => {
    const names = subjectOptions.map((s) => s.name).filter(Boolean);
    return form.subject && !names.includes(form.subject) ? [form.subject, ...names] : names;
  }, [subjectOptions, form.subject]);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  function submit(e) {
    e.preventDefault();
    onSave({
      title: form.title.trim(),
      subject: form.subject.trim() || null,
      weekday: Number(form.weekday),
      startTime: form.startTime,
      endTime: form.endTime,
      note: form.note.trim() || null,
      classId: isStaff && form.target !== "personal" ? form.target : null,
    });
  }

  return (
    <Modal onClose={onClose}>
      <form onSubmit={submit}>
        <h3 className="font-display text-lg text-ink mb-4">{initial.id ? "Sửa buổi học" : "Thêm buổi học"}</h3>
        <div className="space-y-3">
          <div>
            <label className={labelCls}>Tiêu đề *</label>
            <input value={form.title} onChange={set("title")} placeholder="VD: Học thêm Toán, Ôn tập tiếng Anh..." className={inputCls} required />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Môn học</label>
              <select value={form.subject} onChange={set("subject")} className={inputCls}>
                <option value="">— Không chọn môn —</option>
                {subjectNames.map((name) => <option key={name} value={name}>{name}</option>)}
              </select>
            </div>
            <div>
              <label className={labelCls}>Thứ *</label>
              <select value={form.weekday} onChange={set("weekday")} className={inputCls}>
                {WEEKDAYS.map((w) => <option key={w.d} value={w.d}>{w.label}</option>)}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Bắt đầu *</label>
              <input type="time" value={form.startTime} onChange={set("startTime")} className={inputCls} required />
            </div>
            <div>
              <label className={labelCls}>Kết thúc *</label>
              <input type="time" value={form.endTime} onChange={set("endTime")} className={inputCls} required />
            </div>
          </div>
          {isStaff && classes.length > 0 && !initial.id && (
            <div>
              <label className={labelCls}>Phạm vi</label>
              <select value={form.target} onChange={set("target")} className={inputCls}>
                <option value="personal">Chỉ mình tôi</option>
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>Cả lớp {c.name}</option>
                ))}
              </select>
              <p className="text-[11px] text-[#8A7C63] mt-1">Đặt cho cả lớp thì mọi học sinh trong lớp đều thấy buổi học này.</p>
            </div>
          )}
          <div>
            <label className={labelCls}>Ghi chú</label>
            <textarea value={form.note} onChange={set("note")} placeholder="Phòng học, link học online, cần mang theo..." className={`${inputCls} min-h-[64px]`} />
          </div>
          {error && <p className="px-3 py-2 rounded-xl bg-red-50 border border-red-200 text-red-600 text-xs font-semibold">{error}</p>}
          <div className="flex gap-2 pt-1">
            <button type="button" onClick={onClose} className="flex-1 px-4 py-2.5 bg-white border border-[#E7D9BE] text-sm font-bold rounded-full hover:bg-[#FAF3E3] transition-colors">
              Hủy
            </button>
            <button type="submit" disabled={busy} className="flex-1 px-4 py-2.5 bg-[#1B998B] text-white text-sm font-bold rounded-full hover:bg-[#178a7d] transition-colors disabled:opacity-60">
              {busy ? "Đang lưu..." : "Lưu buổi học"}
            </button>
          </div>
        </div>
      </form>
    </Modal>
  );
}

// Chiều cao còn lại từ đỉnh phần tử tới đáy màn hình.
function useFitHeight() {
  const [node, setNode] = useState(null);
  const [height, setHeight] = useState(520);
  useEffect(() => {
    if (!node) return undefined;
    const fit = () => setHeight(window.innerHeight - node.getBoundingClientRect().top - window.scrollY - 16);
    const observer = new ResizeObserver(fit);
    observer.observe(document.body);
    observer.observe(node.parentElement);
    window.addEventListener("resize", fit);
    fit();
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", fit);
    };
  }, [node]);
  return [setNode, height];
}

function WeekView({ byDay, weekStart, today, selectedDay, onSelectDay, onOpen, onAddAt }) {
  const all = [...byDay.values()].flat();
  const firstHour = Math.min(7, ...all.map((e) => Math.floor(toMinutes(e.startTime) / 60)));
  const lastHour = Math.min(24, Math.max(18, ...all.map((e) => Math.ceil(Math.max(toMinutes(e.endTime), toMinutes(e.startTime) + 30) / 60))));
  const hours = Array.from({ length: lastHour - firstHour }, (_, i) => firstHour + i);
  const [fitRef, fitHeight] = useFitHeight();
  const HOUR_HEIGHT = Math.max(32, (fitHeight - 88) / hours.length);
  const height = hours.length * HOUR_HEIGHT;
  const todayKey = today.toDateString();
  const nowMin = today.getHours() * 60 + today.getMinutes();
  const gridLines = [
    `repeating-linear-gradient(to bottom, transparent 0, transparent ${HOUR_HEIGHT / 2}px, rgba(229,219,198,0.55) ${HOUR_HEIGHT / 2}px, rgba(229,219,198,0.55) ${HOUR_HEIGHT / 2 + 1}px, transparent ${HOUR_HEIGHT / 2 + 1}px, transparent ${HOUR_HEIGHT}px)`,
    `repeating-linear-gradient(to bottom, #E5DBC6 0, #E5DBC6 1px, transparent 1px, transparent ${HOUR_HEIGHT}px)`,
  ].join(", ");

  const handleSlot = (e, weekday) => {
    if (!onAddAt || e.target !== e.currentTarget) return;
    const y = e.clientY - e.currentTarget.getBoundingClientRect().top;
    const min = firstHour * 60 + Math.floor((y / HOUR_HEIGHT) * 2) * 30;
    onAddAt(weekday, Math.min(min, 23 * 60));
  };

  return (
    <>
      {/* Chọn ngày trên điện thoại */}
      <div className="mb-3 grid grid-cols-7 gap-1.5 md:hidden">
        {WEEKDAYS.map((w, i) => {
          const date = addDays(weekStart, i);
          const active = selectedDay === w.d;
          const isToday = date.toDateString() === todayKey;
          const count = byDay.get(w.d).length;
          return (
            <button
              key={w.d}
              type="button"
              onClick={() => onSelectDay(w.d)}
              aria-pressed={active}
              aria-label={`${w.label}, ${count} buổi học`}
              className={`flex min-w-0 flex-col items-center gap-0.5 rounded-2xl border px-0.5 py-2.5 text-center transition ${
                active
                  ? "border-[#1B998B] bg-[#1B998B] text-white shadow-md shadow-[#1B998B]/20"
                  : "border-[#E7D9BE] bg-white text-ink hover:border-[#1B998B]/50"
              }`}
            >
              <span className={`text-[10px] font-extrabold uppercase ${active ? "text-white/80" : "text-[#8A7C63]"}`}>{w.short}</span>
              <span className={`font-display text-base font-bold leading-none ${isToday && !active ? "text-[#0f766e]" : ""}`}>{date.getDate()}</span>
              <span className={`mt-0.5 h-1.5 w-1.5 rounded-full ${count ? (active ? "bg-white" : "bg-[#1B998B]") : "bg-transparent"}`} />
            </button>
          );
        })}
      </div>

      <div ref={fitRef} style={{ maxHeight: Math.max(360, fitHeight) }} className="overflow-y-auto rounded-3xl border border-[#E7D9BE] bg-white shadow-[0_10px_30px_rgba(138,124,99,0.08)]">
        <div className={`${GRID_COLS} sticky top-0 z-20 border-b border-[#E7D9BE] bg-[#FBF6EA] shadow-[0_2px_10px_rgba(138,124,99,0.06)]`}>
          <span className="flex items-end justify-end pb-2 pr-2 text-[10px] font-bold uppercase tracking-wide text-[#8A7C63]/70">Giờ</span>
          {WEEKDAYS.map((w, i) => {
            const date = addDays(weekStart, i);
            const isToday = date.toDateString() === todayKey;
            const isWeekend = w.d >= 6;
            return (
              <div
                key={w.d}
                className={`border-l border-[#E7D9BE] px-1 py-1 text-center ${isWeekend ? "bg-[#F7F0E1]" : ""} ${selectedDay === w.d ? "block" : "hidden md:block"}`}
              >
                <p className={`text-[11px] font-extrabold uppercase tracking-wide ${isToday ? "text-[#0f766e]" : isWeekend ? "text-[#B45309]" : "text-[#8A7C63]"}`}>
                  {w.label}
                </p>
                <p className={`mx-auto mt-0.5 grid h-7 w-7 place-items-center rounded-full font-display text-sm font-bold ${isToday ? "bg-[#1B998B] text-white shadow-md ring-4 ring-[#1B998B]/15" : "text-ink"}`}>
                  {date.getDate()}
                </p>
              </div>
            );
          })}
        </div>

        <div className={`${GRID_COLS} pb-3 pt-2`}>
          <div className="relative" style={{ height }}>
            {hours.map((h, i) => (
              <span key={h} className="absolute right-2.5 -translate-y-1/2 text-[11px] font-semibold tracking-tight text-[#8A7C63]" style={{ top: i * HOUR_HEIGHT }}>
                {toTime(h * 60)}
              </span>
            ))}
          </div>
          {WEEKDAYS.map((w, i) => {
            const isToday = addDays(weekStart, i).toDateString() === todayKey;
            const isWeekend = w.d >= 6;
            return (
              <div
                key={w.d}
                onClick={(e) => handleSlot(e, w.d)}
                className={`relative border-l border-[#E7D9BE] transition-colors ${isToday ? "bg-[#1B998B]/[0.055]" : isWeekend ? "bg-[#FBF7EE]" : ""} ${onAddAt ? "cursor-pointer" : ""} ${selectedDay === w.d ? "block" : "hidden md:block"}`}
                style={{ height, backgroundImage: gridLines }}
              >
                {layoutDay(byDay.get(w.d)).map(({ entry, start, end, col, cols }) => {
                  const duration = end - start;
                  const meta = [
                    entry.subject,
                    entry.scope === "class" ? `Lớp ${entry.className || ""}` : null,
                  ].filter(Boolean).join(" · ");
                  return (
                    <button
                      key={entry.id}
                      type="button"
                      onClick={() => onOpen(entry)}
                      title={`${entry.title} (${entry.startTime}–${entry.endTime})`}
                      className={`absolute z-10 flex flex-col items-start overflow-hidden rounded-xl border-l-4 px-2 py-0.5 text-left shadow-sm ring-1 ring-inset ring-black/[0.03] transition hover:z-20 hover:shadow-md hover:brightness-[0.98] ${colorOf(entry)}`}
                      style={{
                        top: ((start - firstHour * 60) / 60) * HOUR_HEIGHT + 1,
                        height: Math.max(24, ((end - start) / 60) * HOUR_HEIGHT - 2),
                        left: `calc(${(col / cols) * 100}% + 2px)`,
                        width: `calc(${100 / cols}% - 4px)`,
                      }}
                    >
                      <span className="w-full truncate text-[12px] font-extrabold leading-tight">{entry.title}</span>
                      {(duration / 60) * HOUR_HEIGHT >= 34 && (
                        <span className="mt-0.5 w-full truncate text-[10px] font-semibold leading-tight opacity-75">
                          {entry.startTime}–{entry.endTime}
                        </span>
                      )}
                      {(duration / 60) * HOUR_HEIGHT >= 50 && meta && (
                        <span className="mt-0.5 w-full truncate text-[10px] font-semibold leading-tight opacity-75">{meta}</span>
                      )}
                    </button>
                  );
                })}
                {isToday && nowMin >= firstHour * 60 && nowMin <= lastHour * 60 && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 z-10 h-[2px] bg-rose-500"
                    style={{ top: ((nowMin - firstHour * 60) / 60) * HOUR_HEIGHT }}
                  >
                    <span className="absolute -left-1 -top-[3px] h-2 w-2 rounded-full bg-rose-500 shadow-sm" />
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </>
  );
}

function MonthView({ byDay, anchor, today, selected, onSelect, onOpen }) {
  const first = new Date(anchor.getFullYear(), anchor.getMonth(), 1);
  const offset = isoDay(first) - 1;
  const daysInMonth = new Date(anchor.getFullYear(), anchor.getMonth() + 1, 0).getDate();
  const cells = Array.from({ length: Math.ceil((offset + daysInMonth) / 7) * 7 }, (_, i) => addDays(first, i - offset));
  const selectedEntries = byDay.get(isoDay(selected));
  const [fitRef, fitHeight] = useFitHeight();
  const wide = window.innerWidth >= 1024;
  const cellHeight = Math.max(52, (fitHeight * (wide ? 1 : 0.65) - 40) / (cells.length / 7));
  const maxShow = Math.max(0, Math.min(3, Math.floor((cellHeight - 60) / 21)));

  return (
    <div ref={fitRef} className="grid items-start gap-3 lg:grid-cols-[minmax(0,1fr)_18rem]">
      <div className="overflow-hidden rounded-3xl border border-[#E7D9BE] bg-white shadow-[0_10px_30px_rgba(138,124,99,0.08)]">
        <div className="grid grid-cols-7 border-b border-[#E7D9BE] bg-[#FBF6EA]">
          {WEEKDAYS.map((w) => (
            <p key={w.d} className={`py-2.5 text-center text-[11px] font-extrabold uppercase tracking-wide ${w.d >= 6 ? "text-[#B45309]" : "text-[#8A7C63]"}`}>
              <span className="hidden sm:inline">{w.label}</span>
              <span className="sm:hidden">{w.short}</span>
            </p>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-px bg-[#EFE6D2]">
          {cells.map((date) => {
            const list = byDay.get(isoDay(date));
            const inMonth = date.getMonth() === anchor.getMonth();
            const isToday = date.toDateString() === today.toDateString();
            const isSelected = date.toDateString() === selected.toDateString();
            const isWeekend = isoDay(date) >= 6;
            return (
              <button
                key={date.toISOString()}
                style={{ minHeight: cellHeight }}
                type="button"
                onClick={() => onSelect(date)}
                aria-pressed={isSelected}
                aria-label={`Ngày ${date.getDate()}/${date.getMonth() + 1}, ${list.length} buổi học`}
                className={`group relative flex min-w-0 flex-col items-stretch justify-start gap-1 p-1.5 text-left transition-colors ${
                  !inMonth
                    ? "bg-[#FBF8F0] opacity-60"
                    : isSelected
                      ? "bg-[#F0FBF9]"
                      : "bg-white hover:bg-[#FBF8F0]"
                } ${isSelected ? "z-10 ring-2 ring-inset ring-[#1B998B]" : ""}`}
              >
                <span
                  className={`grid h-7 w-7 shrink-0 place-items-center self-center rounded-full text-sm font-bold transition md:self-start ${
                    isToday
                      ? "bg-[#1B998B] text-white shadow-sm ring-4 ring-[#1B998B]/15"
                      : isSelected
                        ? "bg-[#1B998B]/10 text-[#0f766e]"
                        : isWeekend
                          ? "text-[#B45309]"
                          : "text-ink"
                  }`}
                >
                  {date.getDate()}
                </span>
                <span className="flex min-h-0 flex-1 flex-col gap-1">
                  {list.slice(0, maxShow).map((entry) => (
                    <span key={entry.id} className={`hidden truncate rounded-lg border-l-[3px] px-1.5 py-0.5 text-[11px] font-semibold leading-tight md:block ${colorOf(entry)}`}>
                      <span className="font-bold">{entry.startTime}</span> {entry.title}
                    </span>
                  ))}
                  {list.length > maxShow && <span className="hidden text-[11px] font-bold text-[#8A7C63] md:block">+{list.length - maxShow} buổi</span>}
                  {list.length > 0 && (
                    <span className="self-center rounded-full bg-[#1B998B]/10 px-1.5 py-0.5 text-[10px] font-bold text-[#0f766e] md:hidden">
                      {list.length} buổi
                    </span>
                  )}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <section className="min-w-0 overflow-y-auto" style={{ maxHeight: wide ? fitHeight : undefined }}>
        <div className="mb-2.5 flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 font-display text-lg text-ink">
            <span className="grid h-8 w-8 place-items-center rounded-xl bg-[#1B998B]/10 text-[#0f766e]">
              <CalendarDays className="h-4 w-4" />
            </span>
            <span>{WEEKDAYS[isoDay(selected) - 1].label}, {selected.getDate()}/{selected.getMonth() + 1}</span>
          </h2>
          <span className="rounded-full border border-[#E7D9BE] bg-white px-2.5 py-1 text-xs font-bold text-[#8A7C63]">
            {selectedEntries.length} buổi
          </span>
        </div>
        {selectedEntries.length === 0 ? (
          <p className="flex items-center justify-center gap-2 rounded-2xl border border-dashed border-[#E7D9BE] bg-white/60 px-4 py-6 text-center text-sm text-[#8A7C63]">
            <CalendarDays className="h-4 w-4" /> Không có buổi học.
          </p>
        ) : (
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-1">
            {selectedEntries.map((entry) => (
              <button
                key={entry.id}
                type="button"
                onClick={() => onOpen(entry)}
                className={`min-w-0 rounded-2xl border-l-4 p-3.5 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md ${colorOf(entry)}`}
              >
                <span className="inline-flex items-center gap-1 text-[11px] font-bold opacity-80">
                  <Clock className="h-3 w-3" /> {entry.startTime}–{entry.endTime}
                </span>
                <span className="mt-1 block truncate text-sm font-bold">{entry.title}</span>
                {entry.subject && <span className="mt-0.5 block truncate text-xs font-semibold opacity-75">{entry.subject}</span>}
                {entry.scope === "class" && <span className="mt-0.5 block truncate text-xs font-semibold opacity-75">Lớp {entry.className || ""}</span>}
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function DetailModal({ entry, canManage, onClose, onEdit, onDelete }) {
  const rows = [
    { Icon: Clock, text: `${WEEKDAYS[entry.weekday - 1]?.label || ""}, ${entry.startTime}–${entry.endTime} (hằng tuần)` },
    entry.subject && { Icon: BookOpen, text: entry.subject },
    entry.scope === "class" && { Icon: Users, text: `Lớp ${entry.className || ""}` },
    entry.note && { Icon: StickyNote, text: entry.note },
  ].filter(Boolean);
  return (
    <Modal onClose={onClose}>
      <h3 className="mb-3 break-words font-display text-lg text-ink">{entry.title}</h3>
      <ul className="space-y-2">
        {rows.map(({ Icon, text }) => (
          <li key={text} className="flex items-start gap-2 text-sm text-ink">
            <Icon className="mt-0.5 h-4 w-4 shrink-0 text-[#1B998B]" />
            <span className="min-w-0 whitespace-pre-wrap break-words">{text}</span>
          </li>
        ))}
      </ul>
      <div className="mt-5 flex gap-2">
        <button type="button" onClick={onClose} className="flex-1 rounded-full border border-[#E7D9BE] bg-white px-4 py-2.5 text-sm font-bold">Đóng</button>
        {canManage && (
          <>
            <button type="button" onClick={onEdit} className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-[#1B998B] px-4 py-2.5 text-sm font-bold text-white">
              <Pencil className="h-4 w-4" /> Sửa
            </button>
            <button type="button" onClick={onDelete} className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full border border-red-200 bg-white px-4 py-2.5 text-sm font-bold text-red-600">
              <Trash2 className="h-4 w-4" /> Xóa
            </button>
          </>
        )}
      </div>
    </Modal>
  );
}

export default function SchedulePage({ userAuth, showToast }) {
  const me = userAuth?.user || null;
  const isStaff = me?.role === "teacher" || me?.role === "admin";
  const [entries, setEntries] = useState([]);
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [formState, setFormState] = useState(null); // { ...EMPTY_FORM, id? }
  const [formBusy, setFormBusy] = useState(false);
  const [formError, setFormError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const { askConfirm, confirmProps } = useConfirm();
  const [view, setView] = useState("week");
  const [selected, setSelected] = useState(() => new Date());
  const [detail, setDetail] = useState(null);
  const [today, setToday] = useState(() => new Date());

  // Cập nhật vạch "giờ hiện tại" mỗi phút.
  useEffect(() => {
    const timer = setInterval(() => setToday(new Date()), 60000);
    return () => clearInterval(timer);
  }, []);

  const load = useCallback(async () => {
    if (!me) return;
    setLoading(true);
    setError("");
    try {
      const [list, classList] = await Promise.all([
        scheduleApi.list(),
        isStaff ? classService.list().catch(() => []) : Promise.resolve([]),
      ]);
      setEntries(Array.isArray(list) ? list : []);
      setClasses(Array.isArray(classList) ? classList : []);
    } catch (e) {
      setError(e.message || "Không tải được lịch học.");
    } finally {
      setLoading(false);
    }
  }, [me, isStaff]);

  useEffect(() => { load(); }, [load, reloadKey]);

  const byDay = useMemo(() => {
    const map = new Map(WEEKDAYS.map((w) => [w.d, []]));
    for (const entry of entries) {
      if (map.has(entry.weekday)) map.get(entry.weekday).push(entry);
    }
    for (const list of map.values()) list.sort((a, b) => toMinutes(a.startTime) - toMinutes(b.startTime));
    return map;
  }, [entries]);

  const legend = useMemo(() => {
    const names = [];
    for (const entry of entries) {
      const name = entry.subject || entry.title || "Buổi học";
      if (!names.includes(name)) names.push(name);
    }
    return {
      items: names.slice(0, 6).map((name) => ({ name, dot: PALETTE[colorIndex(name)].dot })),
      more: Math.max(0, names.length - 6),
    };
  }, [entries]);

  async function handleSave(data) {
    setFormBusy(true);
    setFormError("");
    try {
      if (formState?.id) await scheduleApi.update(formState.id, data);
      else await scheduleApi.create(data);
      if (showToast) showToast(formState?.id ? "Đã sửa buổi học" : "Đã thêm buổi học", "success");
      setFormState(null);
      setReloadKey((k) => k + 1);
    } catch (e) {
      setFormError(e.message || "Lưu thất bại, vui lòng thử lại.");
    } finally {
      setFormBusy(false);
    }
  }

  function handleDelete(entry) {
    askConfirm({
      title: "Xóa buổi học",
      message: `Xóa buổi "${entry.title}" (${entry.startTime}–${entry.endTime})?`,
      confirmLabel: "Xóa",
      onConfirm: async () => {
        try {
          await scheduleApi.remove(entry.id);
          if (showToast) showToast("Đã xóa buổi học", "success");
          setReloadKey((k) => k + 1);
        } catch (e) {
          setError(e.message || "Xóa thất bại.");
        }
      },
    });
  }

  if (!me) {
    return (
      <div className="flex-1 flex items-center justify-center px-6 py-10">
        <div className="text-center anim-pop">
          <div className="mb-4 flex justify-center text-purple-500"><CalendarDays className="w-14 h-14" /></div>
          <h2 className="font-display text-xl text-ink mb-2">Chưa đăng nhập</h2>
          <p className="text-sm text-[#8A7C63] mb-4">Bạn cần đăng nhập để xem lịch học</p>
          <PrimaryButton onClick={() => navigate("/")}>
            <span className="inline-flex items-center gap-1.5"><ArrowLeft className="h-4 w-4" /> Về trang chủ</span>
          </PrimaryButton>
        </div>
      </div>
    );
  }

  const weekStart = addDays(selected, 1 - isoDay(selected));
  const weekEnd = addDays(weekStart, 6);
  const rangeLabel = view === "week"
    ? `${weekStart.getDate()}/${weekStart.getMonth() + 1} – ${weekEnd.getDate()}/${weekEnd.getMonth() + 1}/${weekEnd.getFullYear()}`
    : `Tháng ${selected.getMonth() + 1}, ${selected.getFullYear()}`;

  const move = (step) => setSelected((d) => (
    view === "week" ? addDays(d, step * 7) : new Date(d.getFullYear(), d.getMonth() + step, 1)
  ));

  // Mặc định đặt cho LỚP đầu tiên giáo viên dạy.
  const openCreate = (weekday = isoDay(selected), startMin = 7 * 60) => {
    setFormError("");
    setFormState({
      ...EMPTY_FORM,
      weekday,
      startTime: toTime(startMin),
      endTime: toTime(Math.min(startMin + 60, 23 * 60 + 59)),
      target: classes.length > 0 ? classes[0].id : "personal",
    });
  };

  const openEdit = (entry) => {
    setDetail(null);
    setFormError("");
    setFormState({
      id: entry.id,
      title: entry.title,
      subject: entry.subject || "",
      weekday: entry.weekday,
      startTime: entry.startTime,
      endTime: entry.endTime,
      note: entry.note || "",
      target: entry.scope === "class" ? entry.classId : "personal",
    });
  };

  const ready = !error && (!loading || entries.length > 0);

  return (
    <StudentPageLayout widthClass="max-w-7xl">
      <ConfirmModal {...confirmProps} />

      

      <div className="mb-2 rounded-2xl border border-[#E7D9BE] bg-white/85 p-2 shadow-sm backdrop-blur">
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => navigate("/")} aria-label="Về trang chủ" className="grid h-10 w-10 place-items-center rounded-full hover:bg-[#FAF3E3]">
            <ArrowLeft className="h-5 w-5" />
          </button>
          <h1 className="mr-2 font-display text-xl font-bold text-ink">Lịch học</h1>
          <div className="flex items-center gap-1.5">
            <button type="button" onClick={() => move(-1)} aria-label="Trước" className="grid h-10 w-10 place-items-center rounded-full border border-[#E7D9BE] bg-white transition hover:border-[#1B998B]/60 hover:bg-[#FAF3E3]">
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button type="button" onClick={() => move(1)} aria-label="Sau" className="grid h-10 w-10 place-items-center rounded-full border border-[#E7D9BE] bg-white transition hover:border-[#1B998B]/60 hover:bg-[#FAF3E3]">
              <ChevronRight className="h-5 w-5" />
            </button>
            <button type="button" onClick={() => setSelected(new Date())} className="h-10 rounded-full border border-[#E7D9BE] bg-white px-4 text-sm font-bold transition hover:border-[#1B998B]/60 hover:bg-[#FAF3E3]">
              Hôm nay
            </button>
          </div>
          <div className="mx-1 hidden h-6 w-px bg-[#E7D9BE] sm:block" />
          <p className="min-w-0 flex-1 truncate font-display text-base font-bold text-ink sm:text-lg">{rangeLabel}</p>
          <div className="ml-auto flex rounded-full border border-[#E7D9BE] bg-[#FBF6EA] p-1" role="group" aria-label="Chế độ xem">
            {[{ key: "week", label: "Tuần" }, { key: "month", label: "Tháng" }].map((v) => (
              <button
                key={v.key}
                type="button"
                aria-pressed={view === v.key}
                onClick={() => setView(v.key)}
                className={`rounded-full px-4 py-2 text-sm font-bold transition ${view === v.key ? "bg-[#1B998B] text-white shadow" : "text-[#8A7C63] hover:bg-white/70"}`}
              >
                {v.label}
              </button>
            ))}
          </div>
          {isStaff && (
            <PrimaryButton onClick={() => openCreate()}>
              <span className="flex items-center gap-1.5"><Plus className="h-4 w-4" /> Thêm buổi học</span>
            </PrimaryButton>
          )}
        </div>
        {entries.length > 0 && (
          <div className="mt-2 flex items-center gap-1.5 overflow-x-auto whitespace-nowrap border-t border-[#EFE6D2] pt-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#1B998B]/10 px-2.5 py-1 text-[11px] font-bold text-[#0f766e]">
              <CalendarDays className="h-3.5 w-3.5" /> {entries.length} buổi/tuần
            </span>
            {legend.items.map((item) => (
              <span key={item.name} className="inline-flex max-w-[180px] items-center gap-1.5 rounded-full border border-[#E7D9BE] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#5B4D36]">
                <span className={`h-2 w-2 shrink-0 rounded-full ${item.dot}`} />
                <span className="truncate">{item.name}</span>
              </span>
            ))}
            {legend.more > 0 && <span className="text-[11px] font-semibold text-[#8A7C63]">+{legend.more}</span>}
          </div>
        )}
      </div>

      {loading && entries.length === 0 && <div className="flex justify-center py-10"><Loader label="Đang tải lịch..." /></div>}
      {!loading && error && <ErrorState title="Không tải được lịch học" subtitle={error} onRetry={() => setReloadKey((k) => k + 1)} />}

      {ready && (
        <>
          {entries.length === 0 && (
            <div className="mb-3 flex items-center justify-center gap-2 rounded-2xl border border-dashed border-[#E7D9BE] bg-white px-4 py-6 text-center text-sm text-[#8A7C63]">
              <CalendarDays className="h-4 w-4 shrink-0" />
              <span>{isStaff ? "Chưa có buổi học nào. Bấm vào ô giờ để xếp buổi đầu tiên." : "Giáo viên chưa đặt lịch cho lớp của em."}</span>
            </div>
          )}
          {view === "week" ? (
            <WeekView
              byDay={byDay}
              weekStart={weekStart}
              today={today}
              selectedDay={isoDay(selected)}
              onSelectDay={(d) => setSelected(addDays(weekStart, d - 1))}
              onOpen={setDetail}
              onAddAt={isStaff ? openCreate : null}
            />
          ) : (
            <MonthView byDay={byDay} anchor={selected} today={today} selected={selected} onSelect={setSelected} onOpen={setDetail} />
          )}
        </>
      )}

      {detail && (
        <DetailModal
          entry={detail}
          canManage={detail.canEdit && isStaff}
          onClose={() => setDetail(null)}
          onEdit={() => openEdit(detail)}
          onDelete={() => { setDetail(null); handleDelete(detail); }}
        />
      )}

      {formState && (
        <EntryFormModal
          initial={formState}
          classes={classes}
          isStaff={isStaff}
          busy={formBusy}
          error={formError}
          onClose={() => setFormState(null)}
          onSave={handleSave}
        />
      )}
    </StudentPageLayout>
  );
}