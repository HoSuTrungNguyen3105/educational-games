import { Router } from "express";
import { getCollection } from "../db.js";
import { authenticate, requireRoles } from "../middleware/auth.js";
import { sendSuccess, sendError } from "../utils/response.js";

const router = Router();

/**
 * SỔ ĐIỂM theo lớp (giáo viên/admin).
 *  GET /api/gradebook?classId=        → học sinh × bài tập đã giao cho lớp
 *  GET /api/gradebook/export?classId= → CSV (BOM UTF-8, Excel đọc đúng TV)
 *
 * Schema dựa vào assignmentService/classService:
 *  - classes:     { id, name, code, schoolYear, status }
 *  - users:       { id, name, username, studentCode, classId, role }
 *                 (thành viên lớp = users.classId + role "student")
 *  - assignments: { id, title, classId, subject, isExam, deadline,
 *                   targetStudentIds? (bài đích danh), createdAt }
 *  - submissions: { id, assignmentId, studentId, status
 *                   IN_PROGRESS|SUBMITTED, score (0–100), correctCount,
 *                   totalQuestions, submittedAt, attemptNumber }
 * Điểm mỗi ô = lần nộp CAO NHẤT; chưa nộp = null; bài đích danh không
 * giao cho em đó = assigned:false. Trung bình tính trên bài đã nộp.
 */

async function buildGradebook(classId) {
  const cls = await getCollection("classes").findOne({ id: classId });
  if (!cls) return null;
  const [students, assignments] = await Promise.all([
    getCollection("users")
      .find({ classId, role: "student" })
      .project({ id: 1, name: 1, username: 1, studentCode: 1 })
      .toArray(),
    getCollection("assignments")
      .find({ classId })
      .sort({ createdAt: 1 })
      .project({ id: 1, title: 1, subject: 1, isExam: 1, deadline: 1, targetStudentIds: 1, createdAt: 1, status: 1 })
      .toArray(),
  ]);
  students.sort((a, b) => String(a.name || "").localeCompare(String(b.name || ""), "vi"));
  const assignmentIds = assignments.map((a) => a.id);
  const submissions = assignmentIds.length
    ? await getCollection("submissions")
        .find({ assignmentId: { $in: assignmentIds }, status: "SUBMITTED" })
        .project({ assignmentId: 1, studentId: 1, score: 1, correctCount: 1, totalQuestions: 1, submittedAt: 1 })
        .toArray()
    : [];

  // best[studentId][assignmentId] = { score, attempts, submittedAt }
  const best = new Map();
  for (const s of submissions) {
    const key = `${s.studentId}|${s.assignmentId}`;
    const cur = best.get(key);
    if (!cur) {
      best.set(key, { score: s.score ?? 0, attempts: 1, submittedAt: s.submittedAt || null });
    } else {
      cur.attempts += 1;
      if ((s.score ?? 0) > cur.score) {
        cur.score = s.score ?? 0;
        cur.submittedAt = s.submittedAt || cur.submittedAt;
      }
    }
  }

  const rows = students.map((st) => {
    const cells = assignments.map((a) => {
      const assigned = !Array.isArray(a.targetStudentIds) || !a.targetStudentIds.length
        || a.targetStudentIds.includes(st.id);
      const hit = best.get(`${st.id}|${a.id}`);
      return {
        assignmentId: a.id,
        assigned,
        score: hit ? hit.score : null,
        attempts: hit ? hit.attempts : 0,
        submittedAt: hit ? hit.submittedAt : null,
      };
    });
    const scored = cells.filter((c) => c.score != null);
    const assignedCount = cells.filter((c) => c.assigned).length;
    return {
      student: {
        id: st.id,
        name: st.name || st.username || "",
        username: st.username || "",
        studentCode: st.studentCode || null,
      },
      cells,
      submittedCount: scored.length,
      assignedCount,
      average: scored.length
        ? Math.round((scored.reduce((sum, c) => sum + c.score, 0) / scored.length) * 10) / 10
        : null,
    };
  });

  return {
    class: { id: cls.id, name: cls.name, code: cls.code || null, schoolYear: cls.schoolYear || null },
    assignments: assignments.map((a) => ({
      id: a.id,
      title: a.title,
      subject: a.subject || null,
      isExam: !!a.isExam,
      deadline: a.deadline || null,
      status: a.status || null,
      createdAt: a.createdAt || null,
      targeted: Array.isArray(a.targetStudentIds) && a.targetStudentIds.length > 0,
    })),
    rows,
  };
}

router.get("/", authenticate, requireRoles("teacher", "admin"), async (req, res, next) => {
  try {
    const classId = String(req.query.classId || "").trim();
    if (!classId) return sendError(res, "Thiếu classId", 400);
    const data = await buildGradebook(classId);
    if (!data) return sendError(res, "Không tìm thấy lớp", 404);
    sendSuccess(res, data);
  } catch (e) { next(e); }
});

router.get("/export", authenticate, requireRoles("teacher", "admin"), async (req, res, next) => {
  try {
    const classId = String(req.query.classId || "").trim();
    if (!classId) return sendError(res, "Thiếu classId", 400);
    const data = await buildGradebook(classId);
    if (!data) return sendError(res, "Không tìm thấy lớp", 404);
    const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const headers = [
      "Mã học sinh", "Họ tên", "Tên đăng nhập",
      ...data.assignments.map((a) => `${a.title}${a.subject ? ` (${a.subject})` : ""}${a.isExam ? " [Kiểm tra]" : ""}`),
      "Đã nộp", "Điểm trung bình (%)",
    ];
    const lines = data.rows.map((r) => [
      r.student.studentCode || "",
      r.student.name,
      r.student.username,
      ...r.cells.map((c) => (c.score == null ? (c.assigned ? "" : "Không giao") : c.score)),
      `${r.submittedCount}/${r.assignedCount}`,
      r.average ?? "",
    ].map(esc).join(","));
    const csv = "\uFEFF" + [headers.map(esc).join(","), ...lines].join("\r\n");
    const filename = `so-diem-${(data.class.code || data.class.name || classId).replace(/[^\w-]+/g, "-")}.csv`;
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
    res.send(csv);
  } catch (e) { next(e); }
});

export default router;
