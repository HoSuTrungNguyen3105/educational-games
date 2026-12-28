import { Router } from "express";
import * as classService from "../services/classService.js";
import * as classOrganizationService from "../services/classOrganizationService.js";
import { verifyToken, resetClassStudentPasswords } from "../services/authService.js";
import { record as audit, AUDIT } from "../services/auditService.js";
import { sendSuccess, sendCreated, sendError } from "../utils/response.js";
import { respondWithRange } from "../utils/response.js";
import { parseBulkIds, runBulkDelete, bulkResultPayload } from "../utils/bulkDelete.js";
import { matchesFolded } from "../utils/textFold.js";
import {
  assertCodeAttemptAllowed, recordCodeFailure, recordCodeSuccess, redeemClassCode,
} from "../services/classAccessService.js";
import { isAccessCodeShape } from "../services/classAccessLogic.js";

const r = Router();

function auth(req, res, next) {
  const h = req.headers.authorization;
  if (!h || !h.startsWith("Bearer ")) return sendError(res, "Unauthorized", 401);
  try { req.user = verifyToken(h.slice(7)); next(); } catch { sendError(res, "Invalid token", 401); }
}

function requireTeacher(req, res, next) {
  if (!["teacher", "admin"].includes(req.user.role)) return sendError(res, "Teacher only", 403);
  next();
}

// Create class (teacher)
r.post("/", auth, requireTeacher, async (req, res) => {
  try {
    const { name, code, schoolYear } = req.body;
    if (!name || !code) return sendError(res, "name và code là bắt buộc", 400);
    const cls = await classService.createClass({ name, code, schoolYear });
    await classService.assignTeacher(req.user.sub, cls.id);
    sendCreated(res, cls);
  } catch (e) { sendError(res, e.message, e.statusCode || 400); }
});

// List classes (teacher sees own, admin sees all)
r.get("/", auth, async (req, res) => {
  try {
    let classes;
    if (req.user.role === "admin") {
      classes = await classService.listClasses();
    } else if (req.user.role === "teacher") {
      classes = await classService.getTeacherClasses(req.user.sub);
    } else if (req.user.role === "student") {
      // Student: return own class if any
      const cls = await classService.getStudentClass(req.user.sub);
      classes = cls ? [cls] : [];
    } else {
      return sendError(res, "Tài khoản phụ huynh xem lớp của con qua khu phụ huynh", 403);
    }
    // Lọc tuỳ chọn ?q= (chỉ áp khi client GỬI, không gửi → hành vi cũ nguyên
    // vẹn): trang /dashboard/classes phân trang phía server — tìm theo
    // tên lớp/mã lớp/năm học, gập dấu (utils/textFold.js), chạy trên danh
    // sách ĐÃ phân quyền theo vai trò ở trên và TRƯỚC khi cắt from/to.
    if (req.query.q !== undefined) {
      classes = classes.filter((c) => matchesFolded(req.query.q, c.name, c.code, c.schoolYear));
    }
    // ?from=&to= (phân đoạn bản ghi cho dashboard) — không có thì giữ nguyên.
    if (respondWithRange(req, res, classes)) return;
    sendSuccess(res, classes);
  } catch (e) { sendError(res, e.message, 500); }
});

// Học sinh chưa có lớp dùng được (cùng định nghĩa studentsWithoutClass
// của Tổng quan) — Điểm danh dùng làm nhóm ảo; khai báo TRƯỚC "/:id" để
// không bị hiểu là id lớp. Giáo viên/admin như danh sách người dùng cũ.
r.get("/unassigned-students", auth, requireTeacher, async (req, res) => {
  try {
    sendSuccess(res, await classService.getUnassignedStudents());
  } catch (e) { sendError(res, e.message, 500); }
});

async function canReadClass(user, classId) {
  if (user.role === "admin") return true;
  if (user.role === "teacher") return classService.isClassTeacher(user.sub, classId);
  if (user.role === "student") {
    const cls = await classService.getStudentClass(user.sub).catch(() => null);
    return cls?.id === classId;
  }
  return false;
}

