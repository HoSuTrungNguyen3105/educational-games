// progressMerge.js — chuẩn hóa + gộp tiến độ English B1 (thuần, không
// đụng localStorage/React) để dùng chung cho đồng bộ cloud và phụ huynh xem.
//
// Nguyên tắc:
//  - Không bịa dữ liệu: field thiếu/lạ bị bỏ, số/chuỗi bị chặn kích thước.
//  - Gộp theo hướng "không mất tiến độ": hợp nhất từ vựng/bài học/lịch sử,
//    lấy mốc mới nhất cho dữ liệu chỉ có một bản (bản nháp, recording…).
//  - Recording (base64) chỉ nằm trên thiết bị: cloud strip trước khi lưu.
//  - Hàm gộp đối xứng: merge(a, b) cho cùng dữ liệu với merge(b, a).

import { todayKey } from "../utils/learningUtils.js";

export const PROGRESS_VERSION = 1;
export const MAX_ACTIVE_DATES = 400;
export const MAX_ACTIVITY = 400;
export const MAX_EXAM_ATTEMPTS = 20;
export const MAX_WRITING_SUBMISSIONS = 20;
export const MAX_RECORDING_CHARS = 300000;

const MAX_KEYS = 2000;
const MAX_VOCAB = 2000;
const MAX_LESSONS = 400;
const MAX_WRITING = 300;
const MAX_SPEAKING = 300;
const MAX_EXAMS = 100;
const MAX_TEXT = 20000;
const DANGEROUS_KEYS = new Set(["__proto__", "prototype", "constructor"]);

const isPlainObject = (v) => !!v && typeof v === "object" && !Array.isArray(v);

function safeEntries(obj, limit = MAX_KEYS) {
  if (!isPlainObject(obj)) return [];
  const out = [];
  for (const [key, value] of Object.entries(obj)) {
    if (!key || DANGEROUS_KEYS.has(key)) continue;
    out.push([String(key).slice(0, 160), value]);
    if (out.length >= limit) break;
  }
  return out;
}

function nonNeg(value, fallback = 0, max = Number.MAX_SAFE_INTEGER) {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(0, Math.min(n, max));
}

function nonNegInt(value, fallback = 0, max = Number.MAX_SAFE_INTEGER) {
  return Math.round(nonNeg(value, fallback, max));
}

function boundedText(value, max = 300) {
  return typeof value === "string" ? value.slice(0, max) : "";
}

function isoOrNull(value) {
  if (typeof value !== "string" || !value || value.length > 40) return null;
  return Number.isNaN(Date.parse(value)) ? null : value;
}

function timeOf(value) {
  if (!value) return -Infinity;
  const t = Date.parse(value);
  return Number.isNaN(t) ? -Infinity : t;
}

function sanitizeJson(value, depth = 0) {
  if (value === null) return null;
  if (typeof value === "string") return value.slice(0, MAX_TEXT);
  if (typeof value === "number") return Number.isFinite(value) ? value : 0;
  if (typeof value === "boolean") return value;
  if (depth >= 4) return null;
  if (Array.isArray(value)) {
    return value.slice(0, 100).map((item) => sanitizeJson(item, depth + 1));
  }
  if (!isPlainObject(value)) return null;
  const out = {};
  for (const [key, item] of safeEntries(value, 100)) {
    out[key] = sanitizeJson(item, depth + 1);
  }
  return out;
}

/**
 * Chuẩn hóa một snapshot tiến độ. Dùng cho cả client lẫn server.
 * @param {object} raw
 * @param {{ stripRecording?: boolean }} options
 */
