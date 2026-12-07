// services/ttsService.js
//
// Đọc văn bản thành giọng nói (TTS) cho module Đọc Truyện — kiến trúc
// provider hoán đổi được:
//   1. Microsoft Edge TTS (chính): giọng neural tiếng Việt Hoài My / Nam
//      Minh qua WebSocket của Edge Read Aloud, xuất MP3 trực tiếp, không
//      cần API key. Giao thức theo hệ sinh thái edge-tts công khai.
//   2. Google Translate TTS (dự phòng): GET HTTPS thường, giới hạn ~200
//      ký tự/lượt nên tự cắt câu.
//   3. Giọng của trình duyệt (speechSynthesis) do FRONTEND dùng khi cần
//      nghe ngay — không qua service này.
// Mọi key (nếu sau này thêm Azure/Google Cloud TTS) CHỈ đọc từ biến môi
// trường phía server — không bao giờ đưa xuống frontend.
//
// LƯU Ý KIỂM CHỨNG: môi trường build của Muse chặn WebSocket ra ngoài
// nên Edge TTS CHƯA kiểm chứng được từ đó; cần kiểm chứng lại trên Render
// sau khi deploy (log providerUsed trong bản ghi audio sẽ cho biết provider
// nào thực sự chạy).

import { createHash, randomUUID } from "node:crypto";
import WebSocket from "ws";

export const VOICES = [
  { id: "edge-hoaimy", provider: "edge", voice: "vi-VN-HoaiMyNeural", label: "Hoài My — Nữ, ấm áp (Microsoft Edge)" },
  { id: "edge-namminh", provider: "edge", voice: "vi-VN-NamMinhNeural", label: "Nam Minh — Nam, trầm (Microsoft Edge)" },
  { id: "google-vi", provider: "google", voice: "vi", label: "Google Dịch — Nữ (dự phòng)" },
];

export function resolveVoice(voiceId) {
  return VOICES.find((v) => v.id === voiceId) || VOICES[0];
}

// ---------- Tiện ích cắt văn bản ----------

/** Cắt văn bản thành các đoạn <= maxLen ký tự, ưu tiên ranh giới câu. */
export function splitSegments(text, maxLen) {
  const clean = String(text || "").replace(/\s+/g, " ").trim();
  if (!clean) return [];
  const sentences = clean.match(/[^.!?…\n]+[.!?…]*["”’)]*\s*/g) || [clean];
  const out = [];
  let cur = "";
  for (const s of sentences) {
    if (s.length > maxLen) {
      if (cur) { out.push(cur.trim()); cur = ""; }
      let rest = s;
      while (rest.length > maxLen) {
        let cut = rest.lastIndexOf(" ", maxLen);
        if (cut < maxLen * 0.4) cut = maxLen;
        out.push(rest.slice(0, cut).trim());
        rest = rest.slice(cut);
      }
      cur = rest;
      continue;
    }
    if ((cur + s).length > maxLen) { out.push(cur.trim()); cur = s; }
    else cur += s;
  }
  if (cur.trim()) out.push(cur.trim());
  return out.filter(Boolean);
}

// ---------- Microsoft Edge TTS ----------

// Hằng số công khai của giao thức Edge Read Aloud (không phải bí mật).
const EDGE_TOKEN = "6A5AA1D4" + "EAFF4E9F" + "B37E23D6" + "8491D6F4";
const EDGE_GEC_VERSION = "1-130.0.2849.68";
const EDGE_WSS = "speech.platform.bing.com/consumer/speech/synthesize/readaloud/edge/v1";

function secMsGec() {
  const nowSec = Math.floor(Date.now() / 1000);
  const rounded = nowSec - (nowSec % 300) + 11644473600;
  const ticks = BigInt(rounded) * 10000000n;
  return createHash("sha256").update(`${ticks}${EDGE_TOKEN}`).digest("hex").toUpperCase();
}

function escapeXml(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&apos;");
}

function prosodyValue(v, suffix) {
  const n = Math.round(Number(v) || 0);
  return `${n >= 0 ? "+" : ""}${n}${suffix}`;
}

/** Đọc 1 đoạn (<= ~1200 ký tự) bằng Edge TTS → Buffer MP3. */
function synthesizeEdgeSegment(text, voice, ratePct, pitchPct) {
  return new Promise((resolve, reject) => {
    const connId = randomUUID().replace(/-/g, "");
    const reqId = randomUUID().replace(/-/g, "");
    const url = `wss://${EDGE_WSS}?TrustedClientToken=${EDGE_TOKEN}&Sec-MS-GEC=${secMsGec()}&Sec-MS-GEC-Version=${EDGE_GEC_VERSION}&ConnectionId=${connId}`;
    const ws = new WebSocket(url, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36 Edg/130.0.0.0",
        "Origin": "chrome-extension://jdiccldimpdaibmpdkjnbmckianbfold",
        "Accept-Language": "en-US,en;q=0.9",
        Pragma: "no-cache",
        "Cache-Control": "no-cache",
      },
    });
    const chunks = [];
    let settled = false;
    const timer = setTimeout(() => finish(new Error("Edge TTS quá thời gian chờ (45 giây).")), 45000);
    function finish(err, buf) {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      try { ws.close(); } catch { /* bỏ qua */ }
      if (err) reject(err); else resolve(buf);
    }
    ws.on("open", () => {
      const ts = new Date().toISOString();
      ws.send(
        `X-Timestamp:${ts}\r\nContent-Type:application/json; charset=utf-8\r\nPath:speech.config\r\n\r\n` +
        JSON.stringify({
          context: {
            synthesis: {
              audio: {
                metadataoptions: { sentenceBoundaryEnabled: false, wordBoundaryEnabled: false },
                outputFormat: "audio-24khz-48kbitrate-mono-mp3",
              },
            },
          },
        })
      );
      const ssml =
        `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="vi-VN">` +
        `<voice name="${voice}"><prosody rate="${prosodyValue(ratePct, "%")}" pitch="${prosodyValue(pitchPct, "%")}">${escapeXml(text)}</prosody></voice></speak>`;
      ws.send(`X-RequestId:${reqId}\r\nContent-Type:application/ssml+xml\r\nX-Timestamp:${ts}\r\nPath:ssml\r\n\r\n${ssml}`);
    });
    ws.on("message", (data, isBinary) => {
      if (isBinary) {
        const buf = Buffer.isBuffer(data) ? data : Buffer.from(data);
        if (buf.length < 2) return;
        const headerLen = buf.readUInt16BE(0);
        const header = buf.slice(2, 2 + headerLen).toString("utf8");
        if (header.includes("Path:audio")) chunks.push(buf.slice(2 + headerLen));
      } else {
        const msg = data.toString();
        if (msg.includes("Path:turn.end")) {
          if (chunks.length) finish(null, Buffer.concat(chunks));
          else finish(new Error("Edge TTS không trả về âm thanh."));
        }
      }
    });
    ws.on("error", (e) => finish(new Error(`Edge TTS lỗi kết nối: ${e?.message || e}`)));
    ws.on("close", () => {
      if (chunks.length) finish(null, Buffer.concat(chunks));
    });
  });
}

