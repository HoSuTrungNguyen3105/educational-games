// speech.js — giọng đọc tiếng Việt bằng speechSynthesis có sẵn của
// trình duyệt (không cần API key, chạy cả offline sau khi trang đã
// tải). Dùng cho nút "Nghe đọc" trong LessonPlayer: bé bấm là nghe
// đọc tiêu đề/nội dung/câu hỏi của bài học.
//
// Chọn giọng vi-VN nếu thiết bị có; không có thì vẫn đặt lang="vi-VN"
// để trình duyệt tự chọn giọng gần nhất. Thiết bị không hỗ trợ
// speechSynthesis → speechSupported() trả false, nơi dùng ẩn nút.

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
