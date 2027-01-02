// Cấu hình vòng quay may mắn — NGUỒN DUY NHẤT dùng chung cho trang học
// sinh (pages/user/SpinWheel.jsx) và trang quản trị
// (pages/teacher/SpinWheelAdmin.jsx). Admin sửa nhãn/xu/weight/màu/ảnh
// ở trang quản trị → lưu server qua PUT /api/game-configs/spin-wheel
// (server validate ở lib/gameConfigValidators.js); bản dưới đây là mặc
// định khi server chưa có bản lưu hoặc bản lưu không hợp lệ.
//
// PLAY_23 là nhiệm vụ phần thưởng HIẾM gắn với ô jackpot: dữ liệu cũ có
// thể còn tên mã thô "PLAY_23" + thưởng 1.000.000 xu — mọi bề mặt hiển
// thị phải chuẩn hoá qua normalizeRareTask() (server cũng chuẩn hoá ở
// taskEngineService: taskDisplayName/cappedTaskReward).

export const RARE_TASK_CODE = "PLAY_23";
export const RARE_TASK_NAME = "Phần thưởng hiếm — Thắng lớn vòng quay";
export const RARE_TASK_DESCRIPTION = "Phần thưởng hiếm, rất khó quay trúng ở vòng quay may mắn";
export const RARE_TASK_REWARD_COIN = 100;

export const SPIN_WHEEL_SEGMENTS = [
  { id: "coin_5", label: "+5 Xu", coins: 5, color: "#4ade80", icon:"/educational-games/spin-coin-5.svg",image:"/educational-games/spin-coin-5.svg",imageUrl:"/educational-games/spin-coin-5.svg", weight: 25 },
  { id: "coin_10", label: "+10 Xu", coins: 10, color: "#38bdf8", icon:"/educational-games/spin-coin-10.svg",image:"/educational-games/spin-coin-10.svg",imageUrl:"/educational-games/spin-coin-10.svg", weight: 20 },
  { id: "coin_15", label: "+15 Xu", coins: 15, color: "#a78bfa", icon:"/educational-games/spin-coin-15.svg",image:"/educational-games/spin-coin-15.svg",imageUrl:"/educational-games/spin-coin-15.svg", weight: 15 },
  { id: "coin_20", label: "+20 Xu", coins: 20, color: "#f472b6", icon:"/educational-games/spin-coin-20.svg",image:"/educational-games/spin-coin-20.svg",imageUrl:"/educational-games/spin-coin-20.svg", weight: 12 },
  { id: "coin_30", label: "+30 Xu", coins: 30, color: "#fbbf24", icon:"/educational-games/spin-coin-30.svg",image:"/educational-games/spin-coin-30.svg",imageUrl:"/educational-games/spin-coin-30.svg", weight: 8 },
  { id: "coin_50", label: "+50 Xu", coins: 50, color: "#f97316", icon:"/educational-games/spin-coin-50.svg",image:"/educational-games/spin-coin-50.svg",imageUrl:"/educational-games/spin-coin-50.svg", weight: 5 },
  { id: "play_23", label: "HIẾM +100 Xu", coins: 100, color: "#ef4444", icon:"/educational-games/spin-rare-100.svg",image:"/educational-games/spin-rare-100.svg",imageUrl:"/educational-games/spin-rare-100.svg", weight: 0.2, jackpot: true, rarity: "rare" },
  { id: "coin_0", label: "May mắn!", coins: 0, color: "#6b7280", icon:"/educational-games/spin-lucky.svg",image:"/educational-games/spin-lucky.svg",imageUrl:"/educational-games/spin-lucky.svg", weight: 14 },
];

export const SPIN_WHEEL_TOTAL_WEIGHT = SPIN_WHEEL_SEGMENTS.reduce((sum, seg) => sum + seg.weight, 0);

/** Key cấu hình server (GET/PUT /api/game-configs/<key>). */
export const SPIN_WHEEL_CONFIG_KEY = "spin-wheel";

/**
 * Chuẩn hoá cấu hình vòng quay đọc từ server: đúng 8 ô, đúng id/thứ tự
 * như mặc định, ô HIẾM cố định 100 xu. Sai bất kỳ ô nào → trả mặc định
 * nguyên bộ (không trộn nửa vời khiến xác suất lệch khỏi admin đã xem).
 */
