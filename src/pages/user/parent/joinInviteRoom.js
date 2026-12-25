import { apiFetch } from "../../../services/api.js";
import { navigate } from "../../../lib/router.js";

// Vào phòng chơi cùng con bằng mã phòng (dùng chung: bấm thông báo lời
// mời + thẻ game ở Chơi cùng con). Ghi phiên coop rồi mở game — StudentApp
// ở /play nhận phiên này để hai bố con/mẹ con chơi cùng.
export async function joinInviteRoom(gameCode) {
  const joined = await apiFetch("/game-invites/join-by-code", {
    method: "POST",
    body: { code: gameCode },
  });
  const session = joined?.data || joined;
  if (!session?.gameId) throw new Error("Không vào được phòng chơi của bé.");
  try {
    sessionStorage.setItem("edu_parent_invite", String(session.gameId));
    sessionStorage.setItem("edu_coop_session", JSON.stringify(session));
  } catch { /* ignore */ }
  navigate(`/play/${session.gameId}`);
}
