// pages/teacher/AiChatHistoryPage.jsx
//
// Trang "Lịch sử hỏi AI" — CHỈ admin: xem MỌI lượt hỏi–đáp AI của mọi
// người dùng (server ghi ngầm sau mỗi lượt chat thành công, xem
// aiChatLogService phía Backend). Lọc theo từ khoá trong câu hỏi, username,
// vai trò, loại lượt và khoảng ngày; bấm vào một dòng để xem toàn văn câu
// hỏi + câu trả lời + nguồn bài học. Nút "Xóa theo bộ lọc" dọn lịch sử
// đúng phạm vi đang lọc (server bắt buộc có điều kiện ngày hoặc userId và
// ghi audit cho mỗi lần xóa). Trong chi tiết mỗi bản ghi có nút "Dạy lại
// AI" → sang Tab Đính chính kiến thức của AI Studio kèm prefill chủ đề
// (REFACTOR_AI_STUDIO.md mục 3; đặt ở mọi bản ghi vì hệ thống chưa có
// dữ liệu đánh giá 👍/👎 để lọc như đặc tả mô tả).
//
// Bố cục + phân trang theo mẫu mục Nhật ký trong AdminSettings (bộ UI dùng
// chung: Input/Select/GhostButton/PrimaryButton/ConfirmModal/EmptyState).

import { useCallback, useEffect, useState } from "react";
import { GraduationCap, History, RefreshCw, Search, Trash2 } from "lucide-react";
import { BulkDeleteBar, Checkbox, ConfirmModal, EmptyState, Input, Loader, Modal, Select, Button } from "../../components/ui";
import { useBulkSelection, bulkInChunks } from "../../lib/hooks.js";
import AiMarkdown from "../../components/ai/AiMarkdown.jsx";
import { bulkDeleteChatLogs, deleteChatLogs, listChatLogs } from "../../services/aiApi.js";
import { getRoleLabel } from "../../config/roles.js";
import { navigate } from "../../lib/router.js";

const PAGE_SIZE = 20;

const ROLE_OPTIONS = [
  { value: "", label: "Mọi vai trò" },
  { value: "student", label: "Học sinh" },
  { value: "teacher", label: "Giáo viên" },
  { value: "admin", label: "Quản trị" },
];
const KIND_OPTIONS = [
  { value: "", label: "Mọi loại lượt" },
  { value: "chat", label: "Chat thường" },
  { value: "admin_query", label: "Tra cứu quản trị" },
  { value: "playground", label: "Kiểm thử AI Studio" },
];

/** Nhãn hiển thị cho từng loại lượt — lượt kiểm thử ở AI Studio (playground) tách bạch khỏi chat thật của học sinh. */
function kindLabel(kind) {
  if (kind === "admin_query") return "Tra cứu quản trị";
  if (kind === "playground") return "Kiểm thử AI Studio";
  return "Chat thường";
}

/** ISO → "HH:mm DD/MM/YYYY" (giờ máy người xem). */
function fmtTime(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  const p = (n) => String(n).padStart(2, "0");
  return `${p(d.getHours())}:${p(d.getMinutes())} ${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()}`;
}

function roleLabel(role) {
  return role ? getRoleLabel(role) : "—";
}

