import { useSiteConfig } from "../hooks/useSiteConfig.js";

/**
 * SiteBanner — banner trang chủ học sinh do admin tự đổi ở trang Cài đặt
 * (Cấu hình chung → Banner trang chủ): ảnh + tiêu đề + mô tả + link.
 * Nguyên yêu cầu 18/12/2026. Tắt banner hoặc chưa có ảnh/tiêu đề thì
 * không render gì, trang chủ giữ nguyên như cũ.
 *
 * Link nội bộ "#/..." đi trong app; link http(s) mở tab mới. Server đã
 * lọc bannerLinkUrl (chỉ 2 dạng trên) ở systemConfigService.coerce.
 */
export default function SiteBanner({ className = "", variant = "student" }) {
  const { site } = useSiteConfig();
  // variant "parent" đọc bộ khóa parentBanner* riêng cho trang phụ huynh.
  const p = variant === "parent" ? "parentBanner" : "banner";
  const bannerEnabled = site?.[`${p}Enabled`];
  const bannerImageUrl = site?.[`${p}ImageUrl`];
  const bannerTitle = site?.[`${p}Title`];
  const bannerSubtitle = site?.[`${p}Subtitle`];
  const bannerLinkUrl = site?.[`${p}LinkUrl`];
  if (!bannerEnabled || (!bannerImageUrl && !bannerTitle)) return null;

  const external = /^https?:\/\//i.test(bannerLinkUrl || "");
  const content = (
    <>
      {bannerImageUrl ? (
        <img
          src={bannerImageUrl}
          alt={bannerTitle || "Banner trang chủ"}
          className="absolute inset-0 h-full w-full object-cover"
          loading="lazy"
        />
      ) : (
        <span className="absolute inset-0 bg-gradient-to-r from-teal-500 via-sky-500 to-indigo-500" aria-hidden="true" />
      )}
      {(bannerTitle || bannerSubtitle) && (
        <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/55 via-black/25 to-transparent px-5 pb-4 pt-10 text-left">
          {bannerTitle && (
            <span className="block font-display text-xl leading-tight text-white drop-shadow sm:text-2xl">
              {bannerTitle}
            </span>
          )}
          {bannerSubtitle && (
            <span className="mt-1 block text-sm leading-snug text-white/90 drop-shadow">
              {bannerSubtitle}
            </span>
          )}
        </span>
      )}
    </>
  );

  const boxClass = `relative block w-full overflow-hidden rounded-3xl shadow-md aspect-[16/7] sm:aspect-[21/6] ${className}`;
  if (!bannerLinkUrl) {
    return <div className={boxClass} role="img" aria-label={bannerTitle || "Banner trang chủ"}>{content}</div>;
  }
  return (
    <a
      href={bannerLinkUrl}
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      className={`${boxClass} transition hover:brightness-105 active:scale-[0.995]`}
      aria-label={bannerTitle || "Banner trang chủ"}
    >
      {content}
    </a>
  );
}
