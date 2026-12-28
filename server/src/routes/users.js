import { Router } from "express";
import { authenticate, requireRoles } from "../middleware/auth.js";
import { createUser, listUsers, removeUser, removeUsersBulk, BULK_DELETE_MAX_IDS, resetPassword, updateUserRole, updateUser, setUserSuspended } from "../services/authService.js";
import { importUsers } from "../services/userImportService.js";
import { revokeAllForUser } from "../services/refreshTokenService.js";
import { seedSampleStudents, cleanupSampleData } from "../services/studentSeed.js";
import { getCheckinStatus, performCheckin } from "../services/checkinService.js";
import * as petService from "../services/petService.js";
import * as petCatalog from "../services/petCatalog.js";
import { sendSuccess, sendCreated, sendNoContent, sendError, buildPagination } from "../utils/response.js";
import { respondWithRange } from "../utils/response.js";
import { matchesFolded } from "../utils/textFold.js";
import { record as audit, AUDIT } from "../services/auditService.js";
import { parseBulkIds, runBulkDelete, bulkResultPayload } from "../utils/bulkDelete.js";
import { parseBulkUpdate, runBulkUpdate, bulkUpdatePayload } from "../utils/bulkDelete.js";

const router = Router();

router.use(authenticate);

// Nhãn vai trò tiếng Việt — khớp ROLES/getRoleLabel phía client
// (src/config/roles.js) để ô tìm kiếm trang Người dùng khớp cả theo nhãn.
const ROLE_LABELS = { admin: "Quản trị", teacher: "Giáo viên", student: "Học sinh", parent: "Phụ huynh" };

// ── Điểm danh mỗi ngày (check-in nhận xu + chuỗi ngày liên tiếp) ────────
// Chỉ học sinh (Nguyên chốt 28/12/2026: check-in tách khỏi /api/home,
// gọi API riêng khi là học sinh). Logic ở checkinService — KHÁC hệ điểm danh đi học của lớp
// (routes/attendance.js). Khai báo ở đầu để "/me/..." không lẫn với "/:id".
router.get("/me/check-in", requireRoles("student"), async (req, res) => {
  try {
    sendSuccess(res, await getCheckinStatus(req.user.sub));
  } catch (e) {
    sendError(res, e.message, 400);
  }
});

router.post("/me/check-in", requireRoles("student"), async (req, res) => {
  try {
    const result = await performCheckin(req.user.sub);
    sendSuccess(res, result, result.alreadyCheckedIn ? "Hôm nay đã điểm danh rồi" : "Điểm danh thành công");
  } catch (e) {
    sendError(res, e.message, 400);
  }
});

// ── Thú cưng của chính mình ─────────────────────────────────────────────
// Trước đây là router riêng /api/pet — đã GỘP vào đây theo chỉ đạo của
// Nguyên (pet là dữ liệu của hồ sơ người dùng, không cần API riêng).
// Logic giữ nguyên ở services/petService.js + services/petCatalog.js;
// trạng thái "nurture" (cấp/EXP/tâm tính) nằm ở collection `userPets`, còn
// `look` (bộ đồ DressUp app vẽ) đọc từ `users.pet` — petService.serialize
// trả kèm cả hai như endpoint cũ.
//
//   GET  /api/users/me/pet        pet hiện tại + `look` (tự tạo nếu chưa có)
//   PUT  /api/users/me/pet        đổi tên / loài / màu / trang phục legacy
//   POST /api/users/me/pet/exp    cộng EXP khi trả lời đúng (game gọi)
//   POST /api/users/me/pet/mood   đổi tâm tính
//   POST /api/users/me/pet/reset  đặt lại mặc định
router.get("/me/pet", async (req, res, next) => {
  try {
    const pet = await petService.getByUser(req.user.sub);
    // `look` = bộ đồ DressUp trong hồ sơ — diện mạo thật mà app vẽ.
    sendSuccess(res, petService.serialize(pet, await petService.getLook(req.user.sub)));
  } catch (e) {
    next(e);
  }
});

