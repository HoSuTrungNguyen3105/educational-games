// services/monitoringService.js
//
// Giám sát hệ thống có lịch sử + cảnh báo ngưỡng (mục 16):
//  - Lấy mẫu định kỳ (chu kỳ admin cấu hình, mặc định 60s): độ trễ API
//    (trung bình/p95/lớn nhất của request thật trong chu kỳ), độ trễ ping
//    MongoDB, bộ nhớ heap/RSS, lỗi máy chủ 5xx + lỗi client trong chu kỳ.
//  - Mẫu lưu collection riêng `system_metrics`, tỉa theo retentionDays
//    (mặc định 7 ngày) + TTL index 30 ngày dự phòng — không phình vô hạn.
//  - Vượt ngưỡng (cấu hình `monitoring.*` trong system_config, admin sửa ở
//    trang Giám sát hệ thống) → cảnh báo ở `system_alerts`. Mỗi chỉ số chỉ
//    có TỐI ĐA MỘT cảnh báo đang mở (unique partial index chốt ở DB): vượt
//    tiếp chỉ cập nhật đỉnh/lần thấy cuối, hết vượt thì đóng, vượt lại
//    trong cooldown thì mở lại cảnh báo cũ — không spam cảnh báo trùng.
//  - Mọi lỗi trong lúc lấy mẫu chỉ ghi log, tuyệt đối không làm sập API.
//
// Lưu ý đa instance: nếu chạy nhiều tiến trình server cùng lúc, mỗi tiến
// trình đều lấy mẫu (lịch sử dày hơn) nhưng cảnh báo vẫn không trùng nhờ
// unique partial index + xử lý duplicate-key bên dưới. Hiện EduPlay chạy
// một instance trên Render.

import { getDb, getCollection, isReady } from "../db.js";
import * as systemConfig from "./systemConfigService.js";
import {
  normalizeThresholds,
  evaluateBreaches,
  decideAlertAction,
  summarizeDurations,
  downsampleSamples,
} from "./monitoringLogic.js";

export const METRICS_COLLECTION = "system_metrics";
export const ALERTS_COLLECTION = "system_alerts";

const DB_PING_TIMEOUT_MS = 5_000;
/** Trần số độ trễ giữ trong một chu kỳ để tính p95 (tránh phình bộ nhớ). */
const MAX_DURATIONS_PER_WINDOW = 5_000;
/** Nhịp kiểm tra "đã tới lúc lấy mẫu chưa" — chu kỳ thật lấy từ cấu hình. */
const TICK_MS = 15_000;

// ── Thống kê request trong chu kỳ hiện tại ────────────────────────────────
// Middleware ở app.js ghi độ trễ + mã trạng thái của mọi request /api/*
// (trừ /api/health — nhịp kiểm tra của nền tảng, không phải tải thật).
let windowStartAt = Date.now();
let durations = [];
let durationsByRoute = new Map();
let serverErrorCount = 0;

function routeGroup(pathname) {
  const parts = String(pathname || "").split("/").filter(Boolean).slice(0, 3);
  return "/" + parts.map((x) => (/^[0-9a-f]{24}$/i.test(x) || /^\d+$/.test(x) ? ":id" : x)).join("/");
}

export function recordRequest(durationMs, statusCode, pathname) {
  if (durations.length < MAX_DURATIONS_PER_WINDOW && Number.isFinite(durationMs)) {
    durations.push(durationMs);
    const group = routeGroup(pathname);
    if (!durationsByRoute.has(group)) durationsByRoute.set(group, []);
    const arr = durationsByRoute.get(group);
    if (arr.length < 1000) arr.push(durationMs);
  }
  if (statusCode >= 500) serverErrorCount += 1;
}

/** Middleware đo độ trễ API — gắn sớm trong app.js, trước các router. */
export function requestStatsMiddleware(req, res, next) {
  if (!req.path?.startsWith("/api/") || req.path === "/api/health") return next();
  const started = performance.now();
  res.on("finish", () => recordRequest(performance.now() - started, res.statusCode, req.path));
  next();
}

function takeWindow() {
  const taken = { since: new Date(windowStartAt), durations, durationsByRoute, serverErrorCount };
  windowStartAt = Date.now();
  durations = [];
  durationsByRoute = new Map();
  serverErrorCount = 0;
  return taken;
}

