import { Router } from "express";
import { authenticate, requireRoles } from "../middleware/auth.js";
import { sendSuccess, sendCreated, sendError } from "../utils/response.js";
import { getCollection } from "../db.js";
import * as parentService from "../services/parentService.js";
import * as parentControlService from "../services/parentControlService.js";
import * as notificationService from "../services/notificationService.js";
import * as familyWeekend from "../services/familyWeekendMissionService.js";
import * as weeklyDigest from "../services/weeklyReportDigestService.js";
import {
  issueRefreshToken, setRefreshCookie,
} from "../services/refreshTokenService.js";
import { record as audit, AUDIT } from "../services/auditService.js";
import {
  assertCodeAttemptAllowed, recordCodeFailure, recordCodeSuccess,
  peekAccessCode, redeemParentCode,
} from "../services/classAccessService.js";
import { isAccessCodeShape } from "../services/classAccessLogic.js";

// ── Phụ huynh: /api/parents ───────────────────────────────────────────────
// Liên kết bằng mã 6 số của học sinh (xem parentService). Mọi endpoint báo
// cáo đều kiểm tra bản ghi liên kết Ở BACKEND theo từng request.

const router = Router();

function fail(res, e) {
  return sendError(res, e.message || "Thao tác thất bại", e.status || 400);
}

// ── Thông báo cho luồng duyệt kết bạn ────────────────────────────────────
// Lỗi gửi thông báo không làm hỏng thao tác chính (giống routes/friends).
const FRIENDS_LINK = "#/find-friends";
const PARENT_LINK = "#/parent";

async function userById(id) {
  return getCollection("users").findOne({ id });
}

async function safeNotify({ toUserId, fromUser, type, title, message, link }) {
  try {
    await notificationService.createNotification({
      toUserId,
      fromUserId: fromUser?.id || fromUser?.sub || "",
      fromUsername: fromUser?.username || "",
      fromName: fromUser?.name || "",
      type,
      title,
      message,
      link,
    });
  } catch (e) {
    console.error("[parents] Gửi thông báo thất bại:", e.message);
  }
}

/** Báo cho MỌI phụ huynh đã liên kết của học sinh là có lời mời chờ duyệt. */
async function notifyApprovalNeeded({ studentId, otherUserId, direction, actor }) {
  try {
    const [student, other, parents] = await Promise.all([
      userById(studentId),
      userById(otherUserId),
      parentService.listParentsOf(studentId),
    ]);
    const childName = student?.name || "Con bạn";
    const otherName = other?.name || "Một bạn học";
    const message = direction === "outgoing"
      ? `${childName} muốn kết bạn với ${otherName}. Lời mời đang chờ bạn duyệt.`
      : `${otherName} muốn kết bạn với ${childName}. Lời mời đang chờ bạn duyệt.`;
    for (const p of parents) {
      await safeNotify({
        toUserId: p.id,
        fromUser: actor,
        type: "FRIEND_APPROVAL",
        title: "🛡️ Duyệt lời mời kết bạn",
        message,
        link: PARENT_LINK,
      });
    }
  } catch (e) {
    console.error("[parents] Thông báo phụ huynh thất bại:", e.message);
  }
}

/**
 * Xử lý thông báo cho các lời mời vừa được THẢ/DUYỆT qua cổng
 * (friendService trả về [{ stage, request }]):
 * - stage "visible"  → lời mời đến hiện ra với học sinh nhận → báo học sinh.
 * - stage "receiver" → lời mời chuyển sang chờ phụ huynh PHÍA NHẬN duyệt.
 */
async function notifyReleased(actor, released) {
  for (const item of released || []) {
    const doc = item.request;
    if (!doc) continue;
    if (item.stage === "visible") {
      const requester = await userById(doc.requesterId);
      await safeNotify({
        toUserId: doc.addresseeId,
        fromUser: requester,
        type: "FRIEND_REQUEST",
        title: "👋 Lời mời kết bạn",
        message: `${requester?.name || "Một người bạn"} đã gửi lời mời kết bạn cho bạn`,
        link: FRIENDS_LINK,
      });
    } else if (item.stage === "receiver") {
      await notifyApprovalNeeded({
        studentId: doc.addresseeId,
        otherUserId: doc.requesterId,
        direction: "incoming",
        actor,
      });
    }
  }
}

