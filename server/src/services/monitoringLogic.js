// services/monitoringLogic.js
//
// Logic THUẦN của giám sát hệ thống (mục 16): ngưỡng mặc định + khoảng kẹp,
// đánh giá một mẫu có vượt ngưỡng không, quyết định vòng đời cảnh báo
// (tạo/cập nhật/đóng/mở lại — chống spam trùng), tóm tắt độ trễ request và
// gộp mẫu khi vẽ biểu đồ lịch sử dài.
//
// Cố ý KHÔNG import gì (không DB, không config) để harness kiểm chứng chạy
// được độc lập và để systemConfigService dùng chung khoảng kẹp ngưỡng khi
// whitelist cấu hình `monitoring.*` mà không tạo vòng import.

/** Ngưỡng mặc định — admin sửa được ở trang Giám sát hệ thống. */
export const MONITORING_DEFAULTS = {
  // Công tắc lấy mẫu định kỳ. Tắt = scheduler không ghi mẫu/cảnh báo mới
  // (lịch sử cũ vẫn xem được, vẫn tự tỉa theo TTL).
  enabled: true,
  // Chu kỳ lấy mẫu (giây). 60s × 7 ngày ≈ 10 nghìn mẫu — nhẹ cho Mongo.
  intervalSec: 60,
  // Độ trễ API p95 trong một chu kỳ (ms) vượt mức này → cảnh báo.
  apiLatencyMs: 800,
  // Độ trễ ping MongoDB (ms) vượt mức này → cảnh báo.
  dbLatencyMs: 300,
  // Heap đã dùng / heap tổng (%) vượt mức này → cảnh báo bộ nhớ.
  heapUsedPct: 85,
  // Tổng lỗi máy chủ (5xx) + lỗi client trong một chu kỳ vượt mức này → cảnh báo.
  errorCountPerInterval: 10,
  // Giữ lịch sử mẫu bao nhiêu ngày (tỉa chủ động mỗi chu kỳ + TTL dự phòng).
  retentionDays: 7,
  // Sau khi cảnh báo đóng, vượt lại trong khoảng này thì MỞ LẠI cảnh báo cũ
  // thay vì tạo cảnh báo mới — chống spam khi chỉ số dao động quanh ngưỡng.
  cooldownMin: 30,
};

/** Khoảng kẹp [min, max] cho từng ngưỡng số khi admin lưu cấu hình. */
export const MONITORING_RANGES = {
  intervalSec: [30, 3600],
  apiLatencyMs: [50, 60000],
  dbLatencyMs: [20, 30000],
  heapUsedPct: [10, 99],
  errorCountPerInterval: [1, 10000],
  retentionDays: [1, 30],
  cooldownMin: [0, 1440],
};

/**
 * Chuẩn hoá ngưỡng đọc từ cấu hình: thiếu/hỏng → mặc định, số bị kẹp trong
 * khoảng an toàn. Luôn trả đủ mọi khoá để tầng trên không phải kiểm tra null.
 */
export function normalizeThresholds(raw) {
  const src = raw && typeof raw === "object" ? raw : {};
  const out = { enabled: src.enabled !== false };
  for (const [key, [min, max]] of Object.entries(MONITORING_RANGES)) {
    const n = Number(src[key]);
    out[key] = Number.isFinite(n)
      ? Math.min(max, Math.max(min, Math.round(n)))
      : MONITORING_DEFAULTS[key];
  }
  return out;
}

/** Kẹp một giá trị ngưỡng đơn lẻ (dùng ở coerce của systemConfigService). */
export function clampThresholdValue(key, value) {
  const range = MONITORING_RANGES[key];
  if (!range) return value;
  const n = Number(value);
  if (!Number.isFinite(n)) return MONITORING_DEFAULTS[key];
  return Math.min(range[1], Math.max(range[0], Math.round(n)));
}

/**
 * Định nghĩa các chỉ số được cảnh báo. `value(sample)` trả số đo được hoặc
 * null khi KHÔNG đo được trong chu kỳ này (vd không có request nào, DB mất
 * kết nối) — null nghĩa là "chưa biết", không phải "đã hết vượt ngưỡng".
 */
export const MONITORING_METRICS = [
  {
    metric: "api_latency",
    label: "Độ trễ API (p95)",
    unit: "ms",
    thresholdKey: "apiLatencyMs",
    value: (s) => (s.apiP95Ms ?? s.apiAvgMs ?? null),
  },
  {
    metric: "db_latency",
    label: "Độ trễ cơ sở dữ liệu",
    unit: "ms",
    thresholdKey: "dbLatencyMs",
    value: (s) => (s.dbOk ? (s.dbLatencyMs ?? null) : null),
  },
  {
    metric: "db_down",
    label: "Mất kết nối cơ sở dữ liệu",
    unit: "",
    thresholdKey: null, // vượt = mất kết nối, không có ngưỡng số
    value: (s) => (s.dbOk ? 0 : 1),
  },
  {
    metric: "memory",
    label: "Bộ nhớ heap đã dùng",
    unit: "%",
    thresholdKey: "heapUsedPct",
    value: (s) => (s.heapUsedPct ?? null),
  },
  {
    metric: "errors",
    label: "Lỗi trong một chu kỳ",
    unit: "lỗi",
    thresholdKey: "errorCountPerInterval",
    // Lỗi client không đếm được (DB lỗi) thì chỉ tính lỗi máy chủ đã biết.
    value: (s) => (s.serverErrorCount ?? 0) + (s.clientErrorCount ?? 0),
  },
];

