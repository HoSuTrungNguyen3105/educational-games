/* eslint-disable react-hooks/set-state-in-effect */
import { useState, useEffect, useCallback, useMemo } from "react";
import { BookOpen, CalendarDays, Clock, Pencil, Plus, StickyNote, Timer, Trash2, Users } from "lucide-react";
import { classService } from "../../services/api.js";
import { scheduleApi } from "../../services/scheduleApi.js";
import {
  BulkDeleteBar, Checkbox, ConfirmModal, EmptyState, ErrorState, GhostButton, Input, Loader,
  ManagementHeader, Modal, PrimaryButton, Select, StatGrid,
} from "../../components/ui";
import { useBulkSelection, bulkInChunks, useSubjectOptions } from "../../lib/hooks.js";
import { useConfirm } from "../../hooks/useConfirm.js";

// Trang quản lý Lịch học tuần của LỚP (phía giáo viên/admin):
// Nguyên chốt 08/12 — lịch học do GIÁO VIÊN đặt cho lớp, học sinh thuộc
// lớp đó chỉ XEM ở trang #/schedule của mình, không tự tạo buổi học.
// Mọi buổi ở trang này đều có scope "class" (gửi kèm classId khi tạo);
// backend kiểm tra giáo viên có dạy lớp đó không (admin thì mọi lớp).

const WEEKDAYS = [
  { d: 1, label: "Thứ 2" },
  { d: 2, label: "Thứ 3" },
  { d: 3, label: "Thứ 4" },
  { d: 4, label: "Thứ 5" },
  { d: 5, label: "Thứ 6" },
  { d: 6, label: "Thứ 7" },
  { d: 7, label: "Chủ nhật" },
];

const todayIso = ((new Date().getDay() + 6) % 7) + 1;

const EMPTY_FORM = { title: "", subject: "", weekday: todayIso, startTime: "07:00", endTime: "08:00", note: "" };

function timeToMinutes(value) {
  const [h, m] = String(value || "").split(":").map(Number);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return 0;
  return h * 60 + m;
}

function formatDuration(minutes) {
  if (!minutes) return "0p";
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (!h) return `${m}p`;
  return m ? `${h}g ${m}p` : `${h} giờ`;
}

function EntryFormModal({ initial, className, busy, error, onClose, onSave }) {
  const [form, setForm] = useState(initial);
  const subjectOptions = useSubjectOptions();
  // Tên môn lấy từ API /subjects (không gõ tay nữa). Giá trị cũ gõ tay
  // (nếu có) vẫn được giữ làm một lựa chọn để sửa buổi cũ không mất môn.
  const subjectOptionsForSelect = useMemo(() => {
    const names = subjectOptions.map((s) => s.name).filter(Boolean);
    const all = form.subject && !names.includes(form.subject) ? [form.subject, ...names] : names;
    return [
      { value: "", label: "— Không chọn môn —" },
      ...all.map((name) => ({ value: name, label: name })),
    ];
  }, [subjectOptions, form.subject]);

  const setField = (k) => (value) => setForm((f) => ({ ...f, [k]: value }));

  function submit(e) {
    e.preventDefault();
    onSave({
      title: form.title.trim(),
      subject: form.subject.trim() || null,
      weekday: Number(form.weekday),
      startTime: form.startTime,
      endTime: form.endTime,
      note: form.note.trim() || null,
    });
  }

  return (
    <Modal onClose={onClose}>
      <form onSubmit={submit}>
        <h3 className="font-display text-lg text-ink mb-1">{initial.id ? "Sửa buổi học" : "Thêm buổi học"}</h3>
        <p className="text-xs text-[#8A7C63] mb-4">
          Buổi học sẽ hiện trong lịch tuần của mọi học sinh lớp <b>{className || "này"}</b>.
        </p>

        <div className="space-y-3">
          <Input
            id="schedule-title"
            label="Tiêu đề *"
            value={form.title}
            onChange={setField("title")}
            placeholder="VD: Toán — Luyện tập, Tiếng Anh — Nghe nói..."
            required
          />

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Select
              id="schedule-subject"
              label="Môn học"
              value={form.subject}
              onChange={setField("subject")}
              options={subjectOptionsForSelect}
              full
            />
            <Select
              id="schedule-weekday"
              label="Thứ *"
              value={String(form.weekday)}
              onChange={(v) => setForm((f) => ({ ...f, weekday: Number(v) }))}
              options={WEEKDAYS.map((w) => ({ value: String(w.d), label: w.label }))}
              full
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input
              id="schedule-start"
              label="Bắt đầu *"
              type="time"
              value={form.startTime}
              onChange={setField("startTime")}
              required
            />
            <Input
              id="schedule-end"
              label="Kết thúc *"
              type="time"
              value={form.endTime}
              onChange={setField("endTime")}
              required
            />
          </div>

          <Input
            id="schedule-note"
            label="Ghi chú"
            type="textarea"
            rows={3}
            value={form.note}
            onChange={setField("note")}
            placeholder="Phòng học, link học online, cần mang theo..."
          />

          {error && (
            <p className="px-3 py-2 rounded-xl bg-red-50 border border-red-200 text-red-600 text-xs font-semibold">
              {error}
            </p>
          )}

          <div className="flex gap-2 pt-1">
            <GhostButton type="button" onClick={onClose} className="min-w-0 flex-1 !py-2.5 !text-sm">
              Hủy
            </GhostButton>
            <PrimaryButton type="submit" disabled={busy} className="min-w-0 flex-1 !py-2.5 !text-sm">
              {busy ? "Đang lưu..." : "Lưu buổi học"}
            </PrimaryButton>
          </div>
        </div>
      </form>
    </Modal>
  );
}

