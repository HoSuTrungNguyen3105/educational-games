/**
 * gameMode.js — game chơi một mình hay chơi cùng nhau, MỘT nguồn sự thật
 * cho mọi thẻ game (trang chủ, Danh mục) và nút mời bố/mẹ.
 *
 * Quy tắc (Nguyên chốt 2026-12-11):
 *  · "coop" (Chơi cùng nhau): bản đối kháng `game.playMode === "classroom"`
 *    (Thi đấu cùng bạn — có phòng chờ nhiều người) HOẶC template
 *    coop/multiplayer/classroom (vd Cờ XO).
 *  · "solo" (Chơi một mình): còn lại.
 */
export function gamePlayMode(game, template) {
  if (game?.playMode === "classroom") return "coop";
  if (["coop", "multiplayer", "classroom"].includes(template?.playMode)) return "coop";
  return "solo";
}

export const GAME_MODE_LABEL = {
  coop: "👥 Chơi cùng nhau",
  solo: "👤 Chơi một mình",
};
