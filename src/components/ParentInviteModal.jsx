import { useEffect, useState } from "react";
import { apiFetch } from "../services/api.js";
import { parentApi } from "../services/parentApi.js";
import { Modal, PrimaryButton, GhostButton } from "./ui";
import { Users, KeyRound, PartyPopper, Loader2 } from "lucide-react";

/**
 * Học sinh mời phụ huynh ĐÃ LIÊN KẾT vào chơi cùng một game:
 * chọn bố/mẹ → server tạo phiên chơi + MÃ PHÒNG 6 ký tự (đồng thời gửi
 * thông báo + tin nhắn cho phụ huynh). Phụ huynh nhập mã phòng ở
 * "Nhập mã game từ bé" là vào đúng phòng của bé.
 */
export default function ParentInviteModal({ game, onClose, onCreated }) {
  const gameId = game?._id?.toString() || game?.id;
  const gameName = game?.name || "trò chơi";
  const [parents, setParents] = useState(null); // null = đang tải
  const [loadError, setLoadError] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [created, setCreated] = useState(null); // { gameCode, parentName }
  const [error, setError] = useState("");

  const loadParents = () => {
    setParents(null);
    setLoadError(false);
    parentApi
      .myParents()
      .then((list) => setParents(Array.isArray(list?.parents) ? list.parents : Array.isArray(list) ? list : []))
      // Lỗi tải KHÔNG được nuốt thành "chưa liên kết" — bé đã liên kết mà
      // hộp mời báo chưa liên kết (test live tối 12/12), tải lại mới đúng.
      .catch(() => { setParents(null); setLoadError(true); });
  };

  useEffect(loadParents, []);

  const invite = async (parent) => {
    if (!gameId || busyId) return;
    setBusyId(parent.id);
    setError("");
    try {
      const res = await apiFetch("/game-invites", {
        method: "POST",
        body: { toUserId: parent.id, gameId, gameName },
      });
      if (!res?.gameCode) throw new Error("Chưa tạo được mã phòng, thử lại nhé!");
      setCreated({ gameCode: res.gameCode, parentName: parent.name || parent.username });
      // Chủ phòng phải giữ sessionId ngay từ lúc tạo lời mời — thiếu nó,
      // iframe game không có seed chung và nước đi không vào room coop.
      if (res.sessionId) onCreated?.({ sessionId: res.sessionId, fromUserId: parent.id, fromName: parent.name || parent.username, gameCode: res.gameCode });
    } catch (e) {
      setError(e?.message || "Chưa gửi được lời mời, thử lại nhé!");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <Modal onClose={onClose} contentClassName="!max-w-[480px] !p-6 sm:!p-7">
      <div className="text-center">
        <div className="mb-3 inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-teal-50 text-teal">
          <Users className="w-8 h-8" />
        </div>
        <h2 className="font-display text-2xl font-bold text-ink mb-1">Mời bố/mẹ chơi cùng</h2>
        <p className="text-sm text-ink/60 mb-5">Game: <b className="text-ink">{gameName}</b></p>

        {created ? (
          <>
            <div className="rounded-2xl bg-amber-50 border-2 border-dashed border-amber-300 px-4 py-4 mb-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-amber-700 mb-1 inline-flex items-center gap-1.5">
                <KeyRound className="w-3.5 h-3.5" /> Mã phòng của bé
              </p>
              <p className="font-display text-4xl tracking-[0.25em] text-ink">{created.gameCode}</p>
            </div>
            <p className="text-sm text-ink/70 leading-relaxed mb-2">
              Đưa mã này cho <b>{created.parentName}</b> nhập ở mục <b>“Nhập mã game từ bé”</b> —
              bố/mẹ vào phòng là hai người chơi cùng nhau ngay.
            </p>
            <p className="text-xs text-ink/45 mb-5">
              Em cũng đã gửi thông báo + tin nhắn kèm mã cho bố/mẹ rồi. Mã có hiệu lực 24 giờ.
              Khi bố/mẹ vào phòng, màn hình của bé sẽ tự chuyển sang phòng chờ.
            </p>
            <PrimaryButton onClick={onClose} className="w-full inline-flex items-center justify-center gap-2">
              <PartyPopper className="w-4 h-4" /> Xong, chờ bố/mẹ vào phòng
            </PrimaryButton>
          </>
        ) : loadError ? (
          <>
            <p className="text-sm text-ink/70 leading-relaxed mb-5">
              Chưa tải được danh sách phụ huynh của bé. Kiểm tra mạng rồi thử lại nhé!
            </p>
            <PrimaryButton onClick={loadParents} className="w-full mb-2">Thử lại</PrimaryButton>
            <GhostButton onClick={onClose} className="w-full">Để sau</GhostButton>
          </>
        ) : parents === null ? (
          <p className="text-sm text-ink/50 py-6 inline-flex items-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin" /> Đang tải danh sách phụ huynh…
          </p>
        ) : parents.length === 0 ? (
          <>
            <p className="text-sm text-ink/70 leading-relaxed mb-5">
              Bé chưa liên kết với phụ huynh nào. Hãy vào mục <b>“Phụ huynh của em”</b>,
              tạo mã liên kết và đưa cho bố/mẹ liên kết trước, rồi quay lại đây mời chơi cùng nhé!
            </p>
            <GhostButton onClick={onClose} className="w-full">Để sau</GhostButton>
          </>
        ) : (
          <>
            <p className="text-sm text-ink/60 mb-4">Chọn bố/mẹ muốn mời vào chơi cùng:</p>
            <div className="flex flex-col gap-2.5 mb-4">
              {parents.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  disabled={Boolean(busyId)}
                  onClick={() => invite(p)}
                  className="flex items-center gap-3 rounded-2xl border-2 border-ink/10 hover:border-teal px-4 py-3 text-left transition disabled:opacity-50"
                >
                  <span className="w-10 h-10 rounded-full bg-teal/10 text-teal flex items-center justify-center font-display font-bold">
                    {(p.name || p.username || "?").slice(0, 1).toUpperCase()}
                  </span>
                  <span className="flex-1 min-w-0">
                    <span className="block font-semibold text-ink truncate">{p.name || p.username}</span>
                    <span className="block text-xs text-ink/45">@{p.username}</span>
                  </span>
                  {busyId === p.id
                    ? <Loader2 className="w-4 h-4 animate-spin text-teal" />
                    : <span className="text-sm font-semibold text-teal">Mời →</span>}
                </button>
              ))}
            </div>
            {error && <p className="text-sm text-red-600 mb-3">{error}</p>}
            <GhostButton onClick={onClose} className="w-full">Để sau</GhostButton>
          </>
        )}
      </div>
    </Modal>
  );
}
