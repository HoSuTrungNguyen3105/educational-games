import { taskService } from "../../services/taskService.js";
import {
  CrudManagementPage, Checkbox, Modal, GhostButton, PrimaryButton, StatGrid, ErrorState,
} from "../../components/ui";
import { TaskIcon } from "../../components/tasks/index.js";
import { bulkInChunks } from "../../lib/hooks.js";
import { CheckCircle2, ClipboardList, Coins, TriangleAlert, Users } from "lucide-react";
import { formatNumberVN } from "../../lib/formatVi.js";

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
];

const TASK_SCOPES = [
  { value: "DAILY", label: "Hàng ngày" },
  { value: "WEEKLY", label: "Hàng tuần" },
  { value: "TOTAL", label: "Tổng cộng" },
];

const typeLabel = (task) => TASK_TYPES.find((t) => t.value === task.type)?.label || task.type;
const scopeLabel = (task) => TASK_SCOPES.find((s) => s.value === task.scope)?.label || task.scope;

// Icon không còn là dữ liệu nhập tay: mọi chỗ đều vẽ SVG theo `code` (xem TaskIcon.jsx).
const emptyForm = { code: "", name: "", description: "", type: "GAME_PLAYED", target: 1, rewardCoin: 10, rewardXp: 0, scope: "DAILY", gameId: null, isActive: true, sortOrder: 0 };

