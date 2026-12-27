import { taskService } from "../../services/taskService.js";
import { CrudManagementPage, Checkbox, Modal, StatGrid, ErrorState, Button, Input, Select } from "../../components/ui";
import { TaskIcon } from "../../components/tasks/index.js";
import { bulkInChunks } from "../../lib/hooks.js";
import { CheckCircle2, ClipboardList, Coins, TriangleAlert, Users } from "lucide-react";
import { formatNumberVN } from "../../lib/formatVi.js";
import { isRareTask, normalizeRareTask, RARE_TASK_CODE } from "../../lib/spinWheel.js";

// Trang Nhiệm vụ: logic danh sách/phân trang server/tìm kiếm/xoá hàng
// loạt nằm ở CrudManagementPage dùng chung — ở đây chỉ khai cấu hình,
// khối thống kê (extra của payload /tasks/admin/stats) và form riêng.
// "Xóa tất cả" không có endpoint riêng: nạp lại toàn bộ id rồi bulk.

const TASK_TYPES = [
  { value: "GAME_PLAYED", label: "Chơi game" },
  { value: "QUESTION_ANSWERED", label: "Trả lời câu hỏi" },
  { value: "ANSWER_CORRECT", label: "Trả lời đúng" },
  { value: "XP_EARNED", label: "Kiếm XP" },
  { value: "GAME_WON", label: "Thắng game" },
  { value: "LOGIN", label: "Đăng nhập" },
  { value: "SPIN", label: "Quay vòng may mắn" },
];

const TASK_SCOPES = [
  { value: "DAILY", label: "Hàng ngày" },
  { value: "WEEKLY", label: "Hàng tuần" },
  { value: "TOTAL", label: "Tổng cộng" },
];

const typeLabel = (task) => TASK_TYPES.find((t) => t.value === task.type)?.label || task.type;
const scopeLabel = (task) => TASK_SCOPES.find((s) => s.value === task.scope)?.label || task.scope;

// PLAY_23 legacy: mọi bề mặt admin (bảng/thẻ/form/cảnh báo/xoá) hiện
// "Phần thưởng hiếm — Thắng lớn vòng quay" + 100 xu + badge HIẾM, kể cả
// khi API cũ còn trả tên mã thô/thưởng 1.000.000 (normalizeRareTask).
const RareBadge = () => <span className="daily-task__rare-badge">HIẾM</span>;

// Icon không còn là dữ liệu nhập tay: mọi chỗ đều vẽ SVG theo `code` (xem TaskIcon.jsx).
const emptyForm = { code: "", name: "", description: "", type: "GAME_PLAYED", target: 1, rewardCoin: 10, rewardXp: 0, scope: "DAILY", gameId: null, isActive: true, sortOrder: 0 };

