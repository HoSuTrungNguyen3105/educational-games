import { getCollection } from "../db.js";

import { uid } from "../utils/id.js";
import { countClassSizes, isEnrolledStudent, isUsableClass } from "./metricsDefinitions.js";
import { studentRosterView } from "../lib/userViews.js";
/** Projection roster dùng chung: PHẢI gồm role/deletedAt/isDeleted/status vì
 *  isEnrolledStudent lọc theo các field này — thiếu role thì mọi học sinh
 *  bị loại, roster trả 0 dù sĩ số đúng (lỗi sơ đồ chỗ 29/12/2026).
 *  studentRosterView vẫn whitelist field trả ra API nên không lộ field thừa. */
const STUDENT_ROSTER_PROJECTION = {
  id: 1, username: 1, name: 1, fullName: 1, studentCode: 1, classId: 1,
  ageCode: 1, gender: 1, coins: 1, stars: 1, avatar: 1, suspendedAt: 1,
  createdAt: 1, role: 1, deletedAt: 1, isDeleted: 1, status: 1,
};
/** Bỏ `_id` khỏi response: lớp học chỉ còn MỘT định danh `id` (trước đây doc
 *  mang 2 uid khác nhau ở `_id` và `id` — cùng lỗi đã sửa ở assignments). */
export function normalizeSchoolYear(value) {
  const raw = String(value || "").trim();
  const m = raw.match(/^(\d{4})\s*[-/]\s*(\d{2}|\d{4})$/);
  if (!m) return raw || null;
  const start = m[1];
  const end = m[2].length === 2 ? start.slice(0, 2) + m[2] : m[2];
  return `${start}-${end}`;
}

function publicClass(doc) {
  if (!doc) return doc;
  const { _id: _mongoId, ...rest } = doc;
  if (rest.schoolYear) rest.schoolYear = normalizeSchoolYear(rest.schoolYear);
  return rest;
}

const CLASS_CODE_PATTERN = /^[A-Z0-9][A-Z0-9_-]{1,19}$/;

/** Chuẩn hoá mã lớp để tra cứu/kiểm trùng không phụ thuộc hoa-thường. */
export function normalizeClassCode(code) {
  return String(code || "").trim().toUpperCase();
}

