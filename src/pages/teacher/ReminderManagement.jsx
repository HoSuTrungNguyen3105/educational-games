import { useState, useEffect, useCallback } from "react";
import { Bell, Smartphone } from "lucide-react";
import { reminderService } from "../../services/api.js";
import { BulkDeleteBar, Checkbox, ConfirmModal, EmptyState, GridCard, GridToolbar, IconAdd, IconBell, IconCheckCircle, IconEdit, IconTrash, Loader, ManagementHeader, ToggleSwitch, useViewMode } from '../../components/ui';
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
  if (triggered) return { label: "Đã nhắc", color: "edu-text-green-600 edu-bg-green-50", icon: IconCheckCircle };
  const now = new Date();
  const target = new Date(remindAt);
  const diff = target - now;
  if (diff < 0) return { label: "Đến giờ!", color: "edu-text-red-600 edu-bg-red-50", icon: CircleAlert };
  if (diff < 3600000) return { label: `Còn ${Math.ceil(diff / 60000)} phút`, color: "edu-text-amber-600 edu-bg-amber-50", icon: Clock };
  if (diff < 86400000) return { label: `Còn ${Math.floor(diff / 3600000)} giờ`, color: "edu-text-blue-600 edu-bg-blue-50", icon: Clock };
  return { label: `Còn ${Math.floor(diff / 86400000)} ngày`, color: "edu-text-gray-600 edu-bg-gray-50", icon: Clock };
}

