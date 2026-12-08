import { useState, useEffect, useCallback } from "react";
import { Bell, Smartphone } from "lucide-react";
import { reminderService } from "../../services/api.js";
import { BulkDeleteBar, Checkbox, ConfirmModal, EmptyState, GridCard, GridToolbar, IconAdd, IconBell, IconCheckCircle, IconEdit, IconTrash, Loader, ToggleSwitch, useViewMode } from '../../components/ui';
import { useBulkSelection, bulkInChunks } from '../../lib/hooks.js';
import RangePagination from "../../components/RangePagination.jsx";
import { rangeForPage, rangeTotal } from "../../lib/rangePagination.js";
import { useConfirm } from "../../hooks/useConfirm.js";
import DateTimePicker from "../../components/DateTimePicker.jsx";
import VibratePatternPicker from "../../components/VibratePatternPicker.jsx";
import {
  localDatetimeToISO,
  isoToLocalDatetimeValue,
  formatDateTime,
} from "../../lib/reminderUtils.js";
import { Clock, RotateCcw, CircleAlert} from "lucide-react";

const REPEAT_OPTIONS = [
  { value: "none", label: "Không lặp" },
  { value: "daily", label: "Hàng ngày" },
  { value: "weekly", label: "Hàng tuần" },
];

const EMPTY_FORM = { title: "", message: "", remindAt: "", repeat: "none", vibrate: true, sound: true, vibratePattern: "" };

function getRepeatLabel(v) {
  return REPEAT_OPTIONS.find((o) => o.value === v)?.label || "Không lặp";
}

function getTimeStatus(remindAt, triggered) {
  if (triggered) return { label: "Đã nhắc", color: "text-green-600 bg-green-50", icon: IconCheckCircle };
  const now = new Date();
  const target = new Date(remindAt);
  const diff = target - now;
  if (diff < 0) return { label: "Đến giờ!", color: "text-red-600 bg-red-50", icon: CircleAlert };
  if (diff < 3600000) return { label: `Còn ${Math.ceil(diff / 60000)} phút`, color: "text-amber-600 bg-amber-50", icon: Clock };
  if (diff < 86400000) return { label: `Còn ${Math.floor(diff / 3600000)} giờ`, color: "text-blue-600 bg-blue-50", icon: Clock };
  return { label: `Còn ${Math.floor(diff / 86400000)} ngày`, color: "text-gray-600 bg-gray-50", icon: Clock };
}

function Toggle({ checked, onChange, label }) {
  return (
    <label className="flex items-center gap-2 cursor-pointer select-none">
      <button
        type="button"
        onClick={() => onChange(!checked)}
        className={`relative w-10 h-5 rounded-full transition-colors ${checked ? "bg-gold" : "bg-gray-300"}`}
      >
        <span className={`absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${checked ? "translate-x-5" : ""}`} />
      </button>
      <span className="text-sm text-ink">{label}</span>
    </label>
  );
}

// Số nhắc nhở mỗi trang trong từng mục — cùng cỡ trang 10 của các trang
// quản trị dùng RangePagination (PermissionManagement, RoleListManagement).
const PER_PAGE = 10;

