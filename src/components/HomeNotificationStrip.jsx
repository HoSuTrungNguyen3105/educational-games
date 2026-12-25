import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Megaphone } from "lucide-react";

/* Banner thông báo ngang trên cùng trang chủ, kiểu thanh thông báo
 * GitHub (Nguyên yêu cầu 2026-12-14): nền tối full-width trên header,
 * chữ thông báo ở giữa. Vào home là hiện luôn kể cả admin; thông báo
 * ĐÃ đọc vẫn hiện, bấm vào không mất (không lọc unread, không nút
 * "Đã đọc", không nút X). Vị trí nút "Đã đọc" cũ nay hiện link URL
 * rút gọn để bấm qua đích — chỉ khi thông báo có URL mới hiện.
 * Nhiều thông báo lướt x/y gọn trong thanh. */
export function notifUrl(n) {
  const raw = n?.link || n?.data?.link || "";
  const str = String(raw).trim();
  return str || null;
}

/* Chuẩn hoá đích link thông báo: server cũ lưu
 * "educational-games/#/find-friends", mới lưu "#/find-friends" hoặc
 * "/find-friends" — mọi dạng đều về path router "/find-friends".
 * Trước đây khung phụ huynh navigate nguyên chuỗi cũ thành
 * "#/educational-games/#/find-friends" → 404 (test đêm 16/12). */
export function normalizeNotifDest(url) {
  const str = String(url || "").trim();
  if (!str) return null;
  if (/^https?:\/\//.test(str)) return str;
  const i = str.indexOf("#");
  if (i >= 0) return str.slice(i + 1) || null;
  return str.startsWith("/") ? str : `/${str}`;
}

export function shortUrl(url) {
  const str = String(url || "");
  return str.length > 42 ? `${str.slice(0, 42)}…` : str;
}

/* Nhãn link đẹp thay URL thô (test live 15/12/2026: banner kết bạn hiện
 * chữ thô "educational-games/#/find-friends"). Link nội bộ hiện tên màn
 * hình, link ngoài hiện tên miền; URL đầy đủ giữ ở title để rê chuột xem. */
const INTERNAL_LINK_LABELS = [
  ["find-friends", "Tìm bạn bè"],
  ["assignments", "Bài tập"],
  ["lessons", "Bài học"],
  ["daily-tasks", "Nhiệm vụ ngày"],
  ["categories", "Danh mục trò chơi"],
  ["parent", "Trang phụ huynh"],
  ["dashboard", "Trang quản trị"],
];

export function prettyLinkLabel(url) {
  const str = String(url || "").trim();
  if (!str) return "";
  const hashPart = str.includes("#/") ? str.slice(str.indexOf("#/") + 2) : "";
  const pathPart = hashPart || (str.startsWith("/") ? str.slice(1) : "");
  if (pathPart) {
    const hit = INTERNAL_LINK_LABELS.find(([key]) => pathPart.startsWith(key));
    return `${hit ? hit[1] : "Xem ngay"} →`;
  }
  try {
    return `${new URL(str).hostname.replace(/^www\./, "")} →`;
  } catch {
    return "Xem ngay →";
  }
}

const BROADCAST_AUDIENCES = new Set([
  "class-students", "class-parents", "all-students", "all-parents",
  "all-teachers", "everyone", "user",
]);

/* Banner chỉ hiện thông báo Trung tâm (#/dashboard/notifications) gửi:
 * toàn web / lớp / cá nhân. Kết bạn, mời chơi, tin nhắn, bài tập... không
 * lên banner kể cả khi caller lỡ truyền danh sách chung (Nguyên 2026-12-16).
 * Server listBanner gắn source="admin-broadcast" cho cả tin cũ khớp lịch
 * sử broadcasts; ở đây nhận diện thêm type/audience/selfPreview cũ. */
export function isAdminBroadcastNotification(n) {
  if (!n) return false;
  if (n.source === "admin-broadcast" || n.data?.source === "admin-broadcast") return true;
  if (n.type === "BROADCAST") return true;
  if (BROADCAST_AUDIENCES.has(n.data?.audience)) return true;
  if (n.data?.selfPreview) return true;
  return false;
}

/* Ticker thông báo nằm TRONG header — chỉ Góc phụ huynh dùng (trang chủ vẫn
 * dùng banner HomeNotificationStrip). Thông báo đứng yên 1 dòng (rê chuột xem
 * đầy đủ), tự mờ/trượt lên rồi chuyển tin kế tiếp sau mỗi 5,5 giây; hết danh
 * sách quay lại tin đầu (một tin thì đứng yên). Rê chuột vào thì dừng xoay. */
const TICKER_INTERVAL = 5500;

export function HomeNotificationTicker({ notifications, onOpen, onMarkAll }) {
  const list = (notifications || []).filter(isAdminBroadcastNotification);
  const count = list.length;
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (count < 2 || paused) return undefined;
    const id = setInterval(() => setIndex((i) => (i + 1) % count), TICKER_INTERVAL);
    return () => clearInterval(id);
  }, [count, paused]);

  if (!count) return null;
  const safeIndex = index % count;
  const n = list[safeIndex];
  const text = [n.data?.selfPreview ? "(Bản xem trước)" : "", n.title || "Thông báo", n.message || n.body || ""].filter(Boolean).join(" — ");
  const url = notifUrl(n);
  return (
    <div
      role="status"
      aria-label={`Thông báo ${safeIndex + 1} trên ${count}`}
      className="edu-parent-ticker"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      {count > 1 && (
        <span className="edu-parent-ticker__count" aria-hidden="true">{safeIndex + 1}/{count}</span>
      )}
      <div className="edu-parent-ticker__viewport">
        <div
          key={`${safeIndex}-${n.id || text}`}
          className="edu-parent-ticker__slide"
          title={text}
        >
          <span className="edu-parent-ticker__text">{text}</span>
          {url && (
            <button type="button" onClick={() => onOpen?.(n)} title={url} className="edu-parent-ticker__link">
              {prettyLinkLabel(url)}
            </button>
          )}
        </div>
      </div>
      {onMarkAll && list.some((x) => !x.read) && (
        <button type="button" onClick={onMarkAll} className="edu-parent-ticker__mark">
          Đã đọc tất cả
        </button>
      )}
    </div>
  );
}