function validateClassCode(code) {
  const normalized = normalizeClassCode(code);
  if (!CLASS_CODE_PATTERN.test(normalized)) {
    const error = new Error("Mã lớp phải gồm 2–20 ký tự chữ/số, dấu gạch ngang hoặc gạch dưới");
    error.statusCode = 400;
    throw error;
  }
  return normalized;
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

async function findClassByCodeInsensitive(code) {
  const normalized = normalizeClassCode(code);
  if (!normalized) return null;
  return getCollection("classes").findOne({
    code: { $regex: `^${escapeRegex(normalized)}$`, $options: "i" },
  });
}


// ── Class CRUD ──

export async function createClass({ name, code, schoolYear }) {
  const normalizedCode = validateClassCode(code);
  const existing = await findClassByCodeInsensitive(normalizedCode);
  if (existing) {
    const error = new Error("Mã lớp đã tồn tại");
    error.statusCode = 409;
    throw error;
  }
  const now = new Date().toISOString();
  const doc = {
    id: uid("cls"),
    name: String(name || "").trim(),
    code: normalizedCode,
    schoolYear: normalizeSchoolYear(schoolYear),
    status: "ACTIVE",
    createdAt: now,
    updatedAt: now,
  };
  await getCollection("classes").insertOne(doc);
  return publicClass(doc);
}

/**
 * Gắn thêm `studentCount` + `teacherName` vào doc lớp (chỉ THÊM field, giữ
 * nguyên shape cũ). Đã xác minh khoá join:
 *  - `users.classId` lưu `classes.id` (dạng "cls-..."), KHÔNG phải `_id` hay
 *    `code`: getClassStudents truy vấn users theo đúng classId route nhận
 *    (client truyền cls.id), route /join gọi setStudentClass(cls.id), và
 *    getStudentClass tra lớp bằng { id: user.classId }.
 *  - Sĩ số đếm theo MỘT định nghĩa dùng chung countClassSizes
 *    (metricsDefinitions, cùng Tổng quan): học sinh ghi danh
 *    (isEnrolledStudent — gồm em bị khoá tạm, loại bản ghi đã xoá nếu có)
 *    có classId khớp lớp; khớp đúng độ dài roster getClassStudents.
 *  - `teacher_classes.classId` cũng lưu classes.id, `teacherId` lưu users.id.
 *    Lớp có thể có nhiều GV — lấy GV ĐẦU TIÊN theo thứ tự mapping và chỉ hiện
 *    tên người đó (teacherName = null khi lớp chưa có GV).
 */
async function enrichClasses(docs) {
  if (!docs || docs.length === 0) return docs;
  const classIds = docs.map((c) => c.id);

  const students = await getCollection("users")
    .find({ classId: { $in: classIds }, role: "student" })
    .project({ classId: 1, role: 1, suspendedAt: 1, deletedAt: 1, isDeleted: 1, status: 1 })
    .toArray();
  const { sizeByClass: countByClass } = countClassSizes(students, docs);

  const mappings = await getCollection("teacher_classes")
    .find({ classId: { $in: classIds } })
    .sort({ createdAt: 1 })
    .toArray();
  const firstTeacherByClass = new Map();
  for (const m of mappings) {
    // Ưu tiên giáo viên chủ nhiệm nếu mapping có cờ, còn lại GV đầu tiên ổn định theo createdAt.
    if (m.isHomeroom) firstTeacherByClass.set(m.classId, m.teacherId);
    else if (!firstTeacherByClass.has(m.classId)) firstTeacherByClass.set(m.classId, m.teacherId);
  }
  const teacherIds = [...new Set(mappings.map((m) => m.teacherId))];
  const nameByTeacherId = new Map();
  if (teacherIds.length > 0) {
    const teachers = await getCollection("users")
      .find({ id: { $in: teacherIds } })
      .project({ id: 1, name: 1, fullName: 1 })
      .toArray();
    for (const t of teachers) nameByTeacherId.set(t.id, t.fullName || t.name);
  }

  return docs.map((c) => ({
    ...publicClass(c),
    studentCount: countByClass.get(String(c.id)) || 0,
    teacherName: nameByTeacherId.get(firstTeacherByClass.get(c.id)) || null,
  }));
}

export async function getClassById(id) {
  const doc = await getCollection("classes").findOne({ id });
  if (!doc) return doc;
  const [enriched] = await enrichClasses([doc]);
  return enriched;
}

export async function getClassByCode(code) {
  return publicClass(await findClassByCodeInsensitive(code));
}

export async function listClasses({ status, limit = 100 } = {}) {
  // Lớp đã lưu trữ sau chuyển năm học ẩn khỏi danh sách thường.
  const query = status ? { status } : { status: { $ne: "ARCHIVED" } };
  const docs = await getCollection("classes").find(query).sort({ createdAt: -1 }).limit(limit).toArray();
  return enrichClasses(docs);
}

/**
 * Cập nhật lớp theo whitelist. Admin được sửa mã lớp: mọi tham chiếu nội
 * bộ (users/teacher_classes/assignments...) dùng classes.id nên học sinh,
 * giáo viên và dữ liệu lớp giữ nguyên; chỉ mã dùng để tham gia/tra cứu đổi
 * sang mã mới và mã cũ hết hiệu lực. Kiểm trùng không phân biệt hoa-thường
 * trước khi ghi; unique index classes.code là lớp chặn cuối ở DB.
 */
export async function updateClass(id, data = {}) {
  const existing = await getCollection("classes").findOne({ id });
  if (!existing) {
    const error = new Error("Không tìm thấy lớp");
    error.statusCode = 404;
    throw error;
  }

  const updates = {};
  if (data.name !== undefined) {
    updates.name = String(data.name || "").trim();
    if (!updates.name) {
      const error = new Error("Tên lớp là bắt buộc");
      error.statusCode = 400;
      throw error;
    }
  }
  if (data.code !== undefined) {
    updates.code = validateClassCode(data.code);
    const duplicate = await findClassByCodeInsensitive(updates.code);
    if (duplicate && duplicate.id !== id) {
      const error = new Error("Mã lớp đã tồn tại");
      error.statusCode = 409;
      throw error;
    }
  }
  if (data.schoolYear !== undefined) {
    updates.schoolYear = normalizeSchoolYear(data.schoolYear);
  }
  if (data.status !== undefined) {
    if (!["ACTIVE", "INACTIVE", "ARCHIVED"].includes(data.status)) {
      const error = new Error("Trạng thái lớp không hợp lệ");
      error.statusCode = 400;
      throw error;
    }
    updates.status = data.status;
  }

  updates.updatedAt = new Date().toISOString();
  try {
    await getCollection("classes").updateOne({ id }, { $set: updates });
  } catch (error) {
    if (error?.code === 11000) {
      const duplicate = new Error("Mã lớp đã tồn tại");
      duplicate.statusCode = 409;
      throw duplicate;
    }
    throw error;
  }
  return getClassById(id);
}

export async function deleteClass(id) {
  await getCollection("classes").deleteOne({ id });
  // Also remove teacher_class mappings
  await getCollection("teacher_classes").deleteMany({ classId: id });
  return true;
}

// ── TeacherClass ──

export async function assignTeacher(teacherId, classId) {
  const existing = await getCollection("teacher_classes").findOne({ teacherId, classId });
  if (existing) return publicClass(existing);
  const now = new Date().toISOString();
  const doc = {
    id: uid("tc"),
    teacherId,
    classId,
    createdAt: now,
  };
  await getCollection("teacher_classes").insertOne(doc);
  return publicClass(doc);
}

export async function getTeacherClasses(teacherId) {
  const mappings = await getCollection("teacher_classes").find({ teacherId }).toArray();
  if (mappings.length === 0) return [];
  const classIds = mappings.map(m => m.classId);
  const docs = await getCollection("classes").find({ id: { $in: classIds }, status: { $ne: "ARCHIVED" } }).toArray();
  // Cùng trang ClassManagement với nhánh admin (listClasses) — gắn cùng
  // studentCount/teacherName để GV xem lớp của mình cũng thấy sĩ số.
  return enrichClasses(docs);
}

// ── Students in class ──

export async function getClassStudents(classId) {
  const students = await getCollection("users")
    .find({ classId, role: "student" }).project(STUDENT_ROSTER_PROJECTION).toArray();
  // Cùng định nghĩa ghi danh với sĩ số: độ dài roster = studentCount.
  return students.filter(isEnrolledStudent).map(studentRosterView);
}

/**
 * Học sinh chưa có lớp dùng được (đúng định nghĩa studentsWithoutClass
 * của Tổng quan): ghi danh nhưng classId trống / trỏ lớp đã mất / trỏ
 * lớp ARCHIVED. Trang Điểm danh dùng danh sách này làm nhóm ảo thay vì
 * tự suy từ toàn bộ users phía client (trước đây chỉ bắt !classId nên
 * em ở lớp đã lưu trữ biến mất khỏi điểm danh, và phải tải mọi tài khoản).
 */
export async function getUnassignedStudents() {
  const [classes, students] = await Promise.all([
    getCollection("classes").find({}).project({ id: 1, status: 1 }).toArray(),
    getCollection("users").find({ role: "student" }).project(STUDENT_ROSTER_PROJECTION).toArray(),
  ]);
  const usableClassIds = new Set(classes.filter(isUsableClass).map((c) => String(c.id)));
  return students
    .filter((s) => isEnrolledStudent(s) && (!s.classId || !usableClassIds.has(String(s.classId))))
    .sort((a, b) => String(a.name || a.username || "").localeCompare(String(b.name || b.username || ""), "vi")).map(studentRosterView);
}

export async function getStudentClass(studentId) {
  const user = await getCollection("users").findOne({ id: studentId });
  if (!user?.classId) return null;
  // Cùng bản enrich như admin/giáo viên (teacherName/studentCount/schoolYear
  // chuẩn hoá) để trang bé không lệch dữ liệu với Quản lý lớp.
  return getClassById(user.classId);
}

export async function setStudentClass(studentId, classId) {
  await getCollection("users").updateOne({ id: studentId }, { $set: { classId } });
  return true;
}

/** Giáo viên có phải giáo viên được phân vào lớp này không (teacher_classes). */
export async function isClassTeacher(teacherId, classId) {
  const mapping = await getCollection("teacher_classes").findOne({ teacherId, classId });
  return !!mapping;
}

/**
 * Gỡ học sinh khỏi lớp. Tư cách thành viên lớp chỉ nằm ở `users.classId`
 * (getClassStudents truy vấn theo field đó, không có collection roster riêng)
 * nên gỡ = đặt classId về null — đúng chiều ngược của setStudentClass.
 * An toàn dữ liệu: KHÔNG xoá tài khoản, KHÔNG đụng vào bài đã nộp
 * (submissions tra theo assignmentId/studentId, không phụ thuộc classId).
 */
export async function removeStudentFromClass(studentId, classId) {
  const user = await getCollection("users").findOne({ id: studentId });
  if (!user || user.role !== "student") throw new Error("Không tìm thấy học sinh");
  if (user.classId !== classId) throw new Error("Học sinh không thuộc lớp này");
  await getCollection("users").updateOne({ id: studentId }, { $set: { classId: null } });
  return true;
}

/**
 * Chuyển năm học hàng loạt (Nguyên giao 2026-12-20): tạo lớp mới (hoặc dùng
 * lớp đã có cùng mã) rồi chuyển TOÀN BỘ học sinh của lớp cũ sang, gắn cùng
 * giáo viên phụ trách; lớp cũ tuỳ chọn chuyển trạng thái ARCHIVED (ẩn khỏi
 * danh sách lớp thường, học sinh không vào bằng mã lớp cũ được nữa).
 */
export async function promoteClass(classId, { name, code, schoolYear, archiveOld = true } = {}) {
  const old = await getCollection("classes").findOne({ id: classId });
  if (!old) throw new Error("Không tìm thấy lớp");
  if (!String(name || "").trim() || !String(code || "").trim()) {
    throw new Error("Tên lớp mới và mã lớp mới là bắt buộc");
  }
  const normalizedCode = validateClassCode(code);
  let target = await findClassByCodeInsensitive(normalizedCode);
  if (target && target.id === classId) throw new Error("Mã lớp mới trùng lớp hiện tại");
  if (!target) {
    target = await createClass({
      name: String(name).trim(),
      code: normalizedCode,
      schoolYear: normalizeSchoolYear(schoolYear),
    });
  }
  const moved = await getCollection("users").updateMany(
    { classId, role: "student" },
    { $set: { classId: target.id } },
  );
  const mappings = await getCollection("teacher_classes").find({ classId }).toArray();
  for (const m of mappings) await assignTeacher(m.teacherId, target.id);
  if (archiveOld) {
    await getCollection("classes").updateOne(
      { id: classId },
      { $set: { status: "ARCHIVED", updatedAt: new Date().toISOString() } },
    );
  }
  return {
    fromClass: publicClass(old),
    toClass: await getClassById(target.id),
    movedStudents: moved.modifiedCount,
    archivedOld: !!archiveOld,
  };
}

/**
 * Báo cáo tổng hợp một lớp để xuất Excel (CSV): mỗi học sinh một dòng gồm
 * số bài tập đã giao cho lớp, số bài đã nộp, điểm trung bình, số buổi
 * có mặt/vắng/muộn và XP. Điểm lấy bài nộp SUBMITTED mới nhất của từng bài.
 */
export async function classReport(classId) {
  const cls = await getCollection("classes").findOne({ id: classId });
  if (!cls) throw new Error("Không tìm thấy lớp");
  const students = (await getCollection("users")
    .find({ classId, role: "student" })
    .project(STUDENT_ROSTER_PROJECTION)
    .toArray()).filter(isEnrolledStudent);
  const assignments = await getCollection("assignments").find({ classId }).toArray();
  const assignmentIds = assignments.map((a) => a.id);
  const submissions = assignmentIds.length
    ? await getCollection("submissions")
        .find({ assignmentId: { $in: assignmentIds }, status: "SUBMITTED" })
        .sort({ submittedAt: 1, createdAt: 1 })
        .toArray()
    : [];
  const latestScore = new Map(); // `${studentId}|${assignmentId}` -> score
  for (const s of submissions) {
    if (typeof s.score === "number") latestScore.set(`${s.studentId}|${s.assignmentId}`, s.score);
  }
  const studentIds = students.map((s) => s.id);
  const attendance = studentIds.length
    ? await getCollection("attendance").find({ userId: { $in: studentIds } }).toArray().catch(() => [])
    : [];
  const attByUser = new Map();
  for (const a of attendance) {
    const cur = attByUser.get(a.userId) || { present: 0, absent: 0, late: 0 };
    if (cur[a.status] !== undefined) cur[a.status] += 1;
    attByUser.set(a.userId, cur);
  }
  const rows = students
    .map((s) => {
      const scores = assignmentIds
        .map((aid) => latestScore.get(`${s.id}|${aid}`))
        .filter((v) => typeof v === "number");
      const att = attByUser.get(s.id) || { present: 0, absent: 0, late: 0 };
      return {
        name: s.name,
        username: s.username,
        studentCode: s.studentCode || "",
        assignmentsTotal: assignmentIds.length,
        assignmentsSubmitted: scores.length,
        averageScore: scores.length
          ? Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 10) / 10
          : null,
        present: att.present,
        absent: att.absent,
        late: att.late,
        coins: s.coins || 0,
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name, "vi"));
  return { class: publicClass(cls), rows };
}
