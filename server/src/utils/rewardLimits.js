// Trần thưởng dùng chung để cấu hình lỗi/test không phát xu/XP vô hạn.
// Dữ liệu production cũ vượt trần KHÔNG bị tự sửa/xoá: admin thấy cảnh báo
// trong danh sách/thống kê và tự quyết định chỉnh hoặc tắt cấu hình.
export const REWARD_LIMITS = {
  taskCoin: 1000,
  taskXp: 1000,
  taskTarget: 10000,
  plantHarvestCoin: 5000,
  plantSeedPrice: 5000,
  parentGoalCoin: 5000,
};

export function validateRewardNumber(value, { label, min = 0, max, integer = true } = {}) {
  const n = Number(value);
  if (!Number.isFinite(n) || (integer && !Number.isInteger(n)) || n < min || n > max) {
    const error = new Error(`${label} phải là số nguyên từ ${min.toLocaleString("vi-VN")} đến ${max.toLocaleString("vi-VN")}`);
    error.status = 400;
    error.statusCode = 400;
    throw error;
  }
  return n;
}

export function rewardWarningsForTask(task = {}) {
  const warnings = [];
  if (Number(task.rewardCoin) > REWARD_LIMITS.taskCoin) {
    warnings.push(`Thưởng ${Number(task.rewardCoin).toLocaleString("vi-VN")} xu vượt trần ${REWARD_LIMITS.taskCoin.toLocaleString("vi-VN")} xu`);
  }
  if (Number(task.rewardXp) > REWARD_LIMITS.taskXp) {
    warnings.push(`Thưởng ${Number(task.rewardXp).toLocaleString("vi-VN")} XP vượt trần ${REWARD_LIMITS.taskXp.toLocaleString("vi-VN")} XP`);
  }
  if (Number(task.coinReward) > REWARD_LIMITS.taskCoin) {
    warnings.push(`Thưởng ${Number(task.coinReward).toLocaleString("vi-VN")} xu vượt trần ${REWARD_LIMITS.taskCoin.toLocaleString("vi-VN")} xu`);
  }
  if (Number(task.target) > REWARD_LIMITS.taskTarget) {
    warnings.push(`Mục tiêu ${Number(task.target).toLocaleString("vi-VN")} vượt trần ${REWARD_LIMITS.taskTarget.toLocaleString("vi-VN")}`);
  }
  return warnings;
}

export function rewardWarningsForPlantType(type = {}) {
  const warnings = [];
  if (Number(type.harvestCoin) > REWARD_LIMITS.plantHarvestCoin) {
    warnings.push(`Thu hoạch ${Number(type.harvestCoin).toLocaleString("vi-VN")} xu vượt trần ${REWARD_LIMITS.plantHarvestCoin.toLocaleString("vi-VN")} xu`);
  }
  if (Number(type.seedPrice) > REWARD_LIMITS.plantSeedPrice) {
    warnings.push(`Giá hạt ${Number(type.seedPrice).toLocaleString("vi-VN")} xu vượt trần ${REWARD_LIMITS.plantSeedPrice.toLocaleString("vi-VN")} xu`);
  }
  return warnings;
}
