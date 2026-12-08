/* eslint-disable react-hooks/set-state-in-effect */
import { useState, useEffect, useCallback, useMemo } from "react";
import { CalendarDays, Plus, Pencil, Trash2, Clock } from "lucide-react";
import { classService } from "../../services/api.js";
import { scheduleApi } from "../../services/scheduleApi.js";
import { BulkDeleteBar, Checkbox, Loader, EmptyState, ErrorState, PrimaryButton, Modal, ConfirmModal } from "../../components/ui";
import { useBulkSelection, bulkInChunks } from "../../lib/hooks.js";
import { useConfirm } from "../../hooks/useConfirm.js";
import { useSubjectOptions } from "../../lib/hooks.js";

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

const inputCls = "w-full px-3.5 py-2.5 rounded-xl border border-[#E7D9BE] bg-white text-sm outline-none focus:border-[#1B998B] transition-colors";
const labelCls = "block text-xs font-bold text-[#8A7C63] uppercase tracking-wide mb-1.5";

const EMPTY_FORM = { title: "", subject: "", weekday: todayIso, startTime: "07:00", endTime: "08:00", note: "" };

function EntryFormModal({ initial, className, busy, error, onClose, onSave }) {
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
    });
  }

  return (
    <Modal onClose={onClose}>
      <form onSubmit={submit}>
        <h3 className="font-display text-lg text-ink mb-1">{initial.id ? "Sửa buổi học" : "Thêm buổi học"}</h3>
        <p className="text-xs text-[#8A7C63] mb-4">Buổi học sẽ hiện trong lịch tuần của mọi học sinh lớp {className}.</p>
        <div className="space-y-3">
          <div>
            <label className={labelCls}>Tiêu đề *</label>
            <input value={form.title} onChange={set("title")} placeholder="VD: Toán — Luyện tập, Tiếng Anh — Nghe nói..." className={inputCls} required />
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
      const [classList, list] = await Promise.all([
        classService.list().catch(() => []),
        scheduleApi.list().catch(() => []),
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
    return map;
  }, [classEntries]);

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
      confirmText: "Xóa",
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

  return (
    <div className="p-4 sm:p-6">
      <ConfirmModal {...confirmProps} />
      <div className="flex flex-wrap items-center justify-between gap-3 mb-1">
        <h1 className="font-display text-xl text-ink">Lịch học tuần của lớp</h1>
        <PrimaryButton
          onClick={() => { setFormError(""); setFormState({ ...EMPTY_FORM }); }}
          disabled={!classId}
        >
          <span className="flex items-center gap-1.5"><Plus className="w-4 h-4" /> Thêm buổi học</span>
        </PrimaryButton>
      </div>
      <p className="text-sm text-[#8A7C63] mb-4">
        Giáo viên đặt lịch cho cả lớp — mọi học sinh trong lớp sẽ thấy lịch này ở trang Lịch học tuần của mình (chỉ xem, không tự tạo được).
      </p>

      <div className="flex items-center gap-2 mb-4">
        <label className={labelCls} style={{ marginBottom: 0 }}>Lớp</label>
        <select value={classId} onChange={(e) => setClassId(e.target.value)} className={`${inputCls} max-w-xs`}>
          {classes.length === 0 && <option value="">Chưa có lớp nào</option>}
          {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </div>

      {loading && <div className="flex justify-center py-10"><Loader label="Đang tải lịch..." /></div>}
      {!loading && error && <ErrorState title="Không tải được lịch học" subtitle={error} onRetry={() => setReloadKey((k) => k + 1)} />}

      {!loading && !error && classes.length === 0 && (
        <EmptyState
          icon={<CalendarDays className="w-10 h-10 text-purple-400" />}
          title="Chưa có lớp học nào"
          subtitle="Tạo lớp ở mục Lớp học trước, rồi quay lại đây để xếp lịch tuần cho lớp."
        />
      )}

      {!loading && !error && classes.length > 0 && classEntries.length === 0 && (
        <EmptyState
          icon={<CalendarDays className="w-10 h-10 text-purple-400" />}
          title="Lớp này chưa có buổi học nào"
          subtitle={'Bấm "Thêm buổi học" để xếp buổi đầu tiên — học sinh trong lớp sẽ thấy ngay trong lịch tuần của mình.'}
        />
      )}

      {!loading && !error && classEntries.length > 0 && (
        <>
          <BulkDeleteBar count={sel.count} itemLabel="buổi học" deleting={bulkDeleting}
            onDeleteSelected={doBulkRemove} onClear={sel.clear} />
          {editableEntries.length > 0 && (
            <label className="flex items-center gap-2 text-sm font-body text-ink/70 cursor-pointer mb-3">
              <Checkbox checked={sel.allSelected(editableEntries.map((e) => e.id))} onChange={() => sel.toggleAll(editableEntries.map((e) => e.id))} />
              Chọn tất cả buổi học của lớp này
            </label>
          )}
        <div className="overflow-x-auto pb-2">
          <div className="grid grid-cols-7 gap-2 min-w-[880px]">
            {WEEKDAYS.map((w) => {
              const dayEntries = byDay.get(w.d) || [];
              const isToday = w.d === todayIso;
              return (
                <div key={w.d} className={`rounded-2xl border p-2 min-h-[180px] ${isToday ? "border-[#1B998B] bg-[#1B998B]/5" : "border-[#E7D9BE] bg-white/60"}`}>
                  <p className={`text-center text-xs font-bold uppercase tracking-wide mb-2 ${isToday ? "text-[#1B998B]" : "text-[#8A7C63]"}`}>
                    {w.label}{isToday ? " · Hôm nay" : ""}
                  </p>
                  <div className="space-y-2">
                    {dayEntries.map((entry) => (
                      <div key={entry.id} className="rounded-xl p-2.5 border bg-violet-50 border-violet-200">
                        <p className="flex items-center gap-1 text-[11px] font-bold text-[#20283A]">
                          {entry.canEdit && (
                            <Checkbox checked={sel.isSelected(entry.id)} onChange={() => sel.toggle(entry.id)} />
                          )}
                          <Clock className="w-3 h-3" /> {entry.startTime}–{entry.endTime}
                        </p>
                        <p className="text-xs font-semibold text-[#20283A] mt-1 leading-snug">{entry.title}</p>
                        {entry.subject && <p className="text-[11px] text-[#8A7C63]">{entry.subject}</p>}
                        {entry.note && <p className="text-[11px] text-[#8A7C63] mt-1 leading-snug">{entry.note}</p>}
                        {entry.canEdit && (
                          <div className="flex gap-1.5 mt-2">
                            <button
                              onClick={() => {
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
                              }}
                              className="flex items-center gap-1 px-2 py-1 rounded-lg bg-white border border-[#E7D9BE] text-[11px] font-bold text-[#20283A] hover:bg-[#FAF3E3]"
                            >
                              <Pencil className="w-3 h-3" /> Sửa
                            </button>
                            <button
                              onClick={() => handleDelete(entry)}
                              className="flex items-center gap-1 px-2 py-1 rounded-lg bg-white border border-red-200 text-[11px] font-bold text-red-600 hover:bg-red-50"
                            >
                              <Trash2 className="w-3 h-3" /> Xóa
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                    {dayEntries.length === 0 && (
                      <p className="text-center text-[11px] text-[#C9BBA0] py-3">Trống</p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
        </>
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