export default function ReminderManagement({ showToast }) {
  // Phân trang from/to DÙNG CHUNG, áp RIÊNG cho từng mục như bố cục trang
  // hiện tại: mục "Sắp tới" (triggered=false) và mục "Đã nhắc"
  // (triggered=true) mỗi mục một trang/tổng riêng. Server lọc theo cờ
  // triggered + từ khoá q TRƯỚC khi cắt đoạn nên pagination.total của mỗi
  // mục là tổng ĐÃ lọc đúng — số đếm ở tiêu đề mục giữ nguyên ý nghĩa như
  // khi trang còn lọc ở client.
  const [activeItems, setActiveItems] = useState([]);
  const [pastItems, setPastItems] = useState([]);
  const [activeTotal, setActiveTotal] = useState(0);
  const [pastTotal, setPastTotal] = useState(0);
  const [activePage, setActivePage] = useState(1);
  const [pastPage, setPastPage] = useState(1);
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [dueAlert, setDueAlert] = useState(null);
  const { askConfirm, confirmProps } = useConfirm();

  const loadSection = useCallback(async (triggered, page) => {
    const res = await reminderService.list({
      triggered,
      q: debouncedQuery || undefined,
      ...rangeForPage(page, PER_PAGE),
    });
    return { items: res.items || [], total: rangeTotal(res) };
  }, [debouncedQuery]);

  const loadActive = useCallback(async () => {
    const { items, total } = await loadSection(false, activePage);
    // Trang đang xem vừa vơi hết (xoá/đánh dấu đã nhắc) mà vẫn còn dữ liệu
    // ở trang trước → lùi một trang, effect sẽ nạp lại trang đó.
    if (items.length === 0 && total > 0 && activePage > 1) { setActivePage(activePage - 1); return; }
    setActiveItems(items);
    setActiveTotal(total);
  }, [loadSection, activePage]);

  const loadPast = useCallback(async () => {
    const { items, total } = await loadSection(true, pastPage);
    if (items.length === 0 && total > 0 && pastPage > 1) { setPastPage(pastPage - 1); return; }
    setPastItems(items);
    setPastTotal(total);
  }, [loadSection, pastPage]);

  // Chọn nhiều: xóa hàng loạt + Bật/Tắt hàng loạt (PATCH /reminders/bulk).
  const sel = useBulkSelection();
  const [bulkBusy, setBulkBusy] = useState(false);
  const reportBulk = (r, okLabel, okKey) => {
    const parts = [];
    if (r[okKey]?.length) parts.push(`${okLabel} ${r[okKey].length} nhắc nhở`);
    if (r.failed.length) parts.push(`${r.failed.length} không thực hiện được`);
    showToast?.(parts.join("; ") || "Không có gì thay đổi", r.failed.length && !r[okKey]?.length ? "error" : undefined);
  };
  const doBulkRemove = async () => {
    if (!sel.count) return;
    setBulkBusy(true);
    try {
      const r = await bulkInChunks(sel.selected, (ids) => reminderService.bulkRemove(ids));
      reportBulk(r, "Đã xóa", "deleted");
      sel.clear(); load();
    } catch (e) { showToast?.(e.message || "Không thể xóa hàng loạt", "error"); }
    finally { setBulkBusy(false); }
  };
  const doBulkActive = (isActive) => async () => {
    if (!sel.count) return;
    setBulkBusy(true);
    try {
      const r = await bulkInChunks(sel.selected, (ids) => reminderService.bulkUpdate(ids, { isActive }));
      reportBulk(r, isActive ? "Đã bật" : "Đã tắt", "updated");
      sel.clear(); load();
    } catch (e) { showToast?.(e.message || "Không thể cập nhật hàng loạt", "error"); }
    finally { setBulkBusy(false); }
  };
  const allVisibleIds = [...activeItems, ...pastItems].map((r) => r.id);

  const load = useCallback(async () => {
    try {
      await Promise.all([loadActive(), loadPast()]);
    } catch (e) {
      showToast?.("Lỗi tải danh sách nhắc nhở", "error");
    } finally {
      setLoading(false);
    }
  }, [loadActive, loadPast, showToast]);

  useEffect(() => { load(); }, [load]);

  // Ô tìm kiếm: debounce 350ms như PermissionManagement; đổi từ khoá thì
  // cả hai mục về trang 1 rồi mới nạp theo từ khoá mới.
  useEffect(() => {
    const t = setTimeout(() => {
      setActivePage(1);
      setPastPage(1);
      setDebouncedQuery(query.trim());
    }, 350);
    return () => clearTimeout(t);
  }, [query]);

  useEffect(() => {
    const interval = setInterval(async () => {
      try {
        const due = await reminderService.getDue();
        if (due && due.length > 0 && !dueAlert) {
          setDueAlert(due[0]);
        }
      } catch { /* ignore */ }
    }, 30000);
    return () => clearInterval(interval);
  }, [dueAlert]);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setShowForm(true);
  };

  const openEdit = (r) => {
    setEditingId(r.id);
    setForm({
      title: r.title || "",
      message: r.message || "",
      // ISO (UTC) từ backend → giờ địa phương để điền vào picker
      remindAt: isoToLocalDatetimeValue(r.remindAt),
      repeat: r.repeat || "none",
      vibrate: r.vibrate !== false,
      sound: r.sound !== false,
      vibratePattern: r.vibratePattern || "",
    });
    setShowForm(true);
  };

  const handleSave = async () => {
    if (!form.title.trim() || !form.remindAt) {
      showToast?.("Vui lòng nhập tên và thời gian nhắc", "error");
      return;
    }
    // Giờ địa phương user chọn → ISO UTC rõ ràng, không phụ thuộc browser parse
    const remindAt = localDatetimeToISO(form.remindAt);
    if (!remindAt) {
      showToast?.("Thời gian nhắc không hợp lệ", "error");
      return;
    }
    setSaving(true);
    try {
      const payload = {
        title: form.title.trim(),
        message: form.message.trim(),
        remindAt,
        repeat: form.repeat,
        vibrate: form.vibrate,
        sound: form.sound,
        vibratePattern: form.vibratePattern,
      };
      if (editingId) {
        await reminderService.update(editingId, payload);
        showToast?.("Đã cập nhật nhắc nhở!", "success");
      } else {
        await reminderService.create(payload);
        showToast?.("Đã tạo nhắc nhở!", "success");
      }
      setForm(EMPTY_FORM);
      setEditingId(null);
      setShowForm(false);
      load();
    } catch (e) {
      showToast?.("Lỗi lưu nhắc nhở: " + (e.message || ""), "error");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (id, title) => {
    askConfirm({
      title: "Xóa nhắc nhở",
      message: title ? `Xóa nhắc nhở "${title}"?` : "Xóa nhắc nhở này?",
      onConfirm: async () => {
        try {
          await reminderService.delete_(id);
          showToast?.("Đã xóa", "success");
          load();
        } catch (e) {
          showToast?.("Lỗi xóa", "error");
        }
      },
    });
  };

  // Bật/tắt nhắc nhở: reminder đã tắt (isActive=false) chỉ bị luồng dispatch
  // tự động bỏ qua — vẫn sửa/xoá/trigger tay được. Lỗi thì giữ nguyên state.
  // Cập nhật tại chỗ trong mục đang chứa reminder (bật/tắt không đổi cờ
  // triggered nên reminder không nhảy mục).
  const handleToggleActive = async (r, next) => {
    try {
      await reminderService.update(r.id, { isActive: next });
      const patch = (prev) => prev.map((x) => (x.id === r.id ? { ...x, isActive: next } : x));
      setActiveItems(patch);
      setPastItems(patch);
      showToast?.(next ? "Đã bật nhắc nhở" : "Đã tắt nhắc nhở", "success");
    } catch {
      showToast?.("Lỗi cập nhật trạng thái nhắc nhở", "error");
    }
  };

  const renderActiveToggle = (r) => (
    <ToggleSwitch
      checked={r.isActive !== false}
      onChange={(v) => handleToggleActive(r, v)}
      label={r.isActive !== false ? "Đang bật" : "Đã tắt"}
    />
  );

  const handleDismissDue = async () => {
    if (!dueAlert) return;
    try {
      await reminderService.trigger(dueAlert.id);
    } catch { /* ignore */ }
    setDueAlert(null);
    load();
  };

  const [mode, setMode] = useViewMode("reminders");
  // Hai mục đã được server lọc sẵn theo triggered + từ khoá (xem loadSection).
  const activeReminders = activeItems;
  const pastReminders = pastItems;
  const hasReminders = activeItems.length > 0 || pastItems.length > 0;

  // Thanh phân trang dùng chung cho một mục — cùng công thức quy đổi
  // khoảng → trang như PermissionManagement.
  const renderSectionPagination = (page, total, setPage) => {
    const totalPages = Math.ceil(total / PER_PAGE) || 1;
    const r = rangeForPage(page, PER_PAGE);
    return (
      <div className="flex items-center justify-end gap-3 mt-3">
        <RangePagination
          fromRecord={total === 0 ? 1 : r.from}
          toRecord={Math.min(r.to, total)}
          totalItems={total}
          onRangeChange={(from) => setPage(Math.max(1, Math.min(totalPages, Math.ceil((Number(from) || 1) / PER_PAGE))))}
          onPrevPage={() => setPage((p) => Math.max(1, p - 1))}
          onNextPage={() => setPage((p) => Math.min(totalPages, p + 1))}
          disabled={total === 0}
        />
      </div>
    );
  };

  const statusTone = (r) => {
    if (r.triggered) return "mint";
    const diff = new Date(r.remindAt) - new Date();
    if (diff < 0) return "red";
    if (diff < 3600000) return "gold";
    if (diff < 86400000) return "blue";
    return "gray";
  };

  if (loading) return <div className="flex items-center justify-center p-12"><Loader label="Đang tải..." /></div>;

  return (
    <div className="space-y-6">
      {dueAlert && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="bg-white rounded-2xl p-6 max-w-sm w-full mx-4 shadow-2xl animate-[popIn_.3s_ease]">
            <div className="text-center mb-4">
              <div className="w-16 h-16 rounded-full bg-amber-100 flex items-center justify-center mx-auto mb-3">
                <IconBell className="w-8 h-8 text-amber-500" />
              </div>
              <h3 className="text-lg font-bold text-ink">Nhắc nhở!</h3>
            </div>
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 mb-4">
              <p className="font-semibold text-ink">{dueAlert.title}</p>
              {dueAlert.message && <p className="text-sm text-gray-600 mt-1">{dueAlert.message}</p>}
              <p className="text-xs text-gray-400 mt-2">{formatDateTime(dueAlert.remindAt)}</p>
            </div>
            <button onClick={handleDismissDue} className="w-full py-2.5 bg-amber-500 text-white rounded-xl font-semibold hover:bg-amber-600 transition">
              Đã nhớ!
            </button>
          </div>
        </div>
      )}

      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-ink flex items-center gap-2">
            <IconBell className="w-6 h-6 text-gold" />
            Nhắc nhở
          </h1>
          <p className="text-sm text-gray-500 mt-1">Quản lý thời gian biểu và nhắc nhở cá nhân</p>
        </div>
        <button onClick={openCreate} className="flex items-center gap-2 px-4 py-2.5 bg-gold text-white rounded-xl font-semibold text-sm hover:bg-gold/90 transition">
          <IconAdd className="w-4 h-4" />
          Tạo nhắc nhở
        </button>
      </div>

      {(hasReminders || query) && (
        <GridToolbar
          search={{ value: query, onChange: setQuery, placeholder: "Tìm nhắc nhở" }}
          mode={mode}
          onModeChange={setMode}
        />
      )}
      <BulkDeleteBar count={sel.count} itemLabel="nhắc nhở" deleting={bulkBusy}
        onDeleteSelected={doBulkRemove} onClear={sel.clear}
        actions={[
          { key: "on", label: "Bật", onAction: doBulkActive(true) },
          { key: "off", label: "Tắt", onAction: doBulkActive(false) },
        ]} />
      {hasReminders && (
        <label className="flex items-center gap-2 text-sm font-body text-ink/70 cursor-pointer">
          <Checkbox checked={sel.allSelected(allVisibleIds)} onChange={() => sel.toggleAll(allVisibleIds)} />
          Chọn tất cả nhắc nhở đang hiển thị
        </label>
      )}
      {query && activeReminders.length === 0 && pastReminders.length === 0 && (
        <div className="note-card edu-empty">Không tìm thấy nhắc nhở nào khớp tìm kiếm.</div>
      )}

      {showForm && (
        <div className="bg-white rounded-2xl border border-ink/10 p-6 space-y-4">
          <h3 className="font-bold text-ink">{editingId ? "Sửa nhắc nhở" : "Thêm nhắc nhở mới"}</h3>
          <div>
            <label className="block text-sm font-medium text-ink mb-1">Tiêu đề *</label>
            <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="w-full px-3 py-2 border border-ink/10 rounded-xl text-sm focus:border-gold outline-none"
              placeholder="VD: Kiểm tra bài tập lớp 3A" />
          </div>
          <div>
            <label className="block text-sm font-medium text-ink mb-1">Ghi chú</label>
            <textarea value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })}
              className="w-full px-3 py-2 border border-ink/10 rounded-xl text-sm focus:border-gold outline-none resize-none"
              rows={2} placeholder="Chi tiết (tùy chọn)..." />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-ink mb-1">Thời gian nhắc *</label>
              <DateTimePicker
                value={form.remindAt}
                onChange={(v) => setForm({ ...form, remindAt: v })}
                placeholder="Chọn ngày giờ nhắc"
              />
              <p className="text-[10px] text-gray-400 mt-1">Theo giờ trên thiết bị của bạn.</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-ink mb-1">Lặp lại</label>
              <select value={form.repeat} onChange={(e) => setForm({ ...form, repeat: e.target.value })}
                className="w-full px-3 py-2 border border-ink/10 rounded-xl text-sm focus:border-gold outline-none bg-white">
                {REPEAT_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </div>
          </div>
          <div className="flex items-center gap-6 pt-1">
            <Toggle checked={form.vibrate} onChange={(v) => setForm({ ...form, vibrate: v })} label="Rung" />
            <Toggle checked={form.sound} onChange={(v) => setForm({ ...form, sound: v })} label="Âm thanh" />
          </div>
          <VibratePatternPicker
            value={form.vibratePattern}
            onChange={(v) => setForm({ ...form, vibratePattern: v })}
            enabled={form.vibrate}
          />
          <div className="flex gap-2 justify-end">
            <button onClick={() => { setShowForm(false); setEditingId(null); }} className="px-4 py-2 text-sm text-gray-500 hover:text-ink transition">Hủy</button>
            <button onClick={handleSave} disabled={saving}
              className="px-5 py-2 bg-gold text-white rounded-xl text-sm font-semibold hover:bg-gold/90 transition disabled:opacity-50">
              {saving ? "Đang lưu..." : editingId ? "Cập nhật" : "Tạo nhắc nhở"}
            </button>
          </div>
        </div>
      )}

      {!hasReminders && !query && (
        <EmptyState
          icon={<Bell />}
          title="Chưa có nhắc nhở nào"
          subtitle='Nhấn "Tạo nhắc nhở" để bắt đầu'
        />
      )}

      {activeReminders.length > 0 && (
        <div>
          <h2 className="text-sm font-semibold text-gray-500 uppercase mb-3">Sắp tới ({activeTotal})</h2>
          {mode === "grid" ? (
            <div className="edu-grid">
              {activeReminders.map((r) => {
                const status = getTimeStatus(r.remindAt, r.triggered);
                return (
                  <GridCard
                    key={r.id}
                    title={r.title}
                    badge={{ label: status.label, tone: statusTone(r) }}
                    description={r.message || undefined}
                    meta={`${formatDateTime(r.remindAt)} · ${getRepeatLabel(r.repeat)}`}
                    extra={(
                      <div className="flex items-center justify-between gap-2">
                        <Checkbox checked={sel.isSelected(r.id)} onChange={() => sel.toggle(r.id)} />
                        <span className="flex items-center gap-1.5 text-ink/40">
                          {r.vibrate !== false && <Smartphone className="w-3.5 h-3.5" />}
                          {r.sound !== false && <Bell className="w-3.5 h-3.5" />}
                        </span>
                        {renderActiveToggle(r)}
                      </div>
                    )}
                    footerActions={[
                      { label: "Sửa", icon: <IconEdit />, onClick: () => openEdit(r), tone: "blue" },
                      { label: "Xoá", icon: <IconTrash />, onClick: () => handleDelete(r.id, r.title), tone: "red" },
                    ]}
                  />
                );
              })}
            </div>
          ) : (
          <div className="space-y-2">
            {activeReminders.map((r) => {
              const status = getTimeStatus(r.remindAt, r.triggered);
              const StatusIcon = status.icon;
              return (
                <div key={r.id} className={`flex items-center gap-3 bg-white border border-ink/5 rounded-xl p-4 hover:border-ink/10 transition ${r.isActive === false ? "opacity-60" : ""}`}>
                  <Checkbox checked={sel.isSelected(r.id)} onChange={() => sel.toggle(r.id)} />
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${status.color}`}>
                    <StatusIcon className="w-5 h-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-ink text-sm truncate">{r.title}</p>
                    {r.message && <p className="text-xs text-gray-500 truncate mt-0.5">{r.message}</p>}
                    <div className="flex items-center gap-3 mt-1">
                      <span className="text-xs text-gray-400">{formatDateTime(r.remindAt)}</span>
                      {r.repeat !== "none" && (
                        <span className="text-xs text-blue-500 flex items-center gap-1">
                          <RotateCcw className="w-3 h-3" /> {getRepeatLabel(r.repeat)}
                        </span>
                      )}
                      <span className="text-xs flex items-center gap-1 text-ink/40">
                        {r.vibrate !== false && <Smartphone className="w-3 h-3" />}
                        {r.sound !== false && <Bell className="w-3 h-3" />}
                      </span>
                    </div>
                  </div>
                  {renderActiveToggle(r)}
                  <button onClick={() => openEdit(r)} className="text-gray-300 hover:text-gold transition p-1" title="Sửa">
                    <IconEdit className="w-4 h-4" />
                  </button>
                  <button onClick={() => handleDelete(r.id, r.title)} className="text-gray-300 hover:text-red-500 transition p-1" title="Xóa">
                    <IconTrash className="w-4 h-4" />
                  </button>
                </div>
              );
            })}
          </div>
          )}
          {renderSectionPagination(activePage, activeTotal, setActivePage)}
        </div>
      )}

      {pastReminders.length > 0 && (
        <div>
          <h2 className="text-sm font-semibold text-gray-500 uppercase mb-3">Đã nhắc ({pastTotal})</h2>
          {mode === "grid" ? (
            <div className="edu-grid">
              {pastReminders.map((r) => (
                <GridCard
                  key={r.id}
                  title={r.title}
                  badge={{ label: "Đã nhắc", tone: "mint" }}
                  description={r.message || undefined}
                  meta={`${formatDateTime(r.remindAt)} · ${getRepeatLabel(r.repeat)}`}
                  extra={(
                    <div className="flex items-center justify-between gap-2">
                      <Checkbox checked={sel.isSelected(r.id)} onChange={() => sel.toggle(r.id)} />
                      {renderActiveToggle(r)}
                    </div>
                  )}
                  footerActions={[
                    { label: "Xoá", icon: <IconTrash />, onClick: () => handleDelete(r.id, r.title), tone: "red" },
                  ]}
                />
              ))}
            </div>
          ) : (
          <div className="space-y-2">
            {pastReminders.map((r) => (
              <div key={r.id} className="flex items-center gap-3 bg-gray-50 border border-ink/5 rounded-xl p-4 opacity-60">
                <Checkbox checked={sel.isSelected(r.id)} onChange={() => sel.toggle(r.id)} />
                <div className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 bg-green-50 text-green-600">
                  <IconCheckCircle className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-ink text-sm truncate line-through">{r.title}</p>
                  <span className="text-xs text-gray-400">{formatDateTime(r.remindAt)}</span>
                </div>
                {renderActiveToggle(r)}
                <button onClick={() => handleDelete(r.id, r.title)} className="text-gray-300 hover:text-red-500 transition p-1" title="Xóa">
                  <IconTrash className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
          )}
          {renderSectionPagination(pastPage, pastTotal, setPastPage)}
        </div>
      )}

      <ConfirmModal {...confirmProps} />
    </div>
  );
}