export default function DailyTaskManagement({ showToast }) {
  const cellCls = "daily-task__cell";

  return (
    <CrudManagementPage
      showToast={showToast}
      title="Nhiệm vụ"
      subtitle="Quản trị"
      viewKey="Danh sách nhiệm vụ"
      itemLabel="nhiệm vụ"
      tableTitle="Danh sách nhiệm vụ"
      tableCount="total"
      hideCreateInTable
      actions="text"
      actionsHeader="Thao tác"
      rowClassName="daily-task__crud-management-page"
      emptyForm={emptyForm}
      headerActions={({ openCreate }) => (
        <Button variant="primary" onClick={openCreate}>+ Tạo nhiệm vụ</Button>
      )}
      beforeTable={({ extra: stats, error, load }) => (
        <>
          {/* Khối thống kê có trạng thái riêng: lỗi thì báo lỗi + Thử lại
              ngay tại đây thay vì kẹt "..." mãi. */}
          {error && !stats && (
            <ErrorState title="Không tải được thống kê nhiệm vụ" subtitle={error} onRetry={load} />
          )}
          <StatGrid stats={[
            { label: "Người tham gia", value: stats?.totalParticipants ?? (error ? "—" : "..."), icon: <Users /> },
            { label: "Lượt nhận thưởng", value: stats?.totalClaimed ?? (error ? "—" : "..."), icon: <CheckCircle2 /> },
            { label: "Xu đã phát", value: stats?.totalCoinsAwarded != null ? formatNumberVN(stats.totalCoinsAwarded) : (error ? "—" : "..."), icon: <Coins /> },
            { label: "Nhiệm vụ", value: stats?.totalTasks ?? (error ? "—" : "..."), icon: <ClipboardList /> },
          ]} />
          {(stats?.rewardWarnings || []).length > 0 && (
            <div className="daily-task__crud-management-page--2 admin-border-danger admin-flex-row admin-bg-surface admin-accent-surface">
              <TriangleAlert className="daily-task__crud-management-page--3" />
              <div className="daily-task__crud-management-page--4">
                <p>Có cấu hình thưởng bất thường vượt trần an toàn. Hệ thống không tự xoá/sửa dữ liệu cũ; học sinh chưa nhận được thưởng của nhiệm vụ này cho tới khi admin chỉnh lại.</p>
                <ul className="daily-task__crud-management-page--5">
                  {stats.rewardWarnings.slice(0, 8).map((w, i) => <li key={`${w.taskId}-${i}`}>{w.name || w.code}: {w.message}</li>)}
                </ul>
              </div>
            </div>
          )}
          {stats && !error && (stats.totalTasks ?? 0) === 0 && (
            <div className="daily-task__crud-management-page--6 admin-flex-row admin-bg-surface admin-accent-surface">
              <TriangleAlert className="daily-task__crud-management-page--7" />
              <p className="daily-task__crud-management-page--8">Chưa có nhiệm vụ nào trong hệ thống — bấm “+ Tạo nhiệm vụ” để tạo nhiệm vụ đầu tiên.</p>
            </div>
          )}
        </>
      )}
      fetchPaged={async (range, { q }) => {
        const s = await taskService.adminStats({ ...range, q: q || undefined });
        const extra = s ? {
          ...s,
          rewardWarnings: (s.rewardWarnings || []).filter((w) => w.code !== RARE_TASK_CODE),
        } : s;
        return {
          items: (s?.tasks || []).map(normalizeRareTask),
          total: s?.pagination?.total ?? s?.tasks?.length ?? 0,
          pagination: s?.pagination ?? null,
          extra,
        };
      }}
      onSave={(form, editingId) => {
        const payload = form.code === RARE_TASK_CODE
          ? { ...form, name: "Phần thưởng hiếm — Thắng lớn vòng quay", rewardCoin: 100 }
          : form;
        return editingId
          ? taskService.adminUpdateTask(editingId, payload)
          : taskService.adminCreateTask(payload);
      }}
      onRemove={(task) => taskService.adminDeleteTask(task.id)}
      onBulkRemove={(ids) => taskService.bulkRemoveAdmin(ids)}
      onBulkRemoveAll={async () => {
        // Danh sách đang hiển thị chỉ là một đoạn — "Xóa tất cả" nạp lại
        // toàn bộ id bằng lời gọi không tham số rồi bulk theo lô.
        const full = await taskService.adminStats();
        const ids = (full?.tasks || []).map((t) => t.id);
        if (!ids.length) return { deleted: [], failed: [] };
        return bulkInChunks(ids, (chunk) => taskService.bulkRemoveAdmin(chunk));
      }}
      formatBulkResult={(r) => {
        if (!r.deleted.length && !r.failed.length) return null;
        if (r.failed.length) {
          return {
            message: `Đã xóa ${r.deleted.length} nhiệm vụ, ${r.failed.length} không xóa được`,
            type: r.deleted.length ? "info" : "error",
          };
        }
        return { message: `Đã xóa ${r.deleted.length} nhiệm vụ`, type: "success" };
      }}
      toForm={(rawTask) => { const task = normalizeRareTask(rawTask); return ({
        code: task.code || "", name: task.name, description: task.description || "",
        type: task.type, target: task.target, rewardCoin: task.rewardCoin || 0,
        rewardXp: task.rewardXp || 0, scope: task.scope || "DAILY",
        gameId: task.gameId || null, isActive: task.isActive !== false,
        sortOrder: task.sortOrder || 0,
      }); }}
      validate={(form) => {
        if (!form.code.trim() || !form.name.trim() || !form.type) {
          showToast("Thiếu mã, tên hoặc loại nhiệm vụ", "error");
          return "Thiếu mã, tên hoặc loại nhiệm vụ";
        }
        if (!Number.isInteger(Number(form.target)) || Number(form.target) < 1 || Number(form.target) > 10000) return "Mục tiêu phải từ 1 đến 10.000";
        if (form.code !== RARE_TASK_CODE && (!Number.isInteger(Number(form.rewardCoin)) || Number(form.rewardCoin) < 0 || Number(form.rewardCoin) > 1000)) return "Thưởng xu tối đa 1.000";
        if (!Number.isInteger(Number(form.rewardXp)) || Number(form.rewardXp) < 0 || Number(form.rewardXp) > 1000) return "Thưởng XP tối đa 1.000";
        return null;
      }}
      describe={(task) => `nhiệm vụ "${normalizeRareTask(task).name}"${isRareTask(task) ? " (HIẾM)" : ""}`}
      removeTitle="Xóa nhiệm vụ"
      messages={{ created: "Đã tạo nhiệm vụ mới!", updated: "Đã cập nhật!", removed: "Đã xóa!" }}
      emptyLabel="Chưa có dữ liệu"
      searchEmptyLabel="Không tìm thấy nhiệm vụ nào khớp tìm kiếm."
      columns={[
        {
          header: "Nhiệm vụ",
          className: "daily-task__crud-management-page--9",
          cell: (task) => (
            <div className="daily-task__crud-management-page--10 admin-flex-row">
              <TaskIcon code={task.code} type={task.type} className="daily-task__crud-management-page--11 admin-muted-text" />
              <div>
                <p className="daily-task__crud-management-page--12">{normalizeRareTask(task).name} {isRareTask(task) && <RareBadge />}</p>
                <p className="daily-task__crud-management-page--13 admin-muted-text">{normalizeRareTask(task).description || task.code}</p>
              </div>
            </div>
          ),
        },
        { header: "Loại", className: cellCls, cell: typeLabel },
        { header: "Phạm vi", className: cellCls, cell: scopeLabel },
        { header: "Mục tiêu", className: cellCls, cell: (task) => task.target },
        {
          header: "Thưởng",
          className: "daily-task__crud-management-page--14",
          cell: (task) => (
            <span className="daily-task__crud-management-page--15">+{formatNumberVN(Number(normalizeRareTask(task).rewardCoin || 0))} <Coins className="daily-task__crud-management-page--16" />{isRareTask(task) ? <RareBadge /> : (task.rewardWarnings || []).length > 0 && <span className="daily-task__crud-management-page--17 admin-bg-surface admin-accent-surface admin-pill">Vượt trần</span>}</span>
          ),
        },
        { header: "Hoàn thành", className: cellCls, cell: (task) => task.completedCount ?? 0 },
        { header: "Đã nhận", className: "daily-task__crud-management-page--18", cell: (task) => task.claimedCount ?? 0 },
      ]}
      card={{
        media: (task) => <TaskIcon code={task.code} type={task.type} className="daily-task__crud-management-page--19 admin-muted-text" />,
        title: (task) => normalizeRareTask(task).name,
        badge: (task) => isRareTask(task)
          ? { label: "HIẾM · 100 xu", tone: "red" }
          : task.isActive !== false
            ? { label: "Đang hoạt động", tone: "mint" }
            : { label: "Đã tắt", tone: "gray" },
        mono: (task) => task.code,
        description: (task) => normalizeRareTask(task).description || undefined,
        meta: (task) => `Thứ tự: ${task.sortOrder ?? 0}`,
        extra: (task, _idx, { sel }) => (
          <div className="daily-task__crud-management-page--20">
            <p>{typeLabel(task)} · {scopeLabel(task)} · Mục tiêu {task.target} · +{formatNumberVN(Number(normalizeRareTask(task).rewardCoin || 0))} xu{task.rewardXp ? ` · +${task.rewardXp} XP` : ""} {isRareTask(task) && <RareBadge />}</p>
            {!isRareTask(task) && (task.rewardWarnings || []).map((w) => <p key={w} className="daily-task__crud-management-page--21">⚠ {w}</p>)}
            <p>Hoàn thành {task.completedCount ?? 0} · Đã nhận {task.claimedCount ?? 0}</p>
            <div className="daily-task__crud-management-page--22">
              <Checkbox checked={sel.isSelected(task.id)} onChange={() => sel.toggle(task.id)} label="Chọn để xóa" />
            </div>
          </div>
        ),
      }}
      renderForm={({ form, setField, editingId, saving, submit, closeModal }) => (
        <Modal onClose={() => !saving && closeModal()}>
          <div className="daily-task__crud-management-page--23">
            <h3 className="daily-task__crud-management-page--24">{editingId ? "Sửa nhiệm vụ" : "Tạo nhiệm vụ mới"} {form.code === RARE_TASK_CODE && <RareBadge />}</h3>
            {form.code === RARE_TASK_CODE && (
              <p className="daily-task__rare-note">Phần thưởng hiếm của vòng quay: thưởng cố định <b>100 xu</b>, rất khó quay trúng. Tên/thưởng cũ (nếu có) sẽ được chuẩn hoá khi lưu.</p>
            )}
            <div className="daily-task__crud-management-page--25">
              <div>
                <label className="daily-task__crud-management-page--26 admin-muted-text">Mã nhiệm vụ *</label>
                <Input variant="plain" eventChange value={form.code} onChange={(e) => setField("code", e.target.value.toUpperCase())}
                  placeholder="VD: PLAY_5" disabled={!!editingId}
                  className="daily-task__crud-management-page--27 admin-paper-surface admin-bg-surface" />
              </div>
              <div>
                <label className="daily-task__crud-management-page--26 admin-muted-text">Tên nhiệm vụ *</label>
                <Input variant="plain" eventChange value={form.name} onChange={(e) => setField("name", e.target.value)}
                  placeholder="VD: Chơi 5 trận game"
                  className="daily-task__crud-management-page--28 admin-paper-surface admin-bg-surface" />
              </div>
            </div>
            <div>
              <label className="daily-task__crud-management-page--26 admin-muted-text">Mô tả</label>
              <Input variant="plain" eventChange value={form.description} onChange={(e) => setField("description", e.target.value)}
                placeholder="Mô tả ngắn"
                className="daily-task__crud-management-page--28 admin-paper-surface admin-bg-surface" />
            </div>
            <div className="daily-task__crud-management-page--29">
              <div>
                <label className="daily-task__crud-management-page--26 admin-muted-text">Loại *</label>
                <Select variant="plain" eventChange value={form.type} onChange={(e) => setField("type", e.target.value)}
                  className="daily-task__crud-management-page--28 admin-paper-surface admin-bg-surface">
                  {TASK_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                </Select>
              </div>
              <div>
                <label className="daily-task__crud-management-page--26 admin-muted-text">Phạm vi *</label>
                <Select variant="plain" eventChange value={form.scope} onChange={(e) => setField("scope", e.target.value)}
                  className="daily-task__crud-management-page--28 admin-paper-surface admin-bg-surface">
                  {TASK_SCOPES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                </Select>
              </div>
              <div>
                <label className="daily-task__crud-management-page--26 admin-muted-text">Mục tiêu * (tối đa 10.000)</label>
                <Input variant="plain" eventChange type="number" min="1" max="10000" step="1" value={form.target} onChange={(e) => setField("target", Number(e.target.value))}
                  className="daily-task__crud-management-page--28 admin-paper-surface admin-bg-surface" />
              </div>
            </div>
            <div className="daily-task__crud-management-page--25">
              <div>
                <label className="daily-task__crud-management-page--26 admin-muted-text">Thưởng xu (tối đa 1.000)</label>
                <Input variant="plain" eventChange type="number" min="0" max="1000" step="1" value={form.code === RARE_TASK_CODE ? 100 : form.rewardCoin} disabled={form.code === RARE_TASK_CODE} onChange={(e) => setField("rewardCoin", Number(e.target.value))}
                  className="daily-task__crud-management-page--28 admin-paper-surface admin-bg-surface" />
              </div>
              <div>
                <label className="daily-task__crud-management-page--26 admin-muted-text">Thưởng XP (tối đa 1.000)</label>
                <Input variant="plain" eventChange type="number" min="0" max="1000" step="1" value={form.rewardXp} onChange={(e) => setField("rewardXp", Number(e.target.value))}
                  className="daily-task__crud-management-page--28 admin-paper-surface admin-bg-surface" />
              </div>
            </div>
            <div className="daily-task__crud-management-page--30 admin-flex-row">
              <Button variant="ghost" onClick={closeModal} disabled={saving}>Hủy</Button>
              <Button variant="primary" onClick={submit} disabled={saving}>{saving ? "Đang lưu..." : editingId ? "Lưu thay đổi" : "Tạo mới"}</Button>
            </div>
          </div>
        </Modal>
      )}
    />
  );
}