router.put("/me/pet", async (req, res, next) => {
  try {
    const result = await petService.updateLook(req.user.sub, req.body || {});
    if (!result.ok) {
      return sendError(res, result.errors?.join("; ") || "Dữ liệu không hợp lệ", 400);
    }
    sendSuccess(res, result.pet);
  } catch (e) {
    next(e);
  }
});

router.post("/me/pet/exp", async (req, res, next) => {
  try {
    const { amount, correct, wrong } = req.body || {};
    const result = await petService.addExp(
      req.user.sub,
      Number(amount) || 0,
      { correct: Number(correct) || 0, wrong: Number(wrong) || 0 }
    );
    sendSuccess(res, result);
  } catch (e) {
    next(e);
  }
});

router.post("/me/pet/mood", async (req, res, next) => {
  try {
    const result = await petService.setMood(req.user.sub, req.body?.mood);
    if (!result.ok) return sendError(res, result.errors?.join("; ") || "mood không hợp lệ", 400);
    sendSuccess(res, result.pet);
  } catch (e) {
    next(e);
  }
});

router.post("/me/pet/reset", async (req, res, next) => {
  try {
    const result = await petService.reset(req.user.sub);
    sendSuccess(res, result.pet);
  } catch (e) {
    next(e);
  }
});

// ── Chăm sóc hằng ngày: cho ăn / vuốt ve / mua thức ăn ─────────────────
//   POST /api/users/me/pet/feed     { foodId }        trừ 1 phần trong kho
//   POST /api/users/me/pet/cuddle   { zone }          "chin" | "back"
//   POST /api/users/me/pet/buy-food { foodId, qty }   trừ xu (field coins)
// Lỗi nghiệp vụ đi qua result.ok giống các route pet ở trên; buy-food trả
// kèm `coins` = số xu còn lại để client cập nhật ví ngay.
router.post("/me/pet/feed", async (req, res, next) => {
  try {
    const result = await petService.feed(req.user.sub, req.body?.foodId);
    if (!result.ok) return sendError(res, result.error || "Không cho ăn được", 400);
    sendSuccess(res, result.pet);
  } catch (e) {
    next(e);
  }
});

router.post("/me/pet/cuddle", async (req, res, next) => {
  try {
    const result = await petService.cuddle(req.user.sub, req.body?.zone);
    if (!result.ok) return sendError(res, result.error || "Không vuốt ve được", 400);
    sendSuccess(res, result.pet);
  } catch (e) {
    next(e);
  }
});

router.post("/me/pet/buy-food", async (req, res, next) => {
  try {
    const result = await petService.buyFood(req.user.sub, req.body?.foodId, req.body?.qty);
    if (!result.ok) return sendError(res, result.error || "Không mua được", 400);
    sendSuccess(res, { pet: result.pet, coins: result.coins });
  } catch (e) {
    next(e);
  }
});

// ── ADMIN: quản lý danh mục thú cưng (giáo viên + quản trị) ─────────────
// Trước đây là /api/pet/admin/* — gộp vào /api/users/admin/pet-catalog.
//   GET    /api/users/admin/pet-catalog              toàn bộ danh mục + số pet đang dùng
//   POST   /api/users/admin/pet-catalog/reset        khôi phục danh mục mặc định
//   POST   /api/users/admin/pet-catalog/:kind        thêm loài / màu / trang phục
//   PUT    /api/users/admin/pet-catalog/:kind/:id    sửa
//   DELETE /api/users/admin/pet-catalog/:kind/:id    xoá (tự dọn pet đang dùng)
const petCatalogAdmin = [requireRoles("teacher", "admin")];

/**
 * Toàn bộ danh mục cho trang admin, kèm `usage` = số pet đang dùng mỗi mục
 * để admin biết xoá đi sẽ ảnh hưởng bao nhiêu người trước khi bấm nút.
 */
