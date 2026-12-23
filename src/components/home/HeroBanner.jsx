/** Banner ngang cỡ lớn — dùng cho Game nhập vai và Truyện tương tác. */
export default function HeroBanner({ thumb, badge, title, sub, cta, ariaLabel, onClick, style, ctaStyle }) {
  return (
    <button type="button" className="gq-rpg-banner" style={style} onClick={onClick} aria-label={ariaLabel}>
      {thumb && (
        <img className="gq-rpg-banner__img" src={thumb} alt="" aria-hidden="true" loading="lazy" decoding="async"
          onError={(e) => { e.currentTarget.style.display = "none"; }} />
      )}
      <span className="gq-rpg-banner__shade" aria-hidden="true" />
      <span className="gq-rpg-banner__body">
        <span className="gq-rpg-banner__badge">{badge}</span>
        <span className="gq-rpg-banner__title">{title}</span>
        <span className="gq-rpg-banner__sub">{sub}</span>
      </span>
      <span className="gq-rpg-banner__cta" style={ctaStyle}>{cta}</span>
    </button>
  );
}
