import { useState } from "react";
import { GAME_MODE_LABEL } from "../../lib/gameMode.js";

/** Thẻ game RIÊNG cho trang chủ theo ảnh mẫu mới: ảnh bìa chữ nhật bo
 *  tròn tỉ lệ 4/3 phủ kín (cover), nhãn loại ở góc trái trên vùng ảnh,
 *  tên 2 dòng + pill tuổi ở dưới. Dùng cho MỌI section của trang chủ
 *  (trang Danh mục vẫn dùng GqGameCard dùng chung như cũ).
 *  Màu nhãn theo loại: "Học" xanh dương, "Mới" cam đỏ, "Offline" cam hổ
 *  phách, còn lại tím. Thiếu ảnh bìa thì nền tint + icon/chữ cái đầu tên
 *  game. `ariaLabel` ghi đè nhãn mặc định "Chơi {name}" (thẻ Môn học
 *  không phải game để "chơi"). */
export default function HomeGameCard({ icon, name, tint, badge, age, note, thumb, play, ariaLabel, mode }) {
  const [thumbBroken, setThumbBroken] = useState(false);
  return (
    <button
      onClick={play}
      aria-label={ariaLabel || `Chơi ${name}`}
      title={name}
      className="gq-hcard"
    >
      <span className="gq-hcard__media" style={{ backgroundColor: tint }} aria-hidden="true">
        {thumb && !thumbBroken ? (
          <img src={thumb} alt="" loading="lazy" decoding="async" onError={() => setThumbBroken(true)} />
        ) : (
          <span className="gq-hcard__glyph">{icon || String(name || " ").trim().charAt(0).toUpperCase()}</span>
        )}
        {badge && (
          <span className={`gq-hcard__badge gq-hcard__badge--${badge === "Mới" ? "new" : badge === "Học" ? "learn" : badge === "Offline" ? "offline" : "play"}`}>
            {badge}
          </span>
        )}
      </span>
      <span className="gq-hcard__name">{name}</span>
      {(age || mode) && (
        <span className="gq-hcard__pills">
          {age && <span className="gq-hcard__age">{age}</span>}
          {mode && <span className={`gq-hcard__mode gq-hcard__mode--${mode}`}>{GAME_MODE_LABEL[mode]}</span>}
        </span>
      )}
      {note && <span className="gq-hcard__note">{note}</span>}
    </button>
  );
}

/** Render một danh sách thẻ (mỗi phần tử có `key` + props của HomeGameCard). */
export function HomeGameCards({ cards }) {
  return cards.map(({ key, ...card }) => <HomeGameCard key={key} {...card} />);
}