/* Thanh thông báo trên cùng trang chủ (trên header): 1 dòng cố định —
   nhãn "THÔNG BÁO" bên trái, bộ đếm ‹ x/y ›, nội dung rút gọn … khi dài
   (rê chuột xem đầy đủ bằng title), "Đã đọc tất cả" bên phải. Tự chuyển
   tin mỗi 5,5 giây (mờ + trượt lên), rê chuột vào thì dừng; chữ không bao
   giờ xuống dòng làm thanh cao lên hay bị bóp. */
const STRIP_INTERVAL = 5500;

export default function HomeNotificationStrip({ notifications, onOpen, onMarkAll }) {
  const list = (notifications || []).filter(isAdminBroadcastNotification);
  const count = list.length;
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (count < 2 || paused) return undefined;
    const id = setInterval(() => setIndex((i) => (i + 1) % count), STRIP_INTERVAL);
    return () => clearInterval(id);
  }, [count, paused]);

  if (!count) return null;
  const safeIndex = index % count;
  const n = list[safeIndex];
  const move = (delta) => setIndex((i) => (i + delta + count) % count);
  const text = [n.data?.selfPreview ? "(Bản xem trước)" : "", n.title || "Thông báo", n.message || n.body || ""].filter(Boolean).join(" — ");
  const url = notifUrl(n);
  return (
    <div
      role="status"
      aria-label={`Thông báo ${safeIndex + 1} trên ${count}`}
      className="gq-notifbar"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <span className="gq-notifbar__tag" aria-hidden="true">
        <Megaphone />
        <span>Thông báo</span>
      </span>
      <div className="gq-notifbar__main">
        {count > 1 && (
          <span className="gq-notifbar__nav">
            <button type="button" aria-label="Thông báo trước" onClick={() => move(-1)}>
              <ChevronLeft />
            </button>
            <span className="gq-notifbar__count">{safeIndex + 1}/{count}</span>
            <button type="button" aria-label="Thông báo tiếp" onClick={() => move(1)}>
              <ChevronRight />
            </button>
          </span>
        )}
        <div key={`${safeIndex}-${n.id || text}`} className="gq-notifbar__slide" title={text}>
          <span className="gq-notifbar__text">{text}</span>
          {url && (
            <button type="button" onClick={() => onOpen(n)} title={url} className="gq-notifbar__link">
              {prettyLinkLabel(url)}
            </button>
          )}
        </div>
      </div>
      {onMarkAll && list.some((x) => !x.read) && (
        <button type="button" onClick={onMarkAll} className="gq-notifbar__all">
          Đã đọc tất cả
        </button>
      )}
    </div>
  );
}
