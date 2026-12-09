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

import { useMemo } from "react";
import { renderDressUpSvg, outfitAspect, ensureDressUpCss } from "../../lib/dressUpAvatar.js";
import PixelSprite from "./PixelSprite.jsx";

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
   * này (trang chủ, hồ sơ, trang thú cưng…); nạp sprite lỗi thì tự
   * rơi về SVG. BẢN CŨ đọc field `spriteCharacter` không tồn tại nên
   * sprite không bao giờ hiện ngoài modal — đó là gốc vụ "lưu pet
   * xong ra ngoài không thấy đúng con đã chọn". */
  if (state?.pixelCharacter) {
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
          character={state.pixelCharacter}
          clip={animation}
          height={Math.round(size * aspect)}
          fallback={svgNode}
        />
      </div>
    );
  }

  return svgNode;
}

/** Avatar nhỏ dạng tròn, vừa khung — dùng ở header profile. */
export function DressUpAvatarSmall({ kind = "avatar", state, size = 40, className = "", label, style }) {
  const aspect = outfitAspect(kind);
  // Nhân vật cao hơn rộng → co theo chiều cao cho vừa tròn.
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