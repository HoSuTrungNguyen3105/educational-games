import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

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

export default function HomeNotificationStrip({ notifications, onOpen, onMarkAll }) {
  const [index, setIndex] = useState(0);
  const list = (notifications || []).filter(isAdminBroadcastNotification);
  if (!list.length) return null;
  const safeIndex = Math.min(index, list.length - 1);
  const n = list[safeIndex];
  const move = (delta) => setIndex((safeIndex + delta + list.length) % list.length);
  const text = [n.data?.selfPreview ? "(Bản xem trước)" : "", n.title || "Thông báo", n.message || n.body || ""].filter(Boolean).join(" — ");
  const url = notifUrl(n);
  return (
    <div
      role="status"
      aria-label={`Thông báo ${safeIndex + 1} trên ${list.length}`}
      className="relative z-[2] flex w-full shrink-0 items-center justify-center gap-2 bg-slate-900 px-4 py-2.5 text-center text-white sm:px-12"
    >
      {list.length > 1 && (
        <span className="flex shrink-0 items-center gap-0.5 text-slate-300">
          <button type="button" aria-label="Thông báo trước" onClick={() => move(-1)} className="rounded-full p-0.5 hover:bg-white/10 hover:text-white">
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="text-[11px] font-bold tabular-nums">{safeIndex + 1}/{list.length}</span>
          <button type="button" aria-label="Thông báo tiếp" onClick={() => move(1)} className="rounded-full p-0.5 hover:bg-white/10 hover:text-white">
            <ChevronRight className="h-4 w-4" />
          </button>
        </span>
      )}
      <p className="min-w-0 text-[13px] font-semibold leading-snug sm:text-sm">
        <span className="break-words">{text}</span>
        {url && (
          <>
            {" "}
            <button
              type="button"
              onClick={() => onOpen(n)}
              title={url}
              className="break-all font-extrabold text-white underline decoration-2 underline-offset-2 hover:text-amber-200"
            >
              {prettyLinkLabel(url)}
            </button>
          </>
        )}
      </p>
      {onMarkAll && list.some((x) => !x.read) && (
        <button type="button" onClick={onMarkAll}
          className="shrink-0 rounded-full border border-white/30 px-2.5 py-1 text-[11px] font-bold text-white/90 hover:bg-white/10">
          Đã đọc tất cả
        </button>
      )}
    </div>
  );
}
