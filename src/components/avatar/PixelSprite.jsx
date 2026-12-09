/**
 * PixelSprite.jsx — trình diễn một nhân vật pixel của agent-sprite-forge.
 *
 * Đọc metadata qua `lib/pixelCharacters.js` rồi chạy clip (idle / walk /
 * jump…) bằng cách đổi `background-position` trên sprite sheet, tôn
 * trọng `duration_ms` của TỪNG frame như forge đã đóng gói. Ảnh phóng
 * bằng `image-rendering: pixelated` nên pixel luôn sắc nét.
 *
 * Chưa nạp được (hoặc nạp lỗi) thì render `fallback` — nơi gọi luôn để
 * sẵn hình cũ (SVG avatar / ảnh mascot tĩnh) nên giao diện không bao
 * giờ vỡ vì thiếu file sprite.
 *
 *   <PixelSprite character="star_mascot" clip="idle" height={120} />
 *   <PixelSprite character="star_mascot" clip={clip} fluid fallback={<img … />} />
 */

import { useEffect, useRef, useState } from "react";
import { loadPixelCharacter } from "../../lib/pixelCharacters.js";

export default function PixelSprite({
  character = "star_mascot",
  clip = "idle",
  height = 120,
  fluid = false,
  playing = true,
  fallback = null,
  className = "",
  style,
  onClick,
  onEnd,
  label,
}) {
  const [meta, setMeta] = useState(null);
  const [failed, setFailed] = useState(false);
  const [sheetReady, setSheetReady] = useState(false);
  const [frame, setFrame] = useState(0);
  const onEndRef = useRef(onEnd);
  onEndRef.current = onEnd;

  useEffect(() => {
    let alive = true;
    setMeta(null);
    setFailed(false);
    setSheetReady(false);
    setFrame(0);
    loadPixelCharacter(character).then((m) => {
      if (!alive) return;
      if (!m) setFailed(true);
      else setMeta(m);
    });
    return () => {
      alive = false;
    };
  }, [character]);

  const clipData = meta
    ? meta.clips[clip] || meta.clips.idle || Object.values(meta.clips)[0]
    : null;

  /* Chờ sheet tải xong mới hiện — tránh khung trống/nhấp nháy lúc đầu. */
  useEffect(() => {
    if (!clipData) return undefined;
    setSheetReady(false);
    const img = new Image();
    img.onload = () => setSheetReady(true);
    img.onerror = () => setFailed(true);
    img.src = clipData.sheetUrl;
    return () => {
      img.onload = null;
      img.onerror = null;
    };
  }, [clipData?.sheetUrl]); // eslint-disable-line react-hooks/exhaustive-deps

  /* Máy chạy frame: mỗi frame đứng đúng duration_ms của nó; clip không
   * loop thì dừng ở frame cuối và báo onEnd một lần. */
  useEffect(() => {
    if (!clipData || !playing) return undefined;
    setFrame(0);
    if (clipData.count <= 1) return undefined;
    let i = 0;
    let timer = null;
    let stopped = false;
    const tick = () => {
      timer = setTimeout(() => {
        if (stopped) return;
        i += 1;
        if (i >= clipData.count) {
          if (clipData.loop) {
            i = 0;
            setFrame(0);
            tick();
          } else {
            setFrame(clipData.count - 1);
            onEndRef.current?.();
          }
        } else {
          setFrame(i);
          tick();
        }
      }, clipData.frames[i]?.duration || 160);
    };
    tick();
    return () => {
      stopped = true;
      if (timer) clearTimeout(timer);
    };
  }, [clipData, playing, clip]);

  if (failed || !meta || !clipData || !sheetReady) return fallback;

  const f = clipData.frames[frame] || clipData.frames[0];
  let boxStyle;
  let bgStyle;
  if (fluid) {
    const px = clipData.sheetW === f.w ? 0 : (f.x / (clipData.sheetW - f.w)) * 100;
    const py = clipData.sheetH === f.h ? 0 : (f.y / (clipData.sheetH - f.h)) * 100;
    boxStyle = { width: "100%", aspectRatio: `${f.w} / ${f.h}` };
    bgStyle = {
      backgroundSize: `${(clipData.sheetW / f.w) * 100}% ${(clipData.sheetH / f.h) * 100}%`,
      backgroundPosition: `${px}% ${py}%`,
    };
  } else {
    const scale = height / f.h;
    boxStyle = { width: Math.round(f.w * scale), height: Math.round(f.h * scale) };
    bgStyle = {
      backgroundSize: `${Math.round(clipData.sheetW * scale)}px ${Math.round(clipData.sheetH * scale)}px`,
      backgroundPosition: `-${Math.round(f.x * scale)}px -${Math.round(f.y * scale)}px`,
    };
  }

  return (
    <div
      className={className}
      style={{ lineHeight: 0, ...boxStyle, ...style }}
      role="img"
      aria-label={label}
      onClick={onClick}
    >
      <div
        aria-hidden="true"
        style={{
          width: "100%",
          height: "100%",
          backgroundImage: `url("${clipData.sheetUrl}")`,
          backgroundRepeat: "no-repeat",
          /* Pixel thật phóng bằng pixelated cho sắc nét; nhân vật 2D
           * HD (bản 3) khai rendering "auto" để ảnh mượt. */
          imageRendering: meta.rendering === "auto" ? "auto" : "pixelated",
          ...bgStyle,
        }}
      />
    </div>
  );
}
