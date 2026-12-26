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
        <h3 className="edu-font-display edu-text-lg edu-text-ink edu-mb-1">{initial.id ? "Sửa buổi học" : "Thêm buổi học"}</h3>
        <p className="edu-text-xs edu-text-8a7c63 edu-mb-4">
          Buổi học sẽ hiện trong lịch tuần của mọi học sinh lớp <b>{className || "này"}</b>.
        </p>

        <div className="edu-space-y-3">
          <Input
            id="schedule-title"
            label="Tiêu đề *"
            value={form.title}
            onChange={setField("title")}
            placeholder="VD: Toán — Luyện tập, Tiếng Anh — Nghe nói..."
            required
          />

          <div className="edu-grid edu-grid-cols-1 edu-gap-3 edu-sm-grid-cols-2">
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

          <div className="edu-grid edu-grid-cols-1 edu-gap-3 edu-sm-grid-cols-2">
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
            <p className="edu-px-3 edu-py-2 edu-rounded-xl edu-bg-red-50 edu-border edu-border-red-200 edu-text-red-600 edu-text-xs edu-font-semibold">
              {error}
            </p>
          )}

          <div className="edu-flex edu-gap-2 edu-pt-1">
            <GhostButton type="button" onClick={onClose} className="edu-min-w-0-179d12 edu-flex-1 edu-imp-py-2-5 edu-imp-text-sm">
              Hủy
            </GhostButton>
            <PrimaryButton type="submit" disabled={busy} className="edu-min-w-0-179d12 edu-flex-1 edu-imp-py-2-5 edu-imp-text-sm">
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
    <div className="edu-space-y-4">
      <ConfirmModal {...confirmProps} />

      <ManagementHeader
        title="Lịch học tuần của lớp"
        subtitle="Giáo viên đặt lịch cho cả lớp — mọi học sinh trong lớp sẽ thấy lịch này ở trang Lịch học tuần của mình (chỉ xem, không tự tạo được)."
      >
        <PrimaryButton
          onClick={() => { setFormError(""); setFormState({ ...EMPTY_FORM }); }}
          disabled={!classId}
          className="edu-imp-bg-gold edu-hover-imp-bg-gold-80 edu-imp-px-4 edu-imp-py-2 edu-imp-text-sm"
        >
          <span className="edu-flex edu-items-center edu-gap-1-5"><Plus className="edu-w-4 edu-h-4" /> Thêm buổi học</span>
        </PrimaryButton>
      </ManagementHeader>

      <section className="note-card edu-p-3 edu-sm-p-4">
        <div className="edu-flex edu-flex-col edu-gap-3 edu-sm-flex-row edu-sm-items-end edu-sm-justify-between">
          <div className="edu-w-full edu-sm-w-72">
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
          <p className="edu-text-xs edu-text-8a7c63 edu-sm-max-w-md edu-sm-text-right">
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
            icon={<CalendarDays className="edu-w-10 edu-h-10 edu-text-8a7c63" />}
            title="Chưa có lớp học nào"
            subtitle="Tạo lớp ở mục Lớp học trước, rồi quay lại đây để xếp lịch tuần cho lớp."
          />
        </div>
      )}

      {!loading && !error && classes.length > 0 && classEntries.length === 0 && (
        <div className="note-card">
          <EmptyState
            icon={<CalendarDays className="edu-w-10 edu-h-10 edu-text-8a7c63" />}
            title="Lớp này chưa có buổi học nào"
            subtitle={'Bấm "Thêm buổi học" để xếp buổi đầu tiên — học sinh trong lớp sẽ thấy ngay trong lịch tuần của mình.'}
          />
        </div>
      )}

      {!loading && !error && classEntries.length > 0 && (
        <div className="edu-space-y-3">
          <BulkDeleteBar
            count={sel.count}
            itemLabel="buổi học"
            deleting={bulkDeleting}
            onDeleteSelected={doBulkRemove}
            onClear={sel.clear}
          />

          <div className="edu-flex edu-flex-wrap edu-items-center edu-justify-between edu-gap-2">
            {editableEntries.length > 0 ? (
              <label className="edu-flex edu-cursor-pointer edu-items-center edu-gap-2 edu-text-sm edu-font-body edu-text-ink-70">
                <Checkbox
                  checked={sel.allSelected(editableIds)}
                  onChange={() => sel.toggleAll(editableIds)}
                />
                Chọn tất cả buổi học có thể sửa ({editableEntries.length})
              </label>
            ) : <span />}
            <p className="edu-text-xs edu-text-8a7c63">
              Lịch lớp {selectedClass?.name || ""} — sắp xếp theo giờ bắt đầu
            </p>
          </div>

          <div
            className="edu-grid edu-grid-cols-1 edu-gap-3 edu-md-grid-cols-2 edu-xl-grid-cols-7"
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
                  className={`note-card edu-flex edu-min-h-150px edu-min-w-0-179d12 edu-flex-col edu-overflow-hidden${isToday ? " edu-ring-1" : ""}`}
                  style={isToday ? {
                    borderColor: "var(--edu-blue)",
                    "--tw-ring-color": "var(--edu-blue)",
                  } : undefined}
                >
                  <div className="edu-flex edu-items-center edu-justify-between edu-gap-2 edu-border-b edu-border-ink-10 edu-bg-ink-5 edu-px-3 edu-py-2">
                    <span className="edu-flex edu-min-w-0-179d12 edu-items-center edu-gap-1-5 edu-text-xs edu-font-semibold edu-text-ink">
                      <span className="edu-truncate">{w.label}</span>
                      {isToday && (
                        <span
                          className="edu-shrink-0 edu-rounded-full edu-px-1-5 edu-py-0-5 edu-text-10px edu-font-semibold"
                          style={{ background: "rgba(34, 113, 177, 0.12)", color: "var(--edu-blue)" }}
                        >
                          Hôm nay
                        </span>
                      )}
                    </span>
                    <span className="edu-shrink-0 edu-text-11px edu-text-ink-50">
                      {dayEntries.length > 0 ? `${dayEntries.length} buổi` : "Trống"}
                    </span>
                  </div>

                  <div className="edu-flex edu-flex-1 edu-flex-col edu-gap-2 edu-p-2-5">
                    {dayEntries.map((entry) => (
                      <article key={entry.id} className="edu-min-w-0-179d12 edu-rounded-xl edu-border edu-border-ink-10 edu-bg-paper edu-p-2-5">
                        <div className="edu-flex edu-items-start edu-justify-between edu-gap-2">
                          <p className="edu-flex edu-min-w-0-179d12 edu-items-center edu-gap-1 edu-text-11px edu-font-semibold edu-text-ink-60">
                            <Clock className="edu-h-3 edu-w-3 edu-shrink-0" />
                            <span className="edu-truncate">{entry.startTime}–{entry.endTime}</span>
                          </p>
                          {entry.canEdit && (
                            <Checkbox
                              checked={sel.isSelected(entry.id)}
                              onChange={() => sel.toggle(entry.id)}
                            />
                          )}
                        </div>

                        <p className="edu-mt-1-5 edu-break-words edu-text-xs edu-font-semibold edu-leading-snug edu-text-ink">{entry.title}</p>
                        {entry.subject && (
                          <p className="edu-mt-1-cc2c9a edu-break-words edu-text-11px edu-text-ink-60">{entry.subject}</p>
                        )}
                        {entry.note && (
                          <p className="edu-mt-1-cc2c9a edu-flex edu-items-start edu-gap-1 edu-break-words edu-text-11px edu-leading-snug edu-text-ink-60">
                            <StickyNote className="edu-mt-0-5-f8e47d edu-h-3 edu-w-3 edu-shrink-0" />
                            <span className="edu-min-w-0-179d12">{entry.note}</span>
                          </p>
                        )}

                        {entry.canEdit && (
                          <div className="edu-mt-2-2c9310 edu-flex edu-flex-wrap edu-gap-1-5">
                            <button
                              type="button"
                              onClick={() => openEdit(entry)}
                              className="edu-inline-flex edu-flex-1 edu-items-center edu-justify-center edu-gap-1 edu-rounded-lg edu-border edu-border-ink-15 edu-bg-paper2 edu-px-2 edu-py-1 edu-text-11px edu-font-semibold edu-text-ink edu-hover-bg-ink-5 edu-transition"
                            >
                              <Pencil className="edu-h-3 edu-w-3" /> Sửa
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDelete(entry)}
                              className="edu-inline-flex edu-flex-1 edu-items-center edu-justify-center edu-gap-1 edu-rounded-lg edu-border edu-border-red-200 edu-bg-paper2 edu-px-2 edu-py-1 edu-text-11px edu-font-semibold edu-text-red-600 edu-hover-bg-red-500-10 edu-transition"
                            >
                              <Trash2 className="edu-h-3 edu-w-3" /> Xóa
                            </button>
                          </div>
                        )}
                      </article>
                    ))}

                    {dayEntries.length === 0 && (
                      <div className="edu-flex edu-flex-1 edu-items-center edu-justify-center edu-rounded-lg edu-border edu-border-dashed edu-border-ink-10 edu-px-2 edu-py-4 edu-text-center edu-text-11px edu-text-ink-40">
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