export function normalizeSpinSegments(values) {
  const list = values?.segments;
  if (!Array.isArray(list) || list.length !== SPIN_WHEEL_SEGMENTS.length) return SPIN_WHEEL_SEGMENTS;
  const out = [];
  for (let i = 0; i < SPIN_WHEEL_SEGMENTS.length; i++) {
    const base = SPIN_WHEEL_SEGMENTS[i];
    const seg = list[i] || {};
    const coins = Number(seg.coins);
    const weight = Number(seg.weight);
    if (seg.id !== base.id) return SPIN_WHEEL_SEGMENTS;
    if (!String(seg.label || "").trim()) return SPIN_WHEEL_SEGMENTS;
    if (!Number.isInteger(coins) || coins < 0 || coins > 1000) return SPIN_WHEEL_SEGMENTS;
    if (base.rarity === "rare" && coins !== RARE_TASK_REWARD_COIN) return SPIN_WHEEL_SEGMENTS;
    if (!Number.isFinite(weight) || weight <= 0 || weight > 1000) return SPIN_WHEEL_SEGMENTS;
    if (!/^#[0-9a-fA-F]{6}$/.test(String(seg.color || ""))) return SPIN_WHEEL_SEGMENTS;
    out.push({
      ...base,
      label: String(seg.label).trim().slice(0, 30),
      coins, weight,
      color: String(seg.color),
      image: validSpinImage(seg.image || seg.imageUrl || seg.icon) ? String(seg.image || seg.imageUrl || seg.icon).trim() : base.image,
      icon: validSpinImage(seg.image || seg.imageUrl || seg.icon) ? String(seg.image || seg.imageUrl || seg.icon).trim() : base.image,
      imageUrl: validSpinImage(seg.image || seg.imageUrl || seg.icon) ? String(seg.image || seg.imageUrl || seg.icon).trim() : base.image,
    });
  }
  return out;
}

/** Ảnh ô thưởng: URL Thư viện ảnh (http) hoặc tên file ảnh hệ thống trong public/. */
export function validSpinImage(value) {
  const v = String(value || "").trim();
  return /^https?:\/\/[^\s]{4,500}$/.test(v) || /^[a-zA-Z0-9._/-]{1,200}\.(svg|png|webp|jpg|jpeg)$/.test(v);
}
export function spinSegmentImage(seg) {
  const v = String(seg?.image || seg?.imageUrl || seg?.icon || "").trim();
  if (!v) return spinSegmentFallback(seg);
  if (/^(https?:)?\/\//.test(v) || v.startsWith("data:") || v.startsWith("blob:")) return v;
  const base = (typeof import.meta !== "undefined" && import.meta.env && import.meta.env.BASE_URL) || "/educational-games/";
  const cleanBase = base.endsWith("/") ? base : `${base}/`;
  if (v.startsWith(cleanBase)) return v;
  // Bản lưu cũ/API cũ trả "/spin-coin-5.svg" thiếu tiền tố base
  // "/educational-games/" nên trình duyệt gọi gốc domain → 404 ảnh vỡ.
  return `${cleanBase}${v.replace(/^\/+/, "").replace(/^educational-games\//, "")}`;
}
/** Ảnh mặc định theo ô, dùng khi ảnh tuỳ chỉnh lỗi tải (onError). */
export function spinSegmentFallback(seg) {
  const base = (typeof import.meta !== "undefined" && import.meta.env && import.meta.env.BASE_URL) || "/educational-games/";
  const cleanBase = base.endsWith("/") ? base : `${base}/`;
  const fallback = SPIN_WHEEL_SEGMENTS.find((item) => item.id === seg?.id) || SPIN_WHEEL_SEGMENTS[0];
  return `${cleanBase}${String(fallback.image).replace(/^\/+/, "").replace(/^educational-games\//, "")}`;
}
export function handleSpinImageError(seg) {
  return (event) => {
    const fallback = spinSegmentFallback(seg);
    if (event.currentTarget.src !== new URL(fallback, window.location.origin).href) event.currentTarget.src = fallback;
  };
}

export function spinTotalWeight(segments) {
  return (segments || []).reduce((sum, seg) => sum + (Number(seg.weight) || 0), 0);
}

export function isRareTask(task) {
  return task?.code === RARE_TASK_CODE || task?.rarity === "rare";
}

/**
 * Chuẩn hoá nhiệm vụ PLAY_23 legacy cho hiển thị/quản trị: tên rõ hiếm,
 * thưởng đúng 100 xu, rarity "rare", bỏ cảnh báo vượt trần của dữ liệu cũ
 * (1.000.000 xu không còn là mức thưởng thật). Nhiệm vụ khác giữ nguyên.
 */
export function normalizeRareTask(task) {
  if (!task || task.code !== RARE_TASK_CODE) return task;
  return {
    ...task,
    name: RARE_TASK_NAME,
    description: RARE_TASK_DESCRIPTION,
    rewardCoin: RARE_TASK_REWARD_COIN,
    rarity: "rare",
    rewardWarnings: [],
  };
}

export function taskDisplayName(task) {
  return normalizeRareTask(task)?.name || task?.code || "Nhiệm vụ";
}

export function normalizeSpinConfig(values){const roles=Array.isArray(values?.eligibleRoles)?values.eligibleRoles.filter(r=>["student","teacher","parent","admin"].includes(r)):["student"];return{enabled:values?.enabled!==false,dailySpins:Number.isInteger(values?.dailySpins)?Math.min(20,Math.max(0,values.dailySpins)):3,eligibleRoles:roles.length?roles:["student"]};}
