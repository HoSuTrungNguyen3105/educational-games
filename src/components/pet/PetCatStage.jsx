// components/pet/PetCatStage.jsx
//
// Sân khấu mèo học tập — SVG 2.5D VẼ HOÀN TOÀN BẰNG CODE (không ảnh ngoài):
// phòng học ấm cúng (cửa sổ, thảm hồng, trụ cào móng, kệ sách) và mèo tabby
// xám-trắng bụ bẫm ở giữa, chia cụm khớp để chuyển động bằng CSS
// (pet-stage.css): đuôi vẫy, thân thở, đầu gật, tai giật, mắt chớp.
//
// Props:
//   pet    — state pet từ store (đọc pet.care để biết đói/vui)
//   action — "idle" | "eating" | "cuddle-chin" | "cuddle-back" | "celebrate"
//   line   — câu thoại trong bong bóng (không truyền thì tự chọn theo trạng thái)
//   size   — bề rộng tối đa (px), mặc định phủ đầy khung cha
//
// Hành vi:
//   eating    → đầu cúi xuống bát 1,6s + hạt trong bát nảy
//   cuddle-*  → mắt nhắm, tim bay, thân rung nhẹ (purr)
//   hunger<30 → tai cụp + bong bóng "Mình đói quá…"
//   happiness cao → thỉnh thoảng tự nhảy mừng một nhịp
// Component tự chứa: import độc lập là chạy, không cần provider nào.

import { useEffect, useMemo, useState } from "react";
import "../../styles/components/pet/pet-stage.css";

const ACTIONS = ["idle", "eating", "cuddle-chin", "cuddle-back", "celebrate"];

