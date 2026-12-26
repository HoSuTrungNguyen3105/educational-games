
export function Loader({ label = "Đang tải..." }) {
  return (
    <div className="feedback-loader__layout admin-muted-text admin-flex-row">
      <div className="feedback-loader__block admin-relative">
        <div className="feedback-loader__panel admin-pill"></div>
        <div className="feedback-loader__panel--2 admin-border-ticket admin-pill"></div>
      </div>
      <p className="feedback-loader__text">{label}</p>
    </div>
  );
}
