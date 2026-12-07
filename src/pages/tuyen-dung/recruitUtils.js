// recruitUtils.js — logic DÙNG CHUNG cho trang Tuyển dụng (tab đơn + tab
// hàng loạt): nhận diện tin tuyển dụng, dựng tiêu đề/nội dung thư, và gọi
// API gửi thư kèm CV. Trước đây các hàm này nằm rải trong TuyenDungPage.jsx
// và trong file HTML của tab hàng loạt (bản sao chép lệch nhau) — nay gom
// về một chỗ để hai tab không bao giờ lệch.
import { apiFetch } from "../../services/api.js";

export function clean(s) {
  return String(s || "").replace(/[\u{1F000}-\u{1FFFF}\u{2600}-\u{27BF}\uFE0F]/gu, "").trim();
}

export function titleCase(s) {
  return String(s || "").toLowerCase().replace(/(^|\s|\/|\[)(\S)/g, (m, a, b) => a + b.toUpperCase());
}

export function formatSize(bytes) {
  if (!bytes) return "";
  if (bytes < 1024) return bytes + " B";
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
  return (bytes / (1024 * 1024)).toFixed(1) + " MB";
}

/** Nhận diện email / tiêu đề / vị trí / công ty từ nội dung tin tuyển dụng. */
export function parsePost(t) {
  const r = { emails: [], subject: "", position: "", company: "", phone: "" };
  const em = String(t || "").match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+/g) || [];
  em.forEach((e) => {
    e = e.toLowerCase().replace(/[.]+$/, "");
    if (r.emails.indexOf(e) < 0) r.emails.push(e);
  });
  const lines = String(t || "").split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const l = clean(lines[i]);
    const m = l.match(/(?:ti[êe]u\s*đ[ềe]\s*(?:email|mail)|subject|title)\s*[:：\-]\s*(.+)$/i);
    if (m) { r.subject = m[1].trim(); break; }
  }
  const first = lines.map(clean).filter(Boolean)[0] || "";
  const m2 = first.match(/^(.+?)\s+(?:TUYỂN DỤNG|TUYEN DUNG|tuyển dụng|tuyển|hiring|recruit(?:s|ing)?)\s+(.+)$/i);
  if (m2) {
    r.company = m2[1].replace(/^[^\p{L}\p{N}]+/u, "").trim();
    r.position = m2[2].trim();
  }
  if (!r.position && r.subject) {
    const b = r.subject.match(/\[([^\]]+)\]/);
    if (b) r.position = b[1].trim();
  }
  if (!r.position) {
    const p = String(t || "").match(/(?:v[ịi]\s*tr[íi]|position)\s*[:：]\s*(.+)/i);
    if (p) r.position = clean(p[1]);
  }
  if (!r.company && r.emails[0]) {
    r.company = r.emails[0].split("@")[1].split(".")[0];
  }
  const ph = String(t || "").match(/(?:\+?84|0)[\s.]?\d{2,3}[\s.]?\d{3}[\s.]?\d{3,4}/);
  if (ph) r.phone = ph[0];
  return r;
}

/** Dựng tiêu đề thư từ thông tin đã nhận diện + tên ứng viên. */
export function buildSubject(info, name) {
  const n = String(name || "").trim() || "HỌ VÀ TÊN";
  let s = info.subject;
  if (!s) return info.position ? "[Ứng tuyển] " + info.position + " - " + n : "";
  s = s
    .replace(/HỌ\s*(VÀ|&|VA)?\s*TÊN(\s*(CỦA\s*)?(BẠN|ỨNG VIÊN))?/i, n)
    .replace(/\[?\s*(TÊN|NAME)\s*(CỦA BẠN|ỨNG VIÊN)?\s*\]?/i, (m) => (m.length > 3 ? n : m));
  return s;
}

/** Dựng nội dung thư từ thông tin đã nhận diện + hồ sơ ứng viên. */
export function buildBody(info, { name, phone, intro }) {
  const n = String(name || "").trim() || "[Họ và tên]";
  const ph = String(phone || "").trim() || "[Số điện thoại]";
  const pos = info.position ? titleCase(info.position) : "[Vị trí ứng tuyển]";
  const co = info.company || "quý công ty";
  const introTxt = String(intro || "").trim() || "Em rất quan tâm đến vị trí này và mong muốn có cơ hội học hỏi, đóng góp cùng đội ngũ.";
  return (
    "Kính gửi Anh/Chị bộ phận Nhân sự " + co + ",\n\n" +
    "Em tên là " + n + ", em đã xem thông tin tuyển dụng và xin gửi CV ứng tuyển vị trí " + pos + " tại " + co + ".\n\n" +
    introTxt + "\n\n" +
    "Em xin gửi kèm CV trong email này. Rất mong nhận được phản hồi và có cơ hội trao đổi trực tiếp với Anh/Chị.\n\n" +
    "Em xin chân thành cảm ơn!\n\n" +
    "Trân trọng,\n" + n + "\nSĐT/Zalo: " + ph
  );
}

/** Hỏi server: email gửi đã cấu hình chưa + địa chỉ Gmail gửi (để xem trước). */
export async function fetchMailConfig() {
  const res = await apiFetch("/recruitment/config", { _retries: 0 });
  return res?.data || res || {};
}

/**
 * Gửi MỘT email ứng tuyển kèm file CV qua server. _retries: 0 để tránh gửi
 * trùng hai thư khi mạng chập chờn.
 */
export async function sendApplication({ to, subject, body, name, cvBlob, cvName }) {
  const fd = new FormData();
  fd.append("to", to);
  fd.append("subject", subject);
  fd.append("body", body);
  fd.append("name", name || "");
  fd.append("cv", cvBlob, cvName || "CV.pdf");
  return apiFetch("/recruitment/send-application", { method: "POST", body: fd, _retries: 0 });
}