// POST /api/parents/register — đăng ký tài khoản phụ huynh (công khai).
// Body: { username, email?, password, name, linkCode? } — có linkCode thì
// liên kết với con ngay khi tạo tài khoản. Refresh token qua cookie HttpOnly
// giống hệt luồng đăng ký thường.
router.post("/register", async (req, res) => {
  try {
    const { username, email, password, name, linkCode } = req.body || {};
    if (!username || !password || !name) {
      return sendError(res, "Vui lòng nhập đầy đủ thông tin", 400);
    }
    // Mã QR có hạn (mục 9): kiểm trước khi tạo tài khoản (chống thử theo IP,
    // mã sai không tạo tài khoản mồ côi), tạo xong mới tiêu lượt liên kết.
    // Mã 6 số cũ đi đường registerParent như trước.
    const accessCode = linkCode && isAccessCodeShape(linkCode) ? linkCode : null;
    if (accessCode) {
      assertCodeAttemptAllowed(req, null);
      try {
        const peek = await peekAccessCode(accessCode);
        if (peek.kind !== "parent") throw Object.assign(new Error("Mã này không phải mã liên kết phụ huynh"), { status: 400 });
      } catch (e) {
        recordCodeFailure(req, null);
        return fail(res, e);
      }
    }
    const result = await parentService.registerParent({
      username, email, password, name, linkCode: accessCode ? undefined : linkCode,
    });
    let linkWarning = null;
    if (accessCode) {
      try {
        const linked = await redeemParentCode(result.user.id, accessCode);
        result.linkedStudentId = linked.studentId;
        recordCodeSuccess(req, null);
      } catch (e) {
        // Tài khoản đã tạo; mã vừa hết lượt giữa chừng thì báo rõ để phụ
        // huynh xin mã mới và liên kết trong khu phụ huynh, không mất tài khoản.
        linkWarning = e.message;
      }
    }
    // Kèm refreshToken trong body như /auth/login — client iOS giữ bản này
    // trong localStorage vì cookie bên thứ ba bị WebKit chặn.
    const refreshRaw = await issueRefreshToken(result.user, {
      meta: { ua: req.headers["user-agent"] || "", ip: req.ip || "" },
    });
    setRefreshCookie(res, refreshRaw);
    audit({
      req,
      actor: { sub: result.user?.id, username: result.user?.username, name: result.user?.name, role: "parent" },
      action: AUDIT.REGISTER,
      target: result.user?.username || "",
      message: "Đăng ký tài khoản phụ huynh",
    }).catch(() => {});
    sendCreated(res, { ...result, refreshToken: refreshRaw, ...(linkWarning ? { linkWarning } : {}) });
  } catch (e) {
    if ((e.message || "").includes("tồn tại") || (e.message || "").includes("được sử dụng")) {
      return sendError(res, e.message, 409);
    }
    return fail(res, e);
  }
});


// ── Quản lý phụ huynh phía admin ────────────────────────────────────────
// Chỉ admin: xem tất cả phụ huynh, con liên kết, quan hệ, SĐT, trạng thái;
// liên kết/gỡ/tạm dừng liên kết hộ và sửa thông tin phụ huynh.
router.get("/admin/parents", authenticate, requireRoles("admin"), async (req, res) => {
  try {
    sendSuccess(res, await parentService.listParentsAdmin({ q: req.query.q, status: req.query.status }));
  } catch (e) { return fail(res, e); }
});

router.get("/admin/students", authenticate, requireRoles("admin"), async (req, res) => {
  try {
    sendSuccess(res, await parentService.searchStudentsAdmin({ q: req.query.q, limit: req.query.limit }));
  } catch (e) { return fail(res, e); }
});

router.post("/admin/parents/:parentId/children", authenticate, requireRoles("admin"), async (req, res) => {
  try {
    const { studentId, relationship } = req.body || {};
    if (!studentId) return sendError(res, "studentId là bắt buộc", 400);
    const result = await parentService.linkParentChildAdmin(req.user, req.params.parentId, studentId, relationship);
    await audit({ req, action: AUDIT.PARENT_LINK, target: `parent:${req.params.parentId}`, message: `Admin liên kết phụ huynh với học sinh ${studentId}`, meta: { studentId, relationship: result.relationship } });
    sendCreated(res, result);
  } catch (e) { return fail(res, e); }
});

