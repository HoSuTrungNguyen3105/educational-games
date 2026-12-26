/* eslint-disable react-hooks/set-state-in-effect -- tự làm mới lời mời định kỳ (hành vi cũ) */
import { useCallback, useEffect, useState } from "react";
import { Gamepad2 } from "lucide-react";
import { apiFetch } from "../../../services/api.js";
import { OfflineGamesBrowser } from "../ParentPage.jsx";
import { cardCls } from "./parentStyles.js";
import { fmtDateTime } from "./fmtDateTime.js";
import { joinInviteRoom } from "./joinInviteRoom.js";

// ── Chơi cùng con: lời mời đang chờ của con + game offline ───────────────
export default function PlayTogetherSection({ user, showToast }) {
  const [invites, setInvites] = useState([]);
  const [joining, setJoining] = useState("");
  const [loaded, setLoaded] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await apiFetch("/game-invites/pending");
      setInvites(res?.data?.invites || res?.invites || []);
      setLoaded(true);
      return true;
    } catch { return false; /* giữ danh sách cũ, chưa đánh dấu đã tải */ }
  }, []);

  useEffect(() => {
    // Lần mở đầu tiên từng hiện rỗng dù con đang mời (kiểm chứng
    // 2026-12-11), tải lại trang mới thấy: thử lại vài nhịp đầu + nạp
    // lại khi quay lại tab, ngoài nhịp 15 giây sẵn có.
    let alive = true;
    load().then((ok) => { if (alive && !ok) setTimeout(load, 2000); });
    const retry = setTimeout(load, 3000);
    const t = setInterval(load, 15000);
    const onFocus = () => load();
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onFocus);
    return () => {
      alive = false;
      clearTimeout(retry);
      clearInterval(t);
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onFocus);
    };
  }, [load]);


  async function join(inv) {
    setJoining(inv.sessionId);
    try {
      await joinInviteRoom(inv.gameCode);
    } catch (e) {
      if (showToast) showToast(e.message || "Không vào được phòng chơi của bé.", "error");
      load();
    } finally {
      setJoining("");
    }
  }

  return (
    <div className="edu-space-y-6">
      <div>
        <h1 className="edu-text-xl edu-font-bold edu-text-1e293b">Con đang mời chơi cùng</h1>
        <p className="edu-text-sm edu-text-64748b edu-mt-0-5-f8e47d">
          Game con đã tạo phòng và đang đợi bố/mẹ vào. Bấm vào thẻ để chơi cùng con ngay.
        </p>
        {invites.length === 0 ? (
          <div className={`${cardCls} edu-p-5 edu-mt-3 edu-text-sm edu-text-64748b`}>
            {loaded
              ? "Chưa có lời mời nào đang chờ. Khi con bấm mời chơi cùng, game sẽ hiện tại đây."
              : "Đang kiểm tra lời mời của con..."}
          </div>
        ) : (
          <div className="edu-grid edu-sm-grid-cols-2 edu-lg-grid-cols-3 edu-gap-3-5 edu-mt-3">
            {invites.map((inv) => {
              // Server là nguồn sự thật về hạn phòng (joinable/expiresAt);
              // phòng hết hạn không hiện nút vào (server pending đã lọc,
              // đây là lớp phòng thủ khi danh sách cũ còn nằm trên màn hình).
              const expired = inv.joinable === false
                // eslint-disable-next-line react-hooks/purity -- so sánh hạn phòng tại thời điểm render
                || (inv.expiresAt && new Date(inv.expiresAt).getTime() <= Date.now());
              return (
              <div key={inv.sessionId} className={`${cardCls} edu-overflow-hidden ${expired ? "edu-opacity-60" : ""}`}>
                <div className="edu-h-36 edu-bg-f8fafc edu-flex edu-items-center edu-justify-center edu-overflow-hidden">
                  {inv.thumbnail ? (
                    <img src={inv.thumbnail} alt={inv.gameName || "Game"} className="edu-w-full edu-h-full edu-object-cover" loading="lazy" />
                  ) : (
                    <div className="edu-w-full edu-h-full edu-bg-gradient-to-br edu-from-violet-400 edu-to-indigo-500 edu-flex edu-items-center edu-justify-center edu-text-5xl" aria-hidden>🎮</div>
                  )}
                </div>
                <div className="edu-p-3-5">
                  <div className="edu-flex edu-items-start edu-justify-between edu-gap-2">
                    <p className="edu-font-bold edu-text-15px edu-text-1e293b edu-leading-snug">{inv.gameName || "Game cùng con"}</p>
                    <span className="edu-inline-flex edu-items-center edu-gap-1 edu-px-2 edu-py-0-5 edu-rounded-full edu-bg-fef3c7 edu-text-b45309 edu-text-10px edu-font-bold edu-uppercase edu-tracking-wide edu-shrink-0">
                      {expired ? "Đã hết hạn" : inv.status === "active" ? "Đang chơi" : "Đang đợi bố/mẹ"}
                    </span>
                  </div>
                  <p className="edu-text-xs edu-text-64748b edu-mt-1-cc2c9a">
                    {inv.hostName || "Con"} đã tạo phòng · {fmtDateTime(inv.createdAt)}
                  </p>
                  {expired ? (
                    <p className="edu-mt-3 edu-text-xs edu-text-64748b">Phòng này đã hết hạn — nhờ con tạo phòng mới nhé.</p>
                  ) : (
                    <button
                      type="button"
                      disabled={joining === inv.sessionId}
                      onClick={() => join(inv)}
                      className="edu-mt-3 edu-w-full edu-py-2-5 edu-px-4 edu-rounded-full edu-bg-3b82f6 edu-text-white edu-text-13px edu-font-bold edu-inline-flex edu-items-center edu-justify-center edu-gap-1-5 edu-hover-bg-2563eb edu-transition-colors edu-disabled-opacity-60"
                    >
                      <Gamepad2 className="edu-w-4 edu-h-4" />
                      {joining === inv.sessionId ? "Đang vào phòng..." : "Vào chơi cùng con"}
                    </button>
                  )}
                </div>
              </div>
              );
            })}
          </div>
        )}
      </div>
      <OfflineGamesBrowser user={user} />
    </div>
  );
}
