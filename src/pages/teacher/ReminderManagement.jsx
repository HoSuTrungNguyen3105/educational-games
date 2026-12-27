import { useState, useEffect, useCallback } from "react";
import { Bell, Smartphone } from "lucide-react";
import { reminderService } from "../../services/api.js";
import { Button, Input, Select, BulkDeleteBar, Checkbox, ConfirmModal, EmptyState, GridCard, GridToolbar, IconAdd, IconBell, IconCheckCircle, IconEdit, IconTrash, Loader, ManagementHeader, ToggleSwitch, useViewMode } from "../../components/ui";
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
  if (triggered) return { label: "Đã nhắc", color: "reminder__color admin-bg-surface admin-accent-surface", icon: IconCheckCircle };
  const now = new Date();
  const target = new Date(remindAt);
  const diff = target - now;
  if (diff < 0) return { label: "Đến giờ!", color: "reminder__color--2 admin-bg-surface admin-accent-surface", icon: CircleAlert };
  if (diff < 3600000) return { label: `Còn ${Math.ceil(diff / 60000)} phút`, color: "reminder__color--3 admin-bg-surface admin-accent-surface", icon: Clock };
  if (diff < 86400000) return { label: `Còn ${Math.floor(diff / 3600000)} giờ`, color: "reminder__color--4 admin-bg-surface admin-accent-surface", icon: Clock };
  return { label: `Còn ${Math.floor(diff / 86400000)} ngày`, color: "reminder__color--5 admin-bg-surface", icon: Clock };
}

