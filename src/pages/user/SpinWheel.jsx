import { useState, useEffect, useCallback, useRef, useMemo } from "react";
import { Ban, CheckCircle2, Clover, Coins, Dices, Loader2, PartyPopper, ShipWheel, Trophy } from "lucide-react";
import { gardenService, walletService, gameConfigStore } from "../../services/api.js";
import { taskService, trackTaskEvent } from "../../services/taskService.js";
import { Loader, Modal } from "../../components/ui";
import StudentPageHeader from "../../components/student/StudentPageHeader.jsx";
import { SPIN_WHEEL_SEGMENTS, SPIN_WHEEL_CONFIG_KEY, normalizeSpinSegments } from "../../lib/spinWheel.js";
// Optional: nếu muốn confetti, cài đặt canvas-confetti và import
// import confetti from "canvas-confetti";

// Ô thưởng/weight: admin sửa ở /dashboard/spin-wheel, lưu server
// (game-configs/spin-wheel); chưa có bản lưu thì dùng mặc định dùng chung.

const RIM_LIGHT_COUNT = 16;

function getWeightedRandomIndex(segments) {
  const totalWeight = segments.reduce((s, seg) => s + seg.weight, 0);
  let r = Math.random() * totalWeight;
  for (let i = 0; i < segments.length; i++) {
    r -= segments[i].weight;
    if (r <= 0) return i;
  }
  return 0;
}

// Text on the lower half of a circle reads upside-down if it is simply
// rotated to the segment's angle. Flip those by 180° so every label on
// the wheel stays horizontal and equally readable, all at the same
// distance from the center.
function getReadableRotation(i, segmentAngle) {
  const raw = (i + 0.5) * segmentAngle;
  const normalized = ((raw % 360) + 360) % 360;
  return normalized > 90 && normalized < 270 ? raw + 180 : raw;
}

// Keep every label visually the same weight: longer strings (like
// "THẮNG LỚN!") shrink slightly so no segment looks bigger or bolder
// than its neighbors.
function getLabelFontSize(label) {
  if (label.length > 10) return 7.5;
  if (label.length > 7) return 8.5;
  return 9.5;
}

