import { ErrorState, Loader } from "../../../components/ui";

export default function SectionState({ loading, error, onRetry, children }) {
  if (loading) return <div className="section-state__layout admin-flex-row"><Loader label="Đang tải..." /></div>;
  if (error) return <ErrorState title="Có lỗi xảy ra" subtitle={error} onRetry={onRetry} />;
  return children;
}