router.get("/admin/pet-catalog", ...petCatalogAdmin, async (_req, res, next) => {
  try {
    await petCatalog.ensureLoaded();
    const [species, colors, outfits] = [
      petCatalog.listSpecies(),
      petCatalog.listColors(),
      petCatalog.listOutfits(),
    ];

    const usage = {};
    for (const s of species) usage[`species:${s.id}`] = await petCatalog.countPetsUsing("species", s.id);
    for (const c of colors) usage[`color:${c.id}`] = await petCatalog.countPetsUsing("color", c.id);
    for (const o of outfits) usage[`outfit:${o.id}`] = await petCatalog.countPetsUsing("outfit", o.id);

    sendSuccess(res, {
      species, colors, outfits,
      slots: petCatalog.SLOTS,
      slotLabels: petCatalog.SLOT_LABEL,
      moods: petCatalog.MOOD_LIST,
      usage,
    });
  } catch (e) { next(e); }
});

/** Khôi phục danh mục mặc định — xoá sạch collection rồi seed lại. */
// Đặt TRƯỚC `/:kind` để "reset" không bị nuốt vào :kind.
router.post("/admin/pet-catalog/reset", ...petCatalogAdmin, async (_req, res, next) => {
  try {
    const result = await petCatalog.resetToSeed();
    sendSuccess(res, result);
  } catch (e) { next(e); }
});

router.post("/admin/pet-catalog/:kind", ...petCatalogAdmin, async (req, res, next) => {
  try {
    const result = await petCatalog.createItem(req.params.kind, req.body || {});
    if (!result.ok) return sendError(res, result.errors?.join("; ") || "Không tạo được", 400);
    sendSuccess(res, result.item);
  } catch (e) { next(e); }
});

router.put("/admin/pet-catalog/:kind/:id", ...petCatalogAdmin, async (req, res, next) => {
  try {
    const result = await petCatalog.updateItem(req.params.kind, req.params.id, req.body || {});
    if (!result.ok) return sendError(res, result.errors?.join("; ") || "Không cập nhật được", 400);
    sendSuccess(res, result.item);
  } catch (e) { next(e); }
});

// Xóa HÀNG LOẠT mục danh mục pet — TRƯỚC "/:kind/:id".
// Body: { kind: "species"|"color"|"outfit", ids: [] }.
router.delete("/admin/pet-catalog/bulk", ...petCatalogAdmin, async (req, res, next) => {
  try {
    const { kind } = req.body || {};
    if (!petCatalog.KINDS.includes(kind)) return sendError(res, `kind phải là một trong: ${petCatalog.KINDS.join(", ")}`, 400);
    const parsed = parseBulkIds(req.body);
    if (parsed.error) return sendError(res, parsed.error, 400);
    const result = await runBulkDelete(parsed.ids, async (id) => {
      const r = await petCatalog.deleteItem(kind, id);
      if (!r.ok) throw new Error(r.errors?.join("; ") || "Không xoá được");
      return r;
    });
    sendSuccess(res, bulkResultPayload(result), "Đã xử lý xóa hàng loạt");
  } catch (e) { next(e); }
});

router.delete("/admin/pet-catalog/:kind/:id", ...petCatalogAdmin, async (req, res, next) => {
  try {
    const result = await petCatalog.deleteItem(req.params.kind, req.params.id);
    if (!result.ok) return sendError(res, result.errors?.join("; ") || "Không xoá được", 400);
    sendSuccess(res, { deleted: req.params.id, affectedPets: result.affectedPets || 0 });
  } catch (e) { next(e); }
});

