import { useEffect } from "react";
import { peekHomeScrollIntent } from "../components/BottomNav.jsx";

/* ───────── GIỮ VỊ TRÍ CUỘN KHI ĐI CHƠI GAME RỒI QUAY LẠI ─────────
 * Rời trang là unmount HomeScreen, và router.js luôn scrollTo(0) khi điều
 * hướng → mất cả cuộn dọc của trang lẫn cuộn ngang của từng hàng game.
 * Trên điện thoại mỗi hàng là một thanh cuộn ngang, nên chơi game ở cuối hàng
 * xong quay về là hàng bị kéo về đầu, phải vuốt lại — khối này ghi nhớ cả hai.
 * sessionStorage (chỉ sống trong tab hiện tại): mở app lần sau vẫn vào đầu trang. */
const SCROLL_MEMO_KEY = "gq:home:scroll:v1";

function readScrollMemo() {
  try {
    return JSON.parse(sessionStorage.getItem(SCROLL_MEMO_KEY) || "null");
  } catch {
    return null;
  }
}

function writeScrollMemo() {
  try {
    const rails = {};
    document.querySelectorAll("[data-rail]").forEach((el) => {
      rails[el.dataset.rail] = Math.round(el.scrollLeft);
    });
    sessionStorage.setItem(SCROLL_MEMO_KEY, JSON.stringify({ y: Math.round(window.scrollY), rails }));
  } catch {
    /* sessionStorage bị chặn (private mode…) — chỉ là tiện ích, không phá trang */
  }
}

export default function useHomeScrollMemory() {
  /* Khôi phục + ghi nhớ vị trí cuộn (bộ nhớ ở SCROLL_MEMO_KEY phía trên).
   * Gộp chung MỘT effect: tách làm hai thì effect ghi dễ chạy trước khi các hàng
   * ngang kịp nhận scrollLeft, xoá mất vị trí vừa khôi phục. */
  useEffect(() => {
    // Có "ý định cuộn" từ thanh điều hướng ở trang khác (vd bấm mục Game
    // ở trang Danh mục) thì ý định đó thắng: không khôi phục vị trí cũ,
    // effect riêng bên dưới sẽ cuộn tới section được yêu cầu.
    const saved = peekHomeScrollIntent() ? null : readScrollMemo();
    // Số hàng từng cuộn ngang (scrollLeft > 0) — phải khôi phục đủ mới xong.
    const targets = Object.entries(saved?.rails || {}).filter(([, x]) => x > 0);
    let restoring = targets.length > 0 || (saved?.y || 0) > 0;
    let finished = false;
    let timer = 0;
    let tries = 0;

    const finish = () => {
      if (finished) return;
      finished = true;
      restoring = false;
      writeScrollMemo();
    };

    const apply = () => {
      tries += 1;
      const present = new Set();
      let restored = 0;
      document.querySelectorAll("[data-rail]").forEach((el) => {
        const key = el.dataset.rail;
        present.add(key);
        const want = saved?.rails?.[key] || 0;
        if (want <= 0) return;
        // So sánh có dung sai: scrollLeft trả về số lẻ (12.4) trong khi bộ nhớ
        // đã làm tròn (12), so bằng tuyệt đối thì khôi phục không bao giờ "xong".
        if (Math.abs(el.scrollLeft - want) > 2) el.scrollLeft = want;
        if (Math.abs(el.scrollLeft - want) <= 2) restored += 1;
      });
      const maxY = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      const savedY = saved?.y || 0;
      const wantY = Math.min(savedY, maxY);
      if (wantY - window.scrollY > 2) window.scrollTo(0, wantY);
      // Nội dung trang chủ tải bất đồng bộ (game/ảnh) nên lúc mới quay lại
      // trang còn ngắn: KHÔNG chốt vị trí theo chiều cao hiện tại (kẹp
      // wantY rồi ghi đè bộ nhớ làm mất chỗ cũ). Chờ trang dài đủ để cuộn
      // tới đúng savedY, tối đa ~9 giây; người dùng chạm/cuộn là dừng chờ
      // ngay (onInput). Hết lượt chờ mà trang vẫn ngắn hơn thì giữ nguyên
      // bộ nhớ cũ, không ghi đè bằng vị trí bị kẹp.
      const waiting = targets.filter(([key]) => present.has(key) || tries < 7);
      const pending = restored < waiting.length || savedY - window.scrollY > 2;
      if (!pending) {
        finish();
        return;
      }
      if (tries >= 60) {
        finished = true;
        restoring = false;
        return;
      }
      timer = window.setTimeout(apply, 150);
    };

    const remember = () => {
      // Không throttle: ghi trực tiếp ~100 byte mỗi lần scroll rẻ hơn để trễ,
      // và trễ (rAF/setTimeout) sẽ mất vị trí nếu người dùng cuộn rồi bấm ngay.
      if (restoring || Date.now() < leavingUntil) return;
      writeScrollMemo();
    };
    // router.js gọi scrollTo(0) NGAY khi đổi hash, lúc HomeScreen chưa unmount →
    // cú nhảy đó kích hoạt remember và ghi đè y=900 thành 0. Bấm/cúc phím nghĩa là
    // sắp rời trang: chốt vị trí tại đây rồi làm ngơ mọi scroll trong ~0,8 giây kế
    // (đủ cho React unmount, không đủ để người dùng kịp cuộn lại).
    let leavingUntil = 0;
    const onInput = () => {
      finish();
      leavingUntil = Date.now() + 800;
      writeScrollMemo();
    };
    const INPUT_EVENTS = ["pointerdown", "wheel", "keydown", "touchstart"];
    INPUT_EVENTS.forEach((ev) => window.addEventListener(ev, onInput, { capture: true, passive: true }));

    if (restoring) apply();
    else writeScrollMemo();
    window.addEventListener("scroll", remember, { passive: true });
    document.addEventListener("scroll", remember, true);

    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("scroll", remember);
      document.removeEventListener("scroll", remember, true);
      INPUT_EVENTS.forEach((ev) => window.removeEventListener(ev, onInput, { capture: true }));
    };
  }, []);
}
