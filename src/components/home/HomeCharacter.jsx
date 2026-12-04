/**
 * HomeCharacter.jsx — nhân vật của chính học sinh trong khu vực chào
 * (hero) của trang chủ.
 *
 * Vẽ bằng CharacterStage với body + phụ kiện lấy từ bộ đồ đã lưu của bé
 * (resolveOutfit — cùng nguồn với trang Hồ sơ: hồ sơ server + cache máy,
 * chưa từng chọn thì là bộ đồ mặc định theo giới tính). Vào trang thì
 * vẫy chào (wave) rồi về idle; bấm vào nhân vật thì nhân vật NHẢY lên,
 * hai tay giơ cao (mood "celebrate" — keyframes nhảy trong
 * svgAvatarMotion.css) kèm bong bóng thoại "Xin chào bé!"; nhận
 * `celebrateKey` từ trang chủ để nhảy ăn mừng khi bé điểm danh xong.
 *
 * Nút "3D" ở góc nhân vật: chuyển sang mô hình bé trai 3D
 * (BoyCharacter3D, nạp lười — file GLB 15 MB chỉ tải khi bé bấm xem),
 * chạy lặp đứng nhún → vẫy tay → nhảy; bấm vào thì phát lại đoạn vẫy.
 * Nút "2D" quay về nhân vật thường. Tải 3D lỗi thì tự về 2D.
 *
 * Chỉ hiện khi đã đăng nhập — khách giữ nguyên hero như cũ. Trên mobile
 * (≤820px) hero desktop ẩn theo layout ảnh mẫu riêng nên khối này cũng
 * không hiện; nhân vật vẫn sống động trong màn tuỳ chỉnh ở mọi thiết bị.
 */
import { Suspense, lazy, useEffect, useMemo, useRef, useState } from "react";
import CharacterStage from "../character/CharacterStage.jsx";
import { resolveOutfit, outfitName } from "../../lib/dressUpAvatar.js";

const BoyCharacter3D = lazy(() => import("../character/BoyCharacter3D.jsx"));

export default function HomeCharacter({ userAuth, celebrateKey = 0 }) {
  const user = userAuth?.user || null;

  const outfit = useMemo(
    () => (user ? resolveOutfit(user.avatar, user.pet).avatar.value : null),
    [user]
  );

  const [mood, setMood] = useState("wave");
  const [greeting, setGreeting] = useState(false);
  const [mode, setMode] = useState("2d"); // 2d | 3d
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
      {mode === "3d" ? (
        <Suspense
          fallback={
            <div className="flex h-full w-full items-center justify-center px-2 text-center text-[12px] font-bold text-slate-500">
              Đang tải nhân vật 3D…
            </div>
          }
        >
          <BoyCharacter3D onError={() => setMode("2d")} />
        </Suspense>
      ) : (
        <CharacterStage
          bodyId={outfit.body}
          accessories={outfit}
          mood={mood}
          celebrateKey={celebrateKey}
          label={name}
        />
      )}
      <button
        type="button"
        className="absolute -bottom-2 right-0 z-20 rounded-full border-2 border-amber-200 bg-white px-2.5 py-0.5 text-[11px] font-extrabold text-slate-600 shadow-[0_3px_10px_rgba(120,80,10,.20)] transition hover:bg-amber-50"
        aria-label={mode === "3d" ? "Xem nhân vật 2D" : "Xem nhân vật 3D"}
        title={mode === "3d" ? "Xem nhân vật 2D" : "Xem nhân vật 3D"}
        onClick={(e) => {
          e.stopPropagation();
          setMode(mode === "3d" ? "2d" : "3d");
        }}
      >
        {mode === "3d" ? "🎨 2D" : "🧊 3D"}
      </button>
    </div>
  );
}
