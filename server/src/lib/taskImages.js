// Ảnh phẳng nhiệm vụ: API không trả icon emoji nữa. `icon` giữ để tương
// thích client cũ nhưng giá trị là LINK ẢNH, kèm `image`/`imageUrl` cùng link.
const BY_TYPE = {
  GAME_PLAYED: "/educational-games/task-game.svg", play_game: "/educational-games/task-game.svg",
  GAME_WON: "/educational-games/task-trophy.svg", win_game: "/educational-games/task-trophy.svg",
  QUESTION_ANSWERED: "/educational-games/task-question.svg", answer_question: "/educational-games/task-question.svg",
  ANSWER_CORRECT: "/educational-games/task-check.svg", correct_answer: "/educational-games/task-check.svg",
  XP_EARNED: "/educational-games/task-xp.svg", earn_xp: "/educational-games/task-xp.svg",
  LOGIN: "/educational-games/task-login.svg", login: "/educational-games/task-login.svg",
  SPIN: "/educational-games/task-spin.svg", spin: "/educational-games/task-spin.svg",
};
const IMAGE_RE = /^(https?:\/\/[^\s]{4,500}|\/?[a-zA-Z0-9._/-]{1,200}\.(svg|png|webp|jpg|jpeg))$/;
export function taskImageFor(task = {}) {
  if (task.code === "PLAY_23") return "/educational-games/spin-rare-100.svg";
  for (const v of [task.imageUrl, task.image, task.icon]) {
    const s = String(v || "").trim();
    if (IMAGE_RE.test(s)) return /^https?:\/\//.test(s) || s.startsWith("/educational-games/") ? s : `/educational-games/${s.replace(/^\/+/, "")}`;
  }
  return BY_TYPE[task.type] || "/educational-games/task-default.svg";
}
export function withTaskImage(task = {}) {
  const image = taskImageFor(task);
  return { ...task, icon: image, image, imageUrl: image };
}
