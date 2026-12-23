import { useEffect } from "react";
import { peekHomeScrollIntent } from "../components/BottomNav.jsx";

/* ───────── GIỮ CUỘN NGANG TỪNG HÀNG GAME KHI QUAY LẠI HOME ─────────
 * Nguyên chốt 23/12: chuyển sang trang mới luôn hiện từ đầu trang, kể cả
 * quay về home từ admin/game. Vì vậy hook này KHÔNG khôi phục cuộn dọc nữa
 * (bản cũ làm home nhảy xuống vị trí cũ sau khi router đã cuộn lên top);
 * chỉ giữ cuộn ngang của từng hàng game để không phải vuốt lại từ đầu hàng.
 * sessionStorage chỉ sống trong tab hiện tại. */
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
    // y luôn 0 để xoá vị trí dọc của bản cũ còn nằm trong sessionStorage.
    sessionStorage.setItem(SCROLL_MEMO_KEY, JSON.stringify({ y: 0, rails }));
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
    let restoring = targets.length > 0;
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
      // Nội dung trang chủ tải bất đồng bộ nên hàng game có thể xuất hiện
      // muộn; chờ tối đa ~9 giây để khôi phục cuộn ngang. Cuộn dọc tuyệt
      // đối không khôi phục: router đã đưa trang mới về top.
      const waiting = targets.filter(([key]) => present.has(key) || tries < 7);
      const pending = restored < waiting.length;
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
    // Router cuộn về top ngay khi đổi hash, lúc HomeScreen chưa unmount.
    // Bấm/phím nghĩa là sắp rời trang: chốt cuộn ngang tại đây rồi làm ngơ
    // mọi scroll trong ~0,8 giây kế để không ghi đè vị trí hàng game.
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
