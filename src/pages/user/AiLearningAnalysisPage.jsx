// pages/user/AiLearningAnalysisPage.jsx
//
// Trang phân tích kết quả học tập CỦA CHÍNH MÌNH.
//
// `studentId` không được truyền — AI Service sẽ tự chốt người dùng từ Bearer token,
// nên kể cả sửa request trong DevTools cũng không xem được dữ liệu người khác.
//
// Mobile: RouteShell đã lo nút "← Về trang chủ"; ở đây chỉ lo phần nội dung và
// chừa chỗ cho nút nổi chat ở đáy màn hình.

import AiChatWidget from "../../components/ai/AiChatWidget.jsx";
import AiLearningAnalysisPanel from "../../components/ai/AiLearningAnalysisPanel.jsx";
import StudentPageHeader, { StudentPageLayout } from "../../components/student/StudentPageHeader.jsx";

export default function AiLearningAnalysisPage() {
  return (
    <div className="flex-1 w-full">
      <StudentPageLayout widthClass="max-w-6xl">
        <StudentPageHeader title="Tiến bộ của bạn" subtitle="Xem điểm và gợi ý ôn tập được hệ thống tổng hợp từ các ván bạn đã chơi." />

        <AiLearningAnalysisPanel />
      </StudentPageLayout>

      {/* Chừa chỗ cho nút nổi chat ở góc phải trên mobile */}
      <div className="h-20 sm:h-4" aria-hidden />

      <AiChatWidget />
    </div>
  );
}