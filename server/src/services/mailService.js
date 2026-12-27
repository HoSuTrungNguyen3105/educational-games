// mailService.js — gửi email qua SMTP Gmail bằng nodemailer.
//
// Cấu hình qua biến môi trường trên Render:
//   EMAIL_USER — địa chỉ Gmail dùng để gửi (chỉ đặt ở biến môi trường server)
//   EMAIL_PASS — MẬT KHẨU ỨNG DỤNG (App Password) của Gmail đó, KHÔNG phải
//                mật khẩu đăng nhập thường.
// Chưa cấu hình → isMailConfigured() trả false và route gửi thư trả 503
// TRUNG THỰC, không bao giờ giả vờ đã gửi.
//
// EMAIL_TRANSPORT=json chỉ dành cho dev/test: dùng jsonTransport của
// nodemailer (không gửi thật, trả về nội dung MIME để kiểm tra đính kèm).
import nodemailer from "nodemailer";

export function isMailConfigured() {
  if (process.env.EMAIL_TRANSPORT === "json") return true;
  return Boolean(process.env.EMAIL_USER && process.env.EMAIL_PASS);
}

let transporter = null;
function getTransporter() {
  if (transporter) return transporter;
  if (process.env.EMAIL_TRANSPORT === "json") {
    transporter = nodemailer.createTransport({ jsonTransport: true });
  } else {
    transporter = nodemailer.createTransport({
      host: "smtp.gmail.com",
      port: 465,
      secure: true,
      auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS },
    });
  }
  return transporter;
}

/**
 * Gửi một email text thuần kèm file đính kèm.
 * attachments: [{ filename, content: Buffer, contentType }]
 */
export async function sendMail({ to, subject, text, fromName, attachments }) {
  const address = process.env.EMAIL_USER || "no-reply@localhost";
  const from = fromName ? { name: fromName, address } : address;
  const info = await getTransporter().sendMail({ from, to, subject, text, attachments });
  return { messageId: info.messageId, raw: info.message || null };
}