// ── Index (tạo lười một lần; db.js cũng khai báo để initDatabase tạo sẵn) ──
let indexesReady = null;
function ensureIndexes() {
  if (!indexesReady) {
    indexesReady = (async () => {
      const metrics = getCollection(METRICS_COLLECTION);
      const alerts = getCollection(ALERTS_COLLECTION);
      await Promise.all([
        metrics.createIndex({ at: -1 }),
        // TTL dự phòng 30 ngày: kể cả khi tỉa chủ động lỗi, mẫu cũ vẫn tự hết hạn.
        metrics.createIndex({ at: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 30 }),
        alerts.createIndex({ state: 1, metric: 1 }),
        alerts.createIndex({ startedAt: -1 }),
        // Chốt chống trùng ở tầng DB: một chỉ số chỉ có một cảnh báo đang mở.
        alerts.createIndex(
          { metric: 1 },
          { unique: true, partialFilterExpression: { state: "open" } },
        ),
        // Cảnh báo đã đóng tự hết hạn sau 90 ngày; cảnh báo đang mở
        // (resolvedAt = null) không bị TTL đụng tới.
        alerts.createIndex({ resolvedAt: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 90 }),
      ]);
    })().catch((e) => {
      indexesReady = null; // lần sau thử lại
      console.warn("[monitoring] Không tạo được index:", e.message);
    });
  }
  return indexesReady;
}

// ── Ngưỡng ────────────────────────────────────────────────────────────────
export async function getThresholds() {
  return normalizeThresholds(await systemConfig.get("monitoring").catch(() => null));
}

/** Lưu ngưỡng (qua whitelist system_config) — route đã kiểm quyền settings.edit. */
export async function updateThresholds(patch, actor) {
  const clean = {};
  if (patch && typeof patch === "object") {
    for (const key of [
      "enabled", "intervalSec", "apiLatencyMs", "dbLatencyMs",
      "heapUsedPct", "errorCountPerInterval", "retentionDays", "cooldownMin",
    ]) {
      if (patch[key] !== undefined) clean[key] = patch[key];
    }
  }
  const result = await systemConfig.updateConfig({ monitoring: clean }, actor);
  return { thresholds: normalizeThresholds(result.config?.monitoring), changed: result.changed };
}

/** Mốc bắt đầu mất kết nối DB chưa ghi được cảnh báo (xem collectSample). */
let pendingDbDownSince = null;

// ── Lấy một mẫu ───────────────────────────────────────────────────────────
async function pingDb() {
  const started = performance.now();
  try {
    await Promise.race([
      getDb().command({ ping: 1 }),
      new Promise((_, reject) =>
        setTimeout(() => reject(new Error("Hết thời gian chờ ping MongoDB")), DB_PING_TIMEOUT_MS)),
    ]);
    return { dbOk: true, dbLatencyMs: Math.round(performance.now() - started), dbError: null };
  } catch (e) {
    return { dbOk: false, dbLatencyMs: null, dbError: String(e.message || e).slice(0, 200) };
  }
}

/**
 * Lấy một mẫu ngay, lưu lịch sử, tỉa mẫu cũ và đánh giá cảnh báo.
 * Trả về mẫu đã lưu, hoặc null khi DB chưa sẵn sàng. Không bao giờ ném lỗi
 * ra ngoài scheduler — lỗi được ghi log và trả null.
 */
