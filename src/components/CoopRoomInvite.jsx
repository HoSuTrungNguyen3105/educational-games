import { useState } from "react";
import { apiFetch } from "../services/api.js";
import { useUserSearch, ROLE_LABELS } from "../hooks/useUserSearch.js";
import { useInviteFriendGate, INVITE_BUTTON_LABELS } from "../hooks/useInviteFriendGate.js";
import { Copy, Check, KeyRound, Loader2, Search, UserPlus, Users } from "lucide-react";

/**
 * Mời người chơi vào phòng coop từ PHÒNG CHỜ (chưa vào ván) — mọi vai trò
 * (học sinh, phụ huynh, giáo viên, admin):
 * 1) Nhập tên tìm người dùng → bấm Mời: gửi lời mời trực tiếp (thông báo +
 *    tin nhắn + socket realtime), người nhận bấm vào là vào đúng phòng này.
 * 2) Mã phòng + link mời (#296) để gửi ngoài.
 * Trước đây ô tìm người chỉ còn nằm trong panel của HtmlGameLoader (hiện khi
 * game trong iframe yêu cầu), phòng chờ chỉ có mã/link + mời bố/mẹ nên
 * Nguyên báo mất phần chọn user để mời (14/12/2026).
 */
export function coopInviteLink(gameId, gameCode) {
  if (typeof window === "undefined" || !gameId || !gameCode) return "";
  const base = window.location.pathname.replace(/\/?$/, "/");
  return `${window.location.origin}${base}#/play/${gameId}?coop=${gameCode}`;
}