export default function PetCatStage({ pet, action = "idle", line, size }) {
  const care = pet?.care || {};
  const hunger = typeof care.hunger === "number" ? care.hunger : 60;
  const happiness = typeof care.happiness === "number" ? care.happiness : 80;
  const hungry = hunger < 30;

  const [blink, setBlink] = useState(false);
  const [jump, setJump] = useState(false);

  // Chớp mắt định kỳ
  useEffect(() => {
    const id = window.setInterval(() => {
      setBlink(true);
      window.setTimeout(() => setBlink(false), 160);
    }, 3400);
    return () => window.clearInterval(id);
  }, []);

  // Vui cao → thỉnh thoảng nhảy mừng (không nhảy khi đang ăn/vuốt)
  useEffect(() => {
    if (happiness < 85 || action !== "idle") return undefined;
    const id = window.setInterval(() => {
      setJump(true);
      window.setTimeout(() => setJump(false), 720);
    }, 9000);
    return () => window.clearInterval(id);
  }, [happiness, action]);

  const act = ACTIONS.includes(action) ? action : "idle";
  const eating = act === "eating";
  const cuddling = act === "cuddle-chin" || act === "cuddle-back";
  const celebrating = act === "celebrate" || jump;
  const eyesClosed = eating || cuddling || celebrating;

  const speech = useMemo(() => {
    if (line) return line;
    if (eating) return "Ngon quá đi! Cảm ơn bạn!";
    if (cuddling) return "Mình thích lắm! Gừ gừ…";
    if (hungry) return "Mình đói quá… Cho mình ăn nhé!";
    if (happiness >= 85) return "Hôm nay mình vui lắm!";
    return "Cùng học bài với mình nhé!";
  }, [line, eating, cuddling, hungry, happiness]);

  const rootClass = [
    "pet-stage",
    eating ? "pet-stage--eating" : "",
    cuddling ? "pet-stage--cuddle" : "",
    celebrating ? "pet-stage--jump" : "",
    hungry ? "pet-stage--hungry" : "",
    blink ? "ps-blink" : "",
    eyesClosed ? "ps-eyes-closed" : "",
  ].filter(Boolean).join(" ");

  return (
    <div className={rootClass} style={size ? { maxWidth: size, margin: "0 auto" } : undefined}>
      <svg viewBox="0 0 640 480" role="img" aria-label={`Mèo ${pet?.name || ""} trong phòng học`}>
        <defs>
          <linearGradient id="ps-wall" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#fdf3e3" />
            <stop offset="100%" stopColor="#ffe3ee" />
          </linearGradient>
          <linearGradient id="ps-floor" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#f3c98b" />
            <stop offset="100%" stopColor="#e8a869" />
          </linearGradient>
          <radialGradient id="ps-rug" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ffd7e8" />
            <stop offset="100%" stopColor="#ffb9d4" />
          </radialGradient>
        </defs>

        {/* Phòng */}
        <rect x="0" y="0" width="640" height="330" fill="url(#ps-wall)" />
        <rect x="0" y="330" width="640" height="150" fill="url(#ps-floor)" />
        {/* Cửa sổ */}
        <g>
          <rect x="36" y="36" width="150" height="170" rx="14" fill="#bfe7ff" stroke="#d9a05b" strokeWidth="8" />
          <circle cx="82" cy="76" r="18" fill="#ffd94d" />
          <ellipse cx="132" cy="70" rx="24" ry="11" fill="#ffffff" opacity=".9" />
          <ellipse cx="70" cy="128" rx="30" ry="12" fill="#ffffff" opacity=".75" />
          <line x1="111" y1="40" x2="111" y2="202" stroke="#d9a05b" strokeWidth="6" />
          <line x1="40" y1="121" x2="182" y2="121" stroke="#d9a05b" strokeWidth="6" />
          <path d="M186 36 q26 60 10 170" fill="none" stroke="#f49bc1" strokeWidth="12" strokeLinecap="round" opacity=".8" />
        </g>
        {/* Kệ sách */}
        <g>
          <rect x="486" y="70" width="118" height="196" rx="10" fill="#c98d54" />
          <rect x="498" y="86" width="94" height="52" rx="6" fill="#a9713f" />
          <rect x="506" y="94" width="14" height="38" rx="3" fill="#ef6461" />
          <rect x="524" y="94" width="14" height="38" rx="3" fill="#5aa9e6" />
          <rect x="542" y="94" width="14" height="38" rx="3" fill="#6fcf97" />
          <rect x="560" y="94" width="14" height="38" rx="3" fill="#f7c948" />
          <rect x="498" y="152" width="94" height="52" rx="6" fill="#a9713f" />
          <rect x="508" y="160" width="34" height="36" rx="4" fill="#ffd9e8" />
          <circle cx="525" cy="174" r="8" fill="#f49bc1" />
          <rect x="550" y="164" width="30" height="32" rx="4" fill="#bfe7ff" />
        </g>
        {/* Trụ cào móng */}
        <g>
          <rect x="52" y="238" width="86" height="18" rx="9" fill="#d9a05b" />
          <rect x="82" y="256" width="26" height="104" fill="#e8c39a" />
          <path d="M82 276 h26 M82 300 h26 M82 324 h26" stroke="#c99a63" strokeWidth="4" />
          <ellipse cx="95" cy="368" rx="52" ry="12" fill="#d9a05b" />
          <rect x="46" y="330" width="52" height="42" rx="10" fill="#e8c39a" />
          <ellipse cx="72" cy="356" rx="15" ry="13" fill="#8a5a2b" />
        </g>
        {/* Chậu cây */}
        <g>
          <path d="M560 330 q-16 -34 4 -52 M574 330 q2 -38 26 -48 M548 330 q-30 -22 -28 -44" stroke="#4caf7d" strokeWidth="7" fill="none" strokeLinecap="round" />
          <rect x="540" y="330" width="52" height="34" rx="8" fill="#ef8f61" />
        </g>

        {/* Thảm hồng */}
        <ellipse cx="322" cy="404" rx="218" ry="46" fill="url(#ps-rug)" />
        <ellipse cx="322" cy="404" rx="168" ry="34" fill="#ffc7dd" opacity=".65" />

        {/* ── Mèo ─────────────────────────────────────────── */}
        <g className="ps-cat">
          {/* Đuôi */}
          <g className="ps-tail">
            <path d="M226 372 q-64 6 -70 -44 q-4 -30 22 -34 q22 -3 24 20 q6 40 34 44 z" fill="#9aa3b2" />
            <path d="M160 306 q14 4 26 0 M158 326 q14 5 28 1" stroke="#6f7787" strokeWidth="7" fill="none" strokeLinecap="round" />
          </g>

          <g className="ps-body">
            {/* Thân bụ bẫm */}
            <ellipse cx="330" cy="338" rx="118" ry="76" fill="#aeb6c2" />
            <ellipse cx="336" cy="356" rx="82" ry="56" fill="#ffffff" />
            <path d="M248 300 q16 8 30 4 M244 330 q16 8 30 4 M416 296 q-14 10 -30 8" stroke="#79828f" strokeWidth="8" fill="none" strokeLinecap="round" />
            {/* Chân trước */}
            <ellipse cx="282" cy="404" rx="26" ry="13" fill="#ffffff" stroke="#d5dae1" strokeWidth="2" />
            <ellipse cx="382" cy="404" rx="26" ry="13" fill="#ffffff" stroke="#d5dae1" strokeWidth="2" />
            <path d="M274 398 v8 M290 398 v8 M374 398 v8 M390 398 v8" stroke="#c3c9d2" strokeWidth="3" strokeLinecap="round" />
          </g>

          {/* Đầu */}
          <g className="ps-head">
            <g className="ps-ear-l">
              <path d="M252 176 L238 104 Q236 88 252 94 L312 122 Z" fill="#9aa3b2" />
              <path d="M256 158 L250 116 L292 132 Z" fill="#f7a8c4" />
            </g>
            <g className="ps-ear-r">
              <path d="M408 176 L422 104 Q424 88 408 94 L348 122 Z" fill="#9aa3b2" />
              <path d="M404 158 L410 116 L368 132 Z" fill="#f7a8c4" />
            </g>
            <ellipse cx="330" cy="212" rx="104" ry="86" fill="#aeb6c2" />
            <ellipse cx="330" cy="238" rx="72" ry="56" fill="#ffffff" />
            {/* Vằn trán */}
            <path d="M306 140 v22 M330 134 v26 M354 140 v22" stroke="#79828f" strokeWidth="8" strokeLinecap="round" />
            {/* Má hồng */}
            <ellipse cx="252" cy="238" rx="15" ry="9" fill="#f7a8c4" opacity=".75" />
            <ellipse cx="408" cy="238" rx="15" ry="9" fill="#f7a8c4" opacity=".75" />
            {/* Mắt mở */}
            <g className="ps-eye-open">
              <ellipse cx="288" cy="212" rx="11" ry="14" fill="#33302e" />
              <ellipse cx="372" cy="212" rx="11" ry="14" fill="#33302e" />
              <circle cx="292" cy="207" r="4" fill="#fff" />
              <circle cx="376" cy="207" r="4" fill="#fff" />
            </g>
            {/* Mắt nhắm (cung cười) */}
            <g className="ps-eye-closed" stroke="#33302e" strokeWidth="6" fill="none" strokeLinecap="round">
              <path d="M272 214 q16 12 32 0" />
              <path d="M356 214 q16 12 32 0" />
            </g>
            {/* Mũi + miệng */}
            <path d="M322 240 h16 l-8 10 z" fill="#f2789f" />
            <path d="M330 250 q0 10 -13 10 M330 250 q0 10 13 10" stroke="#8a5a44" strokeWidth="4" fill="none" strokeLinecap="round" />
            {/* Ria */}
            <g stroke="#c3c9d2" strokeWidth="3.5" strokeLinecap="round">
              <path d="M238 236 L196 228 M240 252 L200 254 M432 236 L474 228 M430 252 L470 254" />
            </g>
            {/* Vòng cổ + chuông */}
            <path d="M272 282 q58 26 116 0 l-4 16 q-54 20 -108 0 z" fill="#ef6461" />
            <circle cx="330" cy="302" r="11" fill="#ffd94d" stroke="#e0aa3e" strokeWidth="3" />
          </g>

          {/* Bát thức ăn trước mặt */}
          <g>
            <ellipse cx="330" cy="428" rx="64" ry="14" fill="#e0aa3e" opacity=".35" />
            <path d="M272 402 h116 l-12 30 q-46 12 -92 0 z" fill="#ffd94d" stroke="#e0aa3e" strokeWidth="3" />
            <ellipse cx="330" cy="402" rx="58" ry="12" fill="#ffe89a" />
            <g fill="#a9713f">
              <circle className="ps-kibble ps-kibble--1" cx="306" cy="398" r="7" />
              <circle className="ps-kibble ps-kibble--2" cx="330" cy="394" r="8" />
              <circle className="ps-kibble ps-kibble--3" cx="354" cy="398" r="7" />
            </g>
            <path d="M318 420 q6 -8 12 0 q6 -8 12 0" stroke="#e0aa3e" strokeWidth="3.5" fill="none" strokeLinecap="round" />
          </g>
        </g>
      </svg>

      <div className="pet-stage__bubble">{speech}</div>
      {cuddling && (
        <>
          <span className="pet-stage__heart pet-stage__heart--1" aria-hidden="true">♥</span>
          <span className="pet-stage__heart pet-stage__heart--2" aria-hidden="true">♥</span>
          <span className="pet-stage__heart pet-stage__heart--3" aria-hidden="true">♥</span>
        </>
      )}
    </div>
  );
}