// Get class detail — admin mọi lớp, giáo viên lớp mình phụ trách,
// học sinh chỉ lớp của mình, phụ huynh không đọc roster/lớp trực tiếp.
r.get("/:id", auth, async (req, res) => {
  try {
    const cls = await classService.getClassById(req.params.id);
    if (!cls) return sendError(res, "Không tìm thấy lớp", 404);
    if (!(await canReadClass(req.user, req.params.id))) return sendError(res, "Bạn không có quyền xem lớp này", 403);
    sendSuccess(res, cls);
  } catch (e) { sendError(res, e.message, 500); }
});

// Get class students
r.get("/:id/students", auth, async (req, res) => {
  try {
    if (!(await canReadClass(req.user, req.params.id))) return sendError(res, "Bạn không có quyền xem học sinh của lớp này", 403);
    let students = await classService.getClassStudents(req.params.id);
    // Lọc tuỳ chọn ?q= (chỉ áp khi client GỬI, không gửi → hành vi cũ nguyên
    // vẹn): trang Học sinh của lớp phân trang phía server — tìm theo họ tên/
    // username/email, gập dấu, chạy TRƯỚC khi cắt from/to để tổng số trang
    // và kết quả tìm kiếm đều đúng trên toàn bộ sĩ số thật của lớp.
    if (req.query.q !== undefined) {
      students = students.filter((s) => matchesFolded(req.query.q, s.displayName, s.name, s.fullName, s.username, s.email));
    }
    if (respondWithRange(req, res, students)) return;
    sendSuccess(res, students);
  } catch (e) { sendError(res, e.message, 500); }
});

// Chia nhóm + sơ đồ chỗ ngồi theo lớp thật (Công cụ lớp học lưu lên API,
// học sinh của lớp đọc được nhóm/chỗ của mình ở Trang bé → Lớp học).
// Đọc: admin mọi lớp, giáo viên lớp mình phụ trách, học sinh lớp mình.
// Ghi: admin mọi lớp, giáo viên chỉ lớp mình phụ trách.
r.get("/:id/organization", auth, async (req, res) => {
  try {
    const cls = await classService.getClassById(req.params.id);
    if (!cls) return sendError(res, "Không tìm thấy lớp", 404);
    if (!(await canReadClass(req.user, req.params.id))) return sendError(res, "Bạn không có quyền xem tổ chức của lớp này", 403);
    sendSuccess(res, await classOrganizationService.getOrganization(req.params.id));
  } catch (e) { sendError(res, e.message, 500); }
});

r.put("/:id/organization", auth, requireTeacher, async (req, res) => {
  try {
    const cls = await classService.getClassById(req.params.id);
    if (!cls) return sendError(res, "Không tìm thấy lớp", 404);
    if (req.user.role !== "admin" && !(await classService.isClassTeacher(req.user.sub, req.params.id))) {
      return sendError(res, "Chỉ giáo viên của lớp mới chia nhóm / xếp chỗ ngồi cho lớp này", 403);
    }
    const { groups, seating } = req.body || {};
    if (groups === undefined && seating === undefined) return sendError(res, "Thiếu dữ liệu groups/seating", 400);
    const result = await classOrganizationService.saveOrganization(
      req.params.id, { groups, seating }, req.user,
    );
    audit({
      req, action: AUDIT.CLASS_ORGANIZATION_UPDATE, target: `class:${cls.id}`,
      message: `Cập nhật ${groups !== undefined ? "chia nhóm" : ""}${groups !== undefined && seating !== undefined ? " + " : ""}${seating !== undefined ? "chỗ ngồi" : ""} lớp ${cls.name}, thông báo ${result.notified} học sinh thay đổi`,
    }).catch(() => {});
    sendSuccess(res, result, "Đã lưu tổ chức lớp, học sinh xem được ngay");
  } catch (e) { sendError(res, e.message, e.statusCode || 400); }
});

// Remove a student from class (teacher assigned to the class, or admin).
// Chỉ gỡ tư cách thành viên — tài khoản và bài đã nộp của học sinh được giữ.
r.delete("/:id/students/bulk", auth, requireTeacher, async (req, res) => {
  const cls = await classService.getClassById(req.params.id);
  if (!cls) return sendError(res, "Không tìm thấy lớp", 404);
  if (req.user.role !== "admin" && !(await classService.isClassTeacher(req.user.sub, req.params.id))) {
    return sendError(res, "Chỉ giáo viên của lớp mới gỡ được học sinh khỏi lớp", 403);
  }
  const parsed = parseBulkIds(req.body);
  if (parsed.error) return sendError(res, parsed.error, 400);
  const result = await runBulkDelete(parsed.ids, (studentId) => classService.removeStudentFromClass(studentId, req.params.id));
  sendSuccess(res, bulkResultPayload(result), "Đã xử lý xóa hàng loạt");
});