export default function ClassScheduleManagement({ showToast }) {
  const [classes, setClasses] = useState([]);
  const [classId, setClassId] = useState("");
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [formState, setFormState] = useState(null);
  const [formBusy, setFormBusy] = useState(false);
  const [formError, setFormError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const { askConfirm, confirmProps } = useConfirm();

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      // Không nuốt lỗi thành []: lỗi API từng hiện sai "Chưa có lớp nào".
      const [classList, list] = await Promise.all([
        classService.list(),
        scheduleApi.list(),
      ]);
      const cls = Array.isArray(classList) ? classList : [];
      setClasses(cls);
      setClassId((cur) => cur || (cls[0]?.id || ""));
      setEntries((Array.isArray(list) ? list : []).filter((e) => e.scope === "class"));
    } catch (e) {
      setError(e.message || "Không tải được lịch học.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load, reloadKey]);

  const selectedClass = classes.find((c) => c.id === classId) || null;
  const classEntries = useMemo(
    () => entries.filter((e) => e.classId === classId),
    [entries, classId],
  );
  const byDay = useMemo(() => {
    const map = new Map(WEEKDAYS.map((w) => [w.d, []]));
    for (const entry of classEntries) {
      if (map.has(entry.weekday)) map.get(entry.weekday).push(entry);
    }
    for (const list of map.values()) {
      list.sort((a, b) => (
        String(a.startTime || "").localeCompare(String(b.startTime || ""))
        || String(a.endTime || "").localeCompare(String(b.endTime || ""))
      ));
    }
    return map;
  }, [classEntries]);

  const stats = useMemo(() => {
    const dayCount = WEEKDAYS.filter((w) => (byDay.get(w.d)?.length || 0) > 0).length;
    let minutes = 0;
    for (const entry of classEntries) {
      const duration = timeToMinutes(entry.endTime) - timeToMinutes(entry.startTime);
      if (duration > 0) minutes += duration;
    }
    const subjects = new Set(classEntries.map((e) => e.subject).filter(Boolean));
    return { dayCount, minutes, subjectCount: subjects.size };
  }, [classEntries, byDay]);

  const classOptions = useMemo(() => {
    if (loading) return [{ value: "", label: "Đang tải lớp…" }];
    if (classes.length === 0) return [{ value: "", label: "Chưa có lớp nào" }];
    return classes.map((c) => ({ value: c.id, label: c.name }));
  }, [classes, loading]);

  async function handleSave(data) {
    setFormBusy(true);
    setFormError("");
    try {
      if (formState?.id) await scheduleApi.update(formState.id, data);
      else await scheduleApi.create({ ...data, classId });
      if (showToast) showToast(formState?.id ? "Đã sửa buổi học" : "Đã thêm buổi học cho lớp", "success");
      setFormState(null);
      setReloadKey((k) => k + 1);
    } catch (e) {
      setFormError(e.message || "Lưu thất bại, vui lòng thử lại.");
    } finally {
      setFormBusy(false);
    }
  }

  // Chọn nhiều buổi để xóa hàng loạt (endpoint DELETE /schedule/bulk) —
  // chỉ các buổi mình sửa được (canEdit) mới hiện ô chọn; đổi lớp thì
  // bỏ chọn vì buổi thuộc lớp khác.
  const sel = useBulkSelection();
  const [bulkDeleting, setBulkDeleting] = useState(false);
  useEffect(() => { sel.clear(); }, [classId]); // eslint-disable-line react-hooks/exhaustive-deps
  const editableEntries = classEntries.filter((e) => e.canEdit);
  const editableIds = useMemo(() => editableEntries.map((e) => e.id), [editableEntries]);
  const doBulkRemove = async () => {
    if (!sel.count) return;
    setBulkDeleting(true);
    try {
      const r = await bulkInChunks(sel.selected, (ids) => scheduleApi.bulkRemove(ids));
      const parts = [];
      if (r.deleted.length) parts.push(`Đã xóa ${r.deleted.length} buổi học`);
      if (r.failed.length) parts.push(`${r.failed.length} không xóa được`);
      showToast?.(parts.join("; ") || "Không có gì thay đổi", r.failed.length && !r.deleted.length ? "error" : undefined);
      sel.clear(); load();
    } catch (e) { showToast?.(e.message || "Không thể xóa hàng loạt", "error"); }
    finally { setBulkDeleting(false); }
  };

  function handleDelete(entry) {
    askConfirm({
      title: "Xóa buổi học",
      message: `Xóa buổi "${entry.title}" (${entry.startTime}–${entry.endTime}) khỏi lịch lớp ${selectedClass?.name || ""}?`,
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

  function openEdit(entry) {
    setFormError("");
    setFormState({
      id: entry.id,
      title: entry.title,
      subject: entry.subject || "",
      weekday: entry.weekday,
      startTime: entry.startTime,
      endTime: entry.endTime,
      note: entry.note || "",
    });
  }

  return (
    <div className="space-y-4">
      <ConfirmModal {...confirmProps} />

      <ManagementHeader
        title="Lịch học tuần của lớp"
        subtitle="Giáo viên đặt lịch cho cả lớp — mọi học sinh trong lớp sẽ thấy lịch này ở trang Lịch học tuần của mình (chỉ xem, không tự tạo được)."
      >
        <PrimaryButton
          onClick={() => { setFormError(""); setFormState({ ...EMPTY_FORM }); }}
          disabled={!classId}
          className="!bg-gold hover:!bg-gold/80 !px-4 !py-2 !text-sm"
        >
          <span className="flex items-center gap-1.5"><Plus className="w-4 h-4" /> Thêm buổi học</span>
        </PrimaryButton>
      </ManagementHeader>

      <section className="note-card p-3 sm:p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="w-full sm:w-72">
            <Select
              id="schedule-class"
              label="Lớp đang xếp lịch"
              value={classId}
              onChange={setClassId}
              disabled={loading || classes.length === 0}
              options={classOptions}
              full
            />
          </div>
          <p className="text-xs text-[#8A7C63] sm:max-w-md sm:text-right">
            Các buổi học được sắp xếp tự động theo giờ bắt đầu. Chọn nhiều buổi để xóa nhanh.
          </p>
        </div>
      </section>

      {!loading && !error && classes.length > 0 && (
        <StatGrid
          stats={[
            { icon: <CalendarDays />, value: classEntries.length, label: "Buổi học / tuần" },
            { icon: <Users />, value: `${stats.dayCount}/7`, label: "Ngày có lịch" },
            { icon: <Timer />, value: formatDuration(stats.minutes), label: "Tổng thời lượng" },
            { icon: <BookOpen />, value: stats.subjectCount, label: "Môn học" },
          ]}
        />
      )}

      {loading && (
        <div className="note-card">
          <Loader label="Đang tải lịch..." />
        </div>
      )}

      {!loading && error && (
        <div className="note-card">
          <ErrorState title="Không tải được lịch học" subtitle={error} onRetry={() => setReloadKey((k) => k + 1)} />
        </div>
      )}

      {!loading && !error && classes.length === 0 && (
        <div className="note-card">
          <EmptyState
            icon={<CalendarDays className="w-10 h-10 text-[#8A7C63]" />}
            title="Chưa có lớp học nào"
            subtitle="Tạo lớp ở mục Lớp học trước, rồi quay lại đây để xếp lịch tuần cho lớp."
          />
        </div>
      )}

      {!loading && !error && classes.length > 0 && classEntries.length === 0 && (
        <div className="note-card">
          <EmptyState
            icon={<CalendarDays className="w-10 h-10 text-[#8A7C63]" />}
            title="Lớp này chưa có buổi học nào"
            subtitle={'Bấm "Thêm buổi học" để xếp buổi đầu tiên — học sinh trong lớp sẽ thấy ngay trong lịch tuần của mình.'}
          />
        </div>
      )}

      {!loading && !error && classEntries.length > 0 && (
        <div className="space-y-3">
          <BulkDeleteBar
            count={sel.count}
            itemLabel="buổi học"
            deleting={bulkDeleting}
            onDeleteSelected={doBulkRemove}
            onClear={sel.clear}
          />

          <div className="flex flex-wrap items-center justify-between gap-2">
            {editableEntries.length > 0 ? (
              <label className="flex cursor-pointer items-center gap-2 text-sm font-body text-ink/70">
                <Checkbox
                  checked={sel.allSelected(editableIds)}
                  onChange={() => sel.toggleAll(editableIds)}
                />
                Chọn tất cả buổi học có thể sửa ({editableEntries.length})
              </label>
            ) : <span />}
            <p className="text-xs text-[#8A7C63]">
              Lịch lớp {selectedClass?.name || ""} — sắp xếp theo giờ bắt đầu
            </p>
          </div>

          <div
            className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-7"
            role="list"
            aria-label="Lịch học theo ngày trong tuần"
          >
            {WEEKDAYS.map((w) => {
              const dayEntries = byDay.get(w.d) || [];
              const isToday = w.d === todayIso;
              return (
                <div
                  key={w.d}
                  role="listitem"
                  className={`note-card flex min-h-[150px] min-w-0 flex-col overflow-hidden${isToday ? " ring-1" : ""}`}
                  style={isToday ? {
                    borderColor: "var(--edu-blue)",
                    "--tw-ring-color": "var(--edu-blue)",
                  } : undefined}
                >
                  <div className="flex items-center justify-between gap-2 border-b border-ink/10 bg-ink/5 px-3 py-2">
                    <span className="flex min-w-0 items-center gap-1.5 text-xs font-semibold text-ink">
                      <span className="truncate">{w.label}</span>
                      {isToday && (
                        <span
                          className="shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-semibold"
                          style={{ background: "rgba(34, 113, 177, 0.12)", color: "var(--edu-blue)" }}
                        >
                          Hôm nay
                        </span>
                      )}
                    </span>
                    <span className="shrink-0 text-[11px] text-ink/50">
                      {dayEntries.length > 0 ? `${dayEntries.length} buổi` : "Trống"}
                    </span>
                  </div>

                  <div className="flex flex-1 flex-col gap-2 p-2.5">
                    {dayEntries.map((entry) => (
                      <article key={entry.id} className="min-w-0 rounded-xl border border-ink/10 bg-paper p-2.5">
                        <div className="flex items-start justify-between gap-2">
                          <p className="flex min-w-0 items-center gap-1 text-[11px] font-semibold text-ink/60">
                            <Clock className="h-3 w-3 shrink-0" />
                            <span className="truncate">{entry.startTime}–{entry.endTime}</span>
                          </p>
                          {entry.canEdit && (
                            <Checkbox
                              checked={sel.isSelected(entry.id)}
                              onChange={() => sel.toggle(entry.id)}
                            />
                          )}
                        </div>

                        <p className="mt-1.5 break-words text-xs font-semibold leading-snug text-ink">{entry.title}</p>
                        {entry.subject && (
                          <p className="mt-1 break-words text-[11px] text-ink/60">{entry.subject}</p>
                        )}
                        {entry.note && (
                          <p className="mt-1 flex items-start gap-1 break-words text-[11px] leading-snug text-ink/60">
                            <StickyNote className="mt-0.5 h-3 w-3 shrink-0" />
                            <span className="min-w-0">{entry.note}</span>
                          </p>
                        )}

                        {entry.canEdit && (
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEdit(entry)}
                              className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-ink/15 bg-paper2 px-2 py-1 text-[11px] font-semibold text-ink hover:bg-ink/5 transition"
                            >
                              <Pencil className="h-3 w-3" /> Sửa
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDelete(entry)}
                              className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-red-200 bg-paper2 px-2 py-1 text-[11px] font-semibold text-red-600 hover:bg-red-500/10 transition"
                            >
                              <Trash2 className="h-3 w-3" /> Xóa
                            </button>
                          </div>
                        )}
                      </article>
                    ))}

                    {dayEntries.length === 0 && (
                      <div className="flex flex-1 items-center justify-center rounded-lg border border-dashed border-ink/10 px-2 py-4 text-center text-[11px] text-ink/40">
                        Chưa có buổi học
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {formState && (
        <EntryFormModal
          initial={formState}
          className={selectedClass?.name || ""}
          busy={formBusy}
          error={formError}
          onClose={() => setFormState(null)}
          onSave={handleSave}
        />
      )}
    </div>
  );
}
