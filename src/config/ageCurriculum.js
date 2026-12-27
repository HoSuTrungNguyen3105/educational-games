/**
 * ageCurriculum.js — "lớp này nên học gì".
 *
 * Nguồn chuẩn ở BACKEND (key `age-curriculum` trong kho game_configs,
 * mặc định + validate ở server/src/lib/ageCurriculum.js; admin sửa ở
 * trang "Chương trình theo lớp"). File này chỉ giữ bản mặc định làm
 * dự phòng khi chưa gọi được API + hàm nạp bản mới nhất từ server.
 */

import { clampGrade, gradeForAge } from "../lib/kidSettings.js";
import { resolveCurriculumIconKey, curriculumIconUrl } from "./curriculumIcons.js";

export const CURRICULUM_BY_GRADE = {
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
};

/** Tra theo lớp (1–5) hoặc tuổi (6–10); giá trị lạ thì kẹp về lớp gần nhất. */
export function curriculumFor(gradeOrAge) {
  const g = clampGrade(gradeOrAge >= 6 ? gradeForAge(gradeOrAge) : gradeOrAge);
  return { grade: g, ...CURRICULUM_BY_GRADE[g] };
}

export const curriculumTopicsFor = (gradeOrAge) => curriculumFor(gradeOrAge).topics;

/** Dòng tóm tắt cho bảng "chương trình các lớp". */
export const curriculumSummary = (g) =>
  CURRICULUM_BY_GRADE[clampGrade(g)].topics.map((t) => t.name).join(" · ");

export const CURRICULUM_GRADES = Object.keys(CURRICULUM_BY_GRADE).map(Number);

export const AGE_CURRICULUM_KEY = "age-curriculum";

/** Chuẩn hoá dữ liệu server trả về; sai cấu trúc → null (dùng mặc định). */
export function normalizeCurriculum(values) {
  const grades = values?.grades;
  if (!grades || typeof grades !== "object") return null;
  const out = {};
  for (const g of [1, 2, 3, 4, 5]) {
    const e = grades[g] ?? grades[String(g)];
    if (!e || !Array.isArray(e.topics) || !e.topics.length) return null;
    out[g] = {
      focus: String(e.focus || ""),
      topics: e.topics.map((t) => ({
        icon: String(t?.icon || "⭐"),
        iconKey: resolveCurriculumIconKey(t),
        iconUrl: String(t?.iconUrl || curriculumIconUrl(resolveCurriculumIconKey(t))),
        name: String(t?.name || ""),
        sub: String(t?.sub || ""),
        subjectId: t?.subjectId ? String(t.subjectId) : null,
        lessonId: t?.lessonId ? String(t.lessonId) : null,
        lessonTitle: t?.lessonTitle ? String(t.lessonTitle) : null,
        gameId: String(t?.gameId || ""),
      })).filter((t) => t.name && t.gameId),
    };
    if (!out[g].topics.length) return null;
  }
  return out;
}

/**
 * Nạp chương trình từ backend (GET /api/game-configs/age-curriculum).
 * Trả { grades, fromServer } — lỗi mạng/dữ liệu sai thì grades = bản
 * mặc định trong file này để giao diện không bao giờ trống.
 */
export async function loadCurriculum() {
  try {
    const { gameConfigStore } = await import("../services/api.js");
    const r = await gameConfigStore.get(AGE_CURRICULUM_KEY);
    const grades = normalizeCurriculum(r?.config?.values);
    if (grades) return { grades, fromServer: r?.source !== "default" };
  } catch { /* dùng bản mặc định */ }
  return { grades: CURRICULUM_BY_GRADE, fromServer: false };
}

export const curriculumFrom = (grades, gradeOrAge) => {
  const g = clampGrade(gradeOrAge >= 6 ? gradeForAge(gradeOrAge) : gradeOrAge);
  return { grade: g, ...(grades?.[g] || CURRICULUM_BY_GRADE[g]) };
};

export const curriculumSummaryFrom = (grades, g) =>
  (grades?.[clampGrade(g)] || CURRICULUM_BY_GRADE[clampGrade(g)]).topics
    .map((t) => t.name).join(" · ");
