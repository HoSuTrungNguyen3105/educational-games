import { useMemo } from "react";
import { hashString } from "../../lib/subjectMeta.js";

/**
 * Confetti — dải hoạ tiết ôm lấy phần đầu trang (đằng sau header).
 *
 * Vị trí tính theo PIXEL trong khung cao cố định (xem `.gq-confetti`), không
 * tính theo % của chiều cao trang — nếu tính theo % thì trang bị kéo dài và
 * sinh thanh cuộn thứ hai. Danh sách vị trí cố định để không nhảy mỗi lần render.
 */
export default function Confetti() {
  const bits = useMemo(() => {
    const marks = ["★", "♥", "●", "★", "♥", "★", "●", "♥"];
    const colors = ["#ffd45e", "#ff8a8a", "#7fd18a", "#8fb8ff", "#ffb3d1", "#c8a6ff"];
    const H = 200; // khớp height của .gq-confetti
    return Array.from({ length: 34 }, (_, i) => {
      const n = hashString(`confetti-${i}`);
      return {
        left: `${(n % 970) / 10}%`,
        top: `${(n % (H - 24)) + 4}px`,
        size: 9 + (n % 15),
        color: colors[n % colors.length],
        char: marks[n % marks.length],
        op: 0.3 + ((n % 5) / 10),
      };
    });
  }, []);

  return (
    <div className="gq-confetti" aria-hidden="true">
      {bits.map((b, i) => (
        <span
          key={i}
          style={{
            position: "absolute",
            left: b.left,
            top: b.top,
            fontSize: b.size,
            color: b.color,
            opacity: b.op,
            lineHeight: 1,
          }}
        >
          {b.char}
        </span>
      ))}
    </div>
  );
}
