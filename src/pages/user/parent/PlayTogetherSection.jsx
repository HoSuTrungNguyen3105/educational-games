/* eslint-disable react-hooks/set-state-in-effect -- tự làm mới lời mời định kỳ (hành vi cũ) */
import { useCallback, useEffect, useState } from "react";
import { Gamepad2 } from "lucide-react";
import { apiFetch } from "../../../services/api.js";
import { OfflineGamesBrowser } from "../ParentPage.jsx";
import { cardCls } from "./parentStyles.js";
import { fmtDateTime } from "./fmtDateTime.js";
import { joinInviteRoom } from "./joinInviteRoom.js";

import { Button } from "../../../components/ui";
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
    <div className="play-together-section__block">
      <div>
        <h1 className="play-together-section__title">Con đang mời chơi cùng</h1>
        <p className="play-together-section__text">
          Game con đã tạo phòng và đang đợi bố/mẹ vào. Bấm vào thẻ để chơi cùng con ngay.
        </p>
        {invites.length === 0 ? (
          <div className={`${cardCls} play-together-section__text--2`}>
            {loaded
              ? "Chưa có lời mời nào đang chờ. Khi con bấm mời chơi cùng, game sẽ hiện tại đây."
              : "Đang kiểm tra lời mời của con..."}
          </div>
        ) : (
          <div className="play-together-section__grid">
            {invites.map((inv) => {
              // Server là nguồn sự thật về hạn phòng (joinable/expiresAt);
              // phòng hết hạn không hiện nút vào (server pending đã lọc,
              // đây là lớp phòng thủ khi danh sách cũ còn nằm trên màn hình).
              const expired = inv.joinable === false
                // eslint-disable-next-line react-hooks/purity -- so sánh hạn phòng tại thời điểm render
                || (inv.expiresAt && new Date(inv.expiresAt).getTime() <= Date.now());
              return (
              <div key={inv.sessionId} className={`${cardCls} play-together-section__block--2 ${expired ? "play-together-section__block--3" : ""}`}>
                <div className="play-together-section__layout admin-flex-row admin-bg-surface">
                  {inv.thumbnail ? (
                    <img src={inv.thumbnail} alt={inv.gameName || "Game"} className="play-together-section__image" loading="lazy" />
                  ) : (
                    <div className="play-together-section__layout--2 admin-gradient-surface admin-flex-row admin-bg-surface" aria-hidden>🎮</div>
                  )}
                </div>
                <div className="play-together-section__block--4">
                  <div className="play-together-section__layout--3 admin-flex-row">
                    <p className="play-together-section__text--3">{inv.gameName || "Game cùng con"}</p>
                    <span className="play-together-section__badge admin-bg-surface admin-pill">
                      {expired ? "Đã hết hạn" : inv.status === "active" ? "Đang chơi" : "Đang đợi bố/mẹ"}
                    </span>
                  </div>
                  <p className="play-together-section__text--4">
                    {inv.hostName || "Con"} đã tạo phòng · {fmtDateTime(inv.createdAt)}
                  </p>
                  {expired ? (
                    <p className="play-together-section__text--5">Phòng này đã hết hạn — nhờ con tạo phòng mới nhé.</p>
                  ) : (
                    <Button
                      type="button"
                      disabled={joining === inv.sessionId}
                      onClick={() => join(inv)}
                      className="play-together-section__button admin-white-text admin-bg-surface admin-pill"
                    >
                      <Gamepad2 className="play-together-section__gamepad2" />
                      {joining === inv.sessionId ? "Đang vào phòng..." : "Vào chơi cùng con"}
                    </Button>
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
