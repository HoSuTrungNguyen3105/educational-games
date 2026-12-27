/**
 * ageCurriculum.js (server) — cấu hình "Nên học gì ở Lớp…" theo lớp 1–5.
 *
 * Nguồn chuẩn nằm ở backend: lưu trong kho game_configs với key
 * `age-curriculum`, admin sửa qua trang "Chương trình theo lớp"
 * (CRUD chủ đề: thêm/xoá/sửa/đổi thứ tự, chọn môn + game). Chưa lưu
 * bản nào thì GET trả bản mặc định dưới đây để client luôn có dữ liệu.
 * PUT được validate tại đây — dữ liệu sai cấu trúc bị từ chối 400.
 */

import { nameKey } from "../utils/textFold.js";
import { AGE_RESTRICTED_GAME_IDS } from "./contentAgePolicy.js";
import { resolveCurriculumIconKey } from "./curriculumIcons.js";

export const AGE_CURRICULUM_KEY = "age-curriculum";

export const DEFAULT_AGE_CURRICULUM = {
  grades: {
    1: {
      focus: "Nhận biết số, chữ cái, màu sắc — học ngắn theo từng màn 10–15 phút.",
      topics: [
        { icon: "🔢", iconKey: "counting", name: "Đếm 1–20", sub: "Số học", gameId: "math" },
        { icon: "🔤", iconKey: "alphabet", name: "Bảng chữ cái", sub: "Tiếng Việt", gameId: "anagram" },
        { icon: "🧊", iconKey: "shapes-colors", name: "Hình khối & màu", sub: "Logic", gameId: "color-blocks" },
      ],
    },
    2: {
      focus: "Cộng trừ trong 100, ghi nhớ có chủ đích, tập đọc hiểu câu ngắn.",
      topics: [
        { icon: "➕", iconKey: "addition-subtraction", name: "Cộng trừ trong 100", sub: "Toán", gameId: "math" },
        { icon: "🃏", iconKey: "memory-pairs", name: "Ghép cặp hình", sub: "Trí nhớ", gameId: "memory" },
        { icon: "🌱", iconKey: "garden-pairs", name: "Tìm cặp theo chủ đề", sub: "Quan sát", gameId: "garden-pairs" },
      ],
    },
    3: {
      focus: "Bảng nhân chia, tìm quy luật dãy số, tăng tốc độ đọc.",
      topics: [
        { icon: "🍉", iconKey: "number-tiles", name: "Ghép ô số", sub: "Luyện tính", gameId: "g2048" },
        { icon: "⭐", iconKey: "pattern", name: "Tìm quy luật", sub: "Logic", gameId: "pattern" },
        { icon: "🎉", iconKey: "quiz", name: "Hỏi đáp kiến thức", sub: "Tổng hợp", gameId: "quiz" },
      ],
    },
    4: {
      focus: "Phân số, đo lường, tính tiền — bắt đầu chơi game cần chiến thuật.",
      topics: [
        { icon: "🌻", iconKey: "nature", name: "Thực vật & động vật", sub: "Khoa học", gameId: "plantvsanimal" },
        { icon: "🚜", iconKey: "farm-money", name: "Tính tiền, quản lý trại", sub: "Toán đời sống", gameId: "happy-farm" },
        { icon: "🏰", iconKey: "knowledge-maze", name: "Mê cung tri thức", sub: "Đọc hiểu", gameId: "knowledge-maze" },
      ],
    },
    5: {
      focus: "Toán trộn, suy luận logic, ôn trước buổi kiểm tra.",
      topics: [
        { icon: "🚚", iconKey: "trade-money", name: "Mua bán & tiền tệ", sub: "Toán áp dụng", gameId: "cargo" },
        { icon: "🌾", iconKey: "defense-plan", name: "Lập kế hoạch phòng thủ", sub: "Chiến thuật", gameId: "fieldrunner" },
        { icon: "🌀", iconKey: "space-3d", name: "Không gian 3D", sub: "Tư duy", gameId: "discovery-maze" },
      ],
    },
  },
};

const GRADES = [1, 2, 3, 4, 5];

// Game kinh dị/trinh thám người lớn (parentHidden trong
// src/games/offline/games-src/manifest.js) — chương trình tiểu học
// lớp 1–5 (6–10 tuổi) không được gợi ý các game này. Thêm game kinh dị
// mới vào manifest thì bổ sung id tại đây; dropdown phía client cũng
// lọc theo parentHidden/content/tag nên hai lớp chặn khớp nhau.
export const HORROR_GAME_IDS = AGE_RESTRICTED_GAME_IDS;


