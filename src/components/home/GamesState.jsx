import { PartyPopper } from "lucide-react";
import { EmptyState, ErrorState, Loader } from "../ui";

/** Trạng thái lỗi / đang tải / rỗng dùng chung; có dữ liệu thì render children.
 * error xét TRƯỚC games===null: tải lỗi thì games vẫn null, để games trước
 * là ErrorState không bao giờ hiện (quay vòng mãi). */
export default function GamesState({ error, loading, empty, onRetry, children }) {
  if (error) return <ErrorState title="Không tải được danh sách" subtitle={error} onRetry={onRetry} />;
  if (loading) return <Loader label="Đang tải trò chơi..." />;
  if (empty) return <EmptyState icon={<PartyPopper className="w-10 h-10 text-gray-400" />} title="Chưa có trò chơi nào" subtitle="Thầy cô thêm game vào nhé!" />;
  return children;
}
