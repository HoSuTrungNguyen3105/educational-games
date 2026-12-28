import { Router } from "express";
import { getCollection } from "../db.js";
import { authenticate, requireRoles } from "../middleware/auth.js";
import { sendSuccess } from "../utils/response.js";
import { parseDateVn } from "../lib/dateTimeVn.js";

const router = Router();
const DAY = 24 * 3600 * 1000;

/**
 * GET /api/dashboard/alerts — cảnh báo trên Dashboard admin/giáo viên.
 *  · inactiveStudents: >7 ngày không đăng nhập/chơi (login_history.at
 *    hoặc ván game gần nhất trong results; tài khoản <7 ngày bỏ qua)
 *  · dueSoonAssignments: bài ACTIVE hết hạn trong 48h, còn ≥3 em hoặc
 *    ≥30% lớp chưa nộp (submissions SUBMITTED)
 *  · lowScoreStudents: 3 bài nộp gần nhất đều <50 điểm (submissions.score)
 * Phạm vi: admin mọi lớp; giáo viên chỉ lớp mình (teacher_classes).
 */
router.get("/alerts", authenticate, requireRoles("teacher", "admin"), async (req, res, next) => {
  try {
    let classIds = null;
    if (req.user.role !== "admin") {
      const maps = await getCollection("teacher_classes")
        .find({ teacherId: req.user.sub }).toArray();
      classIds = maps.map((m) => m.classId);
      if (!classIds.length) {
        return sendSuccess(res, {
          inactiveStudents: [], dueSoonAssignments: [], lowScoreStudents: [],
          scope: "own-classes", generatedAt: new Date().toISOString(),
        });
      }
    }
    const students = await getCollection("users")
      .find({ role: "student", ...(classIds ? { classId: { $in: classIds } } : {}) })
      .toArray();
    const studentIds = students.map((s) => s.id);
    const classes = await getCollection("classes").find({}).toArray().catch(() => []);
    const className = new Map(classes.map((c) => [c.id, c.name]));
    const now = Date.now();

    const [lastLogins, lastResults, dueSoon, recentSubs] = await Promise.all([
      getCollection("login_history").aggregate([
        { $match: { userId: { $in: studentIds } } },
        { $sort: { at: -1 } },
        { $group: { _id: "$userId", lastAt: { $first: "$at" } } },
      ]).toArray().catch(() => []),
      getCollection("results").aggregate([
        { $match: { userId: { $in: studentIds } } },
        { $sort: { createdAt: -1 } },
        { $group: { _id: "$userId", lastAt: { $first: "$createdAt" } } },
      ]).toArray().catch(() => []),
      getCollection("assignments").find({
        status: "ACTIVE",
        deadline: { $exists: true, $ne: null },
        ...(classIds ? { classId: { $in: classIds } } : {}),
      }).toArray().then((rows) => rows.filter((a) => {
        const t = parseDateVn(a.deadline)?.getTime();
        return t >= now && t <= now + 2 * DAY;
      })).catch(() => []),
      getCollection("submissions")
        .find({ status: "SUBMITTED", studentId: { $in: studentIds } })
        .sort({ submittedAt: -1, createdAt: -1 }).limit(2000).toArray().catch(() => []),
    ]);

    const lastActive = new Map();
    for (const r of [...lastLogins, ...lastResults]) {
      const t = r.lastAt ? new Date(r.lastAt).getTime() : 0;
      if (t > (lastActive.get(r._id) || 0)) lastActive.set(r._id, t);
    }
    const inactiveStudents = students
      .filter((s) => !s.createdAt || now - new Date(s.createdAt).getTime() >= 7 * DAY)
      .map((s) => {
        const last = lastActive.get(s.id) || null;
        return {
          id: s.id, name: s.name || s.username, classId: s.classId || null,
          className: className.get(s.classId) || null,
          lastActiveAt: last ? new Date(last).toISOString() : null,
          inactiveDays: last ? Math.floor((now - last) / DAY) : null,
        };
      })
      .filter((s) => s.inactiveDays === null || s.inactiveDays > 7)
      .sort((a, b) => (b.inactiveDays ?? 999) - (a.inactiveDays ?? 999))
      .slice(0, 20);

    const submittedKeys = new Set(
      recentSubs.map((s) => `${s.assignmentId}:${s.studentId}`),
    );
    const studentsByClass = new Map();
    for (const s of students) {
      if (!s.classId) continue;
      if (!studentsByClass.has(s.classId)) studentsByClass.set(s.classId, []);
      studentsByClass.get(s.classId).push(s);
    }
    const dueSoonAssignments = dueSoon
      .map((a) => {
        const targets = (studentsByClass.get(a.classId) || [])
          .filter((s) => !a.targetStudentIds?.length || a.targetStudentIds.includes(s.id));
        const missing = targets.filter((s) => !submittedKeys.has(`${a.id}:${s.id}`));
        return {
          id: a.id, title: a.title, classId: a.classId,
          className: className.get(a.classId) || null,
          deadline: a.deadline,
          totalStudents: targets.length,
          missingCount: missing.length,
          missingNames: missing.slice(0, 5).map((s) => s.name || s.username),
        };
      })
      .filter((a) => a.missingCount >= 3
        || (a.totalStudents > 0 && a.missingCount / a.totalStudents >= 0.3))
      .sort((a, b) => parseDateVn(a.deadline) - parseDateVn(b.deadline))
      .slice(0, 20);

    const subsByStudent = new Map();
    for (const s of recentSubs) {
      if (!subsByStudent.has(s.studentId)) subsByStudent.set(s.studentId, []);
      if (subsByStudent.get(s.studentId).length < 3) subsByStudent.get(s.studentId).push(s);
    }
    const studentById = new Map(students.map((s) => [s.id, s]));
    const lowScoreStudents = [...subsByStudent.entries()]
      .filter(([, subs]) => subs.length >= 3 && subs.every((s) => Number(s.score) < 50))
      .map(([id, subs]) => ({
        id,
        name: studentById.get(id)?.name || studentById.get(id)?.username,
        className: className.get(studentById.get(id)?.classId) || null,
        recentScores: subs.map((s) => Number(s.score)),
      }))
      .slice(0, 20);

    sendSuccess(res, {
      inactiveStudents, dueSoonAssignments, lowScoreStudents,
      scope: classIds ? "own-classes" : "all",
      generatedAt: new Date().toISOString(),
    });
  } catch (e) { next(e); }
});

export default router;