export default function DailyTaskManagement({ showToast }) {
  const cellCls = "edu-py-2-5 edu-px-3 edu-text-sm edu-font-mono edu-text-ink";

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
      rowClassName="edu-border-t edu-border-ink-5 edu-hover-bg-ink-0-02 edu-transition"
      emptyForm={emptyForm}
      headerActions={({ openCreate }) => (
        <PrimaryButton onClick={openCreate}>+ Tạo nhiệm vụ</PrimaryButton>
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
            <div className="edu-p-4 edu-rounded-xl edu-bg-red-50 edu-border edu-border-red-200 edu-flex edu-items-start edu-gap-3">
              <TriangleAlert className="edu-w-6 edu-h-6 edu-text-red-500 edu-shrink-0" />
              <div className="edu-text-sm edu-font-semibold edu-text-red-800">
                <p>Có cấu hình thưởng bất thường vượt trần an toàn. Hệ thống không tự xoá/sửa dữ liệu cũ; học sinh chưa nhận được thưởng của nhiệm vụ này cho tới khi admin chỉnh lại.</p>
                <ul className="edu-mt-1-cc2c9a edu-list-disc edu-pl-5 edu-font-normal">
                  {stats.rewardWarnings.slice(0, 8).map((w, i) => <li key={`${w.taskId}-${i}`}>{w.name || w.code}: {w.message}</li>)}
                </ul>
              </div>
            </div>
          )}
          {stats && !error && (stats.totalTasks ?? 0) === 0 && (
            <div className="edu-p-4 edu-rounded-xl edu-bg-amber-50 edu-border edu-border-amber-200 edu-flex edu-items-start edu-gap-3">
              <TriangleAlert className="edu-w-6 edu-h-6 edu-text-amber-500 edu-shrink-0" />
              <p className="edu-font-body edu-font-semibold edu-text-amber-800">Chưa có nhiệm vụ nào trong hệ thống — bấm “+ Tạo nhiệm vụ” để tạo nhiệm vụ đầu tiên.</p>
            </div>
          )}
        </>
      )}
      fetchPaged={async (range, { q }) => {
        const s = await taskService.adminStats({ ...range, q: q || undefined });
        return {
          items: s?.tasks || [],
          total: s?.pagination?.total ?? s?.tasks?.length ?? 0,
          pagination: s?.pagination ?? null,
          extra: s,
        };
      }}
      onSave={(form, editingId) => editingId
        ? taskService.adminUpdateTask(editingId, form)
        : taskService.adminCreateTask(form)}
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
      toForm={(task) => ({
        code: task.code || "", name: task.name, description: task.description || "",
        type: task.type, target: task.target, rewardCoin: task.rewardCoin || 0,
        rewardXp: task.rewardXp || 0, scope: task.scope || "DAILY",
        gameId: task.gameId || null, isActive: task.isActive !== false,
        sortOrder: task.sortOrder || 0,
      })}
      validate={(form) => {
        if (!form.code.trim() || !form.name.trim() || !form.type) {
          showToast("Thiếu mã, tên hoặc loại nhiệm vụ", "error");
          return "Thiếu mã, tên hoặc loại nhiệm vụ";
        }
        if (!Number.isInteger(Number(form.target)) || Number(form.target) < 1 || Number(form.target) > 10000) return "Mục tiêu phải từ 1 đến 10.000";
        if (!Number.isInteger(Number(form.rewardCoin)) || Number(form.rewardCoin) < 0 || Number(form.rewardCoin) > 1000) return "Thưởng xu tối đa 1.000";
        if (!Number.isInteger(Number(form.rewardXp)) || Number(form.rewardXp) < 0 || Number(form.rewardXp) > 1000) return "Thưởng XP tối đa 1.000";
        return null;
      }}
      describe={(task) => `nhiệm vụ "${task.name}"`}
      removeTitle="Xóa nhiệm vụ"
      messages={{ created: "Đã tạo nhiệm vụ mới!", updated: "Đã cập nhật!", removed: "Đã xóa!" }}
      emptyLabel="Chưa có dữ liệu"
      searchEmptyLabel="Không tìm thấy nhiệm vụ nào khớp tìm kiếm."
      columns={[
        {
          header: "Nhiệm vụ",
          className: "edu-py-2-5 edu-px-3 edu-text-sm edu-font-body edu-text-ink",
          cell: (task) => (
            <div className="edu-flex edu-items-center edu-gap-2">
              <TaskIcon code={task.code} type={task.type} className="edu-w-5 edu-h-5 edu-shrink-0 edu-text-ink-55" />
              <div>
                <p className="edu-font-semibold">{task.name}</p>
                <p className="edu-text-10px edu-text-8a7c63">{task.description || task.code}</p>
              </div>
            </div>
          ),
        },
        { header: "Loại", className: cellCls, cell: typeLabel },
        { header: "Phạm vi", className: cellCls, cell: scopeLabel },
        { header: "Mục tiêu", className: cellCls, cell: (task) => task.target },
        {
          header: "Thưởng",
          className: "edu-py-2-5 edu-px-3 edu-text-sm edu-font-mono edu-font-bold edu-text-gold",
          cell: (task) => (
            <span className="edu-inline-flex edu-flex-wrap edu-items-center edu-gap-1">+{formatNumberVN(Number(task.rewardCoin || 0))} <Coins className="edu-w-3-5 edu-h-3-5" />{(task.rewardWarnings || []).length > 0 && <span className="edu-rounded-full edu-bg-red-100 edu-px-2 edu-py-0-5 edu-text-10px edu-font-extrabold edu-text-red-700">Vượt trần</span>}</span>
          ),
        },
        { header: "Hoàn thành", className: cellCls, cell: (task) => task.completedCount ?? 0 },
        { header: "Đã nhận", className: "edu-py-2-5 edu-px-3 edu-text-sm edu-font-mono edu-text-teal", cell: (task) => task.claimedCount ?? 0 },
      ]}
      card={{
        media: (task) => <TaskIcon code={task.code} type={task.type} className="edu-w-8 edu-h-8 edu-shrink-0 edu-text-ink-55" />,
        title: (task) => task.name,
        badge: (task) => task.isActive !== false
          ? { label: "Đang hoạt động", tone: "mint" }
          : { label: "Đã tắt", tone: "gray" },
        mono: (task) => task.code,
        description: (task) => task.description || undefined,
        meta: (task) => `Thứ tự: ${task.sortOrder ?? 0}`,
        extra: (task, _idx, { sel }) => (
          <div className="edu-text-xs edu-text-646970 edu-space-y-0-5">
            <p>{typeLabel(task)} · {scopeLabel(task)} · Mục tiêu {task.target} · +{formatNumberVN(Number(task.rewardCoin || 0))} xu{task.rewardXp ? ` · +${task.rewardXp} XP` : ""}</p>
            {(task.rewardWarnings || []).map((w) => <p key={w} className="edu-font-bold edu-text-red-600">⚠ {w}</p>)}
            <p>Hoàn thành {task.completedCount ?? 0} · Đã nhận {task.claimedCount ?? 0}</p>
            <div className="edu-pt-1">
              <Checkbox checked={sel.isSelected(task.id)} onChange={() => sel.toggle(task.id)} label="Chọn để xóa" />
            </div>
          </div>
        ),
      }}
      renderForm={({ form, setField, editingId, saving, submit, closeModal }) => (
        <Modal onClose={() => !saving && closeModal()}>
          <div className="edu-space-y-4">
            <h3 className="edu-font-display edu-text-xl edu-text-ink">{editingId ? "Sửa nhiệm vụ" : "Tạo nhiệm vụ mới"}</h3>
            <div className="edu-grid edu-grid-cols-2 edu-gap-3">
              <div>
                <label className="edu-text-xs edu-font-mono edu-text-8a7c63 edu-uppercase edu-block edu-mb-1">Mã nhiệm vụ *</label>
                <input value={form.code} onChange={(e) => setField("code", e.target.value.toUpperCase())}
                  placeholder="VD: PLAY_5" disabled={!!editingId}
                  className="edu-w-full edu-px-4 edu-py-2-5 edu-rounded-xl edu-border edu-border-ink-15 edu-bg-paper edu-text-ink edu-text-sm edu-font-mono edu-focus-outline-none edu-focus-border-ticket edu-disabled-opacity-50" />
              </div>
              <div>
                <label className="edu-text-xs edu-font-mono edu-text-8a7c63 edu-uppercase edu-block edu-mb-1">Tên nhiệm vụ *</label>
                <input value={form.name} onChange={(e) => setField("name", e.target.value)}
                  placeholder="VD: Chơi 5 trận game"
                  className="edu-w-full edu-px-4 edu-py-2-5 edu-rounded-xl edu-border edu-border-ink-15 edu-bg-paper edu-text-ink edu-text-sm edu-font-body edu-focus-outline-none edu-focus-border-ticket" />
              </div>
            </div>
            <div>
              <label className="edu-text-xs edu-font-mono edu-text-8a7c63 edu-uppercase edu-block edu-mb-1">Mô tả</label>
              <input value={form.description} onChange={(e) => setField("description", e.target.value)}
                placeholder="Mô tả ngắn"
                className="edu-w-full edu-px-4 edu-py-2-5 edu-rounded-xl edu-border edu-border-ink-15 edu-bg-paper edu-text-ink edu-text-sm edu-font-body edu-focus-outline-none edu-focus-border-ticket" />
            </div>
            <div className="edu-grid edu-grid-cols-3 edu-gap-3">
              <div>
                <label className="edu-text-xs edu-font-mono edu-text-8a7c63 edu-uppercase edu-block edu-mb-1">Loại *</label>
                <select value={form.type} onChange={(e) => setField("type", e.target.value)}
                  className="edu-w-full edu-px-4 edu-py-2-5 edu-rounded-xl edu-border edu-border-ink-15 edu-bg-paper edu-text-ink edu-text-sm edu-font-body edu-focus-outline-none edu-focus-border-ticket">
                  {TASK_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                </select>
              </div>
              <div>
                <label className="edu-text-xs edu-font-mono edu-text-8a7c63 edu-uppercase edu-block edu-mb-1">Phạm vi *</label>
                <select value={form.scope} onChange={(e) => setField("scope", e.target.value)}
                  className="edu-w-full edu-px-4 edu-py-2-5 edu-rounded-xl edu-border edu-border-ink-15 edu-bg-paper edu-text-ink edu-text-sm edu-font-body edu-focus-outline-none edu-focus-border-ticket">
                  {TASK_SCOPES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                </select>
              </div>
              <div>
                <label className="edu-text-xs edu-font-mono edu-text-8a7c63 edu-uppercase edu-block edu-mb-1">Mục tiêu * (tối đa 10.000)</label>
                <input type="number" min="1" max="10000" step="1" value={form.target} onChange={(e) => setField("target", Number(e.target.value))}
                  className="edu-w-full edu-px-4 edu-py-2-5 edu-rounded-xl edu-border edu-border-ink-15 edu-bg-paper edu-text-ink edu-text-sm edu-font-body edu-focus-outline-none edu-focus-border-ticket" />
              </div>
            </div>
            <div className="edu-grid edu-grid-cols-2 edu-gap-3">
              <div>
                <label className="edu-text-xs edu-font-mono edu-text-8a7c63 edu-uppercase edu-block edu-mb-1">Thưởng xu (tối đa 1.000)</label>
                <input type="number" min="0" max="1000" step="1" value={form.rewardCoin} onChange={(e) => setField("rewardCoin", Number(e.target.value))}
                  className="edu-w-full edu-px-4 edu-py-2-5 edu-rounded-xl edu-border edu-border-ink-15 edu-bg-paper edu-text-ink edu-text-sm edu-font-body edu-focus-outline-none edu-focus-border-ticket" />
              </div>
              <div>
                <label className="edu-text-xs edu-font-mono edu-text-8a7c63 edu-uppercase edu-block edu-mb-1">Thưởng XP (tối đa 1.000)</label>
                <input type="number" min="0" max="1000" step="1" value={form.rewardXp} onChange={(e) => setField("rewardXp", Number(e.target.value))}
                  className="edu-w-full edu-px-4 edu-py-2-5 edu-rounded-xl edu-border edu-border-ink-15 edu-bg-paper edu-text-ink edu-text-sm edu-font-body edu-focus-outline-none edu-focus-border-ticket" />
              </div>
            </div>
            <div className="edu-flex edu-flex-wrap edu-justify-end edu-gap-3 edu-pt-2">
              <GhostButton onClick={closeModal} disabled={saving}>Hủy</GhostButton>
              <PrimaryButton onClick={submit} disabled={saving}>{saving ? "Đang lưu..." : editingId ? "Lưu thay đổi" : "Tạo mới"}</PrimaryButton>
            </div>
          </div>
        </Modal>
      )}
    />
  );
}