export async function collectSample() {
  if (!isReady()) return null;
  try {
    const thresholds = await getThresholds();
    const win = takeWindow();
    const latency = summarizeDurations(win.durations);
    const db = await pingDb();

    let clientErrorCount = null;
    if (db.dbOk) {
      clientErrorCount = await getCollection("client_errors")
        .countDocuments({ createdAt: { $gte: win.since } })
        .catch(() => null);
    }

    const mem = process.memoryUsage();
    const mb = (bytes) => Math.round((bytes / 1024 / 1024) * 10) / 10;
    const sample = {
      at: new Date(),
      windowSec: Math.max(1, Math.round((Date.now() - win.since.getTime()) / 1000)),
      apiAvgMs: latency.avgMs,
      apiP95Ms: latency.p95Ms,
      apiMaxMs: latency.maxMs,
      requestCount: latency.count,
      // Nhóm route chậm nhất trong chu kỳ để biết p95 chung do đâu (AI/upload
      // hay API thường) thay vì tối ưu mù; p95 chung vẫn giữ nguyên.
      slowestRoutes: [...win.durationsByRoute.entries()]
        .map(([route, arr]) => ({ route, ...summarizeDurations(arr) }))
        .filter((x) => x.count > 0)
        .sort((a, b) => (b.p95Ms || 0) - (a.p95Ms || 0))
        .slice(0, 5),
      serverErrorCount: win.serverErrorCount,
      clientErrorCount,
      dbOk: db.dbOk,
      dbLatencyMs: db.dbLatencyMs,
      dbError: db.dbError,
      heapUsedMb: mb(mem.heapUsed),
      heapTotalMb: mb(mem.heapTotal),
      heapUsedPct: mem.heapTotal ? Math.round((mem.heapUsed / mem.heapTotal) * 1000) / 10 : null,
      rssMb: mb(mem.rss),
      uptimeSec: Math.round(process.uptime()),
    };

    await ensureIndexes();
    try {
      await getCollection(METRICS_COLLECTION).insertOne(sample);
    } catch (e) {
      // DB đang mất kết nối thì không ghi được gì — ghi nhớ mốc bắt đầu sự cố
      // trong bộ nhớ để mẫu đầu tiên sau khi DB hồi phục tạo cảnh báo
      // db_down đã đóng (khoảng thời gian mất kết nối) thay vì mất dấu vết.
      if (!db.dbOk && !pendingDbDownSince) pendingDbDownSince = sample.at;
      throw e;
    }
    if (db.dbOk && pendingDbDownSince) {
      const since = pendingDbDownSince;
      pendingDbDownSince = null;
      await getCollection(ALERTS_COLLECTION).insertOne({
        metric: "db_down",
        label: "Mất kết nối cơ sở dữ liệu",
        unit: "",
        state: "resolved",
        threshold: null,
        peakValue: 1,
        lastValue: 0,
        message: "Mất kết nối cơ sở dữ liệu (đã hồi phục)",
        startedAt: since,
        lastSeenAt: sample.at,
        resolvedAt: sample.at,
        sampleCount: 1,
        reopenCount: 0,
      }).catch((e) => console.warn("[monitoring] Không ghi được cảnh báo mất DB:", e.message));
    } else if (!db.dbOk) {
      // Ghi được mẫu dù ping lỗi (lỗi thoáng qua): cảnh báo mở ở
      // evaluateAlerts bên dưới lo phần còn lại, không cần mốc chờ.
      pendingDbDownSince = null;
    }

    // Tỉa lịch sử theo retentionDays admin cấu hình (TTL 30 ngày là dự phòng).
    const cutoff = new Date(Date.now() - thresholds.retentionDays * 24 * 60 * 60 * 1000);
    await getCollection(METRICS_COLLECTION)
      .deleteMany({ at: { $lt: cutoff } })
      .catch((e) => console.warn("[monitoring] Không tỉa được mẫu cũ:", e.message));

    await evaluateAlerts(sample, thresholds);
    return sample;
  } catch (e) {
    console.warn("[monitoring] Lấy mẫu thất bại:", e.message);
    return null;
  }
}

// ── Cảnh báo ──────────────────────────────────────────────────────────────
function alertMessage(result) {
  if (result.metric === "db_down") return "Mất kết nối cơ sở dữ liệu";
  return `${result.label} đạt ${result.value}${result.unit ? ` ${result.unit}` : ""}, vượt ngưỡng ${result.threshold}${result.unit ? ` ${result.unit}` : ""}`;
}

async function evaluateAlerts(sample, thresholds) {
  const alerts = getCollection(ALERTS_COLLECTION);
  const now = sample.at instanceof Date ? sample.at : new Date(sample.at);
  const cooldownMs = thresholds.cooldownMin * 60 * 1000;

  for (const result of evaluateBreaches(sample, thresholds)) {
    try {
      const open = await alerts.findOne({ metric: result.metric, state: "open" });
      const lastResolved = !open && result.breached
        ? await alerts.findOne(
            { metric: result.metric, state: "resolved" },
            { sort: { resolvedAt: -1 } },
          )
        : null;
      const action = decideAlertAction({ open, lastResolved }, result.breached, now.getTime(), cooldownMs);

      if (action === "create") {
        try {
          await alerts.insertOne({
            metric: result.metric,
            label: result.label,
            unit: result.unit,
            state: "open",
            threshold: result.threshold,
            peakValue: result.value,
            lastValue: result.value,
            message: alertMessage(result),
            startedAt: now,
            lastSeenAt: now,
            resolvedAt: null,
            sampleCount: 1,
            reopenCount: 0,
          });
        } catch (e) {
          // Tiến trình khác vừa tạo cảnh báo mở cho cùng chỉ số (unique
          // partial index chặn) → chuyển thành cập nhật, không tạo trùng.
          if (e.code !== 11000) throw e;
          await alerts.updateOne(
            { metric: result.metric, state: "open" },
            { $set: { lastSeenAt: now, lastValue: result.value }, $inc: { sampleCount: 1 } },
          );
        }
      } else if (action === "reopen") {
        await alerts.updateOne(
          { _id: lastResolved._id, state: "resolved" },
          {
            $set: {
              state: "open",
              resolvedAt: null,
              lastSeenAt: now,
              lastValue: result.value,
              threshold: result.threshold,
              message: alertMessage(result),
              peakValue: Math.max(lastResolved.peakValue ?? 0, result.value ?? 0),
            },
            $inc: { sampleCount: 1, reopenCount: 1 },
          },
        );
      } else if (action === "update") {
        await alerts.updateOne(
          { _id: open._id, state: "open" },
          {
            $set: {
              lastSeenAt: now,
              lastValue: result.value,
              peakValue: Math.max(open.peakValue ?? 0, result.value ?? 0),
            },
            $inc: { sampleCount: 1 },
          },
        );
      } else if (action === "resolve") {
        await alerts.updateOne(
          { _id: open._id, state: "open" },
          { $set: { state: "resolved", resolvedAt: now, lastValue: result.value } },
        );
      }
    } catch (e) {
      console.warn(`[monitoring] Đánh giá cảnh báo ${result.metric} thất bại:`, e.message);
    }
  }
}

