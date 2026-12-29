import { useState } from 'react'
import { Button, Select, CrudManagementPage, Checkbox, Modal, StatusBadge, TemplateThumb } from "../../components/ui";
import { Eye } from 'lucide-react'
import { navigate } from '../../lib/router.js'
import { gameService, templateService } from '../../services/api.js'
import { formatDateVN, formatDateTimeVN } from "../../lib/formatVi.js";
import TemplateStoragePage from './TemplateStoragePage.jsx';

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
const hasUsableHtml = (t) => (typeof t.hasHtml === "boolean"
  ? t.hasHtml
  : Boolean(String(t.htmlUrl || "").trim() && !/^file:\/\//i.test(String(t.htmlUrl).trim()))
    || /^(coop|learning)\/[^/]+\.html$/i.test(String(t.fileName || "").trim()));
const updatedLabel = (t, withTime) => (t.updatedAt
  ? (withTime ? formatDateTimeVN(t.updatedAt) : formatDateVN(t.updatedAt))
  : undefined);

export default function TemplateManagement({ showToast, defaultTab }) {
  const [tab, setTab] = useState(() => defaultTab || (new URLSearchParams(window.location.hash.split("?")[1] || "").get("tab") === "storage" ? "storage" : "templates"));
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
    const url = String(t.htmlUrl || "").trim();
    if (url && !/^file:\/\//i.test(url)) window.open(url, "_blank", "noopener");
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

  const tabs = (
    <div className="template-storage__toolbar">
      <div className="template-storage__view-tabs" role="tablist" aria-label="Kho mẫu và lưu trữ">
        {[["templates", "Mẫu trò chơi"], ["storage", "Kho lưu trữ & cần dọn"]].map(([value, label]) => (
          <Button key={value} type="button" aria-pressed={tab === value} onClick={() => setTab(value)}
            className={`template-storage__view-tab${tab === value ? " template-storage__view-tab--active" : ""}`}>{label}</Button>
        ))}
      </div>
    </div>
  );
  if (tab === "storage") return <div>{tabs}<TemplateStoragePage showToast={showToast} embedded /></div>;
  return (
    <div>{tabs}<CrudManagementPage
      showToast={showToast}
      title="Kho mẫu & lưu trữ"
      subtitle="Mẫu trò chơi, file HTML/thumbnail và dọn bản trùng"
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
        <div className="template__crud-management-page admin-flex-row">
          <Select variant="plain" eventChange value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="template__crud-management-page--2 note-card">
            <option value="all">Tất cả trạng thái</option>
            <option value="published">Hoạt động</option>
            <option value="draft">Bản nháp</option>
            <option value="inactive">Đã tắt</option>
          </Select>
          <Select variant="plain" eventChange value={sortBy} onChange={(e) => setSortBy(e.target.value)} className="template__crud-management-page--2 note-card">
            <option value="name">Tên A–Z</option>
            <option value="games">Nhiều game nhất</option>
            <option value="updated">Mới cập nhật</option>
          </Select>
        </div>
      )}
      columns={[
        { header: "Ảnh", cell: (t) => <TemplateThumb thumbnail={t.thumbnail} name={t.name} ring={t.ring} size={36} /> },
        {
          header: "Tên",
          cell: (t) => (<>{t.name}<span className="template__crud-management-page--3 admin-muted-text">v{t.version}</span>
            {!hasUsableHtml(t) && <span className="edu-grid-badge edu-grid-badge--gold">Thiếu HTML</span>}
            {t.duplicateCount > 1 && <span className="edu-grid-badge edu-grid-badge--gray">Trùng ×{t.duplicateCount}</span>}</>),
        },
        {
          header: "Loại",
          cell: (t) => (
            <span className={`template__crud-management-page--4 admin-pill ${t.type === "play-to-win" ? "template__crud-management-page--5 admin-bg-surface admin-accent-surface" : "template__crud-management-page--6 admin-border-ticket admin-bg-surface admin-accent-surface"}`}>
              {t.type === "play-to-win" ? "Win" : "Learn"}
            </span>
          ),
        },
        {
          header: "Thể loại",
          cell: (t) => (
            <span className="template__crud-management-page--4 admin-pill"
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
            <Button onClick={() => openGames(t)} className="template__crud-management-page--7">
              {t.gamesCount} game
            </Button>
          ) : (
            <span className="template__crud-management-page--8 admin-muted-text">0 game</span>
          )),
        },
        { header: "Cập nhật", className: "template__crud-management-page--9 admin-muted-text", cell: (t) => updatedLabel(t, true) || "—" },
      ]}
      rowActions={(t) => (String(t.htmlUrl || "").trim() && !/^file:\/\//i.test(String(t.htmlUrl).trim())
        ? <Button variant="icon" title="Xem trước" onClick={() => openPreview(t)}><Eye /></Button>
        : null)}
      card={{
        media: (t) => <TemplateThumb thumbnail={t.thumbnail} name={t.name} ring={t.ring} size={40} className="template__crud-management-page--10" />,
        title: (t) => (<>{t.name} <span className="template__crud-management-page--11 admin-muted-text">v{t.version}</span></>),
        badge: statusBadge,
        mono: (t) => t.category,
        meta: (t) => [
          !hasUsableHtml(t) ? "Thiếu HTML — ẩn khỏi picker tạo game" : null,
          t.duplicateCount > 1 ? `Trùng ${t.duplicateCount} bản — picker chỉ hiện 1` : null,
          t.updatedAt ? `Cập nhật: ${updatedLabel(t, false)}` : null,
        ].filter(Boolean).join(" · ") || undefined,
        extra: (t, _idx, { sel }) => (
          <div className="template__crud-management-page--12">
            <div className="template__crud-management-page--13 admin-flex-row">
              <span className="template__crud-management-page--14">Loại: {typeLabel(t)}</span>
              <Checkbox checked={sel.isSelected(t._id)} onChange={() => sel.toggle(t._id)} />
            </div>
            <div className="template__crud-management-page--13 admin-flex-row">
              {t.gamesCount > 0 ? (
                <Button onClick={() => openGames(t)} className="template__crud-management-page--15">
                  Đang dùng: {t.gamesCount} game
                </Button>
              ) : (
                <span className="template__crud-management-page--14">Đang dùng: 0 game</span>
              )}
              {String(t.htmlUrl || "").trim() && !/^file:\/\//i.test(String(t.htmlUrl).trim()) && (
                <Button onClick={() => openPreview(t)} className="template__crud-management-page--16">
                  <Eye className="template__crud-management-page--17" /> Xem trước
                </Button>
              )}
            </div>
          </div>
        ),
      }}
      afterTable={gamesTpl ? (
        <Modal onClose={() => setGamesTpl(null)}>
          <h3 className="template__crud-management-page--18">Game đang dùng mẫu</h3>
          <p className="template__crud-management-page--19 admin-muted-text">"{gamesTpl.name}" — {gamesTpl.gamesCount || 0} game</p>
          {gamesState.loading && <p className="template__crud-management-page--20 admin-muted-text">Đang tải danh sách game...</p>}
          {!gamesState.loading && gamesState.error && (
            <p className="template__crud-management-page--21">Không tải được danh sách game: {gamesState.error}</p>
          )}
          {!gamesState.loading && !gamesState.error && gamesState.items.length === 0 && (
            <p className="template__crud-management-page--20 admin-muted-text">Chưa có game nào dùng template này.</p>
          )}
          {!gamesState.loading && !gamesState.error && gamesState.items.length > 0 && (
            <div className="template__crud-management-page--22">
              {gamesState.items.map((g) => (
                <div key={g._id} className="template__crud-management-page--23 admin-flex-row note-card">
                  <div className="template__crud-management-page--24 admin-min-width-zero">
                    <p className="template__crud-management-page--25">{g.name}</p>
                    <p className="template__crud-management-page--26 admin-muted-text">{g.subject || "Khác"} · {g.questionsCount || 0} câu hỏi</p>
                  </div>
                  <StatusBadge status={g.status} />
                </div>
              ))}
            </div>
          )}
          <div className="template__crud-management-page--27 admin-flex-row">
            <Button variant="ghost" onClick={() => setGamesTpl(null)}>Đóng</Button>
          </div>
        </Modal>
      ) : null}
    />
  </div>
  );
}
