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
  const [thumbs, setThumbs] = useState({});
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

  useEffect(() => {
    if (!invites.length) return;
    apiFetch("/games?status=published")
      .then((res) => {
        const rows = res?.data?.games || res?.data || res?.games || [];
        const map = {};
        for (const g of Array.isArray(rows) ? rows : []) {
          const id = g._id?.toString() || g.id;
          if (id && (g.thumbnail || g.image)) map[id] = g.thumbnail || g.image;
        }
        setThumbs(map);
      })
      .catch(() => {});
  }, [invites.length]);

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
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-[#1E293B]">Con đang mời chơi cùng</h1>
        <p className="text-sm text-[#64748B] mt-0.5">
          Game con đã tạo phòng và đang đợi bố/mẹ vào. Bấm vào thẻ để chơi cùng con ngay.
        </p>
        {invites.length === 0 ? (
          <div className={`${cardCls} p-5 mt-3 text-sm text-[#64748B]`}>
            {loaded
              ? "Chưa có lời mời nào đang chờ. Khi con bấm mời chơi cùng, game sẽ hiện tại đây."
              : "Đang kiểm tra lời mời của con..."}
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3.5 mt-3">
            {invites.map((inv) => {
              // Server là nguồn sự thật về hạn phòng (joinable/expiresAt);
              // phòng hết hạn không hiện nút vào (server pending đã lọc,
              // đây là lớp phòng thủ khi danh sách cũ còn nằm trên màn hình).
              const expired = inv.joinable === false
                // eslint-disable-next-line react-hooks/purity -- so sánh hạn phòng tại thời điểm render
                || (inv.expiresAt && new Date(inv.expiresAt).getTime() <= Date.now());
              return (
              <div key={inv.sessionId} className={`${cardCls} overflow-hidden ${expired ? "opacity-60" : ""}`}>
                <div className="h-36 bg-[#F8FAFC] flex items-center justify-center overflow-hidden">
                  {thumbs[inv.gameId] ? (
                    <img src={thumbs[inv.gameId]} alt={inv.gameName || "Game"} className="w-full h-full object-cover" loading="lazy" />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-violet-400 to-indigo-500 flex items-center justify-center text-5xl" aria-hidden>🎮</div>
                  )}
                </div>
                <div className="p-3.5">
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-bold text-[15px] text-[#1E293B] leading-snug">{inv.gameName || "Game cùng con"}</p>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#FEF3C7] text-[#B45309] text-[10px] font-bold uppercase tracking-wide shrink-0">
                      {expired ? "Đã hết hạn" : inv.status === "active" ? "Đang chơi" : "Đang đợi bố/mẹ"}
                    </span>
                  </div>
                  <p className="text-xs text-[#64748B] mt-1">
                    {inv.hostName || "Con"} đã tạo phòng · {fmtDateTime(inv.createdAt)}
                  </p>
                  {expired ? (
                    <p className="mt-3 text-xs text-[#64748B]">Phòng này đã hết hạn — nhờ con tạo phòng mới nhé.</p>
                  ) : (
                    <button
                      type="button"
                      disabled={joining === inv.sessionId}
                      onClick={() => join(inv)}
                      className="mt-3 w-full py-2.5 px-4 rounded-full bg-[#3B82F6] text-white text-[13px] font-bold inline-flex items-center justify-center gap-1.5 hover:bg-[#2563EB] transition-colors disabled:opacity-60"
                    >
                      <Gamepad2 className="w-4 h-4" />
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