router.get("/", requireRoles("teacher", "admin"), async (req, res, next) => {
  try {
    let data = await listUsers();
    // Lọc tuỳ chọn ?q= (chỉ áp khi client GỬI, không gửi → hành vi cũ nguyên
    // vẹn): trang /dashboard/users đã chuyển phân trang xuống server nên ô
    // tìm kiếm cũng phải lọc ở server TRƯỚC khi cắt from/to, nếu không kết
    // quả chỉ đúng trong trang hiện tại. Trường khớp = đúng các trường ô
    // tìm kiếm phía client vẫn lọc (họ tên, tên đăng nhập, email, tên lớp,
    // nhãn vai trò) với cùng thuật toán gập dấu (utils/textFold.js).
    if (req.query.q !== undefined) {
      data = data.filter((u) => matchesFolded(req.query.q,
        u.name, u.fullName, u.phone, u.username, u.email, u.className, ROLE_LABELS[u.role] || u.role));
    }
    // Lọc vai trò ?role=student|teacher|parent|admin (trang Người dùng,
    // chip Tất cả/Học sinh/Giáo viên/Phụ huynh/Quản trị): lọc ở server
    // TRƯỚC khi cắt from/to như ?q=. roleCounts tính trên tập đã khớp ?q=
    // (chưa lọc role) để chip hiện số lượng từng nhóm theo tìm kiếm hiện tại.
    const roleCounts = { all: data.length, student: 0, teacher: 0, parent: 0, admin: 0 };
    for (const u of data) if (u.role in roleCounts) roleCounts[u.role] += 1;
    if (req.query.role && req.query.role !== "all") {
      if (!(req.query.role in ROLE_LABELS)) return sendError(res, "Vai trò lọc không hợp lệ", 400);
      data = data.filter((u) => u.role === req.query.role);
    }
    // ?from=&to= (phân đoạn bản ghi cho dashboard) — không có thì giữ nguyên.
    if (respondWithRange(req, res, data, "success", { roleCounts })) return;
    const pagination = buildPagination({ total: data.length });
    sendSuccess(res, data, "success", pagination);
  } catch (e) {
    next(e);
  }
});

router.post("/", requireRoles("teacher", "admin"), async (req, res, next) => {
  try {
    const { role } = req.body || {};
    if (role === "admin" && req.user.role !== "admin") {
      return sendError(res, "Chỉ quản trị mới có thể tạo tài khoản quản trị", 403);
    }
    const user = await createUser(req.body || {});
    audit({ req, action: AUDIT.USER_CREATE, target: user?.username || req.params.id || "", message: `Tạo tài khoản ${user?.role || role || ""}` }).catch(() => {});
    sendCreated(res, user);
  } catch (e) {
    audit({ req, action: AUDIT.USER_CREATE, target: req.body?.username || "", result: "fail", message: e.message }).catch(() => {});
    sendError(res, e.message, 400);
  }
});

// Seed học sinh mẫu từ file seed trong code (services/studentSeed.js) vào
// DB — nút "Seed học sinh mẫu" ở trang Người dùng. Chỉ admin; idempotent
// theo tên đăng nhập/email nên bấm nhiều lần không nhân bản, không ghi đè
// tài khoản đã có. Trả { created, skipped, total, classesCreated, errors }
// để giao diện báo rõ.
router.post("/seed-students", requireRoles("admin"), async (req, res) => {
  try {
    const result = await seedSampleStudents();
    audit({
      req, action: AUDIT.SEED_RUN, target: "users/seed-students",
      message: `Seed học sinh mẫu: thêm mới ${result.created}, bỏ qua ${result.skipped}, lỗi ${result.errors.length}`,
    }).catch(() => {});
    sendSuccess(res, result,
      `Đã seed học sinh mẫu: thêm mới ${result.created} học sinh, bỏ qua ${result.skipped} tài khoản đã có`);
  } catch (e) {
    audit({ req, action: AUDIT.SEED_RUN, target: "users/seed-students", result: "fail", message: e.message }).catch(() => {});
    sendError(res, e.message, 400);
  }
});