export function sanitizeProgress(raw, { stripRecording = false } = {}) {
  const src = isPlainObject(raw) ? raw : {};
  const dailySrc = isPlainObject(src.daily) ? src.daily : {};
  const dailyDate = /^\d{4}-\d{2}-\d{2}$/.test(String(dailySrc.date || ""))
    ? String(dailySrc.date)
    : todayKey();
  const daily = {
    date: dailyDate,
    minutes: nonNegInt(dailySrc.minutes, 0, 1e9),
    questions: nonNegInt(dailySrc.questions, 0, 1e9),
    correct: nonNegInt(dailySrc.correct, 0, 1e9),
    words: nonNegInt(dailySrc.words, 0, 1e9),
  };

  const activeDates = [...new Set(
    (Array.isArray(src.activeDates) ? src.activeDates : [])
      .map((d) => String(d || ""))
      .filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d))
  )].sort().slice(-MAX_ACTIVE_DATES);

  const out = {
    version: PROGRESS_VERSION,
    startedAt: isoOrNull(src.startedAt),
    updatedAt: isoOrNull(src.updatedAt),
    daily,
    activeDates,
    vocabulary: {},
    grammar: {},
    listening: {},
    reading: {},
    writing: {},
    speaking: {},
    exams: {},
    activity: [],
    studySeconds: nonNeg(src.studySeconds, 0, Number.MAX_SAFE_INTEGER),
  };

  for (const [id, item] of safeEntries(src.vocabulary, MAX_VOCAB)) {
    if (!id || !isPlainObject(item)) continue;
    const status = ["new", "learning", "learned", "review"].includes(item.status)
      ? item.status
      : "learning";
    out.vocabulary[id] = {
      status,
      level: nonNegInt(item.level, 0, 6),
      correct: nonNegInt(item.correct, 0, 1e9),
      wrong: nonNegInt(item.wrong, 0, 1e9),
      hard: item.hard === true,
      lastReviewedAt: isoOrNull(item.lastReviewedAt),
      nextReviewAt: isoOrNull(item.nextReviewAt),
    };
  }

  for (const kind of ["grammar", "listening", "reading"]) {
    for (const [id, item] of safeEntries(src[kind], MAX_LESSONS)) {
      if (!id || !isPlainObject(item)) continue;
      out[kind][id] = {
        attempts: nonNegInt(item.attempts, 0, 1e6),
        correct: nonNegInt(item.correct, 0, 1e9),
        total: nonNegInt(item.total, 0, 1e9),
        best: nonNegInt(item.best, 0, 100),
        lastAt: isoOrNull(item.lastAt),
        done: item.done === true,
      };
    }
  }

  for (const [id, item] of safeEntries(src.writing, MAX_WRITING)) {
    if (!id || !isPlainObject(item)) continue;
    const submissions = (Array.isArray(item.submissions) ? item.submissions : [])
      .slice(0, MAX_WRITING_SUBMISSIONS)
      .map((s) => {
        if (!isPlainObject(s)) return null;
        return {
          at: isoOrNull(s.at),
          score: nonNegInt(s.score, 0, 100),
          text: boundedText(s.text, MAX_TEXT),
          wordCount: nonNegInt(s.wordCount, 0, 1e6),
          criteria: Array.isArray(s.criteria) ? sanitizeJson(s.criteria.slice(0, 20)) : [],
          suggestionsVi: Array.isArray(s.suggestionsVi)
            ? s.suggestionsVi.slice(0, 20).map((x) => boundedText(x, 500))
            : [],
          isRuleBased: true,
        };
      })
      .filter(Boolean);
    out.writing[id] = {
      draft: boundedText(item.draft, MAX_TEXT),
      draftAt: isoOrNull(item.draftAt),
      submissions,
    };
  }

  for (const [id, item] of safeEntries(src.speaking, MAX_SPEAKING)) {
    if (!id || !isPlainObject(item)) continue;
    const entry = {
      attempts: nonNegInt(item.attempts, 0, 1e6),
      lastAt: isoOrNull(item.lastAt),
      done: item.done === true,
      durationSec: nonNeg(item.durationSec, 0, 86400),
    };
    if (!stripRecording) {
      entry.recording = typeof item.recording === "string" && item.recording.length <= MAX_RECORDING_CHARS
        ? item.recording
        : null;
    }
    out.speaking[id] = entry;
  }

  for (const [id, item] of safeEntries(src.exams, MAX_EXAMS)) {
    if (!id || !isPlainObject(item)) continue;
    const attempts = (Array.isArray(item.attempts) ? item.attempts : [])
      .slice(0, MAX_EXAM_ATTEMPTS)
      .map((a) => {
        if (!isPlainObject(a)) return null;
        return {
          at: isoOrNull(a.at),
          score: nonNegInt(a.score, 0, 100),
          scale: nonNeg(a.scale, 0, 100),
          correct: nonNegInt(a.correct, 0, 1e6),
          wrong: nonNegInt(a.wrong, 0, 1e6),
          skipped: nonNegInt(a.skipped, 0, 1e6),
          durationSec: nonNeg(a.durationSec, 0, 1e6),
          answers: sanitizeJson(a.answers),
          sections: sanitizeJson(a.sections),
        };
      })
      .filter(Boolean);
    out.exams[id] = {
      attempts,
      best: nonNegInt(item.best, 0, 100),
    };
  }

  out.activity = (Array.isArray(src.activity) ? src.activity : [])
    .slice(0, MAX_ACTIVITY)
    .map((entry) => {
      if (!isPlainObject(entry)) return null;
      const at = isoOrNull(entry.at);
      if (!at || !entry.type) return null;
      return {
        at,
        type: boundedText(entry.type, 40),
        refId: boundedText(entry.refId, 200),
        label: boundedText(entry.label, 300),
        score: nonNegInt(entry.score, 0, 100),
      };
    })
    .filter(Boolean);

  return out;
}

