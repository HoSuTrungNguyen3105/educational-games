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
import { outfitName, getDressUp, kidDefaultOutfit, defaultPixelCharacterId } from "../../lib/dressUpAvatar.js";
import useCurrentAvatarOutfit from "../../hooks/useCurrentAvatarOutfit.js";

export default function HomeCharacter({ userAuth, celebrateKey = 0 }) {
  const user = userAuth?.user || null;

  /* Avatar lấy từ hook dùng chung: nạp tươi /api/auth/me, chờ API xong
   * mới vẽ (phiên BFF không có avatar — đọc user.avatar là rơi về cache
   * cũ, gốc vụ Home hiện Alien/Rider lệch Hồ sơ và trang Pet). */
  const { avatarState, ready, hasSelection } = useCurrentAvatarOutfit();
  const saved = user && ready ? avatarState : null;
  /* Nhận đúng nhân vật đã chọn; chưa từng chọn thì mặc định cậu bé
   * 01_v3 / cô bé girl_v3 theo giới tính, không mặc định Ninja. */
  const spriteId = saved?.pixelCharacter
    || (saved && !hasSelection ? defaultPixelCharacterId(saved, user?.gender) : null);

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
  /* Ảnh hero theo thứ tự ưu tiên, lỗi tải thì rơi xuống ứng viên kế:
   *  · Anos giữ nguyên bản chibi cũ: Base v6 / Demon King v7 (bản tall
   *    tách riêng v8, không ghi đè hai file cũ này).
   *  · 10 nhân vật đã vẽ lại style 2.5D (Nguyên duyệt 2026-12-25):
   *    ưu tiên bản `<id>_v6.svg` (SVG bọc WebP trong suốt như
   *    hero-mascot.svg, đúng tỉ lệ gốc — Ghost/Santa không bị bóp
   *    width), lỗi thì về `<id>_v3.svg`.
   *  · Ninja: bản `ninja_v7.svg` style Sao Vàng mascot, giữ mặt v3
   *    (Nguyên duyệt 2026-12-28), không ghi đè `ninja_v3.svg`.
   *  · Nhân vật còn lại: `<id>_v3.svg` (toàn bộ avatar_home đã
   *    chuyển PNG sang SVG bọc WebP, Nguyên chốt 2026-12-28).
   * Hết ứng viên thì rơi về sprite Bản 3. */
  const heroCandidates = useMemo(() => {
    if (!spriteId) return [];
    const base = `${import.meta.env.BASE_URL}avatars/avatar_home/`;
    const anos = { anos_base_v3: "anos_base_v6", anos_demon_v3: "anos_demon_v7" }[spriteId];
    if (anos) return [`${base}${anos}.svg?v=20261222-restore-old`];
    const v6 = new Set([
      "artist_v3", "astronaut_v3", "ballerina_v3", "fairy_v3",
      "ghost_halloween_v3", "princess_v3", "vampire_v3",
      "santa_v3", "scientist_v3",
    ]);
    if (spriteId === "girl_v3") return [`${base}girl_v3.svg?v=20261228-girl-mascot`];
    const list = spriteId === "ninja_v3"
      ? [`${base}ninja_v7.svg?v=20261228-ninja-mascot`]
      : v6.has(spriteId)
        ? [`${base}${spriteId.replace(/_v3$/, "_v6")}.svg?v=20261225-v6`]
        : [];
    list.push(`${base}${spriteId}.svg?v=20261228-avatar-svg`);
    return list;
  }, [spriteId]);
  /* Ứng viên đang thử, gắn theo spriteId: đổi nhân vật tự về 0. */
  const [heroTry, setHeroTry] = useState({ id: null, idx: 0 });
  const heroIdx = heroTry.id === spriteId ? heroTry.idx : 0;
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
      {spriteId && heroIdx < heroCandidates.length ? (
        /* Ảnh hero ở public/avatars/avatar_home/ — đối xứng Sao Vàng.
           object-contain + max-h/max-w giữ nguyên tỉ lệ ảnh, không
           bóp width. Lỗi tải thì ứng viên kế, hết thì về sprite. */
        <div className="flex h-full w-full items-end justify-center">
          <img
            key={heroCandidates[heroIdx]}
            src={heroCandidates[heroIdx]}
            alt={name}
            draggable={false}
            onError={() => setHeroTry({ id: spriteId, idx: heroIdx + 1 })}
            className="max-h-full max-w-full w-auto select-none object-contain"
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