// Dọn dữ liệu mẫu của bản seed đầu: xoá 5 lớp mẫu (MAU1A–MAU5A) + 25 học
// sinh hsmau01–hsmau25 đang không ở lớp thật. Chỉ admin; không đụng user
// cũ và học sinh ở 3 lớp hiện tại (3N2/4A1/2A5). Nút "Xóa lớp mẫu +
// học sinh mẫu" ở trang Người dùng. Trả { deletedStudents, deletedClasses,
// unassigned, kept }.
router.post("/cleanup-sample-students", requireRoles("admin"), async (req, res) => {
  try {
    const result = await cleanupSampleData();
    audit({
      req, action: AUDIT.SEED_RUN, target: "users/cleanup-sample-students",
      message: `Xóa dữ liệu mẫu: ${result.deletedStudents} học sinh, ${result.deletedClasses} lớp mẫu, giữ ${result.kept.length} tài khoản đang ở lớp thật`,
    }).catch(() => {});
    sendSuccess(res, result,
      `Đã xóa ${result.deletedStudents} học sinh mẫu và ${result.deletedClasses} lớp mẫu`);
  } catch (e) {
    audit({ req, action: AUDIT.SEED_RUN, target: "users/cleanup-sample-students", result: "fail", message: e.message }).catch(() => {});
    sendError(res, e.message, 400);
  }
});

// Nhập người dùng hàng loạt từ CSV (client đã đọc file thành mảng dòng).
// Chỉ admin. Trả { created: [{name, username, password, role, className}],
// errors: [{line, name, message}], total } để giao diện hiện bảng tài khoản
// vừa tạo cho giáo viên phát. Audit chỉ ghi số đếm, không ghi mật khẩu.
router.post("/import", requireRoles("admin"), async (req, res) => {
  try {
    const result = await importUsers(req.body?.rows, {
      defaultPassword: String(req.body?.defaultPassword || "123456"),
    });
    audit({
      req, action: AUDIT.USER_CREATE, target: "users/import",
      message: `Nhập CSV: tạo ${result.created.length}/${result.total} tài khoản, ${result.errors.length} dòng lỗi/cảnh báo`,
    }).catch(() => {});
    sendSuccess(res, result, `Đã nhập ${result.created.length}/${result.total} tài khoản`);
  } catch (e) {
    sendError(res, e.message, e.status || 400);
  }
});

// Khoá/mở tài khoản tạm thời. Admin khoá được mọi tài khoản (trừ chính
// mình); giáo viên chỉ khoá học sinh. Khoá xong thu hồi mọi phiên đăng
// nhập để tài khoản đang online cũng bị đăng xuất ở lần refresh kế.
router.patch("/:id/suspend", requireRoles("teacher", "admin"), async (req, res) => {
  try {
    if (req.params.id === req.user.sub) return sendError(res, "Không thể tự khoá tài khoản của mình", 400);
    const suspended = !!req.body?.suspended;
    const result = await setUserSuspended(req.params.id, suspended, req.body?.reason);
    if (suspended) await revokeAllForUser(req.params.id).catch(() => {});
    audit({
      req, action: AUDIT.USER_UPDATE, target: result.username || req.params.id,
      message: suspended ? "Khoá tài khoản tạm thời" : "Mở khoá tài khoản",
    }).catch(() => {});
    sendSuccess(res, result, suspended ? "Đã khoá tài khoản" : "Đã mở khoá tài khoản");
  } catch (e) {
    sendError(res, e.message, 400);
  }
});

router.patch("/:id/role", requireRoles("admin"), async (req, res, next) => {
  try {
    const { role } = req.body || {};
    if (!role) return sendError(res, "role là bắt buộc", 400);
    const user = await updateUserRole(req.params.id, role);
    audit({ req, action: AUDIT.USER_ROLE, target: user?.username || req.params.id, message: `Đổi vai trò thành ${role}` }).catch(() => {});
    sendSuccess(res, user, "Đã cập nhật vai trò");
  } catch (e) {
    sendError(res, e.message, 400);
  }
});

// Cập nhật HÀNG LOẠT người dùng — chỉ field role (admin). Body: { ids, patch }.
router.patch("/bulk", requireRoles("admin"), async (req, res, next) => {
  try {
    const parsed = parseBulkUpdate(req.body, ["role"]);
    if (parsed.error) return sendError(res, parsed.error, 400);
    const result = await runBulkUpdate(parsed.ids, parsed.patch, (id, p) => updateUserRole(id, p.role));
    sendSuccess(res, bulkUpdatePayload(result), "Đã xử lý cập nhật hàng loạt");
  } catch (e) { next(e); }
});

