// Seed 25 học sinh mẫu (Nguyên yêu cầu 18/12/2026) — nút "Seed học sinh
// mẫu" ở trang Người dùng (/dashboard/users) gọi POST /api/users/seed-students
// (chỉ admin). Cùng mẫu với seed bài học (services/lessonSeed.js): dữ liệu
// nằm trong code, bấm nhiều lần không nhân bản, không ghi đè tài khoản đã có
// (trùng tên đăng nhập/email thì bỏ qua).
//
// Học sinh mẫu chia đều 5 khối lớp 1–5, mỗi khối 1 lớp mẫu riêng
// (mã MAU1A…MAU5A, tên "Lớp 1A (mẫu)"…) để không lẫn vào lớp thật và dễ
// xoá hàng loạt khi không cần nữa. Tên đăng nhập hsmau01…hsmau25, mật khẩu
// chung "123456" (ghi vào generatedPassword để admin thấy ở cột Mật khẩu
// trong bảng Người dùng và đổi lại khi cần). Mã tuổi khớp khối lớp theo
// config/ageCodes.js.

import { createUser } from "./authService.js";
import { createClass, getClassByCode, setStudentClass } from "./classService.js";

export const SAMPLE_STUDENT_PASSWORD = "123456";

const AGE_CODE_BY_GRADE = {
  1: "kid-sprout",
  2: "kid-blossom",
  3: "kid-breeze",
  4: "kid-river",
  5: "kid-summit",
};

// Lớp mẫu theo khối: mã lớp cố định để seed lại dùng đúng lớp cũ.
export const SAMPLE_CLASSES = [1, 2, 3, 4, 5].map((grade) => ({
  grade,
  name: `Lớp ${grade}A (mẫu)`,
  code: `MAU${grade}A`,
}));

// [tên đăng nhập, họ tên, giới tính, khối lớp]
export const SAMPLE_STUDENTS = [
  // Khối 1
  ["hsmau01", "Nguyễn Văn An", "boy", 1],
  ["hsmau02", "Trần Ngọc Anh", "girl", 1],
  ["hsmau03", "Lê Minh Khang", "boy", 1],
  ["hsmau04", "Phạm Thu Hằng", "girl", 1],
  ["hsmau05", "Hoàng Gia Bảo", "boy", 1],
  // Khối 2
  ["hsmau06", "Vũ Thanh Tùng", "boy", 2],
  ["hsmau07", "Đặng Phương Linh", "girl", 2],
  ["hsmau08", "Bùi Quốc Huy", "boy", 2],
  ["hsmau09", "Đỗ Khánh Ly", "girl", 2],
  ["hsmau10", "Hồ Đức Anh", "boy", 2],
  // Khối 3
  ["hsmau11", "Ngô Bảo Châu", "girl", 3],
  ["hsmau12", "Dương Tuấn Kiệt", "boy", 3],
  ["hsmau13", "Lý Hải Yến", "girl", 3],
  ["hsmau14", "Phan Văn Đức", "boy", 3],
  ["hsmau15", "Võ Thanh Thảo", "girl", 3],
  // Khối 4
  ["hsmau16", "Trương Minh Quân", "boy", 4],
  ["hsmau17", "Đinh Ngọc Mai", "girl", 4],
  ["hsmau18", "Cao Văn Nam", "boy", 4],
  ["hsmau19", "Chu Thu Trang", "girl", 4],
  ["hsmau20", "Tạ Quang Huy", "boy", 4],
  // Khối 5
  ["hsmau21", "Lưu Khánh Ngân", "girl", 5],
  ["hsmau22", "Đoàn Văn Thắng", "boy", 5],
  ["hsmau23", "Trịnh Mỹ Duyên", "girl", 5],
  ["hsmau24", "Mai Xuân Trường", "boy", 5],
  ["hsmau25", "Hà Phương Anh", "girl", 5],
];

const DUPLICATE_MESSAGES = ["Tên đăng nhập đã tồn tại", "Email đã được sử dụng"];

/**
 * Nạp học sinh mẫu vào DB. Idempotent: lớp mẫu đã có thì dùng lại, tài
 * khoản đã tồn tại thì bỏ qua nguyên trạng (không đổi mật khẩu, không
 * chuyển lớp). Trả { created, skipped, total, classesCreated, errors }.
 */
export async function seedSampleStudents() {
  let classesCreated = 0;
  const classIdByGrade = new Map();
  for (const sampleClass of SAMPLE_CLASSES) {
    let cls = await getClassByCode(sampleClass.code);
    if (!cls) {
      cls = await createClass({ name: sampleClass.name, code: sampleClass.code });
      classesCreated += 1;
    }
    classIdByGrade.set(sampleClass.grade, cls.id);
  }

  let created = 0;
  let skipped = 0;
  const errors = [];
  for (const [username, name, gender, grade] of SAMPLE_STUDENTS) {
    try {
      const user = await createUser({
        username,
        email: `${username}@mau.eduplay.local`,
        password: SAMPLE_STUDENT_PASSWORD,
        generatedPassword: SAMPLE_STUDENT_PASSWORD,
        name,
        role: "student",
        ageCode: AGE_CODE_BY_GRADE[grade],
        gender,
      });
      await setStudentClass(user.id, classIdByGrade.get(grade));
      created += 1;
    } catch (e) {
      if (DUPLICATE_MESSAGES.includes(e.message)) {
        skipped += 1;
      } else {
        errors.push({ username, message: e.message });
      }
    }
  }

  return { created, skipped, total: SAMPLE_STUDENTS.length, classesCreated, errors };
}