router.patch("/admin/parents/:parentId/children/:studentId", authenticate, requireRoles("admin"), async (req, res) => {
  try {
    const result = await parentService.updateParentLinkAdmin(req.user, req.params.parentId, req.params.studentId, req.body || {});
    await audit({ req, action: AUDIT.PARENT_UPDATE, target: `parent:${req.params.parentId}`, message: `Admin cập nhật liên kết với học sinh ${req.params.studentId}`, meta: { studentId: req.params.studentId, relationship: result.relationship, status: result.linkStatus } });
    sendSuccess(res, result);
  } catch (e) { return fail(res, e); }
});

router.delete("/admin/parents/:parentId/children/:studentId", authenticate, requireRoles("admin"), async (req, res) => {
  try {
    const result = await parentService.unlinkAndCleanup(req.params.parentId, req.params.studentId, req.user);
    await notifyReleased(req.user, result.released);
    await audit({ req, action: AUDIT.PARENT_UNLINK, target: `parent:${req.params.parentId}`, message: `Admin gỡ liên kết phụ huynh với học sinh ${req.params.studentId}`, meta: { studentId: req.params.studentId } });
    sendSuccess(res, { ok: true });
  } catch (e) { return fail(res, e); }
});

router.get("/admin/parents/:parentId/preview", authenticate, requireRoles("admin"), async (req, res) => {
  try {
    sendSuccess(res, await parentService.previewParentAdmin(req.params.parentId));
  } catch (e) { return fail(res, e); }
});

router.patch("/admin/parents/:parentId", authenticate, requireRoles("admin"), async (req, res) => {
  try {
    const result = await parentService.updateParentAdmin(req.params.parentId, req.body || {});
    await audit({ req, action: AUDIT.PARENT_UPDATE, target: `parent:${req.params.parentId}`, message: "Admin cập nhật thông tin phụ huynh", meta: { status: result.status } });
    sendSuccess(res, result);
  } catch (e) { return fail(res, e); }
});

// ── Mã liên kết (phía học sinh / giáo viên) ──

// GET /api/parents/link-code — học sinh xem mã hiện tại của mình.
router.get("/link-code", authenticate, requireRoles("student"), async (req, res) => {
  try {
    sendSuccess(res, { code: await parentService.getLinkCode(req.user.sub) });
  } catch (e) {
    return fail(res, e);
  }
});

// POST /api/parents/link-code { studentId? } — tạo mã MỚI (mã cũ hết hiệu lực).
// Học sinh tự tạo cho mình; giáo viên/admin truyền studentId để tạo hộ học
// sinh trong lớp mình dạy (admin: bất kỳ học sinh nào).
router.post("/link-code", authenticate, requireRoles("student", "teacher", "admin"), async (req, res) => {
  try {
    const { studentId } = req.body || {};
    const targetId = studentId ? String(studentId) : req.user.sub;
    if (targetId !== req.user.sub) {
      const ok = await parentService.teacherCanManageStudent(req.user, targetId);
      if (!ok) return sendError(res, "Bạn không phụ trách học sinh này", 403);
    }
    sendSuccess(res, { code: await parentService.generateLinkCode(targetId), studentId: targetId });
  } catch (e) {
    return fail(res, e);
  }
});

// ── Phía học sinh: xem / gỡ phụ huynh đã liên kết ──

router.get("/my-parents", authenticate, requireRoles("student"), async (req, res, next) => {
  try {
    sendSuccess(res, await parentService.listParentsOf(req.user.sub));
  } catch (e) {
    next(e);
  }
});

router.delete("/my-parents/:parentId", authenticate, requireRoles("student"), async (req, res) => {
  try {
    // unlinkAndCleanup: con không còn phụ huynh nào → tự tắt cờ duyệt kết
    // bạn + thả lời mời đang giữ (tránh khoá vĩnh viễn không ai duyệt).
    const result = await parentService.unlinkAndCleanup(req.params.parentId, req.user.sub, req.user);
    await notifyReleased(req.user, result.released);
    sendSuccess(res, { ok: true });
  } catch (e) {
    return fail(res, e);
  }
});

// ── Phía phụ huynh ──

// POST /api/parents/link { code } — gắn thêm con bằng mã.
router.post("/link", authenticate, requireRoles("parent"), async (req, res) => {
  try {
    const { code } = req.body || {};
    if (!code) return sendError(res, "code là bắt buộc", 400);
    // Chống thử mã cho cả mã 6 số cũ lẫn mã QR có hạn (mục 9).
    assertCodeAttemptAllowed(req, req.user.sub);
    try {
      const result = isAccessCodeShape(code)
        ? await redeemParentCode(req.user.sub, code)
        : await parentService.linkByCode(req.user.sub, code);
      recordCodeSuccess(req, req.user.sub);
      sendSuccess(res, result);
    } catch (e) {
      if (e.status !== 409) recordCodeFailure(req, req.user.sub);
      return fail(res, e);
    }
  } catch (e) {
    return fail(res, e);
  }
});

