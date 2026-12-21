import { useState } from 'react'
import { Eye } from 'lucide-react'
import { navigate } from '../../lib/router.js'
import { gameService, templateService } from '../../services/api.js'
import {
  CrudManagementPage, Checkbox, GhostButton, IconButton, Modal, StatusBadge, TemplateThumb,
} from '../../components/ui'

// Trang Mẫu trò chơi: logic danh sách/phân trang server/tìm kiếm/xoá hàng
// loạt nằm ở CrudManagementPage dùng chung — ở đây chỉ khai cấu hình,
// bộ lọc trạng thái/sắp xếp (deps), hành động hàng loạt đổi trạng thái
// và modal xem game đang dùng mẫu. Thêm/sửa đi sang trang form riêng.

const STATUS_BADGE = {
  published: { label: "Hoạt động", tone: "mint" },
  inactive: { label: "Đã tắt", tone: "gray" },
  draft: { label: "Bản nháp", tone: "gold" },
};
const statusBadge = (t) => STATUS_BADGE[t.status] || { label: t.status, tone: "gray" };
const typeLabel = (t) => (t.type === "play-to-win" ? "Chơi để thắng (Win)" : "Học tập (Learn)");
const updatedLabel = (t, withTime) => (t.updatedAt
  ? new Date(t.updatedAt).toLocaleDateString("vi-VN", {
      day: "2-digit", month: "2-digit", year: "numeric",
      ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
    })
  : undefined);

