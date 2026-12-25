import { ErrorState, Loader } from "../../../components/ui";

export default function SectionState({ loading, error, onRetry, children }) {
  if (loading) return <div className="flex justify-center py-10"><Loader label="Đang tải..." /></div>;
  if (error) return <ErrorState title="Có lỗi xảy ra" subtitle={error} onRetry={onRetry} />;
  return children;
}