// ---------- Google Translate TTS (dự phòng) ----------

async function synthesizeGoogleChunk(text) {
  const u = new URL("https://translate.google.com/translate_tts");
  u.searchParams.set("ie", "UTF-8");
  u.searchParams.set("q", text);
  u.searchParams.set("tl", "vi");
  u.searchParams.set("client", "tw-ob");
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 20000);
  try {
    const res = await fetch(u.toString(), {
      signal: ctrl.signal,
      headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36" },
    });
    if (!res.ok) throw new Error(`Google TTS trả HTTP ${res.status}.`);
    return Buffer.from(await res.arrayBuffer());
  } finally {
    clearTimeout(timer);
  }
}

async function synthesizeGoogle(text) {
  const chunks = splitSegments(text, 180);
  const parts = [];
  for (const c of chunks) {
    parts.push(await synthesizeGoogleChunk(c));
    await new Promise((r) => setTimeout(r, 120));
  }
  return Buffer.concat(parts);
}

// ---------- API chung ----------

/**
 * Đọc văn bản dài → MP3. rate: hệ số tốc độ 0.5–2 (1 = thường);
 * pitch: -50..50 (%). Trả { buffer, providerUsed, voiceUsed, segments }.
 */
export async function synthesizeLong(text, { voiceId, rate = 1, pitch = 0 } = {}) {
  const voice = resolveVoice(voiceId);
  const ratePct = Math.max(-50, Math.min(100, Math.round((Number(rate) - 1) * 100)));
  const pitchPct = Math.max(-50, Math.min(50, Math.round(Number(pitch) || 0)));
  const clean = String(text || "").trim();
  if (!clean) throw new Error("Không có nội dung để đọc.");
  if (voice.provider === "google") {
    const buffer = await synthesizeGoogle(clean);
    return { buffer, providerUsed: "google", voiceUsed: voice.id, segments: splitSegments(clean, 180).length };
  }
  const segments = splitSegments(clean, 1200);
  const parts = [];
  try {
    for (const seg of segments) {
      parts.push(await synthesizeEdgeSegment(seg, voice.voice, ratePct, pitchPct));
    }
    return { buffer: Buffer.concat(parts), providerUsed: "edge", voiceUsed: voice.id, segments: segments.length };
  } catch (e) {
    // Edge lỗi (mạng/policy) → lùi sang Google để vẫn có file nghe.
    const buffer = await synthesizeGoogle(clean);
    return { buffer, providerUsed: "google", voiceUsed: "google-vi", segments: splitSegments(clean, 180).length, edgeError: e?.message || String(e) };
  }
}

/** Nghe thử giọng: đọc tối đa 300 ký tự → data URL base64 MP3. */
export async function synthesizePreview(text, opts = {}) {
  const sample = String(text || "Xin chào, đây là giọng đọc thử của EduPlay.").slice(0, 300);
  const { buffer, providerUsed } = await synthesizeLong(sample, opts);
  return { dataUrl: `data:audio/mpeg;base64,${buffer.toString("base64")}`, providerUsed };
}

/** Ước lượng thời lượng từ dung lượng MP3 (Edge 48kbps, Google ~32kbps). */
export function estimateDurationSec(buffer, provider) {
  const kbps = provider === "google" ? 32 : 48;
  return Math.max(1, Math.round((buffer.length * 8) / (kbps * 1000)));
}
