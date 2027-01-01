// Liên kết soạn thư Gmail theo thiết bị.
// - Desktop / Android / trình duyệt thường: Gmail web như cũ.
// - iPhone/iPad (kể cả iPadOS giả desktop): thử mở app Gmail bằng scheme
//   googlegmail://; nếu máy chưa cài app (trang vẫn còn hiển thị sau
//   khoảng chờ) thì tự chuyển sang Gmail web làm dự phòng.

export function isIosDevice(nav = typeof navigator !== "undefined" ? navigator : {}) {
  const ua = String(nav.userAgent || "");
  if (/iPhone|iPad|iPod/i.test(ua)) return true;
  // iPadOS 13+ báo userAgent như Mac nhưng có cảm ứng đa điểm.
  return /Macintosh/i.test(ua) && Number(nav.maxTouchPoints || 0) > 1;
}

export function gmailWebHref({ to = "", subject = "", body = "" } = {}) {
  const t = encodeURIComponent(String(to).trim());
  const s = encodeURIComponent(subject);
  const b = encodeURIComponent(body);
  return "https://mail.google.com/mail/u/5/?view=cm&fs=1&to=" + t + "&su=" + s + "&body=" + b;
}

export function gmailAppHref({ to = "", subject = "", body = "" } = {}) {
  const t = encodeURIComponent(String(to).trim());
  const s = encodeURIComponent(subject);
  const b = encodeURIComponent(body);
  return "googlegmail:///co?to=" + t + "&subject=" + s + "&body=" + b;
}

// Mở Gmail: iOS ưu tiên app, desktop giữ nguyên Gmail web (tab mới).
// Trả về "app" | "web" để kiểm thử/nhật ký.
export function openGmailCompose(mail, { nav, win, doc, setTimer, clearTimer } = {}) {
  const webHref = gmailWebHref(mail);
  const w = win || (typeof window !== "undefined" ? window : null);
  const d = doc || (typeof document !== "undefined" ? document : null);
  if (!isIosDevice(nav) || !w) {
    if (w) w.open(webHref, "_blank", "noopener");
    return "web";
  }
  const schedule = setTimer || ((fn, ms) => setTimeout(fn, ms));
  const cancel = clearTimer || ((id) => clearTimeout(id));
  let leftPage = false;
  const onHide = () => { leftPage = true; };
  if (d && d.addEventListener) d.addEventListener("visibilitychange", onHide);
  if (w.addEventListener) w.addEventListener("pagehide", onHide);
  const timer = schedule(() => {
    if (d && d.removeEventListener) d.removeEventListener("visibilitychange", onHide);
    if (w.removeEventListener) w.removeEventListener("pagehide", onHide);
    // App mở được thì trang bị ẩn (leftPage) — không nhảy web nữa.
    // Vẫn còn ở trang này nghĩa là chưa cài app -> dự phòng Gmail web.
    if (!leftPage && !(d && d.hidden)) w.location.href = webHref;
  }, 1200);
  // Huỷ hẹn giờ dự phòng nếu người dùng quay lại sau khi đã mở app.
  if (w.addEventListener) w.addEventListener("pageshow", () => cancel(timer), { once: true });
  w.location.href = gmailAppHref(mail);
  return "app";
}
