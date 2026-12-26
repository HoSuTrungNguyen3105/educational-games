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
import {
  BulkDeleteBar, Checkbox, ConfirmModal, EmptyState, GhostButton, Input, Loader, Modal, PrimaryButton, Select,
} from "../../components/ui";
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
    <div className="edu-space-y-4 edu-sm-space-y-6 edu-pb-24">
      <div>
        <h1 className="edu-font-display edu-text-2xl edu-sm-text-3xl edu-text-ink edu-flex edu-items-center edu-gap-2">
          <History className="edu-w-6 edu-h-6 edu-text-teal" />
          Lịch sử hỏi AI
        </h1>
        <p className="edu-text-sm edu-text-8a7c63 edu-mt-1-cc2c9a">
          Mọi lượt hỏi Trợ lý AI của mọi người dùng, mới nhất trước. Chỉ quản trị viên xem được trang này.
        </p>
      </div>

      <section className="note-card edu-p-4 edu-sm-p-5">
        <div className="edu-flex edu-items-start edu-justify-between edu-gap-3 edu-mb-3">
          <h2 className="edu-font-display edu-text-base edu-text-ink">Bộ lọc</h2>
          <div className="edu-flex edu-gap-2 edu-shrink-0">
            <GhostButton onClick={() => load(1, applied)} disabled={loading} className="edu-imp-px-3 edu-imp-py-1-5 edu-text-xs edu-rounded-lg">
              <RefreshCw className={`edu-w-3-5 edu-h-3-5 edu-mr-1 ${loading ? "edu-animate-spin" : ""}`} />Làm mới
            </GhostButton>
            <button
              onClick={() => canDelete && setConfirmDelete(true)}
              disabled={!canDelete || deleting}
              title={deleteHint}
              className="edu-font-display edu-font-semibold edu-rounded-lg edu-px-3 edu-py-1-5 edu-text-xs edu-bg-ticket edu-text-white edu-hover-bg-ticket-90 edu-disabled-opacity-40 edu-disabled-cursor-not-allowed edu-transition edu-inline-flex edu-items-center"
            >
              <Trash2 className="edu-w-3-5 edu-h-3-5 edu-mr-1" />Xóa theo bộ lọc
            </button>
          </div>
        </div>

        <div className="edu-grid edu-sm-grid-cols-2 edu-lg-grid-cols-4 edu-gap-2">
          <Input value={q} onChange={setQ} placeholder="Từ khoá trong câu hỏi…" />
          <Input value={username} onChange={setUsername} placeholder="Tên đăng nhập…" />
          <Select value={role} onChange={setRole} options={ROLE_OPTIONS} />
          <Select value={kind} onChange={setKind} options={KIND_OPTIONS} />
          <Input type="date" value={from} onChange={setFrom} />
          <Input type="date" value={to} onChange={setTo} />
          <PrimaryButton onClick={applyFilters} disabled={loading} className="edu-imp-px-4 edu-imp-py-2 edu-text-sm edu-rounded-lg">
            <Search className="edu-w-4 edu-h-4 edu-mr-1-5 edu-mt-1-cc2c9a" />Tìm
          </PrimaryButton>
        </div>
        <p className="edu-text-11px edu-text-8a7c63 edu-mt-2-2c9310">{deleteHint}</p>

        {error && (
          <div className="edu-mt-3 edu-rounded-xl edu-bg-ticket-10 edu-border edu-border-ticket-20 edu-px-3 edu-py-2">
            <p className="edu-text-xs edu-text-ticket edu-break-words">{error}</p>
          </div>
        )}

        <div className="edu-mt-4">
          {loading && !data ? (
            <div className="edu-py-8 edu-flex edu-items-center edu-justify-center"><Loader label="Đang đọc lịch sử…" /></div>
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
              <label className="edu-flex edu-items-center edu-gap-2 edu-text-sm edu-font-body edu-text-ink-70 edu-cursor-pointer edu-mt-2-2c9310">
                <Checkbox checked={sel.allSelected(data.items.map((r) => r.id))} onChange={() => sel.toggleAll(data.items.map((r) => r.id))} />
                Chọn tất cả bản ghi ở trang này
              </label>
              <ul className="edu-divide-y edu-divide-ink-10">
                {data.items.map((r) => (
                  <li key={r.id} className="edu-flex edu-items-center edu-gap-1">
                    <Checkbox checked={sel.isSelected(r.id)} onChange={() => sel.toggle(r.id)} />
                    <button
                      type="button"
                      onClick={() => setSelected(r)}
                      className="edu-w-full edu-text-left edu-py-2-5 edu-flex edu-items-start edu-gap-3 edu-min-h-44px edu-hover-bg-paper2-60 edu-rounded-lg edu-px-2 edu-mx-2 edu-transition"
                    >
                      <span
                        className={`edu-mt-0-5-f8e47d edu-shrink-0 edu-text-11px edu-font-display edu-font-semibold edu-rounded-full edu-px-2 edu-py-0-5 ${
                          r.kind === "admin_query" ? "edu-bg-gold-25 edu-text-ink" : "edu-bg-teal-15 edu-text-ink"
                        }`}
                      >
                        {kindLabel(r.kind)}
                      </span>
                      <span className="edu-min-w-0-179d12 edu-flex-1">
                        <span className="edu-block edu-text-sm edu-text-ink edu-truncate">{r.question}</span>
                        <span className="edu-block edu-text-11px edu-text-8a7c63 edu-truncate">
                          {r.username || r.userId} · {roleLabel(r.role)}
                          {r.grade ? ` · Lớp ${r.grade}` : ""}
                        </span>
                      </span>
                      <span className="edu-text-11px edu-text-b7a987 edu-shrink-0 edu-font-mono">{fmtTime(r.createdAt)}</span>
                    </button>
                  </li>
                ))}
              </ul>
              <div className="edu-flex edu-items-center edu-justify-between edu-gap-3 edu-mt-3 edu-text-xs">
                <span className="edu-text-8a7c63">
                  {data.total} bản ghi · trang {data.page}/{data.totalPages}
                </span>
                <div className="edu-flex edu-gap-2">
                  <GhostButton disabled={page <= 1 || loading} onClick={() => load(page - 1, applied)}
                    className="edu-imp-px-3 edu-imp-py-1-5 edu-text-xs edu-rounded-lg">Trước</GhostButton>
                  <GhostButton disabled={page >= (data.totalPages || 1) || loading} onClick={() => load(page + 1, applied)}
                    className="edu-imp-px-3 edu-imp-py-1-5 edu-text-xs edu-rounded-lg">Sau</GhostButton>
                </div>
              </div>
            </>
          )}
        </div>
      </section>

      {selected && (
        <Modal onClose={() => setSelected(null)}>
          <div className="edu-max-h-75vh edu-overflow-y-auto edu-overscroll-contain edu-pr-1">
            <h3 className="edu-font-display edu-text-lg edu-text-ink edu-mb-1">Chi tiết lượt hỏi</h3>
            <p className="edu-text-11px edu-text-8a7c63 edu-mb-3">
              {selected.username || selected.userId} · {roleLabel(selected.role)}
              {selected.grade ? ` · Lớp ${selected.grade}` : ""} · {fmtTime(selected.createdAt)} ·{" "}
              {kindLabel(selected.kind)}
              {selected.queryType ? ` (${selected.queryType})` : ""}
            </p>
            <p className="edu-text-11px edu-font-mono edu-uppercase edu-text-8a7c63 edu-mb-1">Câu hỏi</p>
            <div className="edu-rounded-xl edu-bg-paper2 edu-border edu-border-ink-10 edu-px-3 edu-py-2 edu-text-sm edu-text-ink edu-whitespace-pre-wrap edu-break-words edu-mb-3">
              {selected.question}
            </div>
            <p className="edu-text-11px edu-font-mono edu-uppercase edu-text-8a7c63 edu-mb-1">Câu trả lời của AI</p>
            <div className="edu-rounded-xl edu-bg-paper2 edu-border edu-border-ink-10 edu-px-3 edu-py-2 edu-text-sm edu-text-ink edu-break-words">
              <AiMarkdown>{selected.answer}</AiMarkdown>
            </div>
            {selected.sources?.length > 0 && (
              <p className="edu-text-11px edu-text-8a7c63 edu-mt-3">
                Nguồn bài học: {selected.sources.join(" · ")}
              </p>
            )}
          </div>
          <div className="edu-flex edu-justify-end edu-gap-2 edu-mt-4">
            <PrimaryButton onClick={() => reteach(selected)} className="edu-imp-px-4 edu-imp-py-2 edu-text-sm edu-rounded-lg">
              <GraduationCap className="edu-w-4 edu-h-4 edu-mr-1-5" />Dạy lại AI
            </PrimaryButton>
            <GhostButton onClick={() => setSelected(null)}>Đóng</GhostButton>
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
