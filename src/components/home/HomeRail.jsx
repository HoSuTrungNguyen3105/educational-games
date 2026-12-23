import { useRef } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

/** Rail cuộn ngang DÙNG CHUNG cho các section dạng dải của trang chủ:
 *  khung board + nút prev/next tròn ở hai mép, cuộn ~80% bề rộng đang
 *  thấy mỗi lần bấm. Chỉ hiện nút trên thiết bị có hover (màn cảm ứng
 *  vuốt trực tiếp) — ẩn bằng CSS ở khối .gq-railnav. `dataRail` giữ
 *  nguyên giá trị cũ của từng section vì cơ chế nhớ vị trí cuộn
 *  (writeScrollMemo) đọc theo thuộc tính data-rail. */
export default function HomeRail({ dataRail, children }) {
  const railRef = useRef(null);
  const scrollRail = (dir) => {
    const el = railRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: "smooth" });
  };
  return (
    <div className="gq-railwrap">
      <button className="gq-railnav gq-railnav--prev" onClick={() => scrollRail(-1)} aria-label="Cuộn danh sách sang trái">
        <ChevronLeft className="w-5 h-5" aria-hidden="true" />
      </button>
      <div className="gq-rail gq-board" data-rail={dataRail} ref={railRef}>
        {children}
      </div>
      <button className="gq-railnav gq-railnav--next" onClick={() => scrollRail(1)} aria-label="Cuộn danh sách sang phải">
        <ChevronRight className="w-5 h-5" aria-hidden="true" />
      </button>
    </div>
  );
}
