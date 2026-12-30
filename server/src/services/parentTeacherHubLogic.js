// Logic thuần GV3/PH1/PH3/PH5/PH6/PH7/PH8 — test được không cần DB.
export const FONT_SCALES = [1, 1.15, 1.3, 1.45];
export function normalizeParentPrefs(raw = {}) {
  const fontScale = FONT_SCALES.includes(Number(raw.fontScale)) ? Number(raw.fontScale) : 1.15; // mặc định chữ LỚN
  const hour = (v, d) => { const n = Number(v); return Number.isInteger(n) && n >= 0 && n <= 23 ? n : d; };
  return {
    fontScale,
    channels: { email: raw.channels?.email !== false, push: raw.channels?.push !== false, zalo: raw.channels?.zalo === true },
    quietStart: hour(raw.quietStart, 21), quietEnd: hour(raw.quietEnd, 7),
    digestEnabled: raw.digestEnabled !== false,
  };
}
export function isQuietHour(prefs, date = new Date()) {
  const h = Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Ho_Chi_Minh", hour: "2-digit", hour12: false }).format(date)) % 24;
  const { quietStart: s, quietEnd: e } = prefs;
  return s === e ? false : s < e ? h >= s && h < e : h >= s || h < e;
}
export function buildTonightPlan({ childName = "con", weakTopics = [], overdue = [], dueSoon = [] } = {}) {
  const topic = weakTopics[0]?.label || weakTopics[0]?.topic || weakTopics[0]?.name || null;
  const steps = [];
  if (overdue.length) steps.push({ minutes: 4, title: `Làm bài quá hạn: ${overdue[0].title}`, detail: "Bố/mẹ ngồi cạnh, để con tự đọc đề và tự chọn đáp án." });
  if (topic) steps.push({ minutes: 4, title: `Ôn điểm yếu: ${topic}`, detail: `Hỏi con: “Bài ${topic} bước đầu tiên mình làm gì?” — gợi mở, không làm hộ.` });
  steps.push({ minutes: overdue.length || topic ? 2 : 10, title: dueSoon.length ? `Xem trước bài sắp hạn: ${dueSoon[0].title}` : "Đọc cùng con 1 đoạn ngắn", detail: "Khen một điều cụ thể con làm đúng hôm nay rồi kết thúc đúng 10 phút." });
  return { childName, totalMinutes: 10, steps, dont: "Không làm hộ, không mắng khi con sai — hỏi con tự kiểm tra lại một bước." };
}
const icsDate = (d) => new Date(d).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
const esc = (s) => String(s || "").replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");
export function buildIcs(events = []) {
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//EduPlay//Parent Calendar//VI", "CALSCALE:GREGORIAN"];
  for (const e of events) {
    if (!e.start) continue;
    lines.push("BEGIN:VEVENT", `UID:${esc(e.id)}@eduplay`, `DTSTAMP:${icsDate(new Date())}`, `DTSTART:${icsDate(e.start)}`,
      `DTEND:${icsDate(e.end || new Date(new Date(e.start).getTime() + 3600000))}`, `SUMMARY:${esc(e.title)}`,
      e.detail ? `DESCRIPTION:${esc(e.detail)}` : "", "BEGIN:VALARM", "TRIGGER:-PT30M", "ACTION:DISPLAY", "END:VALARM", "END:VEVENT");
  }
  lines.push("END:VCALENDAR");
  return lines.filter(Boolean).join("\r\n");
}
export function googleCalendarUrl(e) {
  const fmt = (d) => icsDate(d);
  return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(e.title)}&dates=${fmt(e.start)}/${fmt(e.end || new Date(new Date(e.start).getTime() + 3600000))}&details=${encodeURIComponent(e.detail || "")}`;
}