/** Kiểm tra + chuẩn hoá cấu hình; trả { errors, value } (value null nếu lỗi). */
export function validateAgeCurriculum(input) {
  const errors = [];
  const gradesIn = input?.grades;
  if (!gradesIn || typeof gradesIn !== "object") {
    return { errors: ["Thiếu `grades` (chương trình theo lớp 1–5)"], value: null };
  }
  // Chỉ khối tiểu học 1–5: khối lớp ngoài (6–12…) bị từ chối rõ ràng
  // thay vì âm thầm bỏ qua khi lưu.
  for (const k of Object.keys(gradesIn)) {
    if (!GRADES.includes(Number(k))) {
      errors.push(`Khối lớp ${k} không thuộc chương trình tiểu học (chỉ lớp 1–5)`);
    }
  }
  const grades = {};
  for (const g of GRADES) {
    const entry = gradesIn[g] ?? gradesIn[String(g)];
    if (!entry || typeof entry !== "object") {
      errors.push(`Lớp ${g}: thiếu cấu hình`);
      continue;
    }
    const focus = String(entry.focus || "").trim().slice(0, 300);
    const topicsIn = Array.isArray(entry.topics) ? entry.topics : [];
    if (!topicsIn.length) errors.push(`Lớp ${g}: cần ít nhất 1 chủ đề`);
    if (topicsIn.length > 12) errors.push(`Lớp ${g}: tối đa 12 chủ đề`);
    const topics = topicsIn.slice(0, 12).map((t, i) => {
      const name = String(t?.name || "").trim().slice(0, 80);
      const sub = String(t?.sub || "").trim().slice(0, 60);
      // Liên kết thật: môn theo subjectId (collection subjects), bài học
      // theo lessonId (collection lessons, đã xuất bản), game offline theo
      // gameId. `sub` giữ bản sao tên để client cũ/kid hiển thị không cần
      // tra thêm; routes/gameConfigs kiểm tra tồn tại + đồng bộ tên khi lưu.
      const subjectId = t?.subjectId ? String(t.subjectId).trim().slice(0, 80) : null;
      const lessonId = t?.lessonId ? String(t.lessonId).trim().slice(0, 80) : null;
      const gameId = String(t?.gameId || "").trim().slice(0, 80);
      const icon = String(t?.icon || "⭐").trim().slice(0, 8) || "⭐";
      if (!name) errors.push(`Lớp ${g} chủ đề ${i + 1}: thiếu tên`);
      if (!sub) errors.push(`Lớp ${g} chủ đề ${i + 1}: thiếu môn học`);
      if (!gameId) errors.push(`Lớp ${g} chủ đề ${i + 1}: thiếu game`);
      if (HORROR_GAME_IDS.has(gameId)) {
        errors.push(`Lớp ${g} chủ đề ${i + 1}: game kinh dị không phù hợp chương trình tiểu học lớp 1–5, hãy chọn game khác`);
      }
      const iconKey = resolveCurriculumIconKey(t);
      return { icon, iconKey, name, sub, subjectId, lessonId, gameId };
    });
    // Trùng chủ đề / môn chồng dấu trong cùng một lớp ("Toán" + "Toan")
    // → báo rõ để sửa thành một tên chuẩn, không lưu hai bản chồng nhau.
    const seenTopic = new Map();
    const seenSub = new Map();
    for (const t of topics) {
      const tk = nameKey(t.name);
      if (tk && seenTopic.has(tk)) errors.push(`Lớp ${g}: chủ đề “${t.name}” trùng với “${seenTopic.get(tk)}” (không dấu)`);
      else if (tk) seenTopic.set(tk, t.name);
      const sk = nameKey(t.sub);
      if (sk && seenSub.has(sk) && seenSub.get(sk) !== t.sub) {
        errors.push(`Lớp ${g}: môn “${t.sub}” chồng với môn “${seenSub.get(sk)}” (trùng khi bỏ dấu) — dùng một tên môn chuẩn`);
      } else if (sk) seenSub.set(sk, t.sub);
    }
    grades[g] = { focus, topics };
  }
  return errors.length ? { errors, value: null } : { errors, value: { grades } };
}
