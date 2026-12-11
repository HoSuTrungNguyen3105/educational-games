import { GAME_MODE_LABEL } from "../lib/gameMode.js";

/** Ô game DÙNG CHUNG cho trang chủ lẫn trang Danh mục: vòng tròn ảnh/icon,
 *  badge Học/Chơi/Mới, tên + pill tuổi + pill chế độ chơi (một mình/cùng
 *  nhau — prop `mode`: "solo" | "coop", xem lib/gameMode.js).
 *  Style nằm ở home-gq.css (.gq-card). */
export default function GqGameCard({ icon, name, tint, badge, age, note, thumb, play, mode }) {
  return (
    <button
      onClick={play}
      aria-label={`Chơi ${name}`}
      title={name}
      className="gq-card"
    >
      {badge && (
        <span className={`gq-card__badge gq-card__badge--${badge === "Mới" ? "new" : badge === "Học" ? "learn" : "play"}`}>
          {badge}
        </span>
      )}
      <span
        className="gq-card__ring"
        style={{ backgroundColor: tint }}
        aria-hidden="true"
      >
        {thumb ? <img src={thumb} alt="" loading="lazy" /> : (icon || String(name || " ").trim().charAt(0).toUpperCase())}
      </span>
      <span className="gq-card__name">{name}</span>
      {(age || mode) && (
        <span className="gq-card__pills">
          {age && <span className="gq-card__age">{age}</span>}
          {mode && <span className={`gq-card__mode gq-card__mode--${mode}`}>{GAME_MODE_LABEL[mode]}</span>}
        </span>
      )}
      {note && <span className="gq-card__note">{note}</span>}
    </button>
  );
}
