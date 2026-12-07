// routes/recruitment.js — gửi email ứng tuyển KÈM FILE CV thật.
//
// Vì sao cần route này: trang /#/tuyen-dung trước đây chỉ mở link soạn thư
// Gmail/mailto — trình duyệt KHÔNG thể tự đính kèm file qua link đó, nên
// email tới nhà tuyển dụng luôn thiếu CV. Đường duy nhất đính kèm được là
// server gửi thư qua SMTP (mailService) với file user tải lên kèm theo.
//
// Bắt buộc đăng nhập (authenticate) — endpoint gửi thư công khai sẽ thành
// trạm tiếp tay spam và đốt tài khoản Gmail gửi. Thêm rate limit trong bộ
// nhớ: tối đa 10 thư/giờ cho mỗi tài khoản.
import { Router } from "express";
import multer from "multer";
import { authenticate } from "../middleware/auth.js";
import { sendSuccess, sendError } from "../utils/response.js";
import { isMailConfigured, sendMail } from "../services/mailService.js";

const router = Router();
router.use(authenticate);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024, files: 1 },
});

function uploadCv(req, res, next) {
  upload.single("cv")(req, res, (err) => {
    if (!err) return next();
    if (err.code === "LIMIT_FILE_SIZE") {
      return sendError(res, "CV quá lớn (tối đa 10MB)", 400);
    }
    return sendError(res, "Không đọc được file CV đính kèm", 400);
  });
}

const sentLog = new Map(); // userId -> [timestamps]
function rateLimited(userId) {
  const now = Date.now();
  const hits = (sentLog.get(userId) || []).filter((t) => now - t < 3600_000);
  hits.push(now);
  sentLog.set(userId, hits);
  return hits.length > 10;
}

const EMAIL_RE = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+$/;

// Trang tuyển dụng hỏi endpoint này để hiện hộp xem trước: thư sẽ gửi TỪ
// Gmail nào + server đã cấu hình gửi hay chưa (chưa thì báo trung thực).
router.get("/config", (_req, res) => {
  const configured = isMailConfigured();
  sendSuccess(res, {
    configured,
    from: configured ? process.env.EMAIL_USER || null : null,
  });
});

router.post("/send-application", uploadCv, async (req, res) => {
  try {
    if (!isMailConfigured()) {
      return sendError(
        res,
        "Server chưa cấu hình email gửi (thiếu EMAIL_USER/EMAIL_PASS trên Render) — chưa gửi được thư.",
        503
      );
    }
    const { to, subject, body, name } = req.body || {};
    const toClean = String(to || "").trim();
    if (!EMAIL_RE.test(toClean)) return sendError(res, "Email người nhận không hợp lệ", 400);
    if (!String(subject || "").trim()) return sendError(res, "Thiếu tiêu đề email", 400);
    if (!String(body || "").trim()) return sendError(res, "Thiếu nội dung email", 400);
    if (!req.file) return sendError(res, "Chưa đính kèm file CV", 400);
    if (rateLimited(req.user.sub)) {
      return sendError(res, "Bạn đã gửi quá nhiều email trong một giờ qua. Đợi một lát rồi thử lại.", 429);
    }
    const filename = String(req.file.originalname || "CV.pdf").replace(/[\\/:*?"<>|]/g, "_");
    const info = await sendMail({
      to: toClean,
      subject: String(subject).trim().slice(0, 300),
      text: String(body).slice(0, 20000),
      fromName: String(name || "").trim() || undefined,
      attachments: [
        { filename, content: req.file.buffer, contentType: req.file.mimetype },
      ],
    });
    sendSuccess(res, { sent: true, to: toClean, attachment: filename, messageId: info.messageId }, "Đã gửi email kèm CV");
  } catch (e) {
    sendError(res, "Gửi email thất bại: " + (e?.message || "lỗi không rõ"), 502);
  }
});

export default router;