/**
 * Đánh giá một mẫu theo ngưỡng.
 * @returns {Array<{metric,label,unit,value,threshold,breached}>}
 *   breached: true = vượt, false = trong ngưỡng, null = không đo được
 *   (giữ nguyên trạng thái cảnh báo, không tự đóng/mở).
 */
export function evaluateBreaches(sample, thresholds) {
  const t = normalizeThresholds(thresholds);
  return MONITORING_METRICS.map((def) => {
    const raw = def.value(sample || {});
    const value = raw == null || !Number.isFinite(Number(raw)) ? null : Number(raw);
    const threshold = def.thresholdKey ? t[def.thresholdKey] : null;
    let breached;
    if (def.metric === "db_down") breached = value === 1;
    else if (value == null) breached = null;
    else breached = value > threshold;
    return { metric: def.metric, label: def.label, unit: def.unit, value, threshold, breached };
  });
}

/**
 * Quyết định vòng đời cảnh báo cho MỘT chỉ số — trái tim chống spam:
 *  - đang vượt + chưa có cảnh báo mở → "create" (hoặc "reopen" nếu cảnh báo
 *    gần nhất vừa đóng trong thời gian cooldown: dao động quanh ngưỡng chỉ
 *    là MỘT cảnh báo, không phải một dãy cảnh báo mới).
 *  - đang vượt + đã có cảnh báo mở → "update" (cập nhật đỉnh/lần thấy cuối,
 *    TUYỆT ĐỐI không tạo thêm bản ghi).
 *  - hết vượt + đang mở → "resolve".
 *  - không đo được (breached === null) → "none" (không đoán).
 *
 * @param {{open:object|null, lastResolved:object|null}} existing
 * @param {boolean|null} breached
 * @param {number} nowMs
 * @param {number} cooldownMs
 */
export function decideAlertAction(existing, breached, nowMs, cooldownMs) {
  if (breached == null) return "none";
  const open = existing?.open || null;
  if (breached) {
    if (open) return "update";
    const last = existing?.lastResolved || null;
    const resolvedAt = last?.resolvedAt ? new Date(last.resolvedAt).getTime() : NaN;
    if (Number.isFinite(resolvedAt) && cooldownMs > 0 && nowMs - resolvedAt < cooldownMs) {
      return "reopen";
    }
    return "create";
  }
  return open ? "resolve" : "none";
}

/** Tóm tắt độ trễ các request trong một chu kỳ: trung bình / p95 / lớn nhất. */
export function summarizeDurations(durations) {
  const list = (Array.isArray(durations) ? durations : [])
    .filter((d) => Number.isFinite(d) && d >= 0)
    .sort((a, b) => a - b);
  if (!list.length) return { count: 0, avgMs: null, p95Ms: null, maxMs: null };
  const sum = list.reduce((a, d) => a + d, 0);
  // p95 theo nearest-rank: phần tử ở vị trí ceil(0.95 × n).
  const p95 = list[Math.min(list.length - 1, Math.ceil(0.95 * list.length) - 1)];
  return {
    count: list.length,
    avgMs: Math.round(sum / list.length),
    p95Ms: Math.round(p95),
    maxMs: Math.round(list[list.length - 1]),
  };
}

const NUMERIC_SAMPLE_FIELDS = [
  "apiAvgMs", "apiP95Ms", "apiMaxMs", "requestCount",
  "serverErrorCount", "clientErrorCount",
  "dbLatencyMs", "heapUsedMb", "heapTotalMb", "heapUsedPct", "rssMb",
];

/**
 * Gộp mẫu thành tối đa `maxPoints` điểm để vẽ biểu đồ lịch sử dài (7 ngày
 * × 1 phút = ~10 nghìn điểm, trả hết vừa nặng vừa vẽ không nổi). Mỗi điểm
 * gộp là trung bình các trường số trong nhóm (null bị bỏ qua khi tính),
 * `at` lấy mốc đầu nhóm, `dbOk` = mọi mẫu trong nhóm đều ok.
 */
export function downsampleSamples(samples, maxPoints = 720) {
  const list = Array.isArray(samples) ? samples : [];
  const cap = Math.max(10, Math.round(Number(maxPoints) || 720));
  if (list.length <= cap) return list;
  const groupSize = Math.ceil(list.length / cap);
  const out = [];
  for (let i = 0; i < list.length; i += groupSize) {
    const group = list.slice(i, i + groupSize);
    const point = { at: group[0].at, dbOk: group.every((s) => s.dbOk !== false), merged: group.length };
    for (const field of NUMERIC_SAMPLE_FIELDS) {
      const vals = group.map((s) => s[field]).filter((v) => v != null && Number.isFinite(Number(v)));
      point[field] = vals.length
        ? Math.round((vals.reduce((a, v) => a + Number(v), 0) / vals.length) * 10) / 10
        : null;
    }
    out.push(point);
  }
  return out;
}