function Toggle({ checked, onChange, label }) {
  return (
    <label className="edu-flex edu-items-center edu-gap-2 edu-cursor-pointer edu-select-none">
      <button
        type="button"
        onClick={() => onChange(!checked)}
        className={`edu-relative edu-w-10 edu-h-5 edu-rounded-full edu-transition-colors ${checked ? "edu-bg-gold" : "edu-bg-gray-300"}`}
      >
        <span className={`edu-absolute edu-top-0-5 edu-left-0-5 edu-w-4 edu-h-4 edu-bg-white edu-rounded-full edu-shadow edu-transition-transform ${checked ? "edu-translate-x-5" : ""}`} />
      </button>
      <span className="edu-text-sm edu-text-ink">{label}</span>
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
      <div className="edu-flex edu-items-center edu-justify-end edu-gap-3 edu-mt-3">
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

  if (loading) return <div className="edu-flex edu-items-center edu-justify-center edu-p-12"><Loader label="Đang tải..." /></div>;

  return (
    <div className="edu-space-y-6">
      {dueAlert && (
        <div className="edu-fixed edu-inset-0 edu-z-50 edu-flex edu-items-center edu-justify-center edu-bg-black-40">
          <div className="edu-bg-white edu-rounded-2xl edu-p-6 edu-max-w-sm edu-w-full edu-mx-4-16731e edu-shadow-2xl edu-animate-popin-3s-ease">
            <div className="edu-text-center edu-mb-4">
              <div className="edu-w-16 edu-h-16 edu-rounded-full edu-bg-amber-100 edu-flex edu-items-center edu-justify-center edu-mx-auto edu-mb-3">
                <IconBell className="edu-w-8 edu-h-8 edu-text-amber-500" />
              </div>
              <h3 className="edu-text-lg edu-font-bold edu-text-ink">Nhắc nhở!</h3>
            </div>
            <div className="edu-bg-amber-50 edu-border edu-border-amber-200 edu-rounded-xl edu-p-4 edu-mb-4">
              <p className="edu-font-semibold edu-text-ink">{dueAlert.title}</p>
              {dueAlert.message && <p className="edu-text-sm edu-text-gray-600 edu-mt-1-cc2c9a">{dueAlert.message}</p>}
              <p className="edu-text-xs edu-text-gray-400 edu-mt-2-2c9310">{formatDateTime(dueAlert.remindAt)}</p>
            </div>
            <button onClick={handleDismissDue} className="edu-w-full edu-py-2-5 edu-bg-amber-500 edu-text-white edu-rounded-xl edu-font-semibold edu-hover-bg-amber-600 edu-transition">
              Đã nhớ!
            </button>
          </div>
        </div>
      )}

      <ManagementHeader subtitle="Quản lý thời gian biểu và nhắc nhở cá nhân" title="Nhắc nhở">
        <button onClick={openCreate} className="edu-flex edu-items-center edu-gap-2 edu-px-4 edu-py-2-5 edu-bg-gold edu-text-white edu-rounded-xl edu-font-semibold edu-text-sm edu-hover-bg-gold-90 edu-transition">
          <IconAdd className="edu-w-4 edu-h-4" />
          Tạo nhắc nhở
        </button>
      </ManagementHeader>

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
        <label className="edu-flex edu-items-center edu-gap-2 edu-text-sm edu-font-body edu-text-ink-70 edu-cursor-pointer">
          <Checkbox checked={sel.allSelected(allVisibleIds)} onChange={() => sel.toggleAll(allVisibleIds)} />
          Chọn tất cả nhắc nhở đang hiển thị
        </label>
      )}
      {query && activeReminders.length === 0 && pastReminders.length === 0 && (
        <div className="note-card edu-empty">Không tìm thấy nhắc nhở nào khớp tìm kiếm.</div>
      )}

      {showForm && (
        <div className="edu-bg-white edu-rounded-2xl edu-border edu-border-ink-10 edu-p-6 edu-space-y-4">
          <h3 className="edu-font-bold edu-text-ink">{editingId ? "Sửa nhắc nhở" : "Thêm nhắc nhở mới"}</h3>
          <div>
            <label className="edu-block edu-text-sm edu-font-medium edu-text-ink edu-mb-1">Tiêu đề *</label>
            <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="edu-w-full edu-px-3 edu-py-2 edu-border edu-border-ink-10 edu-rounded-xl edu-text-sm edu-focus-border-gold edu-outline-none"
              placeholder="VD: Kiểm tra bài tập lớp 3A" />
          </div>
          <div>
            <label className="edu-block edu-text-sm edu-font-medium edu-text-ink edu-mb-1">Ghi chú</label>
            <textarea value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })}
              className="edu-w-full edu-px-3 edu-py-2 edu-border edu-border-ink-10 edu-rounded-xl edu-text-sm edu-focus-border-gold edu-outline-none edu-resize-none"
              rows={2} placeholder="Chi tiết (tùy chọn)..." />
          </div>
          <div className="edu-grid edu-grid-cols-1 edu-sm-grid-cols-2 edu-gap-4">
            <div>
              <label className="edu-block edu-text-sm edu-font-medium edu-text-ink edu-mb-1">Thời gian nhắc *</label>
              <DateTimePicker
                value={form.remindAt}
                onChange={(v) => setForm({ ...form, remindAt: v })}
                placeholder="Chọn ngày giờ nhắc"
              />
              <p className="edu-text-10px edu-text-gray-400 edu-mt-1-cc2c9a">Theo giờ trên thiết bị của bạn.</p>
            </div>
            <div>
              <label className="edu-block edu-text-sm edu-font-medium edu-text-ink edu-mb-1">Lặp lại</label>
              <select value={form.repeat} onChange={(e) => setForm({ ...form, repeat: e.target.value })}
                className="edu-w-full edu-px-3 edu-py-2 edu-border edu-border-ink-10 edu-rounded-xl edu-text-sm edu-focus-border-gold edu-outline-none edu-bg-white">
                {REPEAT_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </div>
          </div>
          <div className="edu-flex edu-items-center edu-gap-6 edu-pt-1">
            <Toggle checked={form.vibrate} onChange={(v) => setForm({ ...form, vibrate: v })} label="Rung" />
            <Toggle checked={form.sound} onChange={(v) => setForm({ ...form, sound: v })} label="Âm thanh" />
          </div>
          <VibratePatternPicker
            value={form.vibratePattern}
            onChange={(v) => setForm({ ...form, vibratePattern: v })}
            enabled={form.vibrate}
          />
          <div className="edu-flex edu-gap-2 edu-justify-end">
            <button onClick={() => { setShowForm(false); setEditingId(null); }} className="edu-px-4 edu-py-2 edu-text-sm edu-text-gray-500 edu-hover-text-ink edu-transition">Hủy</button>
            <button onClick={handleSave} disabled={saving}
              className="edu-px-5 edu-py-2 edu-bg-gold edu-text-white edu-rounded-xl edu-text-sm edu-font-semibold edu-hover-bg-gold-90 edu-transition edu-disabled-opacity-50">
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
          <h2 className="edu-text-sm edu-font-semibold edu-text-gray-500 edu-uppercase edu-mb-3">Sắp tới ({activeTotal})</h2>
          {mode === "grid" ? (
            <div className="edu-management-grid">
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
                      <div className="edu-flex edu-items-center edu-justify-between edu-gap-2">
                        <Checkbox checked={sel.isSelected(r.id)} onChange={() => sel.toggle(r.id)} />
                        <span className="edu-flex edu-items-center edu-gap-1-5 edu-text-ink-40">
                          {r.vibrate !== false && <Smartphone className="edu-w-3-5 edu-h-3-5" />}
                          {r.sound !== false && <Bell className="edu-w-3-5 edu-h-3-5" />}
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
          <div className="edu-space-y-2">
            {activeReminders.map((r) => {
              const status = getTimeStatus(r.remindAt, r.triggered);
              const StatusIcon = status.icon;
              return (
                <div key={r.id} className={`edu-flex edu-items-center edu-gap-3 edu-bg-white edu-border edu-border-ink-5 edu-rounded-xl edu-p-4 edu-hover-border-ink-10 edu-transition ${r.isActive === false ? "edu-opacity-60" : ""}`}>
                  <Checkbox checked={sel.isSelected(r.id)} onChange={() => sel.toggle(r.id)} />
                  <div className={`edu-w-10 edu-h-10 edu-rounded-full edu-flex edu-items-center edu-justify-center edu-flex-shrink-0 ${status.color}`}>
                    <StatusIcon className="edu-w-5 edu-h-5" />
                  </div>
                  <div className="edu-flex-1 edu-min-w-0-179d12">
                    <p className="edu-font-semibold edu-text-ink edu-text-sm edu-truncate">{r.title}</p>
                    {r.message && <p className="edu-text-xs edu-text-gray-500 edu-truncate edu-mt-0-5-f8e47d">{r.message}</p>}
                    <div className="edu-flex edu-items-center edu-gap-3 edu-mt-1-cc2c9a">
                      <span className="edu-text-xs edu-text-gray-400">{formatDateTime(r.remindAt)}</span>
                      {r.repeat !== "none" && (
                        <span className="edu-text-xs edu-text-blue-500 edu-flex edu-items-center edu-gap-1">
                          <RotateCcw className="edu-w-3 edu-h-3" /> {getRepeatLabel(r.repeat)}
                        </span>
                      )}
                      <span className="edu-text-xs edu-flex edu-items-center edu-gap-1 edu-text-ink-40">
                        {r.vibrate !== false && <Smartphone className="edu-w-3 edu-h-3" />}
                        {r.sound !== false && <Bell className="edu-w-3 edu-h-3" />}
                      </span>
                    </div>
                  </div>
                  {renderActiveToggle(r)}
                  <button onClick={() => openEdit(r)} className="edu-text-gray-300 edu-hover-text-gold edu-transition edu-p-1" title="Sửa">
                    <IconEdit className="edu-w-4 edu-h-4" />
                  </button>
                  <button onClick={() => handleDelete(r.id, r.title)} className="edu-text-gray-300 edu-hover-text-red-500 edu-transition edu-p-1" title="Xóa">
                    <IconTrash className="edu-w-4 edu-h-4" />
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
          <h2 className="edu-text-sm edu-font-semibold edu-text-gray-500 edu-uppercase edu-mb-3">Đã nhắc ({pastTotal})</h2>
          {mode === "grid" ? (
            <div className="edu-management-grid">
              {pastReminders.map((r) => (
                <GridCard
                  key={r.id}
                  title={r.title}
                  badge={{ label: "Đã nhắc", tone: "mint" }}
                  description={r.message || undefined}
                  meta={`${formatDateTime(r.remindAt)} · ${getRepeatLabel(r.repeat)}`}
                  extra={(
                    <div className="edu-flex edu-items-center edu-justify-between edu-gap-2">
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
          <div className="edu-space-y-2">
            {pastReminders.map((r) => (
              <div key={r.id} className="edu-flex edu-items-center edu-gap-3 edu-bg-gray-50 edu-border edu-border-ink-5 edu-rounded-xl edu-p-4 edu-opacity-60">
                <Checkbox checked={sel.isSelected(r.id)} onChange={() => sel.toggle(r.id)} />
                <div className="edu-w-10 edu-h-10 edu-rounded-full edu-flex edu-items-center edu-justify-center edu-flex-shrink-0 edu-bg-green-50 edu-text-green-600">
                  <IconCheckCircle className="edu-w-5 edu-h-5" />
                </div>
                <div className="edu-flex-1 edu-min-w-0-179d12">
                  <p className="edu-font-medium edu-text-ink edu-text-sm edu-truncate edu-line-through">{r.title}</p>
                  <span className="edu-text-xs edu-text-gray-400">{formatDateTime(r.remindAt)}</span>
                </div>
                {renderActiveToggle(r)}
                <button onClick={() => handleDelete(r.id, r.title)} className="edu-text-gray-300 edu-hover-text-red-500 edu-transition edu-p-1" title="Xóa">
                  <IconTrash className="edu-w-4 edu-h-4" />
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
