// Seed học sinh mẫu vào các lớp có sẵn (Nguyên yêu cầu 18/12/2026) — nút
// "Seed học sinh mẫu" ở trang Người dùng (/dashboard/users) gọi
// POST /api/users/seed-students (chỉ admin). Cùng mẫu với seed bài học
// (services/lessonSeed.js): dữ liệu nằm trong code, bấm nhiều lần không
// nhân bản, không ghi đè tài khoản đã có (trùng tên đăng nhập/email thì
// bỏ qua).
//
// Nguyên chốt 18/12/2026 (bản đầu seed vào 5 lớp mẫu khối 1–5, mỗi lớp chỉ
// 5 em nên bị chê ít): nạp thẳng vào 3 lớp thật 3N2 / 4A1 / 2A5, mỗi
// lớp 30 em, KHÔNG tạo lớp mẫu nữa. Lớp đích tra theo MÃ lớp (code) vì id
// lớp khác nhau giữa localhost và production; lớp chưa có trong DB thì tạo
// mới đúng tên/mã/năm học khai báo dưới đây rồi mới nạp học sinh.
//
// Tên đăng nhập theo lớp: hs11n201…hs11n230, hs12a101…hs12a130,
// hs10a501…hs10a530; mật khẩu chung "123456" (ghi vào generatedPassword để
// admin thấy ở cột Mật khẩu trong bảng Người dùng và đổi lại khi cần).
// Họ tên sinh xác định từ các bảng họ/đệm/tên dưới đây (cùng một danh sách
// ở mọi lần seed nên idempotent theo tên đăng nhập). Lớp 10–12 không có mã
// tuổi (ageCode chỉ phủ khối 1–5) nên để trống.

import { getCollection } from "../db.js";
import { createUser, removeUser } from "./authService.js";
import { createClass, deleteClass, getClassByCode, setStudentClass } from "./classService.js";
import { nameKey } from "../utils/textFold.js";

export const SAMPLE_STUDENT_PASSWORD = "123456";
export const STUDENTS_PER_CLASS = 30;

// Lớp đích nhận học sinh mẫu. Sửa danh sách lớp/sĩ số tại đây.
export const TARGET_CLASSES = [
  { name: "3N2", code: "3N2", legacyCodes: ["11N2"], schoolYear: "2025-2026", usernamePrefix: "hs11n2" },
  { name: "4A1", code: "4A1", legacyCodes: ["12A1"], schoolYear: "2025-2026", usernamePrefix: "hs12a1" },
  { name: "2A5", code: "2A5", legacyCodes: ["10A5", "673737"], schoolYear: "2025-2026", usernamePrefix: "hs10a5" },
];

const FAMILY_NAMES = [
  "Nguyễn", "Trần", "Lê", "Phạm", "Hoàng", "Huỳnh", "Phan", "Vũ", "Võ",
  "Đặng", "Bùi", "Đỗ", "Hồ", "Ngô", "Dương", "Lý", "Trương", "Đinh",
  "Cao", "Chu", "Tạ", "Lưu", "Đoàn", "Trịnh", "Mai", "Hà",
];
const BOY_MIDDLE_NAMES = ["Văn", "Minh", "Đức", "Quang", "Hữu", "Thanh", "Xuân", "Công", "Đình", "Trọng"];
const GIRL_MIDDLE_NAMES = ["Thị", "Ngọc", "Thu", "Phương", "Khánh", "Thanh", "Mỹ", "Hải", "Diệu", "Kim"];
const BOY_NAMES = [
  "An", "Bảo", "Cường", "Dũng", "Đạt", "Hiếu", "Huy", "Khang", "Khôi", "Long",
  "Minh", "Nam", "Phong", "Phúc", "Quân", "Sơn", "Tài", "Thắng", "Thành", "Thịnh",
  "Tiến", "Trí", "Trung", "Tuấn", "Tùng", "Việt", "Vinh", "Kiệt", "Hào", "Duy",
];
const GIRL_NAMES = [
  "Anh", "Bình", "Chi", "Duyên", "Giang", "Hà", "Hân", "Hằng", "Hương", "Khanh",
  "Lan", "Linh", "Ly", "Mai", "My", "Ngân", "Ngọc", "Nhi", "Như", "Oanh",
  "Phương", "Quỳnh", "Thảo", "Trang", "Trâm", "Uyên", "Vân", "Vy", "Yến", "Châu",
];

// Danh sách học sinh mẫu xác định: cùng đầu vào luôn ra cùng một roster
// (tên đăng nhập cố định theo lớp + số thứ tự) để seed lại chỉ bỏ qua.
function buildSampleStudents() {
  const rows = [];
  TARGET_CLASSES.forEach((targetClass, classIndex) => {
    for (let i = 0; i < STUDENTS_PER_CLASS; i++) {
      const gender = (i + classIndex) % 2 === 0 ? "boy" : "girl";
      const family = FAMILY_NAMES[(i * 7 + classIndex * 11) % FAMILY_NAMES.length];
      const middleNames = gender === "boy" ? BOY_MIDDLE_NAMES : GIRL_MIDDLE_NAMES;
      const firstNames = gender === "boy" ? BOY_NAMES : GIRL_NAMES;
      const middle = middleNames[(i * 3 + classIndex * 7) % middleNames.length];
      const first = firstNames[(i * 11 + classIndex * 13) % firstNames.length];
      rows.push({
        username: `${targetClass.usernamePrefix}${String(i + 1).padStart(2, "0")}`,
        name: `${family} ${middle} ${first}`,
        gender,
        classCode: targetClass.code,
      });
    }
  });
  return rows;
}

export const SAMPLE_STUDENTS = buildSampleStudents();

