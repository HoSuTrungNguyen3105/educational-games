import { useEffect, useState } from "react";
import { ArrowUp } from "lucide-react";

// Nút lên đầu trang ở cụm nút tròn phải của home, nằm trên nút Ủng hộ.
// Chỉ hiện khi đã cuộn xuống đủ xa; ẩn mượt ở đầu trang. Vị trí chừa
// bottom nav + safe-area ở mobile (cụm hiện tại: AI 96px, Hỗ trợ 150px,
// Ủng hộ 204px — nút này 258px; desktop lg: 24/84/138/192px).
export default function ScrollTopButton() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 480);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const toTop = () => {
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
  };

  return (
    <button
      type="button"
      onClick={toTop}
      aria-label="Lên đầu trang"
      title="Lên đầu trang"
      aria-hidden={!visible}
      tabIndex={visible ? 0 : -1}
      className={`fixed bottom-[258px] right-4 lg:bottom-[192px] lg:right-6 z-40 w-12 h-12 rounded-full
                  bg-gradient-to-b from-[#3b82f6] to-[#2563eb] text-white
                  shadow-[0_10px_24px_rgba(37,99,235,.45)] ring-2 ring-white/70
                  flex items-center justify-center
                  transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_14px_28px_rgba(37,99,235,.5)]
                  active:scale-95 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#93c5fd]
                  ${visible ? "opacity-100 translate-y-0 pointer-events-auto" : "opacity-0 translate-y-3 pointer-events-none"}`}
      style={{ marginBottom: "env(safe-area-inset-bottom, 0px)" }}
    >
      <ArrowUp className="w-5 h-5" strokeWidth={2.6} aria-hidden="true" />
    </button>
  );
}
