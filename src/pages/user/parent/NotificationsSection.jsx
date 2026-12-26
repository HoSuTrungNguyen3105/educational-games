/* eslint-disable react-hooks/set-state-in-effect -- tải danh sách khi mở mục (hành vi cũ) */
import { useCallback, useEffect, useState } from "react";
import { Bell, Trash2 } from "lucide-react";
import { notificationService } from "../../../services/api.js";
import { navigate } from "../../../lib/router.js";
import { EmptyState } from "../../../components/ui";
import { btnGhostSm, cardCls } from "./parentStyles.js";
import { fmtDateTime } from "./fmtDateTime.js";
import { joinInviteRoom } from "./joinInviteRoom.js";
import SectionState from "./SectionState.jsx";

// ── Thông báo của phụ huynh ───────────────────────────────────────────────
export default function NotificationsSection({ showToast }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("all");
  const [confirmClear, setConfirmClear] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setItems(await notificationService.list());
    } catch (e) {
      setError(e.message || "Không tải được thông báo.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  async function openItem(n) {
    if (!n.read) {
      setItems((prev) => prev.map((x) => (x.id === n.id ? { ...x, read: true } : x)));
      notificationService.markRead(n.id).catch(() => {});
    }
    // Lời mời chơi của con: bấm là vào thẳng phòng game con đang đợi,
    // không chỉ đánh dấu đã đọc (Nguyên bắt 2026-12-11). Phòng hết hạn/
    // đã đóng thì sang trang Chơi cùng con để xem lời mời còn hiệu lực.
    if (n.type === "game_invite" && n.data?.gameCode) {
      try {
        await joinInviteRoom(n.data.gameCode);
        return;
      } catch (e) {
        if (showToast) showToast(e.message || "Phòng chơi đã hết hạn, nhờ bé mời lại nhé!", "error");
        navigate("/parent/play");
        return;
      }
    }
    const link = n.data?.link || n.link;
    if (link) navigate(link.replace(/^#/, ""));
  }

  async function markAll() {
    try {
      await notificationService.markAllRead();
      setItems((prev) => prev.map((x) => ({ ...x, read: true })));
      if (showToast) showToast("Đã đánh dấu tất cả thông báo là đã đọc", "success");
    } catch (e) {
      setError(e.message || "Thao tác thất bại.");
    }
  }

  async function clearAll() {
    if (!confirmClear) { setConfirmClear(true); return; }
    try {
      await notificationService.deleteAll();
      setItems([]); setConfirmClear(false);
      if (showToast) showToast("Đã xoá tất cả thông báo", "success");
    } catch (e) { setError(e.message || "Xoá thông báo thất bại."); }
  }
  const unread = items.filter((n) => !n.read).length;
  const visibleItems = filter === "unread" ? items.filter((n) => !n.read) : items;
  return (
    <SectionState loading={loading} error={error} onRetry={load}>
      <div className="edu-space-y-4">
        <div className="edu-flex edu-flex-wrap edu-items-center edu-gap-3">
          <div className="edu-flex-1 edu-min-w-220px">
            <h1 className="edu-text-xl edu-font-bold edu-text-1e293b">Thông báo</h1>
            <p className="edu-text-sm edu-text-64748b edu-mt-0-5-f8e47d">
              {unread > 0 ? `Bạn có ${unread} thông báo chưa đọc.` : "Bạn đã đọc hết thông báo."}
            </p>
          </div>
          {unread > 0 && <button onClick={markAll} className={btnGhostSm}>Đánh dấu đã đọc tất cả</button>}
          {items.length > 0 && (
            <button onClick={clearAll} className={`${btnGhostSm} ${confirmClear ? "edu-imp-bg-red-600 edu-imp-text-white edu-imp-border-red-600" : ""}`}>
              <Trash2 className="edu-w-3-5 edu-h-3-5" />{confirmClear ? "Bấm nữa để xoá hết" : "Xoá tất cả"}
            </button>
          )}
        </div>
        {items.length === 0 && (
          <EmptyState
            icon={<Bell className="edu-w-10 edu-h-10 edu-text-3b82f6" />}
            title="Chưa có thông báo nào"
            subtitle="Thông báo về bài tập, lời mời chơi cùng con và hoạt động của con sẽ hiện tại đây."
          />
        )}
        {items.length > 0 && (
          <div className="edu-flex edu-gap-2">
            {[["all",`Tất cả (${items.length})`],["unread",`Chưa đọc (${unread})`]].map(([id,label]) => (
              <button key={id} onClick={() => setFilter(id)} aria-pressed={filter===id}
                className={`edu-px-3-5 edu-py-2 edu-rounded-full edu-text-xs edu-font-bold edu-border ${filter===id ? "edu-bg-3b82f6 edu-text-white edu-border-3b82f6" : "edu-bg-white edu-text-1e293b edu-border-slate-200"}`}>{label}</button>
            ))}
          </div>
        )}
        {items.length > 0 && visibleItems.length === 0 && <p className="edu-text-sm edu-text-64748b">Không còn thông báo chưa đọc.</p>}
        <div className="edu-space-y-2-5">
          {visibleItems.map((n) => (
            <button
              key={n.id}
              onClick={() => openItem(n)}
              className={`${cardCls} edu-p-4 edu-w-full edu-text-left edu-flex edu-items-start edu-gap-3 edu-hover-border-bfdbfe edu-transition-colors ${n.read ? "edu-opacity-75" : ""}`}
            >
              <span className={`edu-mt-1-5 edu-w-2-5 edu-h-2-5 edu-rounded-full edu-shrink-0 ${n.read ? "edu-bg-slate-200" : "edu-bg-3b82f6"}`} />
              <span className="edu-flex-1 edu-min-w-0-179d12">
                <span className="edu-block edu-font-bold edu-text-sm edu-text-1e293b edu-leading-snug">{n.title}</span>
                {n.message && <span className="edu-block edu-text-13px edu-text-64748b edu-mt-0-5-f8e47d edu-leading-relaxed">{n.message}</span>}
                <span className="edu-block edu-text-11px edu-text-slate-400 edu-mt-1-cc2c9a">{fmtDateTime(n.createdAt)}</span>
              </span>
            </button>
          ))}
        </div>
      </div>
    </SectionState>
  );
}