export default function CoopRoomInvite({ game, coopSession, onCoopSession }) {
  const gameId = game?._id?.toString() || game?.id;
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");
  const [invitingId, setInvitingId] = useState(null);
  const [invited, setInvited] = useState([]); // [{ id, name }]
  const { query, results, searching, onQueryChange } = useUserSearch();
  const gate = useInviteFriendGate();
  const gameCode = coopSession?.gameCode || null;

  const createRoom = async () => {
    if (!gameId || busy) return;
    setBusy(true);
    setError("");
    try {
      const res = await apiFetch("/game-invites/room", {
        method: "POST",
        body: { gameId, gameName: game?.name },
      });
      if (!res?.sessionId || !res?.gameCode) throw new Error("Chưa tạo được mã phòng, thử lại nhé!");
      onCoopSession?.({ sessionId: res.sessionId, gameCode: res.gameCode, fromUserId: null, fromName: null });
    } catch (e) {
      setError(e?.message || "Chưa tạo được mã phòng, thử lại nhé!");
    } finally {
      setBusy(false);
    }
  };

  const inviteUser = async (user) => {
    if (!gameId || invitingId) return;
    setInvitingId(user.id);
    setError("");
    try {
      // Kèm sessionId hiện tại: server mời vào ĐÚNG phòng đang chờ (chưa có
      // phòng thì server tạo mới và trả sessionId/mã để chủ phòng giữ).
      const res = await apiFetch("/game-invites", {
        method: "POST",
        body: {
          toUserId: user.id,
          gameId,
          gameName: game?.name,
          sessionId: coopSession?.sessionId || undefined,
          gameCode: gameCode || undefined,
        },
      });
      if (!res?.sessionId) throw new Error("Chưa gửi được lời mời, thử lại nhé!");
      onCoopSession?.({
        sessionId: res.sessionId,
        gameCode: res.gameCode || gameCode,
        fromUserId: user.id,
        fromName: user.name || user.username,
      });
      setInvited((prev) => [...prev.filter((u) => u.id !== user.id), { id: user.id, name: user.name || user.username }]);
    } catch (e) {
      setError(e?.message || "Chưa gửi được lời mời, thử lại nhé!");
    } finally {
      setInvitingId(null);
    }
  };

  const copyLink = async () => {
    const link = coopInviteLink(gameId, gameCode);
    if (!link) return;
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      window.prompt("Sao chép link mời này gửi cho bạn chơi cùng:", link);
    }
  };

  return (
    <div className="note-card p-4 text-left w-full">
      <p className="text-xs font-semibold uppercase tracking-wide text-[#8A7C63] mb-2 inline-flex items-center gap-1.5">
        <UserPlus className="w-3.5 h-3.5" /> Mời người chơi cùng
      </p>

      {/* Tìm theo tên → mời trực tiếp */}
      <div className="relative">
        <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-ink/35" />
        <input
          type="text"
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          placeholder="Nhập tên để tìm và mời người chơi…"
          className="w-full rounded-xl border-2 border-ink/10 focus:border-teal outline-none pl-9 pr-3 py-2.5 text-sm bg-white text-ink"
        />
      </div>
      {searching && (
        <p className="text-xs text-ink/50 mt-2 inline-flex items-center gap-1.5">
          <Loader2 className="w-3.5 h-3.5 animate-spin" /> Đang tìm…
        </p>
      )}
      {!searching && query.trim().length >= 2 && results.length === 0 && (
        <p className="text-xs text-ink/50 mt-2">Không tìm thấy người chơi nào với tên này.</p>
      )}
      {results.length > 0 && (
        <div className="mt-2 flex flex-col gap-1.5 max-h-56 overflow-y-auto">
          {results.map((u) => {
            const done = invited.some((x) => x.id === u.id);
            const status = gate.statusFor(u);
            const waiting = status === "pending_out" || status === "pending_parent";
            const showFriendBtn = status !== "friends"; // kể cả phụ huynh đã liên kết
            return (
              <div key={u.id} className="flex items-center gap-2.5 rounded-xl border border-ink/10 px-3 py-2">
                <span className="w-8 h-8 rounded-full bg-teal/10 text-teal flex items-center justify-center font-display font-bold text-sm shrink-0">
                  {(u.name || u.username || "?").slice(0, 1).toUpperCase()}
                </span>
                <span className="flex-1 min-w-0">
                  <span className="block text-sm font-semibold text-ink truncate">{u.name || u.username}</span>
                  <span className="block text-xs text-ink/45 truncate">
                    @{u.username}{u.role ? ` · ${ROLE_LABELS[u.role] || u.role}` : ""}
                  </span>
                </span>
                {status === "friends" ? (
                  <span className="shrink-0 rounded-lg text-xs font-bold px-3 py-1.5 bg-teal/10 text-teal border border-teal/25">Bạn bè</span>
                ) : showFriendBtn && (
                  <button
                    type="button"
                    disabled={waiting || gate.busyId === u.id}
                    onClick={() => gate.act(u)}
                    className="shrink-0 rounded-lg text-xs font-bold px-3 py-1.5 disabled:opacity-50 inline-flex items-center gap-1 bg-ink/5 text-ink border border-ink/15"
                  >
                    {gate.busyId === u.id
                      ? <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      : INVITE_BUTTON_LABELS[status] || "Kết bạn"}
                  </button>
                )}
                <button
                  type="button"
                  disabled={Boolean(invitingId) || done}
                  onClick={() => inviteUser(u)}
                  className="shrink-0 rounded-lg text-xs font-bold px-3 py-1.5 disabled:opacity-50 inline-flex items-center gap-1 bg-teal text-white"
                >
                  {invitingId === u.id
                    ? <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    : done ? <><Check className="w-3.5 h-3.5" /> Đã mời</>
                    : "Mời chơi"}
                </button>
              </div>
            );
          })}
        </div>
      )}
      <p className="text-xs text-ink/50 mt-2">Chưa kết bạn vẫn mời chơi được — bấm Kết bạn nếu muốn kết bạn thêm. Mã/link phòng vẫn gửi ngoài được như cũ.</p>
      {gate.notice && <p className="text-xs text-teal font-semibold mt-2">{gate.notice}</p>}
      {invited.length > 0 && (
        <p className="text-xs text-teal font-semibold mt-2">
          Đã gửi lời mời tới {invited.map((u) => u.name).join(", ")} — bạn ấy bấm vào thông báo là vào đúng phòng này.
        </p>
      )}
      {error && <p className="text-xs text-red-600 mt-2">{error}</p>}

      {/* Mã phòng + link mời */}
      <div className="border-t border-ink/10 mt-3 pt-3 text-center">
        {!gameCode ? (
          <button type="button" onClick={createRoom} disabled={busy}
            className="inline-flex items-center justify-center gap-1.5 text-sm font-semibold text-teal hover:underline disabled:opacity-50">
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Users className="w-4 h-4" />}
            Hoặc tạo mã phòng + link mời
          </button>
        ) : (
          <>
            <p className="text-xs font-semibold uppercase tracking-wide text-[#8A7C63] mb-1 inline-flex items-center gap-1.5">
              <KeyRound className="w-3.5 h-3.5" /> Mã phòng chơi cùng nhau
            </p>
            <p className="font-display text-3xl tracking-[0.25em] text-ink">{gameCode}</p>
            <p className="text-xs text-ink/55 mt-1.5 mb-2">
              Gửi mã này hoặc link mời cho bạn — bạn mở link, đăng nhập là vào đúng phòng này.
            </p>
            <button type="button" onClick={copyLink}
              className="inline-flex items-center justify-center gap-1.5 text-sm font-semibold text-teal hover:underline">
              {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              {copied ? "Đã sao chép link mời!" : "Sao chép link mời"}
            </button>
          </>
        )}
      </div>
    </div>
  );
}

