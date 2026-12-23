import { ChevronRight } from "lucide-react";

/** Đầu mục DÙNG CHUNG cho mọi section của trang chủ, theo diện mạo của
 *  section "Hôm nay của bé": biển gỗ (gradient nâu, nghiêng −1deg) với
 *  huy hiệu tròn vàng ở mép trái chứa `icon` của section, `count` (nếu
 *  có) thành pill đỏ nhỏ ngay trên biển, `sub` nằm dưới biển, pill
 *  "Xem tất cả" ở mép phải khi có `onSeeAll`. `sub` nhận cả JSX (khu
 *  Game học tập có nút "Bỏ lọc" trong dòng mô tả). */
export default function HomeSectionHead({ icon, title, count, sub, onSeeAll }) {
  return (
    <div className="gq-todayhead">
      <div className="gq-todayhead__left">
        <div className="gq-woodsign">
          <span className="gq-woodsign__badge" aria-hidden="true">{icon}</span>
          <h2 className="gq-woodsign__t">{title}</h2>
          {count != null && <span className="gq-woodsign__n">{count}</span>}
        </div>
        {sub && <p className="gq-todayhead__sub">{sub}</p>}
      </div>
      {onSeeAll && (
        <button className="gq-seeall" onClick={onSeeAll}>
          Xem tất cả
          <ChevronRight className="w-4 h-4" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
