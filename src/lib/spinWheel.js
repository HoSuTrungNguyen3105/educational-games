// Cấu hình vòng quay may mắn — NGUỒN DUY NHẤT dùng chung cho trang học
// sinh (pages/user/SpinWheel.jsx) và trang quản trị
// (pages/teacher/SpinWheelAdmin.jsx). Trước đây ô thưởng/weight nằm cứng
// trong trang học sinh nên admin không xem được; chưa có API cấu hình
// vòng quay ở server, nên sửa ô thưởng vẫn là sửa file này (admin chỉ xem).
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
  { id: "coin_5", label: "+5 Xu", coins: 5, color: "#4ade80", icon: "🪙", weight: 25 },
  { id: "coin_10", label: "+10 Xu", coins: 10, color: "#38bdf8", icon: "💰", weight: 20 },
  { id: "coin_15", label: "+15 Xu", coins: 15, color: "#a78bfa", icon: "💎", weight: 15 },
  { id: "coin_20", label: "+20 Xu", coins: 20, color: "#f472b6", icon: "🎁", weight: 12 },
  { id: "coin_30", label: "+30 Xu", coins: 30, color: "#fbbf24", icon: "👑", weight: 8 },
  { id: "coin_50", label: "+50 Xu", coins: 50, color: "#f97316", icon: "🌟", weight: 5 },
  { id: "play_23", label: "HIẾM +100 Xu", coins: 100, color: "#ef4444", icon: "🏆", weight: 0.2, jackpot: true, rarity: "rare" },
  { id: "coin_0", label: "May mắn!", coins: 0, color: "#6b7280", icon: "🍀", weight: 14 },
];

export const SPIN_WHEEL_TOTAL_WEIGHT = SPIN_WHEEL_SEGMENTS.reduce((sum, seg) => sum + seg.weight, 0);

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
