/**
 * HomeCharacter.jsx — nhân vật của chính học sinh trong khu vực chào
 * (hero) của trang chủ.
 *
 * Vẽ bằng CharacterStage nhưng CHỈ hiện DẠNG BODY BAN ĐẦU: thân bé đã
 * chọn (resolveOutfit — cùng nguồn với trang Hồ sơ) qua `applyBody` để
 * về "diện chuẩn" của thân đó — KHÔNG kèm phụ kiện/trang phục bé đã
 * phối trong hồ sơ (Nguyên chốt 2026-12-09: hero trang chủ để body
 * nguyên bản cho gọn). Vào trang thì
 * vẫy chào (wave) rồi về idle; bấm vào nhân vật thì nhân vật NHẢY lên,
 * hai tay giơ cao (mood "celebrate" — keyframes nhảy trong
 * svgAvatarMotion.css) kèm bong bóng thoại "Xin chào bé!"; nhận
 * `celebrateKey` từ trang chủ để nhảy ăn mừng khi bé điểm danh xong.
 *
 * Chỉ hiện khi đã đăng nhập — khách giữ nguyên hero như cũ. Trên mobile
 * (≤820px) hero desktop ẩn theo layout ảnh mẫu riêng nên khối này cũng
 * không hiện; nhân vật vẫn sống động trong màn tuỳ chỉnh ở mọi thiết bị.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import CharacterStage from "../character/CharacterStage.jsx";
import { resolveOutfit, outfitName, getDressUp, kidDefaultOutfit } from "../../lib/dressUpAvatar.js";

export default function HomeCharacter({ userAuth, celebrateKey = 0 }) {
  const user = userAuth?.user || null;

  const outfit = useMemo(() => {
    if (!user) return null;
    const saved = resolveOutfit(user.avatar, user.pet).avatar.value;
    /* Dạng body ban đầu: giữ đúng THÂN bé đã chọn, phần mặc về diện
     * chuẩn của thân (applyBody như lúc mới chọn thân trong modal),
     * gạt hết phụ kiện bé đã phối thêm. */
    try {
      return getDressUp().applyBody(kidDefaultOutfit(), saved.body);
    } catch {
      return saved;
    }
  }, [user]);

  const [mood, setMood] = useState("wave");
  const [greeting, setGreeting] = useState(false);
  const idleTimer = useRef(null);
  useEffect(() => {
    if (!user) return undefined;
    idleTimer.current = setTimeout(() => setMood("idle"), 2000);
    return () => clearTimeout(idleTimer.current);
  }, [user]);

  if (!user || !outfit) return null;
  const name = outfitName("avatar", outfit) || "Nhân vật của bé";

  // Bấm vào nhân vật: nhảy lên + giơ hai tay (mood celebrate) và nói
  // "Xin chào bé!" trong bong bóng thoại, ~1,5 giây rồi về idle.
  const greet = () => {
    setMood("celebrate");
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
          className="absolute -top-4 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded-2xl border-2 border-amber-200 bg-white px-3 py-1.5 text-[13px] font-extrabold text-slate-700 shadow-[0_4px_14px_rgba(120,80,10,.18)]"
          role="status"
        >
          Xin chào bé!
          <span className="absolute -bottom-[7px] left-1/2 h-3 w-3 -translate-x-1/2 rotate-45 border-b-2 border-r-2 border-amber-200 bg-white" aria-hidden="true" />
        </div>
      )}
      <CharacterStage
        bodyId={outfit.body}
        accessories={outfit}
        mood={mood}
        celebrateKey={celebrateKey}
        label={name}
      />
    </div>
  );
}