export default function TemplateManagement({ showToast }) {
  const [statusFilter, setStatusFilter] = useState("all");
  const [sortBy, setSortBy] = useState("name");

  // Xem danh sách game đang dùng 1 template.
  const [gamesTpl, setGamesTpl] = useState(null);
  const [gamesState, setGamesState] = useState({ loading: false, error: null, items: [] });
  const openGames = async (t) => {
    setGamesTpl(t);
    setGamesState({ loading: true, error: null, items: [] });
    try {
      const res = await gameService.list({ templateId: t._id, from: 1, to: 200 });
      setGamesState({ loading: false, error: null, items: res?.items || [] });
    } catch (e) {
      setGamesState({ loading: false, error: e.message || "Không tải được danh sách game", items: [] });
    }
  };
  const openPreview = (t) => {
    if (t.htmlUrl) window.open(t.htmlUrl, "_blank", "noopener");
  };

  const bulkStatus = (status, label) => ({
    onAction: (ids) => templateService.bulkUpdate(ids, { status }),
    formatResult: (r) => {
      const parts = [];
      if (r.updated.length) parts.push(`Đã ${label} ${r.updated.length} template`);
      if (r.failed.length) parts.push(`${r.failed.length} không thực hiện được`);
      return {
        message: parts.join("; ") || "Không có gì thay đổi",
        type: r.failed.length && !r.updated.length ? "error" : undefined,
      };
    },
  });

  return (
    <CrudManagementPage
      showToast={showToast}
      title="Mẫu trò chơi"
      subtitle="Quản lý mẫu trò chơi"
      viewKey="templates"
      itemLabel="template"
      tableCount="total"
      deps={[statusFilter, sortBy]}
      emptyForm={{}}
      fetchPaged={(range, { q }) => templateService.list(range, { q, status: statusFilter, sort: sortBy })}
      onCreate={() => navigate("/dashboard/templates/new")}
      onEditItem={(t) => navigate(`/dashboard/templates/${t._id}`)}
      onRemove={(t) => templateService.remove(t._id)}
      onBulkRemove={(ids) => templateService.bulkRemove(ids)}
      onBulkRemoveAll={() => templateService.removeAll()}
      bulkActions={[
        { key: "publish", label: "Xuất bản", ...bulkStatus("published", "xuất bản") },
        { key: "draft", label: "Về nháp", ...bulkStatus("draft", "chuyển về nháp") },
        { key: "inactive", label: "Ngừng dùng", ...bulkStatus("inactive", "ngừng dùng") },
      ]}
      formatBulkResult={(r) => {
        // Xoá tất cả trả { deleted: <số> }; xoá đã chọn trả mảng + deactivated
        // (template đang được game dùng chỉ chuyển inactive, không xoá cứng).
        if (typeof r.deleted === "number") return { message: `Đã xóa ${r.deleted} template` };
        const parts = [];
        if (r.deleted.length) parts.push(`Đã xóa ${r.deleted.length} template`);
        if (r.deactivated?.length) parts.push(`${r.deactivated.length} template đang được game dùng, đã chuyển inactive`);
        if (r.failed.length) parts.push(`${r.failed.length} không xóa được`);
        return {
          message: parts.join("; ") || "Không có gì thay đổi",
          type: r.failed.length && !r.deleted.length && !r.deactivated?.length ? "error" : undefined,
        };
      }}
      idOf={(t) => t._id}
      removeTitle="Xóa mẫu trò chơi"
      removeMessage={(t) => (t.gamesCount > 0
        ? `Template "${t.name}" đang được ${t.gamesCount} game sử dụng. Xóa sẽ chuyển template sang trạng thái inactive (đã tắt) và KHÔNG xóa các game liên quan.`
        : `Xóa template "${t.name}"?`)}
      removedMessage={(_t, result) => (result?.deactivated
        ? `Template đang được ${result.gamesCount} game dùng, đã chuyển inactive`
        : "Đã xóa mẫu trò chơi")}
      emptyLabel="Chưa có template nào."
      searchEmptyLabel="Không tìm thấy template nào khớp tìm kiếm."
      beforeTable={() => (
        <div className="flex flex-wrap gap-3">
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="note-card px-4 py-2.5 text-sm">
            <option value="all">Tất cả trạng thái</option>
            <option value="published">Hoạt động</option>
            <option value="draft">Bản nháp</option>
            <option value="inactive">Đã tắt</option>
          </select>
          <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} className="note-card px-4 py-2.5 text-sm">
            <option value="name">Tên A–Z</option>
            <option value="games">Nhiều game nhất</option>
            <option value="updated">Mới cập nhật</option>
          </select>
        </div>
      )}
      columns={[
        { header: "Ảnh", cell: (t) => <TemplateThumb thumbnail={t.thumbnail} name={t.name} ring={t.ring} size={36} /> },
        {
          header: "Tên",
          cell: (t) => (<>{t.name}<span className="ml-2 text-[11px] font-mono text-[#8A7C63]">v{t.version}</span></>),
        },
        {
          header: "Loại",
          cell: (t) => (
            <span className={`text-[11px] font-mono uppercase px-2.5 py-1 rounded-full border ${t.type === "play-to-win" ? "bg-teal/15 text-teal border-teal/30" : "bg-ticket/15 text-ticket border-ticket/30"}`}>
              {t.type === "play-to-win" ? "Win" : "Learn"}
            </span>
          ),
        },
        {
          header: "Thể loại",
          cell: (t) => (
            <span className="text-[11px] font-mono uppercase px-2.5 py-1 rounded-full border"
              style={{ color: t.ring, borderColor: t.ring + "40", backgroundColor: t.ring + "15" }}>{t.category}</span>
          ),
        },
        {
          header: "Trạng thái",
          cell: (t) => (
            <span className={`edu-grid-badge edu-grid-badge--${statusBadge(t).tone}`}>{statusBadge(t).label}</span>
          ),
        },
        {
          header: "Game dùng",
          cell: (t) => (t.gamesCount > 0 ? (
            <button onClick={() => openGames(t)} className="text-sm font-semibold text-ticket hover:underline">
              {t.gamesCount} game
            </button>
          ) : (
            <span className="text-sm text-[#8A7C63]">0 game</span>
          )),
        },
        { header: "Cập nhật", className: "px-5 py-3 text-sm text-[#8A7C63]", cell: (t) => updatedLabel(t, true) || "—" },
      ]}
      rowActions={(t) => (t.htmlUrl
        ? <IconButton title="Xem trước" onClick={() => openPreview(t)}><Eye /></IconButton>
        : null)}
      card={{
        media: (t) => <TemplateThumb thumbnail={t.thumbnail} name={t.name} ring={t.ring} size={40} className="shrink-0" />,
        title: (t) => (<>{t.name} <span className="text-[11px] font-mono font-normal text-[#8A7C63]">v{t.version}</span></>),
        badge: statusBadge,
        mono: (t) => t.category,
        meta: (t) => (t.updatedAt ? `Cập nhật: ${updatedLabel(t, false)}` : undefined),
        extra: (t, _idx, { sel }) => (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs text-[#646970]">Loại: {typeLabel(t)}</span>
              <Checkbox checked={sel.isSelected(t._id)} onChange={() => sel.toggle(t._id)} />
            </div>
            <div className="flex items-center justify-between gap-2">
              {t.gamesCount > 0 ? (
                <button onClick={() => openGames(t)} className="text-xs font-semibold text-ticket hover:underline">
                  Đang dùng: {t.gamesCount} game
                </button>
              ) : (
                <span className="text-xs text-[#646970]">Đang dùng: 0 game</span>
              )}
              {t.htmlUrl && (
                <button onClick={() => openPreview(t)} className="inline-flex items-center gap-1 text-xs font-semibold text-teal hover:underline">
                  <Eye className="w-3.5 h-3.5" /> Xem trước
                </button>
              )}
            </div>
          </div>
        ),
      }}
      afterTable={gamesTpl ? (
        <Modal onClose={() => setGamesTpl(null)}>
          <h3 className="font-display text-xl text-ink mb-1">Game đang dùng mẫu</h3>
          <p className="text-sm text-[#8A7C63] mb-4">"{gamesTpl.name}" — {gamesTpl.gamesCount || 0} game</p>
          {gamesState.loading && <p className="text-sm text-[#8A7C63] py-4">Đang tải danh sách game...</p>}
          {!gamesState.loading && gamesState.error && (
            <p className="text-sm text-ticket py-4">Không tải được danh sách game: {gamesState.error}</p>
          )}
          {!gamesState.loading && !gamesState.error && gamesState.items.length === 0 && (
            <p className="text-sm text-[#8A7C63] py-4">Chưa có game nào dùng template này.</p>
          )}
          {!gamesState.loading && !gamesState.error && gamesState.items.length > 0 && (
            <div className="max-h-[50vh] overflow-y-auto space-y-2 mb-4">
              {gamesState.items.map((g) => (
                <div key={g._id} className="note-card p-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-body text-ink truncate">{g.name}</p>
                    <p className="text-[11px] font-mono text-[#8A7C63]">{g.subject || "Khác"} · {g.questionsCount || 0} câu hỏi</p>
                  </div>
                  <StatusBadge status={g.status} />
                </div>
              ))}
            </div>
          )}
          <div className="flex justify-end">
            <GhostButton onClick={() => setGamesTpl(null)}>Đóng</GhostButton>
          </div>
        </Modal>
      ) : null}
    />
  );
}
