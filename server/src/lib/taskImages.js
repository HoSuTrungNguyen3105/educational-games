// Ảnh phẳng nhiệm vụ: API không trả icon emoji nữa. `icon` giữ để tương
// thích client cũ nhưng giá trị là LINK ẢNH, kèm `image`/`imageUrl` cùng link.
const BY_TYPE = {
  GAME_PLAYED: "/task-game.svg", play_game: "/task-game.svg",
  GAME_WON: "/task-trophy.svg", win_game: "/task-trophy.svg",
  QUESTION_ANSWERED: "/task-question.svg", answer_question: "/task-question.svg",
  ANSWER_CORRECT: "/task-check.svg", correct_answer: "/task-check.svg",
  XP_EARNED: "/task-xp.svg", earn_xp: "/task-xp.svg",
  LOGIN: "/task-login.svg", login: "/task-login.svg",
  SPIN: "/task-spin.svg", spin: "/task-spin.svg",
};
const IMAGE_RE = /^(https?:\/\/[^\s]{4,500}|\/?[a-zA-Z0-9._/-]{1,200}\.(svg|png|webp|jpg|jpeg))$/;
export function taskImageFor(task = {}) {
  if (task.code === "PLAY_23") return "/spin-rare-100.svg";
  for (const v of [task.imageUrl, task.image, task.icon]) {
    const s = String(v || "").trim();
    if (IMAGE_RE.test(s)) return /^https?:\/\//.test(s) || s.startsWith("/") ? s : `/${s}`;
  }
  return BY_TYPE[task.type] || "/task-default.svg";
}
export function withTaskImage(task = {}) {
  const image = taskImageFor(task);
  return { ...task, icon: image, image, imageUrl: image };
}
