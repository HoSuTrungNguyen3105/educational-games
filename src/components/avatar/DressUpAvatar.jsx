/**
 * DressUpAvatar.jsx — hiển thị avatar / thú cưng của hệ "tạo avatar mới".
 *
 * Khác với `components/avatar/AvatarPreview.jsx` (hệ cũ: code item + inventory),
 * component này vẽ bằng đúng SVG mà 2 game "Tiệm thời trang cho Bé" và
 * "Tiệm thay đồ thú cưng" dùng — cùng một nguồn: `src/games/lib/dressUpAvatarData.js`.
 *
 *   <DressUpAvatar kind="avatar" state={outfit.avatar.value} size={120} />
 *   <DressUpAvatar kind="pet"    state={outfit.pet.value}    size={120} />
 */

import { useMemo, useState } from "react";
import { renderDressUpSvg, outfitAspect, ensureDressUpCss } from "../../lib/dressUpAvatar.js";
import PixelSprite from "./PixelSprite.jsx";
import { PIXEL_FACE_X, PIXEL_FACE_Y } from "../../lib/pixelCharacters.js";

export default function DressUpAvatar({
  kind = "avatar",
  state,
  size = 120,
  className = "",
  label,
  style,
  animation = "idle",
}) {
  const svg = useMemo(() => renderDressUpSvg(kind, state), [kind, state]);
  const aspect = outfitAspect(kind);
  /* Sprite Bản 3 lỗi THẬT (không nạp được metadata/sheet) mới rơi về
   * SVG; còn đang nạp thì để trống đúng khung — không được hiện SVG
   * trong lúc chờ, vì đó là vụ "vào trang thấy SVG trước, lát sau mới
   * nhảy sang ảnh Bản 3" Nguyên bắt lỗi 2026-12-09. */
  const spriteId = state?.pixelCharacter || null;
  const [failedSprite, setFailedSprite] = useState(null);
  const spriteFailed = !!spriteId && failedSprite === spriteId;

  if (!svg) return null;
  ensureDressUpCss();

  const svgNode = (
    <div
      className={`eg-du shrink-0 ${className}`}
      style={{ width: size, height: Math.round(size * aspect), lineHeight: 0, ...style }}
      role="img"
      aria-label={label}
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );

  /* Nhân vật 2D Bản 3 (agent-sprite-forge): hồ sơ có `pixelCharacter`
   * (đã chuẩn hoá qua sanitizeFor — API trả mã số `c`/`m`, tới đây là
   * id chữ) thì hiện sprite 2D thay cho SVG ở MỌI nơi dùng component
   * này (trang chủ, hồ sơ, trang thú cưng…). Đang nạp sprite thì khung
   * để trống (fallback null); chỉ khi sprite lỗi thật (onFail) mới
   * hiện SVG — xem ghi chú ở failedSprite phía trên. BẢN CŨ đọc field
   * `spriteCharacter` không tồn tại nên sprite không bao giờ hiện
   * ngoài modal — đó là gốc vụ "lưu pet xong ra ngoài không thấy đúng
   * con đã chọn". */
  if (spriteId && !spriteFailed) {
    return (
      <div
        className={`shrink-0 ${className}`}
        style={{
          width: size,
          height: Math.round(size * aspect),
          lineHeight: 0,
          display: "flex",
          alignItems: "flex-end",
          justifyContent: "center",
          ...style,
        }}
        role="img"
        aria-label={label}
      >
        <PixelSprite
          character={spriteId}
          clip={animation}
          height={Math.min(Math.round(size * aspect), Math.round(size * 1.18))}
          onFail={() => setFailedSprite(spriteId)}
        />
      </div>
    );
  }

  return svgNode;
}

/** Avatar nhỏ dạng tròn — mặt đúng giữa khuôn tròn.
 * Nhân vật Bản 3: phóng khung sprite 900×900 lên 2,2× vòng tròn rồi
 * dịch bằng JS theo tâm mặt riêng từng nhân vật (PIXEL_FACE_X/Y) —
 * cùng công thức với vòng tròn lớn ở KidSidebar, dùng chung mọi nơi
 * (header hồ sơ, danh sách bài nộp…). Trước đây co cả thân vào tròn
 * nên mặt dính mép trên. SVG thường giữ cách co vừa khung cũ. */
export function DressUpAvatarSmall({ kind = "avatar", state, size = 40, className = "", label, style }) {
  const aspect = outfitAspect(kind);
  const spriteId = state?.pixelCharacter || null;
  if (spriteId) {
    /* Anos crop 1,85× thay vì 2,2×: tay/tóc không chạm mép vòng tròn,
     * nền trong suốt để không còn quầng/viền cắt quanh nhân vật. */
    const isAnos = spriteId === "anos_base_v3" || spriteId === "anos_demon_v3";
    const spriteW = Math.round(size * (isAnos ? 1.85 : 2.2));
    const faceX = PIXEL_FACE_X[spriteId] ?? 0.5;
    const faceY = PIXEL_FACE_Y[spriteId] ?? 0.42;
    return (
      <div
        className={`relative overflow-hidden rounded-full shrink-0 ${className}`}
        style={{ width: size, height: size, background: isAnos ? "transparent" : "var(--bg)", ...style }}
        role="img"
        aria-label={label}
      >
        <PixelSprite
          character={spriteId}
          clip="idle"
          fluid
          playing={false}
          style={{
            position: "absolute",
            width: spriteW,
            maxWidth: "none",
            left: Math.round(size / 2 - faceX * spriteW),
            top: Math.round(size / 2 - faceY * spriteW),
          }}
          label={label}
        />
      </div>
    );
  }
  const boxH = Math.round(size * 0.94);
  const boxW = Math.round(boxH / aspect);
  return (
    <div
      className={`overflow-hidden rounded-full shrink-0 flex items-center justify-center ${className}`}
      style={{ width: size, height: size, background: "var(--bg)", ...style }}
    >
      <DressUpAvatar kind={kind} state={state} size={Math.min(boxW, boxH)} label={label} />
    </div>
  );
}