// GET /api/parents/children — danh sách con đã liên kết.
router.get("/children", authenticate, requireRoles("parent"), async (req, res, next) => {
  try {
    sendSuccess(res, await parentService.listChildren(req.user.sub));
  } catch (e) {
    next(e);
  }
});

// DELETE /api/parents/children/:studentId — phụ huynh gỡ liên kết với một con.
router.delete("/children/:studentId", authenticate, requireRoles("parent"), async (req, res) => {
  try {
    const result = await parentService.unlinkAndCleanup(req.user.sub, req.params.studentId, req.user);
    await notifyReleased(req.user, result.released);
    sendSuccess(res, { ok: true });
  } catch (e) {
    return fail(res, e);
  }
});

// POST /api/parents/children/:studentId/reset-password { password } —
// phụ huynh đặt lại mật khẩu cho con ĐÃ LIÊN KẾT (service kiểm tra liên
// kết → 403 nếu chưa liên kết; mật khẩu mới tối thiểu 6 ký tự như đăng ký).
router.post("/children/:studentId/reset-password", authenticate, requireRoles("parent"), async (req, res) => {
  try {
    const { password } = req.body || {};
    if (!password) return sendError(res, "Mật khẩu mới là bắt buộc", 400);
    sendSuccess(res, await parentService.resetChildPassword(req.user.sub, req.params.studentId, password), "Đã đặt lại mật khẩu cho con");
  } catch (e) {
    return fail(res, e);
  }
});

// GET /api/parents/children/:studentId/report — báo cáo học tập của con.
// Service kiểm tra liên kết trước khi gom dữ liệu (403 nếu chưa liên kết).
router.get("/children/:studentId/report", authenticate, requireRoles("parent"), async (req, res) => {
  try {
    sendSuccess(res, await parentService.getChildReport(req.user.sub, req.params.studentId));
  } catch (e) {
    return fail(res, e);
  }
});

// GET /api/parents/children/:studentId/blocked-users — danh sách người
// CON ĐÃ LIÊN KẾT đã chặn (chỉ đọc; service kiểm tra liên kết → 403 nếu
// chưa liên kết). Phụ huynh chỉ xem, không bỏ chặn hộ.
router.get("/children/:studentId/blocked-users", authenticate, requireRoles("parent"), async (req, res) => {
  try {
    sendSuccess(res, await parentService.listChildBlockedUsers(req.user.sub, req.params.studentId));
  } catch (e) {
    return fail(res, e);
  }
});

// ── Duyệt kết bạn (đợt An toàn cho bé 2) ─────────────────────────────────
// Công tắc theo TỪNG CON, phụ huynh tự bật/tắt, mặc định TẮT. Mọi endpoint
// đều qua parentService.requireLinkedStudent (chưa liên kết → 403).

// PUT /api/parents/children/:studentId/friend-approval { enabled }
// Bật/tắt công tắc duyệt kết bạn cho con. TẮT → thả mọi lời mời đang giữ.
router.put("/children/:studentId/friend-approval", authenticate, requireRoles("parent"), async (req, res) => {
  try {
    const { enabled } = req.body || {};
    const result = await parentService.setFriendApproval(
      req.user.sub, req.params.studentId, !!enabled
    );
    await notifyReleased(req.user, result.released);
    sendSuccess(res, { friendApprovalRequired: result.friendApprovalRequired });
  } catch (e) {
    return fail(res, e);
  }
});

// GET /api/parents/children/:studentId/friend-requests — lời mời đang chờ
// phụ huynh này duyệt cho con (cả con gửi đi lẫn gửi đến con).
router.get("/children/:studentId/friend-requests", authenticate, requireRoles("parent"), async (req, res) => {
  try {
    sendSuccess(res, await parentService.listChildFriendRequests(req.user.sub, req.params.studentId));
  } catch (e) {
    return fail(res, e);
  }
});