function Toggle({ checked, onChange, label }) {
  return (
    <label className="reminder__label admin-flex-row">
      <Button
        type="button"
        onClick={() => onChange(!checked)}
        className={`reminder__button admin-relative admin-pill ${checked ? "reminder__button--2 admin-bg-surface admin-accent-surface" : "reminder__button--3 admin-bg-surface"}`}
      >
        <span className={`reminder__badge admin-flat-shadow admin-bg-surface admin-pill ${checked ? "reminder__text" : ""}`} />
      </Button>
      <span className="reminder__text--2">{label}</span>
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
      <div className="reminder__layout admin-flex-row">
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

  if (loading) return <div className="reminder__layout--2 admin-flex-row"><Loader label="Đang tải..." /></div>;

  return (
    <div className="reminder__block">
      {dueAlert && (
        <div className="reminder__layout--3 admin-flex-row admin-bg-surface admin-accent-surface">
          <div className="reminder__panel admin-flat-shadow admin-bg-surface">
            <div className="reminder__text--3">
              <div className="reminder__layout--4 admin-flex-row admin-bg-surface admin-accent-surface admin-pill">
                <IconBell className="reminder__icon-bell" />
              </div>
              <h3 className="reminder__subsection-title">Nhắc nhở!</h3>
            </div>
            <div className="reminder__panel--2 admin-bg-surface admin-accent-surface">
              <p className="reminder__text--4">{dueAlert.title}</p>
              {dueAlert.message && <p className="reminder__text--5">{dueAlert.message}</p>}
              <p className="reminder__text--6">{formatDateTime(dueAlert.remindAt)}</p>
            </div>
            <Button onClick={handleDismissDue} className="reminder__button--4 admin-white-text admin-bg-surface admin-accent-surface">
              Đã nhớ!
            </Button>
          </div>
        </div>
      )}

      <ManagementHeader subtitle="Quản lý thời gian biểu và nhắc nhở cá nhân" title="Nhắc nhở">
        <Button onClick={openCreate} className="reminder__button--5 admin-flex-row admin-white-text admin-bg-surface admin-accent-surface">
          <IconAdd className="reminder__icon-add" />
          Tạo nhắc nhở
        </Button>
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
        <label className="reminder__label--2 admin-muted-text admin-flex-row">
          <Checkbox checked={sel.allSelected(allVisibleIds)} onChange={() => sel.toggleAll(allVisibleIds)} />
          Chọn tất cả nhắc nhở đang hiển thị
        </label>
      )}
      {query && activeReminders.length === 0 && pastReminders.length === 0 && (
        <div className="note-card edu-empty">Không tìm thấy nhắc nhở nào khớp tìm kiếm.</div>
      )}

      {showForm && (
        <div className="reminder__panel--3 admin-bg-surface">
          <h3 className="reminder__subsection-title--2">{editingId ? "Sửa nhắc nhở" : "Thêm nhắc nhở mới"}</h3>
          <div>
            <label className="reminder__label--3">Tiêu đề *</label>
            <Input variant="plain" eventChange value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="reminder__field"
              placeholder="VD: Kiểm tra bài tập lớp 3A" />
          </div>
          <div>
            <label className="reminder__label--3">Ghi chú</label>
            <Input type="textarea" variant="plain" eventChange value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })}
              className="reminder__textarea"
              rows={2} placeholder="Chi tiết (tùy chọn)..." />
          </div>
          <div className="reminder__grid">
            <div>
              <label className="reminder__label--3">Thời gian nhắc *</label>
              <DateTimePicker
                value={form.remindAt}
                onChange={(v) => setForm({ ...form, remindAt: v })}
                placeholder="Chọn ngày giờ nhắc"
              />
              <p className="reminder__text--7">Theo giờ trên thiết bị của bạn.</p>
            </div>
            <div>
              <label className="reminder__label--3">Lặp lại</label>
              <Select variant="plain" eventChange value={form.repeat} onChange={(e) => setForm({ ...form, repeat: e.target.value })}
                className="reminder__select admin-bg-surface">
                {REPEAT_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </Select>
            </div>
          </div>
          <div className="reminder__layout--5 admin-flex-row">
            <Toggle checked={form.vibrate} onChange={(v) => setForm({ ...form, vibrate: v })} label="Rung" />
            <Toggle checked={form.sound} onChange={(v) => setForm({ ...form, sound: v })} label="Âm thanh" />
          </div>
          <VibratePatternPicker
            value={form.vibratePattern}
            onChange={(v) => setForm({ ...form, vibratePattern: v })}
            enabled={form.vibrate}
          />
          <div className="reminder__layout--6 admin-flex-row">
            <Button onClick={() => { setShowForm(false); setEditingId(null); }} className="reminder__button--6">Hủy</Button>
            <Button onClick={handleSave} disabled={saving}
              className="reminder__button--7 admin-white-text admin-bg-surface admin-accent-surface">
              {saving ? "Đang lưu..." : editingId ? "Cập nhật" : "Tạo nhắc nhở"}
            </Button>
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
          <h2 className="reminder__section-title">Sắp tới ({activeTotal})</h2>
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
                      <div className="reminder__grid-card admin-flex-row">
                        <Checkbox checked={sel.isSelected(r.id)} onChange={() => sel.toggle(r.id)} />
                        <span className="reminder__grid-card--2 admin-muted-text admin-flex-row">
                          {r.vibrate !== false && <Smartphone className="reminder__grid-card--3" />}
                          {r.sound !== false && <Bell className="reminder__grid-card--3" />}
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
          <div className="reminder__block--2">
            {activeReminders.map((r) => {
              const status = getTimeStatus(r.remindAt, r.triggered);
              const StatusIcon = status.icon;
              return (
                <div key={r.id} className={`reminder__layout--7 admin-flex-row admin-bg-surface ${r.isActive === false ? "reminder__block--3" : ""}`}>
                  <Checkbox checked={sel.isSelected(r.id)} onChange={() => sel.toggle(r.id)} />
                  <div className={`reminder__layout--8 admin-flex-row admin-pill ${status.color}`}>
                    <StatusIcon className="reminder__status-icon" />
                  </div>
                  <div className="reminder__block--4 admin-flex-grow admin-min-width-zero">
                    <p className="reminder__text--8">{r.title}</p>
                    {r.message && <p className="reminder__text--9">{r.message}</p>}
                    <div className="reminder__layout--9 admin-flex-row">
                      <span className="reminder__text--10">{formatDateTime(r.remindAt)}</span>
                      {r.repeat !== "none" && (
                        <span className="reminder__text--11 admin-flex-row">
                          <RotateCcw className="reminder__rotate-ccw" /> {getRepeatLabel(r.repeat)}
                        </span>
                      )}
                      <span className="reminder__text--12 admin-muted-text admin-flex-row">
                        {r.vibrate !== false && <Smartphone className="reminder__smartphone" />}
                        {r.sound !== false && <Bell className="reminder__bell" />}
                      </span>
                    </div>
                  </div>
                  {renderActiveToggle(r)}
                  <Button onClick={() => openEdit(r)} className="reminder__button--8" title="Sửa">
                    <IconEdit className="reminder__icon-edit" />
                  </Button>
                  <Button onClick={() => handleDelete(r.id, r.title)} className="reminder__button--9" title="Xóa">
                    <IconTrash className="reminder__icon-trash" />
                  </Button>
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
          <h2 className="reminder__section-title">Đã nhắc ({pastTotal})</h2>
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
                    <div className="reminder__grid-card admin-flex-row">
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
          <div className="reminder__block--2">
            {pastReminders.map((r) => (
              <div key={r.id} className="reminder__layout--10 admin-flex-row admin-bg-surface">
                <Checkbox checked={sel.isSelected(r.id)} onChange={() => sel.toggle(r.id)} />
                <div className="reminder__layout--11 admin-flex-row admin-bg-surface admin-accent-surface admin-pill">
                  <IconCheckCircle className="reminder__icon-check-circle" />
                </div>
                <div className="reminder__block--4 admin-flex-grow admin-min-width-zero">
                  <p className="reminder__text--13">{r.title}</p>
                  <span className="reminder__text--10">{formatDateTime(r.remindAt)}</span>
                </div>
                {renderActiveToggle(r)}
                <Button onClick={() => handleDelete(r.id, r.title)} className="reminder__button--9" title="Xóa">
                  <IconTrash className="reminder__icon-trash" />
                </Button>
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
