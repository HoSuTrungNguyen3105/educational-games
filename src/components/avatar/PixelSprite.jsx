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
  speed = 1,
  flip = false,
  prefetchClips = false,
  fallback = null,
  className = "",
  style,
  onClick,
  onEnd,
  onFail,
  label,
}) {
  const [meta, setMeta] = useState(null);
  const [failed, setFailed] = useState(false);
  const [readyUrl, setReadyUrl] = useState(null);
  const [frame, setFrame] = useState(0);
  const onEndRef = useRef(onEnd);
  onEndRef.current = onEnd;
  const onFailRef = useRef(onFail);
  onFailRef.current = onFail;
  /* Khung hình đã hiện gần nhất — khi chuyển clip (idle→walk→jump) mà
   * sheet mới chưa tải xong thì GIỮ khung này, nhân vật không được
   * biến mất khỏi sân khấu (Nguyên bắt lỗi 2026-12-09: bấm nút Đi/
   * Nhảy là nhân vật mất một lúc mới hiện lại). */
  const lastShownRef = useRef(null);

  useEffect(() => {
    let alive = true;
    setMeta(null);
    setFailed(false);
    setReadyUrl(null);
    setFrame(0);
    lastShownRef.current = null;
    loadPixelCharacter(character).then((m) => {
      if (!alive) return;
      if (!m) {
        setFailed(true);
        onFailRef.current?.();
      } else setMeta(m);
    });
    return () => {
      alive = false;
    };
  }, [character]);

  const clipData = meta
    ? meta.clips[clip] || meta.clips.idle || Object.values(meta.clips)[0]
    : null;

  /* Sheet/metadata tải quá lâu (mạng chậm, raw GitHub nghẽn) thì báo
   * fail để nơi gọi hiện hình SVG dự phòng — không để khung trống vô
   * hạn như sân khấu pet live 02/01/2027 (pet chính không thấy). */
  useEffect(() => {
    if (meta && readyUrl) return undefined;
    const t = setTimeout(() => {
      setFailed(true);
      onFailRef.current?.();
    }, 4000);
    return () => clearTimeout(t);
  }, [meta, readyUrl]);

  /* Nạp sheet của clip hiện tại; tải xong mới ghi readyUrl. Trong lúc
   * chờ, phần render ở dưới vẫn vẽ khung hình cũ nên không nhấp nháy. */
  useEffect(() => {
    if (!clipData || readyUrl === clipData.sheetUrl) return undefined;
    const img = new Image();
    img.onload = () => setReadyUrl(clipData.sheetUrl);
    img.onerror = () => {
      setFailed(true);
      onFailRef.current?.();
    };
    img.src = clipData.sheetUrl;
    return () => {
      img.onload = null;
      img.onerror = null;
    };
  }, [clipData?.sheetUrl]); // eslint-disable-line react-hooks/exhaustive-deps

  /* Nạp trước mọi sheet của nhân vật (nơi gọi bật prefetchClips, vd
   * sân khấu Tùy chỉnh) để bấm chuyển clip là hiện ngay lập tức. */
  useEffect(() => {
    if (!meta || !prefetchClips) return undefined;
    const imgs = Object.values(meta.clips).map((c) => {
      const i = new Image();
      i.src = c.sheetUrl;
      return i;
    });
    return () => {
      imgs.forEach((i) => {
        i.onload = null;
        i.onerror = null;
      });
    };
  }, [meta, prefetchClips]);

  /* Máy chạy frame: mỗi frame đứng đúng duration_ms của nó; clip không
   * loop thì dừng ở frame cuối và báo onEnd một lần. Chỉ chạy khi
   * sheet của clip đã sẵn sàng — không chạy "mù" trong lúc đang tải,
   * kẻo clip ngắn (nhảy) chạy hết trước khi hình kịp hiện. */
  useEffect(() => {
    if (!clipData || !playing || readyUrl !== clipData.sheetUrl) return undefined;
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
      }, (clipData.frames[i]?.duration || 160) / Math.min(4, Math.max(0.25, speed || 1)));
    };
    tick();
    return () => {
      stopped = true;
      if (timer) clearTimeout(timer);
    };
  }, [clipData, playing, clip, readyUrl, speed]);

  const currentReady = !!clipData && readyUrl === clipData.sheetUrl;
  if (currentReady) lastShownRef.current = { character, clipData, frame };
  const shown = currentReady
    ? { clipData, frame }
    : lastShownRef.current && lastShownRef.current.character === character
      ? { clipData: lastShownRef.current.clipData, frame: lastShownRef.current.frame }
      : null;

  if (failed || !meta || !shown) return fallback;

  const cd = shown.clipData;
  const f = cd.frames[shown.frame] || cd.frames[0];
  let boxStyle;
  let bgStyle;
  if (fluid) {
    const px = cd.sheetW === f.w ? 0 : (f.x / (cd.sheetW - f.w)) * 100;
    const py = cd.sheetH === f.h ? 0 : (f.y / (cd.sheetH - f.h)) * 100;
    boxStyle = { width: "100%", aspectRatio: `${f.w} / ${f.h}` };
    bgStyle = {
      backgroundSize: `${(cd.sheetW / f.w) * 100}% ${(cd.sheetH / f.h) * 100}%`,
      backgroundPosition: `${px}% ${py}%`,
    };
  } else {
    const scale = height / f.h;
    boxStyle = { width: Math.round(f.w * scale), height: Math.round(f.h * scale) };
    bgStyle = {
      backgroundSize: `${Math.round(cd.sheetW * scale)}px ${Math.round(cd.sheetH * scale)}px`,
      backgroundPosition: `-${Math.round(f.x * scale)}px -${Math.round(f.y * scale)}px`,
    };
  }

  return (
    <div
      className={className}
      style={{ lineHeight: 0, transform: flip ? "scaleX(-1)" : undefined, ...boxStyle, ...style }}
      role="img"
      aria-label={label}
      onClick={onClick}
    >
      <div
        aria-hidden="true"
        style={{
          width: "100%",
          height: "100%",
          backgroundImage: `url("${cd.sheetUrl}")`,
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
