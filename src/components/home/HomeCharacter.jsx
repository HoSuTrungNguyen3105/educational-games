/**
 * HomeCharacter.jsx — nhân vật của chính học sinh trong khu vực chào
 * (hero) của trang chủ.
 *
 * Hero trang chủ có luật hiện RIÊNG, tách khỏi mọi bề mặt khác (Nguyên
 * chốt 2026-12-09): chỉ hiện DẠNG NGUYÊN BẢN của nhân vật bé đã chọn,
 * KHÔNG kèm phụ kiện/trang phục bé đã phối trong hồ sơ:
 *   · Bé chọn 2D · Bản 3 → hiện đúng sprite Bản 3 đó (sprite vốn là hình
 *     nguyên bản, không có lớp phụ kiện nào để gỡ).
 *   · Bé chọn 2D hiện tại (SVG) → hiện thân bé đã chọn qua `applyBody`
 *     về "diện chuẩn" của thân, gạt hết phụ kiện đã phối.
 * Các phần khác (Hồ sơ, Tùy chỉnh, sân khấu pet…) KHÔNG qua file này —
 * vẫn hiện đúng lựa chọn đã lưu như thường.
 *
 * Vào trang thì vẫy chào (wave, chỉ ở bản SVG) rồi về idle; bấm vào nhân
 * vật thì nhân vật NHẢY lên kèm bong bóng thoại "Xin chào bé!" (SVG dùng
 * mood "celebrate", sprite chạy clip jump); nhận `celebrateKey` từ
 * trang chủ để nhảy ăn mừng khi bé điểm danh xong.
 *
 * Chỉ hiện khi đã đăng nhập — khách giữ nguyên hero như cũ. Trên mobile
 * (≤820px) hero desktop ẩn theo layout ảnh mẫu riêng nên khối này cũng
 * không hiện; nhân vật vẫn sống động trong màn tuỳ chỉnh ở mọi thiết bị.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import CharacterStage from "../character/CharacterStage.jsx";
import PixelSprite from "../avatar/PixelSprite.jsx";
import { pixelCharacterById } from "../../lib/pixelCharacters.js";
import { resolveOutfit, outfitName, getDressUp, kidDefaultOutfit } from "../../lib/dressUpAvatar.js";
import { userService } from "../../services/api.js";

export default function HomeCharacter({ userAuth, celebrateKey = 0 }) {
  const user = userAuth?.user || null;

  /* Avatar PHẢI lấy từ API hồ sơ thật /api/auth/me: phiên BFF
   * (userAuth.user) không có field avatar, nên trước đây home rơi về
   * cache localStorage cũ (Alien) trong khi Hồ sơ gọi API thật hiện
   * Rider. Tải tươi bỏ cache mỗi lần vào home; lỗi mạng mới lùi về
   * user.avatar nếu có. */
  const [apiAvatar, setApiAvatar] = useState(undefined);
  useEffect(() => {
    if (!user) { setApiAvatar(undefined); return undefined; }
    let cancelled = false;
    userService.getProfile({ _noCache: true })
      .then((profile) => { if (!cancelled) setApiAvatar(profile?.avatar ?? null); })
      .catch(() => { if (!cancelled) setApiAvatar(null); });
    return () => { cancelled = true; };
  }, [user?.id]);
  const saved = useMemo(
    () => (user && apiAvatar !== undefined
      ? resolveOutfit(apiAvatar ?? user.avatar, null, { serverIsTruth: true }).avatar.value
      : null),
    [user, apiAvatar],
  );
  /* Nhân vật Bản 3 đã chọn (nếu có): hero hiện sprite nguyên bản. */
  const spriteId = saved?.pixelCharacter || null;

  const outfit = useMemo(() => {
    if (!saved || spriteId) return null;
    /* Dạng body ban đầu: giữ đúng THÂN bé đã chọn, phần mặc về diện
     * chuẩn của thân (applyBody như lúc mới chọn thân trong modal),
     * gạt hết phụ kiện bé đã phối thêm. */
    try {
      return getDressUp().applyBody(kidDefaultOutfit(), saved.body);
    } catch {
      return saved;
    }
  }, [saved, spriteId]);

  const [mood, setMood] = useState("wave");
  /* Anos hero 22/12 v6: 2D phẳng chibi như Sao Vàng (không 3D), pose tay
   * ma thuật, mắt vòng ngoài đen lõi đỏ; đổi tên file để phá cache v5. */
  const heroFile = { anos_base_v3: "anos_base_v6", anos_demon_v3: "anos_demon_v7" }[spriteId] || spriteId;
  const [heroExt, setHeroExt] = useState("png"); // png -> svg (nhân vật mới bọc svg) -> sprite
  const [clip, setClip] = useState("idle");
  const [greeting, setGreeting] = useState(false);
  const idleTimer = useRef(null);
  useEffect(() => {
    if (!user) return undefined;
    idleTimer.current = setTimeout(() => setMood("idle"), 2000);
    return () => clearTimeout(idleTimer.current);
  }, [user]);

  /* Điểm danh xong (trang chủ tăng celebrateKey): sprite cũng nhảy ăn
   * mừng một lần như bản SVG. */
  useEffect(() => { setHeroExt(heroFile !== spriteId ? "svg" : "png"); }, [spriteId, heroFile]);
  useEffect(() => {
    if (celebrateKey && spriteId) setClip("jump");
  }, [celebrateKey, spriteId]);

  if (!user || !saved || (!spriteId && !outfit)) return null;
  const name = spriteId
    ? pixelCharacterById(spriteId)?.name || "Nhân vật của bé"
    : outfitName("avatar", outfit) || "Nhân vật của bé";

  // Bấm vào nhân vật: nhảy lên (celebrate/jump) và nói "Xin chào bé!"
  // trong bong bóng thoại, ~1,5 giây rồi về idle.
  const greet = () => {
    if (spriteId) setClip("jump");
    else setMood("celebrate");
    setGreeting(true);
    clearTimeout(idleTimer.current);
    idleTimer.current = setTimeout(() => {
      setMood("idle");
      setGreeting(false);
    }, 1500);
  };

  return (
    <div
      className="gq-hero__char"
      role="button"
      tabIndex={0}
      aria-label={`${name} — bấm để nhân vật nhảy chào`}
      title={`${name} — bấm để nhân vật nhảy chào`}
      onClick={greet}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          greet();
        }
      }}
    >
      {greeting && (
        <div
          className="absolute top-[6%] left-[16%] z-10 -translate-x-1/2 whitespace-nowrap rounded-2xl border-2 border-amber-200 bg-white px-3 py-1.5 text-[13px] font-extrabold text-slate-700 shadow-[0_4px_14px_rgba(120,80,10,.18)]"
          role="status"
        >
          Xin chào bé!
          <span className="absolute -bottom-[7px] left-1/2 h-3 w-3 -translate-x-1/2 rotate-45 border-b-2 border-r-2 border-amber-200 bg-white" aria-hidden="true" />
        </div>
      )}
      {spriteId && heroExt ? (
        /* Ảnh hero 3D giơ tay chào (Nguyên duyệt 2026-12-21) ở
           public/avatars/avatar_home/<id>.png — đối xứng Sao Vàng.
           Lỗi tải thì rơi về sprite như cũ. */
        <div className="flex h-full w-full items-end justify-center">
          <img
            src={`${import.meta.env.BASE_URL}avatars/avatar_home/${heroFile}.${heroExt}${heroFile !== spriteId ? "?v=20261222-clean1" : ""}`}
            alt={name}
            draggable={false}
            onError={() => setHeroExt((e) => (e === "png" ? "svg" : null))}
            className="max-h-full w-auto select-none object-contain"
            style={{ filter: "drop-shadow(0 14px 22px rgba(22,48,94,.22))" }}
          />
        </div>
      ) : spriteId ? (
        <div className="flex h-full w-full items-end justify-center">
          <PixelSprite
            character={spriteId}
            clip={clip}
            fluid
            onEnd={() => setClip("idle")}
            label={name}
          />
        </div>
      ) : (
        <CharacterStage
          bodyId={outfit.body}
          accessories={outfit}
          mood={mood}
          celebrateKey={celebrateKey}
          label={name}
        />
      )}
    </div>
  );
}
