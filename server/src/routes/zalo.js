// Cài Zalo OA (admin only) + OAuth callback. Secret/token không bao giờ trả ra client.
import { Router } from "express";
import { authenticate, requireRoles } from "../middleware/auth.js";
import { sendSuccess, sendError } from "../utils/response.js";
import * as auditService from "../services/auditService.js";
import { getZaloStatus, createOAuthState, verifyOAuthState, exchangeCode,
  sendCsMessage, sendZnsMessage, saveTemplateId, getAccessToken } from "../services/zaloOaService.js";
import { oauthAuthorizeUrl } from "../services/zaloOaLogic.js";

const router = Router();
const fail = (res, e) => sendError(res, e.message || "Thao tác thất bại", e.status || 400);
const admin = [authenticate, requireRoles("admin")];

router.get("/admin/status", ...admin, async (req, res) => {
  try { return sendSuccess(res, await getZaloStatus(req)); } catch (e) { return fail(res, e); }
});
router.get("/admin/oauth-url", ...admin, async (req, res) => {
  try {
    const status = await getZaloStatus(req);
    if (!status.env.ZALO_APP_ID || !status.env.ZALO_APP_SECRET)
      return sendError(res, "Chưa gắn ZALO_APP_ID/ZALO_APP_SECRET trên Render", 400);
    const state = await createOAuthState();
    await auditService.record({ req, action: "zalo.oauth_start", target: "zalo-oa" });
    return sendSuccess(res, { url: oauthAuthorizeUrl(process.env.ZALO_APP_ID, status.callbackUrl, state), callbackUrl: status.callbackUrl });
  } catch (e) { return fail(res, e); }
});
// Zalo chuyển hướng về đây kèm ?code=&state= sau khi admin OA đồng ý cấp quyền.
router.get("/oauth/callback", async (req, res) => {
  const page = (ok, msg) => res.status(ok ? 200 : 400).send(
    `<!doctype html><meta charset="utf-8"><title>Zalo OA</title><body style="font-family:sans-serif;padding:40px;text-align:center"><h2>${ok ? "✅" : "⚠️"} ${msg}</h2><p><a href="/educational-games/#/dashboard/zalo-oa">Quay lại trang Cài Zalo OA</a></p></body>`);
  try {
    if (!(await verifyOAuthState(String(req.query.state || "")))) return page(false, "Phiên cấp quyền hết hạn hoặc không khớp — vào trang Cài Zalo OA bấm cấp quyền lại.");
    if (!req.query.code) return page(false, "Zalo không trả mã cấp quyền.");
    await exchangeCode(String(req.query.code));
    await auditService.record({ action: "zalo.oauth_connected", target: "zalo-oa" });
    return page(true, "Đã kết nối Zalo OA, token đã lưu mã hoá và sẽ tự refresh.");
  } catch (e) { return page(false, `Kết nối Zalo OA thất bại: ${e.message}`); }
});
router.post("/admin/refresh", ...admin, async (req, res) => {
  try { await getAccessToken();
    await auditService.record({ req, action: "zalo.token_refresh", target: "zalo-oa" });
    return sendSuccess(res, await getZaloStatus(req)); } catch (e) { return fail(res, e); }
});
router.put("/admin/template", ...admin, async (req, res) => {
  try { await saveTemplateId(req.body?.templateId);
    await auditService.record({ req, action: "zalo.template_update", target: "zalo-oa" });
    return sendSuccess(res, await getZaloStatus(req)); } catch (e) { return fail(res, e); }
});
router.post("/admin/test", ...admin, async (req, res) => {
  try {
    const text = String(req.body?.text || "EduPlay: tin nhắn thử từ Zalo OA của trường.").slice(0, 500);
    let result;
    if (req.body?.zaloUserId) result = await sendCsMessage(req.body.zaloUserId, text);
    else if (req.body?.phone) result = await sendZnsMessage(req.body.phone,
      { customer_name: "Phụ huynh", content: text, name: "Phụ huynh" });
    else return sendError(res, "Nhập user_id Zalo (tin tư vấn) hoặc SĐT (ZNS template)", 400);
    await auditService.record({ req, action: "zalo.test_send", target: "zalo-oa" });
    return sendSuccess(res, { sent: true, messageId: result?.data?.message_id || result?.data?.msg_id || null });
  } catch (e) {
    await auditService.record({ req, action: "zalo.test_send", target: "zalo-oa", result: "fail", message: e.message });
    return fail(res, e);
  }
});
export default router;
