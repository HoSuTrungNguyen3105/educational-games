/* eslint-disable react-hooks/set-state-in-effect -- tải danh sách khi mở mục (hành vi cũ) */
import { useCallback, useEffect, useState } from "react";
import { Bell, Trash2 } from "lucide-react";
import { notificationService } from "../../../services/api.js";
import { navigate } from "../../../lib/router.js";
import { EmptyState, Button, Input } from "../../../components/ui";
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
  const [selected, setSelected] = useState(() => new Set());
  const [confirmBulk, setConfirmBulk] = useState(false);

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
  async function deleteSelected() {
    if (!selected.size) return;
    if (!confirmBulk) { setConfirmBulk(true); return; }
    try {
      await notificationService.deleteBulk([...selected]);
      setItems((prev) => prev.filter((x) => !selected.has(x.id)));
      setSelected(new Set()); setConfirmBulk(false);
      if (showToast) showToast("Đã xoá các thông báo đã chọn", "success");
    } catch (e) { setError(e.message || "Xoá thông báo thất bại."); }
  }
  const unread = items.filter((n) => !n.read).length;
  const visibleItems = filter === "unread" ? items.filter((n) => !n.read) : items;
  return (
    <SectionState loading={loading} error={error} onRetry={load}>
      <div className="notifications-section__block--2">
        <div className="notifications-section__layout--2 admin-flex-row">
          <div className="notifications-section__block--3 admin-flex-grow">
            <h1 className="notifications-section__title">Thông báo</h1>
            <p className="notifications-section__text--5">
              {unread > 0 ? `Bạn có ${unread} thông báo chưa đọc.` : "Bạn đã đọc hết thông báo."}
            </p>
          </div>
          {unread > 0 && <Button onClick={markAll} className={btnGhostSm}>Đánh dấu đã đọc tất cả</Button>}
          {selected.size > 0 && (
            <Button onClick={deleteSelected} className={`${btnGhostSm} ${confirmBulk ? "notifications-section__button" : ""}`}>
              <Trash2 className="notifications-section__trash2" />{confirmBulk ? `Bấm nữa để xoá ${selected.size} mục` : `Xoá đã chọn (${selected.size})`}
            </Button>
          )}
          {items.length > 0 && (
            <Button onClick={clearAll} className={`${btnGhostSm} ${confirmClear ? "notifications-section__button" : ""}`}>
              <Trash2 className="notifications-section__trash2" />{confirmClear ? "Bấm nữa để xoá hết" : "Xoá tất cả"}
            </Button>
          )}
        </div>
        {items.length === 0 && (
          <EmptyState
            icon={<Bell className="notifications-section__empty-state" />}
            title="Chưa có thông báo nào"
            subtitle="Thông báo về bài tập, lời mời chơi cùng con và hoạt động của con sẽ hiện tại đây."
          />
        )}
        {items.length > 0 && (
          <div className="notifications-section__layout--3 admin-flex-row">
            {[["all",`Tất cả (${items.length})`],["unread",`Chưa đọc (${unread})`]].map(([id,label]) => (
              <Button key={id} onClick={() => setFilter(id)} aria-pressed={filter===id}
                className={`notifications-section__button--2 admin-pill ${filter===id ? "notifications-section__button--3 admin-white-text admin-bg-surface" : "notifications-section__button--4 admin-bg-surface"}`}>{label}</Button>
            ))}
          </div>
        )}
        {items.length > 0 && visibleItems.length === 0 && <p className="notifications-section__text--6">Không còn thông báo chưa đọc.</p>}
        <div className="notifications-section__block--4">
          {visibleItems.map((n) => (
            <div key={n.id} className="notifications-section__ack-row">
            <Input variant="plain" eventChange type="checkbox" aria-label={`Chọn thông báo ${n.title || ""}`} checked={selected.has(n.id)}
              onChange={() => { setConfirmBulk(false); setSelected((prev) => { const next = new Set(prev); if (next.has(n.id)) next.delete(n.id); else next.add(n.id); return next; }); }} />
            <Button
              onClick={() => openItem(n)}
              className={`${cardCls} notifications-section__button--5 admin-flex-row ${n.read ? "notifications-section__button--6" : ""}`}
            >
              <span className={`notifications-section__text--7 admin-pill ${n.read ? "notifications-section__text--8 admin-bg-surface" : "notifications-section__text--9 admin-bg-surface"}`} />
              <span className="notifications-section__text--10 admin-flex-grow admin-min-width-zero">
                <span className="notifications-section__text--11">{n.title}</span>
                {n.message && <span className="notifications-section__text--12">{n.message}</span>}
                <span className="notifications-section__text--13">{fmtDateTime(n.createdAt)}</span>
              </span>
            </Button>
            {n.ackAt ? <span className="notifications-section__ack-done">Đã xác nhận</span> : (
              <Button className={btnGhostSm} onClick={async () => {
                try { await notificationService.ack(n.id);
                  setItems((prev) => prev.map((x) => x.id === n.id ? { ...x, ackAt: new Date().toISOString(), read: true } : x));
                  showToast?.("Đã xác nhận với cô", "success");
                } catch (e) { showToast?.(e.message || "Xác nhận thất bại", "error"); }
              }}>Đã đọc / Xác nhận</Button>
            )}
            </div>
          ))}
        </div>
      </div>
    </SectionState>
  );
}