function stableStringify(value) {
  if (value === null || typeof value !== "object") return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(",")}]`;
  return `{${Object.keys(value).sort().map((k) => `${JSON.stringify(k)}:${stableStringify(value[k])}`).join(",")}}`;
}

/** Chữ ký ổn định (bỏ recording) để so sánh local/remote có thật sự khác không. */
export function progressSignature(progress) {
  return stableStringify(sanitizeProgress(progress, { stripRecording: true }));
}

/** Có dữ liệu học thật hay chưa (bỏ qua startedAt/updatedAt mặc định). */
export function hasProgressData(progress) {
  const p = sanitizeProgress(progress, { stripRecording: true });
  return p.studySeconds > 0
    || p.activeDates.length > 0
    || p.activity.length > 0
    || Object.keys(p.vocabulary).length > 0
    || Object.keys(p.grammar).length > 0
    || Object.keys(p.listening).length > 0
    || Object.keys(p.reading).length > 0
    || Object.keys(p.writing).length > 0
    || Object.keys(p.speaking).length > 0
    || Object.keys(p.exams).length > 0;
}

function newerIso(a, b) {
  const ta = timeOf(a);
  const tb = timeOf(b);
  if (ta === -Infinity) return tb === -Infinity ? null : b;
  if (tb === -Infinity) return a;
  if (ta !== tb) return ta > tb ? a : b;
  return String(a || "") >= String(b || "") ? a : b;
}

function olderIso(a, b) {
  const ta = timeOf(a);
  const tb = timeOf(b);
  if (ta === -Infinity) return tb === -Infinity ? null : b;
  if (tb === -Infinity) return a;
  if (ta !== tb) return ta < tb ? a : b;
  return String(a || "") <= String(b || "") ? a : b;
}

function preferByTime(a, b, field) {
  if (!a) return b;
  if (!b) return a;
  const ta = timeOf(a[field]);
  const tb = timeOf(b[field]);
  if (ta !== tb) return ta > tb ? a : b;
  return stableStringify(a) >= stableStringify(b) ? a : b;
}

function mergeDaily(a, b) {
  if (a.date > b.date) return { ...a };
  if (b.date > a.date) return { ...b };
  return {
    date: a.date,
    minutes: Math.max(a.minutes, b.minutes),
    questions: Math.max(a.questions, b.questions),
    correct: Math.max(a.correct, b.correct),
    words: Math.max(a.words, b.words),
  };
}

function mergeLesson(a, b) {
  if (!a) return b;
  if (!b) return a;
  return {
    attempts: Math.max(a.attempts, b.attempts),
    correct: Math.max(a.correct, b.correct),
    total: Math.max(a.total, b.total),
    best: Math.max(a.best, b.best),
    lastAt: newerIso(a.lastAt, b.lastAt),
    done: a.done || b.done,
  };
}

function submissionKey(s) {
  return `${s.at || ""}|${s.score || 0}|${s.wordCount || 0}|${(s.text || "").length}`;
}

function mergeWritingItem(a, b) {
  if (!a) return { ...b, submissions: sortSubmissions(b.submissions) };
  if (!b) return { ...a, submissions: sortSubmissions(a.submissions) };
  const byKey = new Map();
  for (const s of [...a.submissions, ...b.submissions]) {
    const key = submissionKey(s);
    if (!byKey.has(key)) byKey.set(key, s);
  }
  const submissions = sortSubmissions([...byKey.values()]).slice(0, MAX_WRITING_SUBMISSIONS);

  // Bản nháp chỉ được giữ nếu nó mới hơn lần nộp bài mới nhất của cả hai bên;
  // tránh "hồi sinh" nháp cũ vừa nộp trên thiết bị khác.
  const latestSubmissionTime = submissions.reduce((max, s) => Math.max(max, timeOf(s.at)), -Infinity);
  const candidates = [a, b]
    .filter((x) => x.draft && (timeOf(x.draftAt) > latestSubmissionTime))
    .sort((x, y) => {
      const diff = timeOf(y.draftAt) - timeOf(x.draftAt);
      if (diff) return diff;
      return stableStringify(y) >= stableStringify(x) ? 1 : -1;
    });
  const draftWinner = candidates[0] || null;
  return {
    draft: draftWinner ? draftWinner.draft : "",
    draftAt: draftWinner ? draftWinner.draftAt : null,
    submissions,
  };
}

function sortSubmissions(list) {
  return [...list].sort((x, y) => {
    const diff = timeOf(y.at) - timeOf(x.at);
    if (diff) return diff;
    return submissionKey(y) >= submissionKey(x) ? 1 : -1;
  });
}

function mergeSpeakingItem(a, b) {
  if (!a) return { ...b };
  if (!b) return { ...a };
  const newer = preferByTime(a, b, "lastAt");
  const older = newer === a ? b : a;
  return {
    attempts: Math.max(a.attempts, b.attempts),
    lastAt: newer.lastAt,
    done: a.done || b.done,
    durationSec: newer.durationSec,
    // Giữ recording nếu một bên có (server không lưu nên thường chỉ local có).
    recording: newer.recording || older.recording || null,
  };
}

function mergeExamItem(a, b) {
  const attempts = [...(a?.attempts || []), ...(b?.attempts || [])];
  const byKey = new Map();
  for (const attempt of attempts) {
    const key = `${attempt.at || ""}|${attempt.score || 0}|${attempt.correct || 0}|${attempt.wrong || 0}|${attempt.skipped || 0}|${attempt.durationSec || 0}`;
    if (!byKey.has(key)) byKey.set(key, attempt);
  }
  const mergedAttempts = [...byKey.values()]
    .sort((x, y) => {
      const diff = timeOf(y.at) - timeOf(x.at);
      if (diff) return diff;
      return stableStringify(y).localeCompare(stableStringify(x));
    })
    .slice(0, MAX_EXAM_ATTEMPTS);
  const best = Math.max(a?.best || 0, b?.best || 0, ...mergedAttempts.map((x) => x.score || 0));
  return { attempts: mergedAttempts, best };
}

/**
 * Gộp tiến độ local + remote. Kết quả luôn chuẩn hóa theo schema hiện tại.
 */
export function mergeProgress(localRaw, remoteRaw) {
  const local = sanitizeProgress(localRaw);
  const remote = sanitizeProgress(remoteRaw);

  const out = {
    version: PROGRESS_VERSION,
    startedAt: olderIso(local.startedAt, remote.startedAt),
    updatedAt: newerIso(local.updatedAt, remote.updatedAt),
    daily: mergeDaily(local.daily, remote.daily),
    activeDates: [...new Set([...local.activeDates, ...remote.activeDates])].sort().slice(-MAX_ACTIVE_DATES),
    vocabulary: {},
    grammar: {},
    listening: {},
    reading: {},
    writing: {},
    speaking: {},
    exams: {},
    activity: [],
    studySeconds: Math.max(local.studySeconds, remote.studySeconds),
  };

  for (const id of new Set([...Object.keys(local.vocabulary), ...Object.keys(remote.vocabulary)])) {
    const item = preferByTime(local.vocabulary[id], remote.vocabulary[id], "lastReviewedAt");
    if (item) out.vocabulary[id] = { ...item };
  }

  for (const kind of ["grammar", "listening", "reading"]) {
    for (const id of new Set([...Object.keys(local[kind]), ...Object.keys(remote[kind])])) {
      const item = mergeLesson(local[kind][id], remote[kind][id]);
      if (item) out[kind][id] = item;
    }
  }

  for (const id of new Set([...Object.keys(local.writing), ...Object.keys(remote.writing)])) {
    const item = mergeWritingItem(local.writing[id], remote.writing[id]);
    if (item) out.writing[id] = item;
  }

  for (const id of new Set([...Object.keys(local.speaking), ...Object.keys(remote.speaking)])) {
    const item = mergeSpeakingItem(local.speaking[id], remote.speaking[id]);
    if (item) out.speaking[id] = item;
  }

  for (const id of new Set([...Object.keys(local.exams), ...Object.keys(remote.exams)])) {
    if (local.exams[id] || remote.exams[id]) {
      out.exams[id] = mergeExamItem(local.exams[id], remote.exams[id]);
    }
  }

  const activityByKey = new Map();
  for (const entry of [...local.activity, ...remote.activity]) {
    const key = `${entry.at}|${entry.type}|${entry.refId}|${entry.score}|${entry.label}`;
    if (!activityByKey.has(key)) activityByKey.set(key, entry);
  }
  out.activity = [...activityByKey.values()]
    .sort((x, y) => {
      const diff = timeOf(y.at) - timeOf(x.at);
      if (diff) return diff;
      return `${y.type}|${y.refId}`.localeCompare(`${x.type}|${x.refId}`);
    })
    .slice(0, MAX_ACTIVITY);

  return out;
}