// ── Đọc lịch sử + cảnh báo cho trang Giám sát ─────────────────────────────
const serializeSample = (s) => (s ? { ...s, _id: undefined, at: new Date(s.at).toISOString() } : null);
const serializeAlert = (a) => ({
  id: String(a._id),
  metric: a.metric,
  label: a.label,
  unit: a.unit || "",
  state: a.state,
  threshold: a.threshold ?? null,
  peakValue: a.peakValue ?? null,
  lastValue: a.lastValue ?? null,
  message: a.message || "",
  startedAt: a.startedAt ? new Date(a.startedAt).toISOString() : null,
  lastSeenAt: a.lastSeenAt ? new Date(a.lastSeenAt).toISOString() : null,
  resolvedAt: a.resolvedAt ? new Date(a.resolvedAt).toISOString() : null,
  sampleCount: a.sampleCount ?? 1,
  reopenCount: a.reopenCount ?? 0,
});

/**
 * Dữ liệu cho trang Giám sát hệ thống: ngưỡng hiện hành, mẫu mới nhất,
 * lịch sử trong `hours` giờ (đã gộp tối đa 720 điểm) và cảnh báo
 * (đang mở trước, rồi các cảnh báo đã đóng gần nhất).
 */
export async function getMonitoring({ hours = 24 } = {}) {
  const thresholds = await getThresholds();
  const rangeHours = Math.min(24 * 30, Math.max(1, Number(hours) || 24));
  const since = new Date(Date.now() - rangeHours * 60 * 60 * 1000);
  await ensureIndexes();

  const [latest, history, openAlerts, recentResolved] = await Promise.all([
    getCollection(METRICS_COLLECTION).findOne({}, { sort: { at: -1 } }),
    getCollection(METRICS_COLLECTION)
      .find({ at: { $gte: since } }, { projection: { dbError: 0 } })
      .sort({ at: 1 })
      .toArray(),
    getCollection(ALERTS_COLLECTION).find({ state: "open" }).sort({ startedAt: -1 }).toArray(),
    getCollection(ALERTS_COLLECTION)
      .find({ state: "resolved" })
      .sort({ resolvedAt: -1 })
      .limit(20)
      .toArray(),
  ]);

  return {
    thresholds,
    latest: serializeSample(latest),
    history: downsampleSamples(history.map(serializeSample), 720),
    historyTotal: history.length,
    rangeHours,
    alerts: [...openAlerts, ...recentResolved].map(serializeAlert),
    openAlertCount: openAlerts.length,
  };
}

// ── Scheduler ─────────────────────────────────────────────────────────────
let started = false;
let collecting = false;
let lastSampleAtMs = 0;

/**
 * Bật lấy mẫu định kỳ. Nhịp kiểm tra 15s, chu kỳ thật đọc từ cấu hình
 * `monitoring.intervalSec` (admin đổi là áp dụng ngay, không cần khởi động
 * lại). Tắt bằng `monitoring.enabled=false` hoặc env MONITORING_DISABLED=1.
 */
export function startMonitoring() {
  if (started) return;
  started = true;
  if (process.env.MONITORING_DISABLED === "1") {
    console.log("[MonitoringScheduler] Tắt bằng MONITORING_DISABLED=1");
    return;
  }
  const tick = async () => {
    if (collecting || !isReady()) return;
    try {
      const thresholds = await getThresholds();
      if (!thresholds.enabled) return;
      if (Date.now() - lastSampleAtMs < thresholds.intervalSec * 1000) return;
      collecting = true;
      lastSampleAtMs = Date.now();
      await collectSample();
    } catch (e) {
      console.warn("[MonitoringScheduler] Lỗi:", e.message);
    } finally {
      collecting = false;
    }
  };
  // Mẫu đầu tiên sau 20 giây để trang Giám sát có dữ liệu ngay sau deploy,
  // không chờ hết một chu kỳ.
  setTimeout(tick, 20_000).unref?.();
  setInterval(tick, TICK_MS).unref?.();
  console.log("[MonitoringScheduler] Started — lấy mẫu theo cấu hình monitoring.intervalSec");
}
