import { OFFLINE_GAME_MANIFEST } from "../../games/offline/games-src/manifest.js";
import { thumbnailForGame } from "../../lib/gameThumbnail.js";

// TẠM ẨN Math Adventure phía học sinh (yêu cầu của Nguyên, 2026-11-09):
// thẻ ghim dưới đây không render khi cờ này là false. Muốn hiện lại chỉ cần
// đổi thành true — trang /math-adventure, code game và dữ liệu đều giữ nguyên.
export const SHOW_MATH_ADVENTURE = false;

// Game nổi bật được ghim lên đầu (chơi ngay, không cần qua API)
export const FEATURED_GAME = {
  key: "math-adventure",
  path: "/math-adventure",
  name: "Math Adventure",
  subject: "Toán học",
  description: "Giải bài tập, nhận thưởng!",
  icon: "🧮",
};

export const PREVIEW_GAMES = 8;

// Giá trị `activeSubject` đặc biệt: xem nhóm game offline thay vì môn học.
// Game offline. Nguon su that: src/games/src/manifest.js (sinh boi scripts/build-offline-games.mjs)
// Moi game la MOT file HTML rieng trong src/games/offline/<id>.html
// Màu nhận diện cho từng game — khai tường minh để không phải đoán từ class gradient.
const TILE_COLORS = Object.fromEntries(
  OFFLINE_GAME_MANIFEST.map((g) => [
    g.id,
    ({
      "mua-pho-co": "#334155", "dao-ca-do": "#0EA5E9", "math": "#F2B632", "memory": "#3D6FD8", "scramble": "#EE7FA6", "quiz": "#7C5CE0", "snake": "#2A9D8F",
      "flap": "#F2B632", "g2048": "#7C5CE0", "chem": "#2A9D8F", "clock": "#E5533D", "pattern": "#3D6FD8",
      "simon": "#EE7FA6", "anagram": "#F2B632", "stroop": "#7C5CE0", "sumseq": "#3D6FD8", "compare": "#2A9D8F",
      "riddle": "#E5533D", "shapecount": "#EE7FA6",
      "fruit-slash": "#E5533D", "fruit-jar": "#F2B632", "color-blocks": "#3D6FD8", "neon-brick-breaker": "#7C5CE0",
      "spin-jump": "#3D6FD8", "relax-corner": "#2A9D8F", "trung-tam-game": "#7C8AA0",
      "bug-smash": "#E5533D", "garden-pairs": "#EE7FA6", "apple-worm": "#F2B632",
      "parkour-3d-pro": "#2A9D8F", "plantvsanimal": "#7AC74F", "night-strike": "#C0392B",
      "windland": "#7C5CE0", "spirit-realm": "#4A72B8", "first-person-parkour": "#2AA8C8",
      "happy-farm": "#7AC74F", "fieldrunner": "#8BC34A", "cargo": "#F2A03D",
      "find-the-number": "#3D6FD8", "labyrinth": "#7C5CE0", "merge-and-blast": "#F2B632", "temple-run-2d": "#2AA8C8",
    })[g.id] || "#F2B632",
  ])
);

// Game thư giãn offline (loại trừ nhập vai — nằm ở SCHOOL_RPG_GAME)
export const OFFLINE_GAMES = OFFLINE_GAME_MANIFEST.map((g) => ({
  key: g.id,
  id: g.id,
  path: `/offline/${g.id}`,
  name: g.name,
  tag: g.tag,
  description: g.tag,
  icon: g.icon,
  collection: g.collection,
  minAge: g.minAge || null,
  content: g.content || null,
  tint: TILE_COLORS[g.id] || "#F2B632",
  thumb: thumbnailForGame(g),
}));

/** Mục riêng: Công Viên Parkour — folder src/games/offline/congvienparkour/parkour/ */
export const PARKOUR_GAME = OFFLINE_GAMES.find((g) => g.id === "congvienparkour") || null;

/** Dạng 3: Game nhập vai trường học — file gốc src/games/school_mission/ */
export const SCHOOL_RPG_GAME = {
  key: "school-mission",
  path: "/school-mission",
  name: "Trường Vui Vẻ",
  tag: "Nhập vai",
  description: "Khám phá trường học, học từng lớp, làm bài thi",
  icon: "🏫",
  tint: "#3FA97A",
};