export default function AiChatHistoryPage({ showToast }) {
  const [q, setQ] = useState("");
  const [username, setUsername] = useState("");
  const [role, setRole] = useState("");
  const [kind, setKind] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const [data, setData] = useState(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [selected, setSelected] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // Bộ lọc ĐÃ ÁP DỤNG (chỉ đổi khi bấm Tìm/Làm mới) — nút xóa dùng đúng bộ
  // này để phạm vi xóa khớp những gì đang hiển thị.
  const [applied, setApplied] = useState({ q: "", username: "", role: "", kind: "", from: "", to: "" });

  const load = useCallback(async (targetPage, filters) => {
    setLoading(true);
    setError(null);
    try {
      const r = await listChatLogs({ ...filters, page: targetPage, limit: PAGE_SIZE });
      setData(r);
      setPage(r.page || targetPage);
    } catch (e) {
      setError(e?.message || "Không đọc được lịch sử hỏi AI.");
    } finally {
      setLoading(false);
    }
  }, []);

  // Nạp trang đầu khi mở — load() tự setState bất đồng bộ sau await.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { load(1, applied); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const applyFilters = () => {
    const f = {
      q: q.trim(), username: username.trim(), role, kind,
      from, to,
    };
    setApplied(f);
    load(1, f);
  };

  const canDelete = Boolean(applied.from || applied.to);
  const deleteHint = canDelete
    ? `Xóa toàn bộ lịch sử khớp bộ lọc hiện tại${applied.from ? ` từ ${applied.from}` : ""}${applied.to ? ` đến ${applied.to}` : ""}.`
    : "Chọn ít nhất Từ ngày hoặc Đến ngày trong bộ lọc rồi bấm Tìm để bật nút xóa (tránh xóa nhầm toàn bộ).";

  // Chọn nhiều để xóa từng bản ghi đã chọn (endpoint bulk theo ids) —
  // khác với nút xóa theo bộ lọc ở trên.
  const sel = useBulkSelection();
  const [bulkDeleting, setBulkDeleting] = useState(false);
  const doBulkRemove = async () => {
    if (!sel.count) return;
    setBulkDeleting(true);
    try {
      const r = await bulkInChunks(sel.selected, (ids) => bulkDeleteChatLogs(ids));
      const parts = [];
      if (r.deleted.length) parts.push(`Đã xóa ${r.deleted.length} bản ghi`);
      if (r.failed.length) parts.push(`${r.failed.length} không xóa được`);
      showToast?.(parts.join("; ") || "Không có gì thay đổi", r.failed.length && !r.deleted.length ? "error" : undefined);
      sel.clear();
      await load(page, applied);
    } catch (e) {
      showToast?.(e?.message || "Không xóa được lịch sử hỏi AI", "error");
    } finally {
      setBulkDeleting(false);
    }
  };

  async function doDelete() {
    setDeleting(true);
    try {
      const r = await deleteChatLogs(applied);
      setConfirmDelete(false);
      setSelected(null);
      showToast?.(`Đã xóa ${r.deleted} bản ghi lịch sử hỏi AI`);
      await load(1, applied);
    } catch (e) {
      setConfirmDelete(false);
      showToast?.(e?.message || "Không xóa được lịch sử hỏi AI", "error");
    } finally {
      setDeleting(false);
    }
  }

  /**
   * "Dạy lại AI" (REFACTOR_AI_STUDIO.md mục 3): đưa lượt hỏi này sang
   * Tab Đính chính kiến thức của AI Studio để admin soạn bản ghi đính
   * chính. Hệ thống CHƯA có dữ liệu đánh giá 👍/👎 cho từng lượt nên nút
   * có ở MỌI bản ghi (không lọc theo đánh giá). Truyền qua hash query:
   * topic = câu hỏi của bản ghi; answer = câu trả lời AI cũ (cắt 300 ký
   * tự) — trang đích chỉ hiển thị nó làm ghi chú tham chiếu, KHÔNG tự
   * điền vào ô nội dung chuẩn.
   */
  const reteach = (r) => {
    const params = new URLSearchParams();
    params.set("tab", "override");
    params.set("topic", String(r.question || "").slice(0, 200));
    if (r.answer) params.set("answer", String(r.answer).slice(0, 300));
    navigate(`/dashboard/ai-studio?${params.toString()}`);
  };

  return (
    <div className="ai-chat-history__block">
      <div>
        <h1 className="ai-chat-history__title admin-flex-row">
          <History className="ai-chat-history__history" />
          Lịch sử hỏi AI
        </h1>
        <p className="ai-chat-history__text admin-muted-text">
          Mọi lượt hỏi Trợ lý AI của mọi người dùng, mới nhất trước. Chỉ quản trị viên xem được trang này.
        </p>
      </div>

      <section className="ai-chat-history__section note-card">
        <div className="ai-chat-history__layout admin-flex-row">
          <h2 className="ai-chat-history__section-title">Bộ lọc</h2>
          <div className="ai-chat-history__layout--2 admin-flex-row">
            <Button variant="ghost" onClick={() => load(1, applied)} disabled={loading} className="ai-chat-history__ghost-button">
              <RefreshCw className={`ai-chat-history__refresh-cw ${loading ? "ai-chat-history__refresh-cw--2" : ""}`} />Làm mới
            </Button>
            <Button
              onClick={() => canDelete && setConfirmDelete(true)}
              disabled={!canDelete || deleting}
              title={deleteHint}
              className="ai-chat-history__button admin-white-text admin-bg-surface admin-accent-surface"
            >
              <Trash2 className="ai-chat-history__trash2" />Xóa theo bộ lọc
            </Button>
          </div>
        </div>

        <div className="ai-chat-history__grid">
          <Input value={q} onChange={setQ} placeholder="Từ khoá trong câu hỏi…" />
          <Input value={username} onChange={setUsername} placeholder="Tên đăng nhập…" />
          <Select value={role} onChange={setRole} options={ROLE_OPTIONS} />
          <Select value={kind} onChange={setKind} options={KIND_OPTIONS} />
          <Input type="date" value={from} onChange={setFrom} />
          <Input type="date" value={to} onChange={setTo} />
          <Button variant="primary" onClick={applyFilters} disabled={loading} className="ai-chat-history__primary-button">
            <Search className="ai-chat-history__search" />Tìm
          </Button>
        </div>
        <p className="ai-chat-history__text--2 admin-muted-text">{deleteHint}</p>

        {error && (
          <div className="ai-chat-history__panel admin-border-ticket admin-bg-surface admin-accent-surface">
            <p className="ai-chat-history__text--3">{error}</p>
          </div>
        )}

        <div className="ai-chat-history__block--2">
          {loading && !data ? (
            <div className="ai-chat-history__layout--3 admin-flex-row"><Loader label="Đang đọc lịch sử…" /></div>
          ) : !data?.items?.length ? (
            <EmptyState
              icon={<History />}
              title="Chưa có lượt hỏi nào phù hợp"
              subtitle="Lịch sử được ghi sau mỗi lượt chat AI thành công. Đổi bộ lọc hoặc bấm Làm mới."
            />
          ) : (
            <>
              <BulkDeleteBar count={sel.count} itemLabel="bản ghi" deleting={bulkDeleting}
                onDeleteSelected={doBulkRemove} onClear={sel.clear} />
              <label className="ai-chat-history__label admin-muted-text admin-flex-row">
                <Checkbox checked={sel.allSelected(data.items.map((r) => r.id))} onChange={() => sel.toggleAll(data.items.map((r) => r.id))} />
                Chọn tất cả bản ghi ở trang này
              </label>
              <ul className="ai-chat-history__list">
                {data.items.map((r) => (
                  <li key={r.id} className="ai-chat-history__list-item admin-flex-row">
                    <Checkbox checked={sel.isSelected(r.id)} onChange={() => sel.toggle(r.id)} />
                    <Button
                      type="button"
                      onClick={() => setSelected(r)}
                      className="ai-chat-history__button--2 admin-flex-row"
                    >
                      <span
                        className={`ai-chat-history__text--4 admin-pill ${
                          r.kind === "admin_query" ? "ai-chat-history__text--5 admin-bg-surface admin-accent-surface" : "ai-chat-history__text--6 admin-bg-surface admin-accent-surface"
                        }`}
                      >
                        {kindLabel(r.kind)}
                      </span>
                      <span className="ai-chat-history__text--7 admin-flex-grow admin-min-width-zero">
                        <span className="ai-chat-history__text--8">{r.question}</span>
                        <span className="ai-chat-history__text--9 admin-muted-text">
                          {r.username || r.userId} · {roleLabel(r.role)}
                          {r.grade ? ` · Lớp ${r.grade}` : ""}
                        </span>
                      </span>
                      <span className="ai-chat-history__text--10 admin-muted-text">{fmtTime(r.createdAt)}</span>
                    </Button>
                  </li>
                ))}
              </ul>
              <div className="ai-chat-history__layout--4 admin-flex-row">
                <span className="ai-chat-history__text--11 admin-muted-text">
                  {data.total} bản ghi · trang {data.page}/{data.totalPages}
                </span>
                <div className="ai-chat-history__layout--5 admin-flex-row">
                  <Button variant="ghost" disabled={page <= 1 || loading} onClick={() => load(page - 1, applied)}
                    className="ai-chat-history__ghost-button">Trước</Button>
                  <Button variant="ghost" disabled={page >= (data.totalPages || 1) || loading} onClick={() => load(page + 1, applied)}
                    className="ai-chat-history__ghost-button">Sau</Button>
                </div>
              </div>
            </>
          )}
        </div>
      </section>

      {selected && (
        <Modal onClose={() => setSelected(null)}>
          <div className="ai-chat-history__block--3">
            <h3 className="ai-chat-history__subsection-title">Chi tiết lượt hỏi</h3>
            <p className="ai-chat-history__text--12 admin-muted-text">
              {selected.username || selected.userId} · {roleLabel(selected.role)}
              {selected.grade ? ` · Lớp ${selected.grade}` : ""} · {fmtTime(selected.createdAt)} ·{" "}
              {kindLabel(selected.kind)}
              {selected.queryType ? ` (${selected.queryType})` : ""}
            </p>
            <p className="ai-chat-history__text--13 admin-muted-text">Câu hỏi</p>
            <div className="ai-chat-history__panel--2 admin-panel-surface admin-bg-surface">
              {selected.question}
            </div>
            <p className="ai-chat-history__text--13 admin-muted-text">Câu trả lời của AI</p>
            <div className="ai-chat-history__panel--3 admin-panel-surface admin-bg-surface">
              <AiMarkdown>{selected.answer}</AiMarkdown>
            </div>
            {selected.sources?.length > 0 && (
              <p className="ai-chat-history__text--14 admin-muted-text">
                Nguồn bài học: {selected.sources.join(" · ")}
              </p>
            )}
          </div>
          <div className="ai-chat-history__layout--6 admin-flex-row">
            <Button variant="primary" onClick={() => reteach(selected)} className="ai-chat-history__primary-button">
              <GraduationCap className="ai-chat-history__graduation-cap" />Dạy lại AI
            </Button>
            <Button variant="ghost" onClick={() => setSelected(null)}>Đóng</Button>
          </div>
        </Modal>
      )}

      <ConfirmModal
        open={confirmDelete}
        title="Xóa lịch sử hỏi AI theo bộ lọc?"
        message={`${deleteHint} Thao tác này không khôi phục được và sẽ được ghi vào nhật ký quản trị.`}
        confirmLabel={deleting ? "Đang xóa…" : "Xóa lịch sử"}
        danger
        onConfirm={doDelete}
        onClose={() => !deleting && setConfirmDelete(false)}
      />
    </div>
  );
}
