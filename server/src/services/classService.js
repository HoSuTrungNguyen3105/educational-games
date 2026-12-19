import { getCollection } from "../db.js";

import { uid } from "../utils/id.js";
/** Bỏ `_id` khỏi response: lớp học chỉ còn MỘT định danh `id` (trước đây doc
 *  mang 2 uid khác nhau ở `_id` và `id` — cùng lỗi đã sửa ở assignments). */
function publicClass(doc) {
  if (!doc) return doc;
  const { _id: _mongoId, ...rest } = doc;
  return rest;
}


// ── Class CRUD ──

export async function createClass({ name, code, schoolYear }) {
  const existing = await getCollection("classes").findOne({ code });
  if (existing) throw new Error("Mã lớp đã tồn tại");
  const now = new Date().toISOString();
  const doc = {
    id: uid("cls"),
    name,
    code,
    schoolYear: schoolYear || null,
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
 *  - Sĩ số đếm đúng định nghĩa của getClassStudents: classId khớp + role
 *    "student".
 *  - `teacher_classes.classId` cũng lưu classes.id, `teacherId` lưu users.id.
 *    Lớp có thể có nhiều GV — lấy GV ĐẦU TIÊN theo thứ tự mapping và chỉ hiện
 *    tên người đó (teacherName = null khi lớp chưa có GV).
 */
async function enrichClasses(docs) {
  if (!docs || docs.length === 0) return docs;
  const classIds = docs.map((c) => c.id);

  const students = await getCollection("users")
    .find({ classId: { $in: classIds }, role: "student" })
    .project({ classId: 1 })
    .toArray();
  const countByClass = new Map();
  for (const s of students) {
    countByClass.set(s.classId, (countByClass.get(s.classId) || 0) + 1);
  }

  const mappings = await getCollection("teacher_classes")
    .find({ classId: { $in: classIds } })
    .toArray();
  const firstTeacherByClass = new Map();
  for (const m of mappings) {
    if (!firstTeacherByClass.has(m.classId)) firstTeacherByClass.set(m.classId, m.teacherId);
  }
  const teacherIds = [...new Set(mappings.map((m) => m.teacherId))];
  const nameByTeacherId = new Map();
  if (teacherIds.length > 0) {
    const teachers = await getCollection("users")
      .find({ id: { $in: teacherIds } })
      .project({ id: 1, name: 1 })
      .toArray();
    for (const t of teachers) nameByTeacherId.set(t.id, t.name);
  }

  return docs.map((c) => ({
    ...publicClass(c),
    studentCount: countByClass.get(c.id) || 0,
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
  return publicClass(await getCollection("classes").findOne({ code }));
}

export async function listClasses({ status, limit = 100 } = {}) {
  // Lớp đã lưu trữ sau chuyển năm học ẩn khỏi danh sách thường.
  const query = status ? { status } : { status: { $ne: "ARCHIVED" } };
  const docs = await getCollection("classes").find(query).sort({ createdAt: -1 }).limit(limit).toArray();
  return enrichClasses(docs);
}

export async function updateClass(id, data = {}) {
  const now = new Date().toISOString();
  const updates = { ...data, updatedAt: now };
  await getCollection("classes").updateOne({ id }, { $set: updates });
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
  return getCollection("users").find({ classId, role: "student" }).project({ passwordHash: 0 }).toArray();
}

export async function getStudentClass(studentId) {
  const user = await getCollection("users").findOne({ id: studentId });
  if (!user?.classId) return null;
  return publicClass(await getCollection("classes").findOne({ id: user.classId }));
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
  let target = await getCollection("classes").findOne({ code: String(code).trim() });
  if (target && target.id === classId) throw new Error("Mã lớp mới trùng lớp hiện tại");
  if (!target) {
    target = await createClass({
      name: String(name).trim(),
      code: String(code).trim(),
      schoolYear: schoolYear || null,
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
  const students = await getCollection("users")
    .find({ classId, role: "student" })
    .project({ passwordHash: 0 })
    .toArray();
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
