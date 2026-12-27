import { TriangleAlert } from "lucide-react";
import { PrimaryButton } from "../buttons/PrimaryButton.jsx";

import { Button } from "../buttons/Button.jsx";
export function ErrorState({ title = "Đã có lỗi xảy ra", subtitle, onRetry }) {
  return (
    <div className="feedback-error-state__layout admin-flex-row">
      <TriangleAlert className="feedback-error-state__triangle-alert" />
      <h3 className="feedback-error-state__subsection-title">{title}</h3>
      {subtitle && <p className="feedback-error-state__text admin-muted-text">{subtitle}</p>}
      {onRetry && <Button variant="primary" onClick={onRetry}>Thử lại</Button>}
    </div>
  );
}
