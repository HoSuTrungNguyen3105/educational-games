import { Router } from "express";
import { authenticate } from "../middleware/auth.js";
import { getCollection } from "../db.js";
import { sendSuccess, buildPagination } from "../utils/response.js";
import { listParentsOf, listChildren } from "../services/parentService.js";
import { getRelationsMap } from "../services/friendService.js";

// ── Thư mục người dùng tối thiểu: GET /api/users/directory?q= ─────────────
// Cho các màn hình PHÍA NGƯỜI DÙNG (Tìm bạn, mời bạn chơi cùng…) tìm người
// theo tên mà không cần quyền users.view như /api/users/search — endpoint
// search cũ trả gần như toàn bộ bản ghi user (kể cả email) nên chỉ giáo
// viên/admin mới được dùng, học sinh gọi là 403.
// Endpoint này: mọi tài khoản đăng nhập, query tối thiểu 2 ký tự, tối đa 10
// kết quả, loại trừ chính mình, CHỈ trả id/username/name/avatarLoadout và
// KHÔNG khớp theo email. Router chỉ khai đúng route tĩnh "/directory" và
// được mount TRƯỚC các adminRouter ở /api/users (xem app.js) để học sinh
// tới được; các path khác không khớp sẽ rơi qua như cũ.
const router = Router();

// Chuẩn hoá bỏ dấu để khớp "phu huynh"/"Phụ huynh"/"parent" và tên có dấu
// khi gõ không dấu.
const norm = (s) =>
  String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").trim();

router.get("/directory", authenticate, async (req, res, next) => {
  try {
    const q = String(req.query.q || "").trim();
    if (!q || q.length < 2) {
      return sendSuccess(res, []);
    }
    const currentUserId = req.user.sub;
    const regex = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    const conditions = [
      { id: { $ne: currentUserId } },
      { $or: [{ name: regex }, { username: regex }] },
    ];
    // Học sinh chỉ tìm thấy học sinh/giáo viên + phụ huynh ĐÃ LIÊN KẾT với
    // chính mình (parentLinks, tra mọi dạng ID qua listParentsOf) để mời
    // bố/mẹ chơi coop từ phòng chờ — không mở phụ huynh lạ (an toàn trẻ
    // em). Phụ huynh/giáo viên/admin tìm được mọi vai trò.
    let linkedParents = [];
    if (req.user.role === "student") {
      linkedParents = await listParentsOf(currentUserId).catch(() => []);
      const linkedParentIds = linkedParents.map((p) => p.id).filter(Boolean);
      conditions.push({
        $or: [
          { role: { $in: ["student", "teacher"] } },
          ...(linkedParentIds.length
            ? [{ id: { $in: linkedParentIds }, role: "parent" }]
            : []),
        ],
      });
    }
    const foundRaw = await getCollection("users")
      .find({ $and: conditions })
      .project({ _id: 0, id: 1, username: 1, name: 1, role: 1, avatarLoadout: 1 })
      .limit(10)
      .toArray();
    // Phụ huynh ĐÃ LIÊN KẾT phải luôn tìm thấy (test live 15/12/2026: học
    // sinh tìm parenttest2026/Phụ huynh không ra Parent Test). Bản ghi
    // phụ huynh cũ có thể thiếu field `id` (chỉ có _id) khiến điều kiện
    // {id:{$in:linkedParentIds}} ở trên không khớp, và gõ nhãn vai trò
    // "Phụ huynh" cũng không khớp name/username. Gộp trực tiếp từ
    // listParentsOf (đã tra mọi dạng ID) khi khớp tên/username bỏ dấu
    // hoặc nhãn vai trò, ghim lên đầu để không bị trần 10 kết quả đẩy ra.
    const nq = norm(q);
    const matchedLinked = linkedParents
      .filter((p) =>
        norm(p.name).includes(nq) ||
        norm(p.username).includes(nq) ||
        "phu huynh".includes(nq) ||
        "parent".includes(nq))
      .map((p) => ({
        id: p.id || p.username,
        username: p.username,
        name: p.name,
        role: "parent",
      }))
      .filter((p) => p.id && p.id !== currentUserId);
    const seenKeys = new Set(matchedLinked.map((p) => p.username || p.id));
    const found = [
      ...matchedLinked,
      ...foundRaw.filter((u) => !seenKeys.has(u.username || u.id)),
    ].slice(0, 10);
    // Gắn trạng thái kết bạn + quyền mời chơi trực tiếp: chỉ bạn bè
    // (ACCEPTED) hoặc phụ huynh↔con đã liên kết mới mời chơi được ngay;
    // còn lại giao diện hiện nút Kết bạn/Đã gửi/Chấp nhận song song nút
    // Mời chơi luôn bấm được (Nguyên đổi luật 14/12/2026).
    const [relations, linkedIds] = await Promise.all([
      getRelationsMap(currentUserId, found.map((u) => u.id)).catch(() => new Map()),
      (async () => {
        try {
          if (req.user.role === "student") return new Set((await listParentsOf(currentUserId)).map((x) => x.id));
          if (req.user.role === "parent") return new Set((await listChildren(currentUserId)).map((x) => x.id));
        } catch { /* tra lỗi → không có ngoại lệ liên kết */ }
        return new Set();
      })(),
    ]);
    const users = found.map((u) => {
      const friendStatus = relations.get(u.id) || "none";
      const linkedFamily = linkedIds.has(u.id) || matchedLinked.some((p) => (p.username || p.id) === (u.username || u.id));
      return { ...u, friendStatus, linkedFamily, canInvite: true };
    });
    const pagination = buildPagination({ total: users.length, keyword: q });
    sendSuccess(res, users, "success", pagination);
  } catch (e) {
    next(e);
  }
});

export default router;
