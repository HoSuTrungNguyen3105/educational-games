import { getCollection } from "../db.js";
import { normalizeStudentAlertThresholds } from "./metricsDefinitions.js";
import { parseDateVn } from "../lib/dateTimeVn.js";

// ── Cảnh báo học sinh cần chú ý (Nguyên giao 2026-12-11) ─────────────────
// Gom học sinh có dấu hiệu cần giáo viên can thiệp, từ dữ liệu thật:
//   inactive      không có ván game nào trong 7 ngày gần nhất
//                 (tài khoản tạo dưới 7 ngày thì chưa tính)
//   overdue       từ 2 bài tập trở lên đã quá hạn mà chưa nộp
//   accuracy-drop độ chính xác 7 ngày gần nhất tụt từ 20 điểm % trở lên
//                 so với 7 ngày trước (mỗi kỳ tối thiểu 10 câu đã trả lời)
// Phạm vi: admin thấy mọi lớp; giáo viên chỉ lớp mình phụ trách
// (teacher_classes, cùng quy ước với bản đồ nhiệt).

const DAY = 24 * 3600 * 1000;

export async function getStudentAlerts(requester, options = {}) {
  const thresholds = normalizeStudentAlertThresholds(options);
  const { inactiveDays: INACTIVE_DAYS, overdueMin: OVERDUE_MIN, dropPoints: DROP_MIN_POINTS, minAnswered: MIN_ANSWERED } = thresholds;
  let classIds = null; // null = mọi lớp (admin)
  if (requester.role !== "admin") {
    const mappings = await getCollection("teacher_classes")
      .find({ teacherId: requester.sub })
      .toArray();
    classIds = mappings.map((m) => m.classId);
    if (!classIds.length) {
      return { alerts: [], scope: "own-classes", classCount: 0, thresholds, counts: { total: 0, inactive: 0, overdue: 0, "accuracy-drop": 0, high: 0 }, generatedAt: new Date().toISOString() };
    }
  }

  const studentQuery = { role: "student", ...(classIds ? { classId: { $in: classIds } } : {}) };
  const students = await getCollection("users").find(studentQuery).toArray();
  if (!students.length) {
    return { alerts: [], scope: classIds ? "own-classes" : "all", classCount: classIds?.length ?? null, thresholds, counts: { total: 0, inactive: 0, overdue: 0, "accuracy-drop": 0, high: 0 }, generatedAt: new Date().toISOString() };
  }
  const studentIds = students.map((s) => s.id);
  const now = Date.now();
  const thisStart = new Date(now - 7 * DAY).toISOString();
  const prevStart = new Date(now - 14 * DAY).toISOString();
  const nowIso = new Date(now).toISOString();

  const [results, overdueAssignments, classes] = await Promise.all([
    getCollection("results")
      .find({ userId: { $in: studentIds }, createdAt: { $gte: prevStart } })
      .toArray(),
    getCollection("assignments")
      .find({
        status: "ACTIVE",
        deadline: { $exists: true, $ne: null },
        ...(classIds ? { classId: { $in: classIds } } : {}),
      })
      .toArray()
      .then((rows) => rows.filter((a) => parseDateVn(a.deadline)?.getTime() < now)),
    getCollection("classes").find({}).toArray(),
  ]);
  const classNameById = new Map(classes.map((c) => [c.id, c.name]));

  // Bài quá hạn chưa nộp theo từng học sinh.
  const overdueByStudent = new Map();
  if (overdueAssignments.length) {
    const subs = await getCollection("submissions")
      .find({
        status: "SUBMITTED",
        assignmentId: { $in: overdueAssignments.map((a) => a.id) },
        studentId: { $in: studentIds },
      })
      .toArray();
    const submittedKeys = new Set(subs.map((s) => `${s.assignmentId}:${s.studentId}`));
    const studentsByClass = new Map();
    for (const s of students) {
      if (!s.classId) continue;
      if (!studentsByClass.has(s.classId)) studentsByClass.set(s.classId, []);
      studentsByClass.get(s.classId).push(s);
    }
    for (const a of overdueAssignments) {
      const targets = (studentsByClass.get(a.classId) || []).filter(
        (s) => !a.targetStudentIds?.length || a.targetStudentIds.includes(s.id)
      );
      for (const s of targets) {
        if (submittedKeys.has(`${a.id}:${s.id}`)) continue;
        if (!overdueByStudent.has(s.id)) overdueByStudent.set(s.id, []);
        overdueByStudent.get(s.id).push({ id: a.id, title: a.title, deadline: a.deadline });
      }
    }
  }

  const resultsByStudent = new Map();
  for (const r of results) {
    if (!resultsByStudent.has(r.userId)) resultsByStudent.set(r.userId, []);
    resultsByStudent.get(r.userId).push(r);
  }
  // Ván gần nhất của từng học sinh (kể cả trước 14 ngày) cho cảnh báo inactive.
  const lastResults = await getCollection("results")
    .aggregate([
      { $match: { userId: { $in: studentIds } } },
      { $sort: { createdAt: -1 } },
      { $group: { _id: "$userId", lastAt: { $first: "$createdAt" } } },
    ])
    .toArray()
    .catch(() => []);
  const lastAtByStudent = new Map(lastResults.map((r) => [r._id, r.lastAt]));

  const accuracyOf = (rs) => {
    const correct = rs.reduce((sum, r) => sum + (Number(r.correctAnswers) || 0), 0);
    const total = rs.reduce((sum, r) => sum + (Number(r.totalQuestions) || 0), 0);
    return { accuracy: total > 0 ? Math.round((correct / total) * 100) : null, answered: total };
  };

  const alerts = [];
  for (const student of students) {
    const reasons = [];
    const rs = resultsByStudent.get(student.id) || [];

    const accountAgeDays = student.createdAt
      ? (now - new Date(student.createdAt).getTime()) / DAY
      : Infinity;
    const lastAt = lastAtByStudent.get(student.id);
    const inactiveDays = lastAt ? Math.floor((now - new Date(lastAt).getTime()) / DAY) : null;
    if (accountAgeDays >= INACTIVE_DAYS && (inactiveDays === null || inactiveDays >= INACTIVE_DAYS)) {
      reasons.push({
        type: "inactive",
        label: inactiveDays === null
          ? "Chưa chơi ván nào"
          : `Không hoạt động ${inactiveDays} ngày`,
        detail: lastAt ? `Ván gần nhất: ${new Date(lastAt).toLocaleDateString("vi-VN")}` : "Chưa có dữ liệu chơi game",
      });
    }

    const overdue = overdueByStudent.get(student.id) || [];
    if (overdue.length >= OVERDUE_MIN) {
      reasons.push({
        type: "overdue",
        label: `${overdue.length} bài quá hạn chưa nộp`,
        detail: overdue.slice(0, 3).map((a) => a.title).join(" · "),
      });
    }

    const thisWeek = accuracyOf(rs.filter((r) => r.createdAt >= thisStart));
    const prevWeek = accuracyOf(rs.filter((r) => r.createdAt >= prevStart && r.createdAt < thisStart));
    if (
      thisWeek.answered >= MIN_ANSWERED &&
      prevWeek.answered >= MIN_ANSWERED &&
      prevWeek.accuracy - thisWeek.accuracy >= DROP_MIN_POINTS
    ) {
      reasons.push({
        type: "accuracy-drop",
        label: `Độ chính xác tụt ${prevWeek.accuracy}% → ${thisWeek.accuracy}%`,
        detail: `Tuần này ${thisWeek.answered} câu, tuần trước ${prevWeek.answered} câu`,
      });
    }

    if (reasons.length) {
      alerts.push({
        studentId: student.id,
        name: student.name || student.username,
        username: student.username,
        classId: student.classId || null,
        className: student.classId ? classNameById.get(student.classId) || null : null,
        severity: reasons.length >= 2 ? "high" : "medium",
        reasons,
      });
    }
  }

  alerts.sort((a, b) => b.reasons.length - a.reasons.length || a.name.localeCompare(b.name, "vi"));
  const countReason = (type) => alerts.filter((a) => a.reasons.some((r) => r.type === type)).length;
  return {
    alerts,
    scope: classIds ? "own-classes" : "all",
    classCount: classIds ? classIds.length : classes.length,
    thresholds,
    counts: {
      total: alerts.length,
      inactive: countReason("inactive"),
      overdue: countReason("overdue"),
      "accuracy-drop": countReason("accuracy-drop"),
      high: alerts.filter((a) => a.severity === "high").length,
    },
    generatedAt: nowIso,
  };
}
