import { TriangleAlert } from "lucide-react";
import { PrimaryButton } from "../buttons/PrimaryButton.jsx";

export function ErrorState({ title = "Đã có lỗi xảy ra", subtitle, onRetry }) {
  return (
    <div className="edu-flex edu-flex-col edu-items-center edu-justify-center edu-text-center edu-py-16 edu-px-6 edu-gap-3">
      <TriangleAlert className="edu-w-12 edu-h-12 edu-text-ticket-70" />
      <h3 className="edu-font-display edu-text-lg edu-text-ticket">{title}</h3>
      {subtitle && <p className="edu-text-sm edu-text-8a7c63 edu-max-w-sm">{subtitle}</p>}
      {onRetry && <PrimaryButton onClick={onRetry}>Thử lại</PrimaryButton>}
    </div>
  );
}