// POST /api/parents/children/:studentId/friend-requests/:requestId/approve
// Duyệt → lời mời qua cổng hiện tại (có thể sang cổng phía bên kia nếu phía
// đó cũng bật cờ — service trả stage để route gửi đúng thông báo).
router.post("/children/:studentId/friend-requests/:requestId/approve", authenticate, requireRoles("parent"), async (req, res) => {
  try {
    const result = await parentService.approveChildFriendRequest(
      req.user.sub, req.params.studentId, req.params.requestId
    );
    await notifyReleased(req.user, [result]);
    sendSuccess(res, { stage: result.stage });
  } catch (e) {
    return fail(res, e);
  }
});

// POST /api/parents/children/:studentId/friend-requests/:requestId/reject
// Từ chối → lời mời bị xoá lặng lẽ, không thông báo cho người gửi.
router.post("/children/:studentId/friend-requests/:requestId/reject", authenticate, requireRoles("parent"), async (req, res) => {
  try {
    sendSuccess(res, await parentService.rejectChildFriendRequest(
      req.user.sub, req.params.studentId, req.params.requestId
    ));
  } catch (e) {
    return fail(res, e);
  }
});

// ── Trang phụ huynh style admin: dữ liệu của con đã liên kết ────────────
// Service kiểm tra liên kết ở từng hàm (chưa liên kết → 403).

// GET /api/parents/children/:studentId/english-b1 — tiến độ English B1 con
// đã đồng bộ (service kiểm tra liên kết; không gồm bản ghi âm).
router.get("/children/:studentId/english-b1", authenticate, requireRoles("parent"), async (req, res) => {
  try {
    sendSuccess(res, await parentService.getChildEnglishB1(req.user.sub, req.params.studentId));
  } catch (e) {
    return fail(res, e);
  }
});

// GET /api/parents/children/:studentId/heatmap — bản đồ nhiệt của riêng con.
router.get("/children/:studentId/heatmap", authenticate, requireRoles("parent"), async (req, res) => {
  try {
    sendSuccess(res, await parentService.getChildHeatmap(req.user.sub, req.params.studentId));
  } catch (e) {
    return fail(res, e);
  }
});

// GET /api/parents/children/:studentId/schedule — lịch học tuần lớp của con.
router.get("/children/:studentId/schedule", authenticate, requireRoles("parent"), async (req, res) => {
  try {
    sendSuccess(res, await parentService.getChildSchedule(req.user.sub, req.params.studentId));
  } catch (e) {
    return fail(res, e);
  }
});

// GET /api/parents/children/:studentId/assignments — bài tập đã giao + nộp của con.
router.get("/children/:studentId/assignments", authenticate, requireRoles("parent"), async (req, res) => {
  try {
    sendSuccess(res, await parentService.getChildAssignments(req.user.sub, req.params.studentId));
  } catch (e) {
    return fail(res, e);
  }
});

// GET /api/parents/children/:studentId/assignments/:assignmentId/detail —
// chi tiết từng câu bài con đã nộp (đáp án của con + đáp án đúng).
router.get("/children/:studentId/assignments/:assignmentId/detail", authenticate, requireRoles("parent"), async (req, res) => {
  try {
    sendSuccess(res, await parentService.getChildAssignmentDetail(
      req.user.sub, req.params.studentId, req.params.assignmentId
    ));
  } catch (e) {
    return fail(res, e);
  }
});

// POST /api/parents/children/:studentId/reminders — nhắc con đã liên kết.
router.post("/children/:studentId/reminders", authenticate, requireRoles("parent"), async (req, res) => {
  try {
    sendCreated(res, await parentService.remindChild(req.user, req.params.studentId, req.body || {}), "Đã nhắc con");
  } catch (e) { return fail(res, e); }
});

// GET /api/parents/children/:studentId/daily-tasks — nhiệm vụ ngày của con.
router.get("/children/:studentId/daily-tasks", authenticate, requireRoles("parent"), async (req, res) => {
  try {
    sendSuccess(res, await parentService.getChildDailyTasks(req.user.sub, req.params.studentId));
  } catch (e) {
    return fail(res, e);
  }
});

// ── Báo cáo tuần + giới hạn giờ chơi (Nguyên giao 2026-12-11) ───────────

// GET /api/parents/children/:studentId/weekly-report — báo cáo 7 ngày của con.
router.get("/children/:studentId/weekly-report", authenticate, requireRoles("parent"), async (req, res) => {
  try {
    sendSuccess(res, await parentService.getChildWeeklyReport(req.user.sub, req.params.studentId));
  } catch (e) {
    return fail(res, e);
  }
});