r.delete("/:id/students/:studentId", auth, requireTeacher, async (req, res) => {
  try {
    const cls = await classService.getClassById(req.params.id);
    if (!cls) return sendError(res, "Không tìm thấy lớp", 404);
    if (req.user.role !== "admin") {
      const own = await classService.isClassTeacher(req.user.sub, req.params.id);
      if (!own) return sendError(res, "Chỉ giáo viên của lớp mới gỡ được học sinh khỏi lớp", 403);
    }
    await classService.removeStudentFromClass(req.params.studentId, req.params.id);
    sendSuccess(res, { ok: true });
  } catch (e) { sendError(res, e.message, 400); }
});

// Đặt lại mật khẩu cho toàn bộ học sinh của lớp (Nguyên yêu cầu
// 18/12/2026). Body: { mode: "shared"|"random", password? } — "shared"
// cả lớp chung một mật khẩu giáo viên đặt, "random" mỗi em một mật khẩu
// 6 số tự sinh. Admin mọi lớp; giáo viên chỉ lớp mình phụ trách (cùng
// luật gỡ học sinh ở trên). Trả { count, students: [{username, name,
// password}] } để giáo viên phát cho học sinh; mật khẩu KHÔNG ghi nhật ký.
r.post("/:id/reset-student-passwords", auth, requireTeacher, async (req, res) => {
  try {
    const cls = await classService.getClassById(req.params.id);
    if (!cls) return sendError(res, "Không tìm thấy lớp", 404);
    if (req.user.role !== "admin") {
      const own = await classService.isClassTeacher(req.user.sub, req.params.id);
      if (!own) return sendError(res, "Chỉ giáo viên của lớp mới đặt lại mật khẩu cho lớp này", 403);
    }
    const { mode, password } = req.body || {};
    const result = await resetClassStudentPasswords(req.params.id, {
      mode: mode === "shared" ? "shared" : "random",
      password,
    });
    audit({
      req, action: AUDIT.USER_RESET_PASSWORD, target: `class:${cls.id}`,
      message: `Đặt lại mật khẩu cho ${result.count} học sinh lớp ${cls.name} (${mode === "shared" ? "mật khẩu chung" : "mật khẩu riêng từng em"})`,
    }).catch(() => {});
    sendSuccess(res, result, `Đã đặt lại mật khẩu cho ${result.count} học sinh lớp ${cls.name}`);
  } catch (e) {
    audit({ req, action: AUDIT.USER_RESET_PASSWORD, target: `class:${req.params.id}`, result: "fail", message: e.message }).catch(() => {});
    sendError(res, e.message, 400);
  }
});

// Chuyển năm học: tạo lớp mới + chuyển toàn bộ học sinh sang + lưu trữ lớp
// cũ. Admin mọi lớp; giáo viên chỉ lớp mình phụ trách.
r.post("/:id/promote", auth, requireTeacher, async (req, res) => {
  try {
    if (req.user.role !== "admin" && !(await classService.isClassTeacher(req.user.sub, req.params.id))) {
      return sendError(res, "Chỉ giáo viên của lớp mới chuyển năm học cho lớp này", 403);
    }
    const result = await classService.promoteClass(req.params.id, req.body || {});
    audit({
      req, action: AUDIT.USER_UPDATE, target: `class:${req.params.id}`,
      message: `Chuyển năm học: ${result.movedStudents} học sinh từ ${result.fromClass.name} sang ${result.toClass.name}${result.archivedOld ? ", lớp cũ đã lưu trữ" : ""}`,
    }).catch(() => {});
    sendSuccess(res, result, `Đã chuyển ${result.movedStudents} học sinh sang lớp ${result.toClass.name}`);
  } catch (e) { sendError(res, e.message, 400); }
});

