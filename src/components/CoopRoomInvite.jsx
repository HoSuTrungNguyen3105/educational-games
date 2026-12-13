import { useState } from "react";
import { apiFetch } from "../services/api.js";
import { Copy, Check, KeyRound, Loader2, Users } from "lucide-react";

/**
 * Mời BẤT KỲ người dùng nào vào phòng coop bằng mã phòng + link mời —
 * dùng cho mọi vai trò (học sinh, phụ huynh, giáo viên, admin).
 * Trước đây phòng chờ chỉ có nút "Mời bố/mẹ" của học sinh đã liên kết,
 * vào bằng admin/giáo viên thì không có cách mời ai (Nguyên báo 13/12).
 * Người nhận mở link → đăng nhập → tự vào đúng phòng (StudentApp đọc
 * ?coop=<mã> trong hash và gọi join-by-code).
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

  if (!gameCode) {
    return (
      <div className="mt-4">
        <button type="button" onClick={createRoom} disabled={busy}
          className="inline-flex items-center justify-center gap-1.5 text-sm font-semibold text-teal hover:underline disabled:opacity-50">
          {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Users className="w-4 h-4" />}
          Mời bạn chơi cùng (tạo mã phòng)
        </button>
        {error && <p className="text-xs text-red-600 mt-1.5">{error}</p>}
      </div>
    );
  }

  return (
    <div className="note-card p-4 mt-4 text-center">
      <p className="text-xs font-semibold uppercase tracking-wide text-[#8A7C63] mb-1 inline-flex items-center gap-1.5">
        <KeyRound className="w-3.5 h-3.5" /> Mã phòng chơi cùng nhau
      </p>
      <p className="font-display text-3xl tracking-[0.25em] text-ink">{gameCode}</p>
      <p className="text-xs text-ink/55 mt-1.5 mb-3">
        Gửi mã này hoặc link mời cho bạn — bạn mở link, đăng nhập là vào đúng phòng này.
      </p>
      <button type="button" onClick={copyLink}
        className="inline-flex items-center justify-center gap-1.5 text-sm font-semibold text-teal hover:underline">
        {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
        {copied ? "Đã sao chép link mời!" : "Sao chép link mời"}
      </button>
    </div>
  );
}