export default function SpinWheel({ userAuth, onBack, showToast }) {
  const [loading, setLoading] = useState(true);
  const [spinning, setSpinning] = useState(false);
  const [rotation, setRotation] = useState(0);
  const [result, setResult] = useState(null);
  const [spinsLeft, setSpinsLeft] = useState(0);
  const [taskSpins, setTaskSpins] = useState(0);
  const [bonusSpins, setBonusSpins] = useState(0);
  const [coins, setCoins] = useState(0);
  const [segments, setSegments] = useState(SPIN_WHEEL_SEGMENTS);
  const segmentAngle = 360 / segments.length;
  const rareSegment = segments.find((seg) => seg.rarity === "rare");
  const wheelRef = useRef(null);

  const stars = useMemo(() =>
    Array.from({ length: 30 }, (_, i) => ({
      w: (((i * 7 + 3) % 11) / 11) * 3 + 1,
      h: (((i * 13 + 5) % 11) / 11) * 3 + 1,
      top: ((i * 17 + 2) % 100),
      left: ((i * 23 + 7) % 100),
      opacity: (((i * 11 + 1) % 11) / 11) * 0.5 + 0.2,
      dur: (((i * 3 + 5) % 11) / 11) * 4 + 3,
      delay: (((i * 7 + 2) % 11) / 11) * 5,
    })), []
  );

  const load = useCallback(async () => {
    if (!userAuth?.user) { setLoading(false); return; }
    try {
      const [taskData, coinData, invData, spinCfg] = await Promise.all([
        taskService.getTasks("DAILY").catch(() => ({ tasks: [] })),
        walletService.get().catch(() => ({ coins: 0 })),
        gardenService.getInventory().catch(() => ({ bonusSpins: 0 })),
        gameConfigStore.get(SPIN_WHEEL_CONFIG_KEY).catch(() => null),
      ]);
      setSegments(normalizeSpinSegments(spinCfg?.config?.values));
      const bonus = Math.max(0, Number(invData?.bonusSpins) || 0);
      setBonusSpins(bonus);
      const taskList = taskData?.tasks || [];
      setCoins(coinData?.coins || 0);

      const spinTask = taskList.find(t => t.code === "SPIN_WHEEL");
      const daily = spinTask ? (spinTask.spinsLeft ?? Math.max(0, spinTask.target - (spinTask.progress || 0))) : 0;
      setTaskSpins(daily);
      setSpinsLeft(daily + bonus);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [userAuth]);

  useEffect(() => { load(); }, [load]);

  const handleSpin = async () => {
    if (spinning || spinsLeft <= 0) return;
    if (taskSpins <= 0 && bonusSpins > 0) {
      try {
        const consumed = await gardenService.consumeBonusSpin();
        if (!consumed?.consumed) { showToast?.("Vé vòng quay đã hết", "error"); await load(); return; }
        setBonusSpins(consumed.bonusSpins || 0);
      } catch { showToast?.("Không dùng được vé vòng quay", "error"); return; }
    }
    setSpinning(true);
    setResult(null);

    const winIndex = getWeightedRandomIndex(segments);
    const seg = segments[winIndex];

    const targetAngle = 360 - (winIndex * segmentAngle + segmentAngle / 2);
    const fullSpins = 5 + Math.floor(Math.random() * 3);
    const finalRotation = rotation + fullSpins * 360 + targetAngle - (rotation % 360);

    setRotation(finalRotation);

    setTimeout(async () => {
      setSpinsLeft((n) => Math.max(0, n - 1));
      if (taskSpins > 0) setTaskSpins((n) => Math.max(0, n - 1));
      setResult(seg);

      if (seg.coins > 0) {
        try {
          await walletService.addCoins(seg.coins);
          setCoins(c => c + seg.coins);
          if (seg.jackpot) {
            showToast?.(`🏆 PHẦN THƯỞNG HIẾM! +${seg.coins} xu!`, "success");
          } else {
            showToast?.(`🎉 +${seg.coins} xu!`, "success");
          }
        } catch {
          showToast?.("Lỗi cập nhật xu", "error");
        }
      } else {
        showToast?.("Chúc bạn may mắn lần sau!", "info");
      }

      try {
        const res = await trackTaskEvent("SPIN", {});
        const spinTask = res?.completedTasks?.find(t => t.code === "SPIN_WHEEL");
        if (spinTask) {
          const daily = spinTask.spinsLeft ?? Math.max(0, spinTask.target - (spinTask.progress || 0));
          setTaskSpins(daily);
          setSpinsLeft(daily + Math.max(0, bonusSpins - (taskSpins <= 0 ? 1 : 0)));
        }
      } catch { /* ignore */ }

      setSpinning(false);
    }, 4500);
  };

  if (loading) return <Loader label="Đang tải..." />;

  if (!userAuth?.user) {
    return (
      <div className="flex-1 flex items-center justify-center px-6">
        <div className="text-center">
          <div className="mb-4 flex justify-center text-amber-400"><Dices className="w-12 h-12" /></div>
          <p className="text-[#8A7C63] text-sm mb-4">Vui lòng đăng nhập để quay thưởng</p>
          <button onClick={onBack} className="px-6 py-2 rounded-xl bg-teal text-white font-semibold text-sm">← Quay lại</button>
        </div>
      </div>
    );
  }

  const wheelSize = 300;
  const cx = wheelSize / 2;
  const cy = wheelSize / 2;
  const r = wheelSize / 2 - 8;
  const outerSize = wheelSize + 40;

  return (
    <div
      className="flex-1 flex flex-col items-center overflow-y-auto relative"
      style={{
        background: "radial-gradient(circle at 30% 20%, #3A2A6A 0%, #1A0F3A 50%, #0B0620 100%)",
        minHeight: "100vh",
      }}
    >
      {/* Hiệu ứng sao lấp lánh (tạo vài chấm nhỏ) */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        {stars.map((s, i) => (
          <div
            key={i}
            className="absolute rounded-full bg-white"
            style={{
              width: s.w + "px",
              height: s.h + "px",
              top: s.top + "%",
              left: s.left + "%",
              opacity: s.opacity,
              animation: `twinkle ${s.dur}s infinite alternate`,
              animationDelay: s.delay + "s",
            }}
          />
        ))}
      </div>

      <div className="w-full px-4 pt-5 relative z-10" style={{ background: "rgba(255,255,255,0.06)", backdropFilter: "blur(8px)", borderBottom: "1px solid rgba(255,255,255,0.08)" }}>
        <StudentPageHeader
          title="Vòng Quay May Mắn"
          subtitle={`Quay để nhận xu thưởng · ô HIẾM +${rareSegment?.coins ?? 100} xu rất khó trúng`}
          onBack={onBack}
          tone="dark"
          className="mb-3"
          actions={(
            <span className="px-3 py-1 rounded-full flex items-center gap-1 font-mono text-xs" style={{ background: "rgba(255,255,255,0.08)", color: "#F4B942", fontWeight: 600 }}>
              <Coins className="w-4 h-4" /> {coins.toLocaleString()}
            </span>
          )}
        />
      </div>

      {/* Wheel */}
      <div className="flex flex-col items-center py-6 gap-4 relative z-10 w-full">
        <div className="relative" style={{ width: outerSize, height: outerSize }}>
          {/* Glow ring */}
          <div
            className="absolute inset-0 rounded-full"
            style={{
              boxShadow: "0 0 40px rgba(244,185,66,0.3), 0 0 80px rgba(244,185,66,0.15)",
            }}
          />

          {/* Marquee rim lights - carnival bulbs chasing around the frame */}
          <div className="absolute inset-0 pointer-events-none" style={{ zIndex: 5 }}>
            {[...Array(RIM_LIGHT_COUNT)].map((_, i) => {
              const angle = (i / RIM_LIGHT_COUNT) * 360 - 90;
              const radius = outerSize / 2 - 5;
              const bx = outerSize / 2 + radius * Math.cos((angle * Math.PI) / 180);
              const by = outerSize / 2 + radius * Math.sin((angle * Math.PI) / 180);
              return (
                <div
                  key={`bulb-${i}`}
                  className="absolute rounded-full"
                  style={{
                    width: 6,
                    height: 6,
                    left: bx - 3,
                    top: by - 3,
                    background: i % 2 === 0 ? "#FFD700" : "#fff8dc",
                    boxShadow: "0 0 6px 2px rgba(255,215,0,0.65)",
                    animation: "bulbGlow 1.3s infinite",
                    animationDelay: `${(i % 8) * 0.16}s`,
                  }}
                />
              );
            })}
          </div>

          {/* Outer rim frame */}
          <div
            className="absolute rounded-full"
            style={{
              inset: 12,
              border: "3px solid transparent",
              background:
                "linear-gradient(#1D2E4A, #1D2E4A) padding-box, linear-gradient(135deg, #F4B942, #E4572E) border-box",
              zIndex: 1,
            }}
          />

          {/* Pointer - đẹp hơn với bóng đổ */}
          <div className="absolute left-1/2 -translate-x-1/2 z-20" style={{ top: -4 }}>
            <div
              style={{
                width: 0,
                height: 0,
                borderLeft: "15px solid transparent",
                borderRight: "15px solid transparent",
                borderTop: "30px solid #FFD700",
                filter: "drop-shadow(0 4px 8px rgba(255,215,0,0.6))",
              }}
            />
            <div
              className="absolute rounded-full"
              style={{
                width: 10,
                height: 10,
                left: "50%",
                top: -6,
                transform: "translateX(-50%)",
                background: "radial-gradient(circle at 35% 30%, #fff7d6, #FFD700 60%, #c98f00)",
                boxShadow: "0 2px 4px rgba(0,0,0,0.35)",
              }}
            />
          </div>

          {/* SVG Wheel */}
          <svg
            ref={wheelRef}
            width={wheelSize}
            height={wheelSize}
            viewBox={`0 0 ${wheelSize} ${wheelSize}`}
            className="absolute left-[20px] top-[20px]"
            style={{
              transform: `rotate(${rotation}deg)`,
              transition: spinning ? "transform 4.5s cubic-bezier(0.12, 0.67, 0.1, 1)" : "none",
              filter: "drop-shadow(0 0 20px rgba(0,0,0,0.5))",
              zIndex: 2,
            }}
          >
            <defs>
              {segments.map((seg, i) => (
                <linearGradient key={`grad-${i}`} id={`grad-${i}`} x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor={seg.color} stopOpacity="0.95" />
                  <stop offset="100%" stopColor={seg.color} stopOpacity="0.65" />
                </linearGradient>
              ))}
              <linearGradient id="centerStroke" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#F4B942" />
                <stop offset="100%" stopColor="#E4572E" />
              </linearGradient>
              <radialGradient id="hubFill" cx="35%" cy="30%" r="75%">
                <stop offset="0%" stopColor="#33456b" />
                <stop offset="100%" stopColor="#1D2E4A" />
              </radialGradient>
            </defs>

            {/* Outer decorative ring */}
            <circle cx={cx} cy={cy} r={r + 3} fill="none" stroke="url(#centerStroke)" strokeWidth="2" opacity="0.8" />

            {segments.map((seg, i) => {
              const startAngle = (i * segmentAngle - 90) * (Math.PI / 180);
              const endAngle = ((i + 1) * segmentAngle - 90) * (Math.PI / 180);
              const x1 = cx + r * Math.cos(startAngle);
              const y1 = cy + r * Math.sin(startAngle);
              const x2 = cx + r * Math.cos(endAngle);
              const y2 = cy + r * Math.sin(endAngle);
              const largeArc = segmentAngle > 180 ? 1 : 0;
              const midAngle = ((i + 0.5) * segmentAngle - 90) * (Math.PI / 180);
              const iconR = r * 0.58;
              const textR = r * 0.78;
              const ix = cx + iconR * Math.cos(midAngle);
              const iy = cy + iconR * Math.sin(midAngle);
              const tx = cx + textR * Math.cos(midAngle);
              const ty = cy + textR * Math.sin(midAngle);
              const labelRotation = getReadableRotation(i, segmentAngle);

              return (
                <g key={seg.id}>
                  <path
                    d={`M${cx},${cy} L${x1},${y1} A${r},${r} 0 ${largeArc},1 ${x2},${y2} Z`}
                    fill={`url(#grad-${i})`}
                    stroke="rgba(255,255,255,0.22)"
                    strokeWidth="2"
                  />
                  <text
                    x={ix}
                    y={iy}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    transform={`rotate(${labelRotation}, ${ix}, ${iy})`}
                    fontSize="15"
                    style={{ textShadow: "0 2px 6px rgba(0,0,0,0.4)" }}
                  >
                    {seg.icon}
                  </text>
                  <text
                    x={tx}
                    y={ty}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    transform={`rotate(${labelRotation}, ${tx}, ${ty})`}
                    fill="#fff"
                    fontSize={getLabelFontSize(seg.label)}
                    fontWeight="700"
                    fontFamily="Poppins, sans-serif"
                    style={{ textShadow: "0 1px 4px rgba(0,0,0,0.55)" }}
                  >
                    {seg.label}
                  </text>
                </g>
              );
            })}

            {/* Glass sheen for depth */}
            <ellipse
              cx={cx - r * 0.18}
              cy={cy - r * 0.38}
              rx={r * 0.55}
              ry={r * 0.22}
              fill="rgba(255,255,255,0.12)"
            />

            {/* Center hub – đẹp hơn với gradient và bóng bóng */}
            <circle cx={cx} cy={cy} r={34} fill="url(#hubFill)" stroke="url(#centerStroke)" strokeWidth="5" />
            <circle cx={cx - 8} cy={cy - 10} r={10} fill="rgba(255,255,255,0.15)" />
            <text x={cx} y={cy + 2} textAnchor="middle" dominantBaseline="middle" fill="#F4B942" fontSize="12" fontWeight="800" fontFamily="Poppins, sans-serif">
              QUAY
            </text>
          </svg>
        </div>

        {/* Spin button - có hiệu ứng pulse */}
        <button
          onClick={handleSpin}
          disabled={spinning || spinsLeft <= 0}
          className={`
            font-bold text-lg px-12 py-4 rounded-full text-white
            transition-all duration-200 active:scale-95
            ${spinning || spinsLeft <= 0 ? "opacity-40 cursor-not-allowed" : "animate-pulse-glow"}
          `}
          style={{
            background: "linear-gradient(135deg, #F4B942, #E4572E)",
            boxShadow: spinning || spinsLeft <= 0 ? "none" : "0 8px 20px rgba(228,87,46,0.4)",
            fontFamily: "Poppins, sans-serif",
          }}
        >
          {spinning ? (
            <span className="inline-flex items-center gap-2"><Loader2 className="w-5 h-5 animate-spin" /> Đang quay...</span>
          ) : spinsLeft > 0 ? (
            <span className="inline-flex items-center gap-2"><ShipWheel className="w-5 h-5" /> QUAY NGAY!</span>
          ) : (
            <span className="inline-flex items-center gap-2"><Ban className="w-5 h-5" /> Hết lượt</span>
          )}
        </button>

        {/* Info cards */}
        <div className="text-center space-y-3 mt-2 w-full max-w-xs px-4">
          {spinsLeft > 0 ? (
            <div
              className="px-5 py-3 rounded-2xl text-sm backdrop-blur-md"
              style={{
                background: "rgba(74,222,128,0.10)",
                border: "1px solid rgba(74,222,128,0.25)",
                color: "#4ade80",
                boxShadow: "0 4px 12px rgba(74,222,128,0.08)",
              }}
            >
              <CheckCircle2 className="mr-1 inline h-4 w-4" /> Bạn có <strong>{spinsLeft} lượt</strong> quay hôm nay!
            </div>
          ) : (
            <div
              className="px-5 py-3 rounded-2xl text-sm backdrop-blur-md"
              style={{
                background: "rgba(251,191,36,0.10)",
                border: "1px solid rgba(251,191,36,0.25)",
                color: "#fbbf24",
                boxShadow: "0 4px 12px rgba(251,191,36,0.08)",
              }}
            >
              <Ban className="mr-1 inline h-4 w-4" /> Hết lượt quay — quay lại ngày mai!
            </div>
          )}
          <div className="text-xs" style={{ color: "rgba(255,255,255,0.3)" }}>
            <Trophy className="mr-1 inline h-3.5 w-3.5" /> Ô may mắn — Thắng lớn +{rareSegment?.coins ?? 100} xu (cực hiếm!)
          </div>
        </div>

        {/* Result popup - đẹp hơn với blur và hiệu ứng bật */}
        {result && (
          <Modal
            onClose={() => setResult(null)}
            unstyled
            overlayClassName="bg-black/60 backdrop-blur-lg px-4"
            contentClassName="rounded-3xl p-8 text-center max-w-sm w-full transform transition-all duration-300 scale-100 opacity-100"
            contentStyle={{
              background: "linear-gradient(145deg, #ffffff, #f5f5f5)",
              boxShadow: "0 20px 60px rgba(0,0,0,0.5)",
              animation: "popIn 0.4s cubic-bezier(0.34, 1.56, 0.64, 1)",
            }}
          >
              <div className="text-6xl mb-4">{result.icon}</div>
              <h3
                className="text-2xl font-bold mb-2"
                style={{ color: "#20283A", fontFamily: "Poppins, sans-serif" }}
              >
                {result.jackpot ? (
                  <span className="inline-flex items-center gap-2"><Trophy className="w-6 h-6" /> THẮNG LỚN!</span>
                ) : result.coins > 0 ? (
                  <span className="inline-flex items-center gap-2"><PartyPopper className="w-6 h-6" /> Chúc mừng!</span>
                ) : (
                  <span className="inline-flex items-center gap-2"><Clover className="w-6 h-6" /> Chúc may mắn!</span>
                )}
              </h3>
              <p
                className="text-xl font-bold mb-1"
                style={{ color: result.color, fontFamily: "JetBrains Mono, monospace" }}
              >
                {result.label}
              </p>
              {result.coins > 0 && (
                <p className="text-sm mb-5" style={{ color: "#888" }}>
                  +{result.coins} xu đã được cộng vào tài khoản
                </p>
              )}
              <button
                onClick={() => setResult(null)}
                className="px-8 py-3 rounded-full text-white font-semibold text-sm transition hover:scale-105 active:scale-95"
                style={{
                  background: "linear-gradient(135deg, #1B998B, #0F6E63)",
                  boxShadow: "0 4px 12px rgba(27,153,139,0.4)",
                }}
              >
                Đóng
              </button>
          </Modal>
        )}
      </div>

      {/* Inject keyframe animations into document */}
      <style>{`
        @keyframes twinkle {
          0% { opacity: 0.1; transform: scale(0.8); }
          100% { opacity: 0.9; transform: scale(1.2); }
        }
        @keyframes pulse-glow {
          0% { box-shadow: 0 0 0 0 rgba(244,185,66,0.6); }
          70% { box-shadow: 0 0 0 15px rgba(244,185,66,0); }
          100% { box-shadow: 0 0 0 0 rgba(244,185,66,0); }
        }
        .animate-pulse-glow {
          animation: pulse-glow 1.5s infinite;
        }
        @keyframes popIn {
          0% { transform: scale(0.8); opacity: 0; }
          100% { transform: scale(1); opacity: 1; }
        }
        @keyframes bulbGlow {
          0%, 100% { opacity: 0.35; transform: scale(0.85); }
          50% { opacity: 1; transform: scale(1.15); }
        }
      `}</style>
    </div>
  );
}
