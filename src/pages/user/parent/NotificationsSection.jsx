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
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex-1 min-w-[220px]">
            <h1 className="text-xl font-bold text-[#1E293B]">Thông báo</h1>
            <p className="text-sm text-[#64748B] mt-0.5">
              {unread > 0 ? `Bạn có ${unread} thông báo chưa đọc.` : "Bạn đã đọc hết thông báo."}
            </p>
          </div>
          {unread > 0 && <button onClick={markAll} className={btnGhostSm}>Đánh dấu đã đọc tất cả</button>}
          {items.length > 0 && (
            <button onClick={clearAll} className={`${btnGhostSm} ${confirmClear ? "!bg-red-600 !text-white !border-red-600" : ""}`}>
              <Trash2 className="w-3.5 h-3.5" />{confirmClear ? "Bấm nữa để xoá hết" : "Xoá tất cả"}
            </button>
          )}
        </div>
        {items.length === 0 && (
          <EmptyState
            icon={<Bell className="w-10 h-10 text-[#3B82F6]" />}
            title="Chưa có thông báo nào"
            subtitle="Thông báo về bài tập, lời mời chơi cùng con và hoạt động của con sẽ hiện tại đây."
          />
        )}
        {items.length > 0 && (
          <div className="flex gap-2">
            {[["all",`Tất cả (${items.length})`],["unread",`Chưa đọc (${unread})`]].map(([id,label]) => (
              <button key={id} onClick={() => setFilter(id)} aria-pressed={filter===id}
                className={`px-3.5 py-2 rounded-full text-xs font-bold border ${filter===id ? "bg-[#3B82F6] text-white border-[#3B82F6]" : "bg-white text-[#1E293B] border-slate-200"}`}>{label}</button>
            ))}
          </div>
        )}
        {items.length > 0 && visibleItems.length === 0 && <p className="text-sm text-[#64748B]">Không còn thông báo chưa đọc.</p>}
        <div className="space-y-2.5">
          {visibleItems.map((n) => (
            <button
              key={n.id}
              onClick={() => openItem(n)}
              className={`${cardCls} p-4 w-full text-left flex items-start gap-3 hover:border-[#BFDBFE] transition-colors ${n.read ? "opacity-75" : ""}`}
            >
              <span className={`mt-1.5 w-2.5 h-2.5 rounded-full shrink-0 ${n.read ? "bg-slate-200" : "bg-[#3B82F6]"}`} />
              <span className="flex-1 min-w-0">
                <span className="block font-bold text-sm text-[#1E293B] leading-snug">{n.title}</span>
                {n.message && <span className="block text-[13px] text-[#64748B] mt-0.5 leading-relaxed">{n.message}</span>}
                <span className="block text-[11px] text-slate-400 mt-1">{fmtDateTime(n.createdAt)}</span>
              </span>
            </button>
          ))}
        </div>
      </div>
    </SectionState>
  );
}