// Báo cáo tổng hợp lớp để xuất Excel (CSV phía client).
r.get("/:id/report", auth, requireTeacher, async (req, res) => {
  try {
    if (req.user.role !== "admin" && !(await classService.isClassTeacher(req.user.sub, req.params.id))) {
      return sendError(res, "Chỉ giáo viên của lớp mới xem được báo cáo lớp này", 403);
    }
    sendSuccess(res, await classService.classReport(req.params.id));
  } catch (e) { sendError(res, e.message, 400); }
});

// Join class by code (student): mã lớp cũ HOẶC mã QR có hạn (mục 9).
// Cả hai đường đều qua chống thử mã — sai 8 lần/15 phút là khoá tạm,
// thông báo lỗi gộp chung để không dò được mã nào tồn tại.
r.post("/join", auth, async (req, res) => {
  try {
    if (req.user.role !== "student") {
      return sendError(res, "Chỉ tài khoản học sinh mới vào lớp bằng mã được", 403);
    }
    const { code } = req.body || {};
    if (!code) return sendError(res, "code là bắt buộc", 400);
    assertCodeAttemptAllowed(req, req.user.sub);
    try {
      if (isAccessCodeShape(code)) {
        const result = await redeemClassCode(req.user.sub, code);
        recordCodeSuccess(req, req.user.sub);
        return sendSuccess(res, result);
      }
      const cls = await classService.getClassByCode(code);
      if (!cls || cls.status !== "ACTIVE") {
        throw Object.assign(new Error("Mã lớp không hợp lệ hoặc đã hết hạn"), { status: 404 });
      }
      await classService.setStudentClass(req.user.sub, cls.id);
      recordCodeSuccess(req, req.user.sub);
      return sendSuccess(res, { classId: cls.id, className: cls.name, classCode: cls.code });
    } catch (e) {
      recordCodeFailure(req, req.user.sub);
      return sendError(res, "Mã lớp không hợp lệ hoặc đã hết hạn", e.status === 410 ? 410 : 404);
    }
  } catch (e) {
    return sendError(res, e.message, e.status || 500, e.retryAfterSec ? { retryAfterSec: e.retryAfterSec } : null);
  }
});

// Update class: admin mọi lớp; giáo viên chỉ lớp mình phụ trách. Riêng
// đổi mã lớp chỉ admin (mã cũ hết hiệu lực ngay sau khi lưu).
r.put("/:id", auth, requireTeacher, async (req, res) => {
  try {
    const current = await classService.getClassById(req.params.id);
    if (!current) return sendError(res, "Không tìm thấy lớp", 404);
    if (req.user.role !== "admin" && !(await classService.isClassTeacher(req.user.sub, req.params.id))) {
      return sendError(res, "Chỉ giáo viên của lớp mới sửa được lớp này", 403);
    }
    const nextCode = req.body?.code === undefined
      ? undefined
      : classService.normalizeClassCode(req.body.code);
    const codeChanged = nextCode !== undefined
      && nextCode !== classService.normalizeClassCode(current.code);
    if (codeChanged && req.user.role !== "admin") {
      return sendError(res, "Chỉ quản trị viên mới sửa được mã lớp", 403);
    }
    const updated = await classService.updateClass(req.params.id, req.body || {});
    audit({
      req, action: AUDIT.USER_UPDATE, target: `class:${req.params.id}`,
      message: codeChanged
        ? `Đổi mã lớp ${current.name}: ${current.code} → ${updated.code}`
        : `Cập nhật lớp ${updated.name} (${updated.code})`,
    }).catch(() => {});
    sendSuccess(res, updated);
  } catch (e) { sendError(res, e.message, e.statusCode || 400); }
});

// Delete class (teacher)
// Xóa HÀNG LOẠT lớp — khai báo TRƯỚC "/:id". Body: { ids: [] }.
r.delete("/bulk", auth, requireTeacher, async (req, res) => {
  const parsed = parseBulkIds(req.body);
  if (parsed.error) return sendError(res, parsed.error, 400);
  const result = await runBulkDelete(parsed.ids, (id) => classService.deleteClass(id));
  sendSuccess(res, bulkResultPayload(result), "Đã xử lý xóa hàng loạt");
});

r.delete("/:id", auth, requireTeacher, async (req, res) => {
  try {
    await classService.deleteClass(req.params.id);
    sendSuccess(res, { ok: true });
  } catch (e) { sendError(res, e.message, 500); }
});

export default r;
