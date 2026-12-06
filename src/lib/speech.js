// speech.js — giọng đọc tiếng Việt bằng speechSynthesis có sẵn của
// trình duyệt (không cần API key, chạy cả offline sau khi trang đã
// tải). HAI bộ API dùng chung một lõi, giữ cả hai để không vỡ nơi gọi:
//
//   speak(text, { lang, rate, pitch }) / stopSpeaking() / canSpeak()
//     — API gốc từ 2026-11-21, KidDashboard + KidHomePanel đang dùng
//       (đọc lời chào, tên nhiệm vụ...).
//   speakVi(text, { onEnd }) / stopSpeak() / speechSupported()
//     — thêm cho nút "Nghe đọc" trong LessonPlayer (đọc tiêu đề /
//       nội dung / câu hỏi của bài học, cần biết khi nào đọc xong).
//
// Chọn giọng vi-VN nếu thiết bị có; không có thì vẫn đặt lang="vi-VN"
// để trình duyệt tự chọn giọng gần nhất. Thiết bị không hỗ trợ
// speechSynthesis → các hàm kiểm tra trả false, nơi dùng ẩn nút.

let viVoice = null;

function pickVoice() {
  try {
    const voices = window.speechSynthesis.getVoices() || [];
    viVoice =
      voices.find((v) => /^vi(-|_)/i.test(v.lang || "")) ||
      voices.find((v) => /vietnam/i.test(v.name || "")) ||
      null;
  } catch {
    viVoice = null;
  }
}

export function speechSupported() {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

if (speechSupported()) {
  pickVoice();
  // Danh sách giọng thường nạp bất đồng bộ sau khi trang tải.
  try {
    window.speechSynthesis.onvoiceschanged = pickVoice;
  } catch {
    /* trình duyệt không cho gán handler — bỏ qua, dùng lang mặc định */
  }
}

export function stopSpeak() {
  if (!speechSupported()) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    /* bỏ qua */
  }
}

/**
 * Đọc to một đoạn văn bản tiếng Việt. Đang đọc đoạn khác thì dừng
 * đoạn cũ trước (mỗi lúc chỉ một giọng đọc). `onEnd` gọi khi đọc
 * xong HOẶC bị dừng/lỗi — nơi dùng dựa vào đó tắt trạng thái nút.
 * Trả false nếu không đọc được (không hỗ trợ / text rỗng).
 */
export function speakVi(text, { onEnd } = {}) {
  const clean = String(text || "").replace(/\s+/g, " ").trim();
  if (!speechSupported() || !clean) {
    if (onEnd) onEnd();
    return false;
  }
  try {
    const synth = window.speechSynthesis;
    synth.cancel();
    const u = new SpeechSynthesisUtterance(clean);
    if (viVoice) u.voice = viVoice;
    u.lang = "vi-VN";
    u.rate = 0.98;
    u.pitch = 1.05;
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      if (onEnd) onEnd();
    };
    u.onend = finish;
    u.onerror = finish;
    synth.speak(u);
    return true;
  } catch {
    if (onEnd) onEnd();
    return false;
  }
}

// ------------------------------------------------------------------
// API gốc (2026-11-21) — giữ nguyên chữ ký cho KidDashboard,
// KidHomePanel và các nơi gọi cũ. PR #208 từng ghi đè mất các export
// này khiến build gãy MISSING_EXPORT "speak"; từ nay sửa speech.js
// phải giữ ĐỦ cả hai bộ export.

/** Trình duyệt có hỗ trợ TTS không (kiểm tra cả SpeechSynthesisUtterance). */
export function canSpeak() {
  return (
    typeof window !== "undefined" &&
    "speechSynthesis" in window &&
    "SpeechSynthesisUtterance" in window
  );
}

/** Ngưng câu đang đọc — bản tên dài của stopSpeak(). */
export function stopSpeaking() {
  stopSpeak();
}

/**
 * Đọc to `text`. Mặc định tiếng Việt, `rate` = 1, `pitch` = 1.
 * Trả về true nếu đã gửi câu vào hàng đọc. Đọc chuỗi mới thì câu cũ
 * dừng trước, không để hai câu chồng nhau. Mọi lỗi đều nuốt im lặng.
 */
export function speak(text, { lang = "vi-VN", rate = 1, pitch = 1 } = {}) {
  const value = String(text || "").trim();
  if (!value || !canSpeak()) return false;
  try {
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(value);
    if (viVoice && /^vi/i.test(lang)) u.voice = viVoice;
    u.lang = lang;
    u.rate = rate;
    u.pitch = pitch;
    window.speechSynthesis.speak(u);
    return true;
  } catch {
    return false;
  }
}