// ── Báo cáo tuần tự động: công tắc nhận + chạy tay ────────────────────

// GET /api/parents/weekly-report/preference — phụ huynh xem công tắc nhận.
router.get("/weekly-report/preference", authenticate, requireRoles("parent"), async (req, res) => {
  try {
    sendSuccess(res, await weeklyDigest.getWeeklyReportPreference(req.user.sub));
  } catch (e) {
    return fail(res, e);
  }
});

// PUT /api/parents/weekly-report/preference — bật/tắt nhận báo cáo tuần.
router.put("/weekly-report/preference", authenticate, requireRoles("parent"), async (req, res) => {
  try {
    sendSuccess(
      res,
      await weeklyDigest.setWeeklyReportPreference(req.user.sub, req.body?.enabled !== false),
      "Đã lưu lựa chọn nhận báo cáo tuần"
    );
  } catch (e) {
    return fail(res, e);
  }
});

// POST /api/parents/weekly-report/run — chạy gửi báo cáo tuần ngay.
// Quyền: admin đăng nhập, HOẶC header x-cron-secret khớp biến môi
// trường CRON_SECRET (cho cron ngoài). Body { force: true } bỏ qua
// dấu đã gửi trong tuần (gửi lại). Scheduler trong app.js tự quét
// mỗi giờ nên endpoint này chỉ để chạy tay/kiểm chứng.
router.post("/weekly-report/run", async (req, res, next) => {
  try {
    const cronSecret = process.env.CRON_SECRET;
    const byCron = !!cronSecret && req.headers["x-cron-secret"] === cronSecret;
    if (!byCron) {
      // Không có cron secret đúng thì bắt buộc đăng nhập admin.
      return authenticate(req, res, () => {
        if (req.user?.role !== "admin") {
          return sendError(res, "Chỉ quản trị viên mới chạy được báo cáo tuần", 403);
        }
        weeklyDigest.processWeeklyReportDigests({ force: !!req.body?.force })
          .then((r) => sendSuccess(res, r, "Đã chạy gửi báo cáo tuần"))
          .catch(next);
      });
    }
    sendSuccess(
      res,
      await weeklyDigest.processWeeklyReportDigests({ force: !!req.body?.force }),
      "Đã chạy gửi báo cáo tuần"
    );
  } catch (e) {
    next(e);
  }
});

// GET /api/parents/children/:studentId/controls — giới hạn giờ chơi của con.
router.get("/children/:studentId/controls", authenticate, requireRoles("parent"), async (req, res) => {
  try {
    sendSuccess(res, await parentControlService.getChildControls(req.user.sub, req.params.studentId));
  } catch (e) {
    return fail(res, e);
  }
});

// PUT /api/parents/children/:studentId/controls — phụ huynh đặt giới hạn.
// Body: { curfewEnabled, curfewStart, curfewEnd, dailyLimitMinutes }.
router.put("/children/:studentId/controls", authenticate, requireRoles("parent"), async (req, res) => {
  try {
    sendSuccess(
      res,
      await parentControlService.setChildControls(req.user.sub, req.params.studentId, req.body || {}),
      "Đã lưu giới hạn giờ chơi cho con"
    );
  } catch (e) {
    return fail(res, e);
  }
});

// GET /api/parents/my-controls — HỌC SINH tự hỏi cổng chơi game của mình
// (client kiểm tra trước khi mở game; bài tập không qua cổng này).
router.get("/my-controls", authenticate, requireRoles("student"), async (req, res) => {
  try {
    sendSuccess(res, await parentControlService.getPlayGate(req.user.sub));
  } catch (e) {
    return fail(res, e);
  }
});

// Nhiệm vụ coop gia đình cuối tuần (Chơi cùng con).
router.get("/family-weekend-mission", authenticate, requireRoles("parent"), async (req, res) => {
  try { sendSuccess(res, await familyWeekend.getFamilyWeekendMissions(req.user.sub)); }
  catch (e) { return fail(res, e); }
});
router.post("/family-weekend-mission/claim", authenticate, requireRoles("parent"), async (req, res) => {
  try { sendSuccess(res, await familyWeekend.claimFamilyWeekendMission(req.user.sub, req.body?.studentId), "Đã nhận thưởng nhiệm vụ cuối tuần"); }
  catch (e) { return fail(res, e); }
});

export default router;
