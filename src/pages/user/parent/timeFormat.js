// ── Ô giờ 12h + switch gạt Sáng/Chiều (lưu backend vẫn 24h "HH:MM") ─────
// Không dùng <input type="time"> vì trình duyệt hiện SA/CH (AM/PM) theo locale.
export function to12h(value) {
  const m = /^(\d{1,2}):(\d{2})$/.exec(value || "");
  if (!m) return { hour: 9, minute: 0, period: "sang" };
  const h24 = Number(m[1]) % 24;
  return {
    hour: h24 % 12 === 0 ? 12 : h24 % 12,
    minute: Number(m[2]),
    period: h24 >= 12 ? "chieu" : "sang",
  };
}

export function to24h({ hour, minute, period }) {
  const h12 = ((Number(hour) + 11) % 12) + 1;
  const h24 = period === "chieu" ? (h12 % 12) + 12 : h12 % 12;
  return `${String(h24).padStart(2, "0")}:${String(Number(minute) || 0).padStart(2, "0")}`;
}