router.patch("/:id", requireRoles("admin"), async (req, res, next) => {
  try {
    const user = await updateUser(req.params.id, req.body || {});
    // Chỉ ghi TÊN field thay đổi — body có thể chứa email/mật khẩu.
    audit({ req, action: AUDIT.USER_UPDATE, target: user?.username || req.params.id, meta: { fields: Object.keys(req.body || {}) } }).catch(() => {});
    sendSuccess(res, user, "Đã cập nhật người dùng");
  } catch (e) {
    sendError(res, e.message, 400);
  }
});

// Xóa HÀNG LOẠT tài khoản rác theo danh sách id — CHỈ admin (xóa đơn lẻ ở
// dưới vẫn cho teacher như cũ). PHẢI khai báo TRƯỚC "/:id" để "bulk" không
// bị nuốt thành một id. Body: { ids: string[] } (tối đa BULK_DELETE_MAX_IDS).
// Từng id độc lập: tự xóa mình / tài khoản admin / id không tồn tại chỉ vào
// danh sách `failed`, không làm hỏng cả batch. Ghi audit MỘT bản ghi/batch.
router.delete("/bulk", requireRoles("admin"), async (req, res, next) => {
  try {
    const { ids } = req.body || {};
    if (!Array.isArray(ids) || ids.length === 0 || ids.some((x) => typeof x !== "string" || !x.trim())) {
      return sendError(res, "ids phải là mảng chuỗi id không rỗng", 400);
    }
    if (ids.length > BULK_DELETE_MAX_IDS) {
      return sendError(res, `Tối đa ${BULK_DELETE_MAX_IDS} id mỗi lần xóa`, 400);
    }
    const { deleted, failed } = await removeUsersBulk(ids.map((x) => x.trim()), { selfId: req.user.sub });
    audit({
      req, action: AUDIT.USER_BULK_DELETE, target: "users/bulk",
      message: `Xóa hàng loạt: ${deleted.length} thành công, ${failed.length} thất bại`,
      meta: { deletedIds: deleted, deletedCount: deleted.length, failedCount: failed.length },
    }).catch(() => {});
    sendSuccess(res, { deleted, failed, deletedCount: deleted.length, failedCount: failed.length }, "Đã xử lý xóa hàng loạt");
  } catch (e) {
    sendError(res, e.message, 400);
  }
});

router.delete("/:id", requireRoles("teacher", "admin"), async (req, res, next) => {
  try {
    await removeUser(req.params.id);
    audit({ req, action: AUDIT.USER_DELETE, target: req.params.id, message: "Xóa tài khoản" }).catch(() => {});
    sendNoContent(res);
  } catch (e) {
    audit({ req, action: AUDIT.USER_DELETE, target: req.params.id, result: "fail", message: e.message }).catch(() => {});
    sendError(res, e.message, 400);
  }
});

router.patch("/:id/reset-password", requireRoles("teacher", "admin"), async (req, res, next) => {
  try {
    const { newPassword } = req.body || {};
    if (!newPassword) return sendError(res, "newPassword là bắt buộc", 400);
    await resetPassword(req.params.id, newPassword);
    // Mật khẩu mới KHÔNG bao giờ được ghi vào nhật ký.
    audit({ req, action: AUDIT.USER_RESET_PASSWORD, target: req.params.id, message: "Đặt lại mật khẩu cho người dùng" }).catch(() => {});
    sendSuccess(res, { ok: true }, "Đã đổi mật khẩu thành công");
  } catch (e) {
    audit({ req, action: AUDIT.USER_RESET_PASSWORD, target: req.params.id, result: "fail", message: e.message }).catch(() => {});
    sendError(res, e.message, 400);
  }
});

export default router;