const DUPLICATE_MESSAGES = ["Tên đăng nhập đã tồn tại", "Email đã được sử dụng"];

/**
 * Nạp học sinh mẫu vào các lớp đích. Idempotent: lớp đã có thì dùng lại
 * (tra theo mã lớp), tài khoản đã tồn tại thì bỏ qua nguyên trạng (không
 * đổi mật khẩu, không chuyển lớp). Trả
 * { created, skipped, total, classesCreated, errors }.
 */
export async function seedSampleStudents() {
  let classesCreated = 0;
  const classIdByCode = new Map();
  for (const targetClass of TARGET_CLASSES) {
    let cls = await getClassByCode(targetClass.code);
    // Lớp production có thể chưa được admin đổi mã cũ: dùng lại lớp đó,
    // không tự đổi dữ liệu và không tạo lớp trùng khi seed lại.
    for (const legacyCode of targetClass.legacyCodes || []) {
      if (cls) break;
      cls = await getClassByCode(legacyCode);
    }
    if (!cls) {
      // Lớp cùng tên khác dấu/hoa-thường cũng dùng lại, không tạo lớp trùng.
      const all = await getCollection("classes").find({}, { projection: { id: 1, name: 1, code: 1 } }).toArray();
      cls = all.find((c) => nameKey(c.name) === nameKey(targetClass.name)) || null;
      if (cls) console.warn(`[seed] Lớp "${targetClass.name}": dùng lại lớp đã có "${cls.name}" (mã ${cls.code || "—"}), không tạo lớp trùng.`);
    }
    if (!cls) {
      cls = await createClass({
        name: targetClass.name,
        code: targetClass.code,
        schoolYear: targetClass.schoolYear,
      });
      classesCreated += 1;
    }
    classIdByCode.set(targetClass.code, cls.id);
  }

  let created = 0;
  let skipped = 0;
  const errors = [];
  for (const student of SAMPLE_STUDENTS) {
    try {
      const user = await createUser({
        username: student.username,
        email: `${student.username}@mau.eduplay.local`,
        password: SAMPLE_STUDENT_PASSWORD,
        generatedPassword: SAMPLE_STUDENT_PASSWORD,
        name: student.name,
        role: "student",
        gender: student.gender,
      });
      await setStudentClass(user.id, classIdByCode.get(student.classCode));
      created += 1;
    } catch (e) {
      if (DUPLICATE_MESSAGES.includes(e.message)) {
        skipped += 1;
      } else {
        errors.push({ username: student.username, message: e.message });
      }
    }
  }

  return { created, skipped, total: SAMPLE_STUDENTS.length, classesCreated, errors };
}

// ── Dọn dữ liệu mẫu của bản seed đầu (PR #331) ─────────────────────────
// Bản đầu seed vào 5 lớp mẫu khối 1–5 với 25 học sinh hsmau01–hsmau25.
// Nguyên yêu cầu 18/12/2026 xoá sạch phần đó, chỉ giữ học sinh ở 3 lớp
// hiện tại (3N2/4A1/2A5), KHÔNG xoá user cũ. Phạm vi xoá khoá chặt:
//   · Lớp: chỉ đúng 5 mã lớp mẫu MAU1A–MAU5A.
//   · Học sinh: chỉ đúng 25 tên đăng nhập hsmau01–hsmau25 VÀ đang không ở
//     lớp thật nào (ở lớp mẫu, chưa có lớp, hoặc lớp đã bị xoá). Tài khoản
//     trùng tên nhưng đang học lớp thật thì giữ nguyên, báo ở `kept`.
//   · User khác (kể cả đang ngồi trong lớp mẫu) không bị xoá; lớp mẫu bị
//     xoá thì gỡ classId về null cho họ thay vì để trỏ vào lớp không còn.
export const LEGACY_SAMPLE_CLASS_CODES = ["MAU1A", "MAU2A", "MAU3A", "MAU4A", "MAU5A"];
export const LEGACY_SAMPLE_USERNAMES = Array.from(
  { length: 25 },
  (_, i) => `hsmau${String(i + 1).padStart(2, "0")}`,
);

/**
 * Xoá 5 lớp mẫu + học sinh mẫu của bản seed đầu. Trả
 * { deletedStudents, deletedClasses, unassigned, kept }.
 */
export async function cleanupSampleData() {
  const classesCol = getCollection("classes");
  const usersCol = getCollection("users");

  const sampleClasses = await classesCol
    .find({ code: { $in: LEGACY_SAMPLE_CLASS_CODES } })
    .toArray();
  const sampleClassIds = new Set(sampleClasses.map((c) => c.id));
  const allClasses = await classesCol.find({}).project({ id: 1 }).toArray();
  const realClassIds = new Set(
    allClasses.map((c) => c.id).filter((id) => !sampleClassIds.has(id)),
  );

  const candidates = await usersCol
    .find({ username: { $in: LEGACY_SAMPLE_USERNAMES } })
    .toArray();
  let deletedStudents = 0;
  const kept = [];
  for (const user of candidates) {
    if (user.classId && realClassIds.has(user.classId)) {
      kept.push(user.username);
      continue;
    }
    await removeUser(user.id);
    deletedStudents += 1;
  }

  // User còn lại trong lớp mẫu (không phải học sinh mẫu) — gỡ lớp, giữ user.
  let unassigned = 0;
  if (sampleClassIds.size > 0) {
    const res = await usersCol.updateMany(
      { classId: { $in: [...sampleClassIds] } },
      { $set: { classId: null } },
    );
    unassigned = res.modifiedCount || 0;
  }

  let deletedClasses = 0;
  for (const cls of sampleClasses) {
    await deleteClass(cls.id);
    deletedClasses += 1;
  }

  return { deletedStudents, deletedClasses, unassigned, kept };
}
