import { useEffect, useState, lazy, Suspense } from 'react'
import { navigate } from '../../lib/router.js'
import TeacherLayout from './TeacherLayout.jsx'
import { Loader, Toast } from '../../components/ui'

// Lazy-loaded teacher subpages & tools
const TeacherDashboard = lazy(() => import('./TeacherDashboard.jsx'));
const CreateGameFlow = lazy(() => import('./CreateGameFlow.jsx'));
const TeacherResults = lazy(() => import('./TeacherResults.jsx'));
const UserManagement = lazy(() => import('./UserManagement.jsx'));
const RoleListManagement = lazy(() => import('./RoleListManagement.jsx'));
const PermissionManagement = lazy(() => import('./PermissionManagement.jsx'));
const TemplateManagement = lazy(() => import('./TemplateManagement.jsx'));
const TemplateStoragePage = lazy(() => import('./TemplateStoragePage.jsx'));
const TemplateFormPage = lazy(() => import('./TemplateFormPage.jsx'));
const BirthdayPageManagement = lazy(() => import('./BirthdayPageManagement.jsx'));
const StudioLessons = lazy(() => import('./StudioLessons.jsx'));
const AiLessonGenerator = lazy(() => import('./studio/AiLessonGenerator.jsx'));
const StudioEditor = lazy(() => import('./StudioEditor.jsx'));
const AiStudioPage = lazy(() => import('./AiStudioPage.jsx'));
const DocumentStudio = lazy(() => import('./DocumentStudio.jsx'));
const DocumentTemplates = lazy(() => import('./DocumentTemplates.jsx'));
const DocumentStudioEditor = lazy(() => import('./DocumentStudioEditor.jsx'));

const PdfEditorPage = lazy(() => import('./pdf-editor/PdfEditorPage.jsx'));
const GameConfigEditor = lazy(() => import('./GameConfigEditor.jsx'));
const CategoryManagement = lazy(() => import('./CategoryManagement.jsx'));
const SubjectManagement = lazy(() => import('./SubjectManagement.jsx'));
const QuestionBankManagement = lazy(() => import('./QuestionBankManagement.jsx'));
const GameLibraryManagement = lazy(() => import('./GameLibraryManagement.jsx'));
const CoinManagement = lazy(() => import('./CoinManagement.jsx'));
const DailyTaskManagement = lazy(() => import('./DailyTaskManagement.jsx'));
const TeacherChat = lazy(() => import('./TeacherChat.jsx'));
const TeacherProfile = lazy(() => import('./TeacherProfile.jsx'));
const ClassManagement = lazy(() => import('./ClassManagement.jsx'));
const ClassToolsPage = lazy(() => import('./class-tools/ClassToolsPage.jsx'));
const KnowledgeHeatmapPage = lazy(() => import('./KnowledgeHeatmapPage.jsx'));
const ClassScheduleManagement = lazy(() => import('./ClassScheduleManagement.jsx'));
const EventManagement = lazy(() => import('./EventManagement.jsx'));
const ClassStudents = lazy(() => import('./ClassStudents.jsx'));
const AssignmentCreate = lazy(() => import('./AssignmentCreate.jsx'));
const AssignmentEdit = lazy(() => import('./AssignmentEdit.jsx'));
const AssignmentDetail = lazy(() => import('./AssignmentDetail.jsx'));
const AssignmentList = lazy(() => import('./AssignmentList.jsx'));
const AvatarManagement = lazy(() => import('./AvatarManagement.jsx'));
const PetCatalogManagement = lazy(() => import('./PetCatalogManagement.jsx'));
const UploadItems = lazy(() => import('./UploadItems.jsx'));
const PlantTypeManagement = lazy(() => import('./PlantTypeManagement.jsx'));
const ImageLibrary = lazy(() => import('./ImageLibrary.jsx'));
const ReminderManagement = lazy(() => import('./ReminderManagement.jsx'));
const NotificationCenterPage = lazy(() => import('./NotificationCenterPage.jsx'));
const StudentAlertsPage = lazy(() => import('./StudentAlertsPage.jsx'));
const AttendanceManagement = lazy(() => import('./AttendanceManagement.jsx'));
const AiStudentAnalysisPage = lazy(() => import('./AiStudentAnalysisPage.jsx'));
const AiChatHistoryPage = lazy(() => import('./AiChatHistoryPage.jsx'));
const AiManagementPage = lazy(() => import('./AiManagementPage.jsx'));
const NovelReaderPage = lazy(() => import('./NovelReaderPage.jsx'));
const VthConfigManagement = lazy(() => import('./VthConfigManagement.jsx'));
const AdminSettings = lazy(() => import('./AdminSettings.jsx'));
const SupportTicketManagement = lazy(() => import('./SupportTicketManagement.jsx'));
const TeacherSupportTickets = lazy(() => import('./TeacherSupportTickets.jsx'));

/* Hai trang EDITOR được render toàn màn hình, KHÔNG có sidebar quản trị:
 *   • /dashboard/ai-lesson-creator/:lessonId — Tạo bài học AI (soạn bài học)
 *   • /dashboard/documents/:documentId — Teacher Document Studio (Word/PPT)
 * Danh sách (…/ai-lesson-creator, …/documents) vẫn nằm trong TeacherLayout
 * như cũ. "admin-studio-edit" là route cũ của editor — giữ trong set để
 * link cũ mở vào không nháy layout trước khi effect bên dưới thay URL. */
const STANDALONE_EDITORS = new Set(["admin-lesson-creator-edit", "admin-studio-edit", "admin-document-edit"]);

export default function TeacherApp({ user, route, onLogout, showToast, toast }) {
  const [refreshFlag, setRefreshFlag] = useState(0);
  const bump = () => setRefreshFlag(f => f + 1);

  const goCreate = () => navigate("/dashboard/create");
  const goLibrary = () => navigate("/dashboard/library");

  const page = route.name;

  /* Các route cũ đã đổi chỗ — thay URL (replace, không thêm history) về
   * route chuẩn để link cũ/bookmark không 404:
   *   • Avatar đã gộp: /dashboard/avatar-template, /dashboard/body-custom
   *     → /dashboard/avatar-items kèm ?tab= tương ứng. Trong lúc chờ thay
   *     URL, khối render bên dưới vẫn hiện trang gộp với defaultTab đúng.
   *   • AI Studio tách theo REFACTOR_AI_STUDIO.md: /dashboard/studio
   *     → /dashboard/ai-studio (trang cấu hình Gia sư AI mới);
   *     /dashboard/studio/:lessonId → /dashboard/ai-lesson-creator/:lessonId
   *     (editor tạo bài học).
   *   • Trang Câu hỏi theo game đã gộp vào Ngân hàng câu hỏi:
   *     /dashboard/all-questions → /dashboard/question-bank, kèm
   *     sessionStorage 'edu_qb_open'='byGame' để trang đích mở thẳng
   *     tab "Theo game" (góc nhìn "Tất cả câu hỏi" đã gỡ). */
  const legacyLessonId = route.params?.lessonId;
  useEffect(() => {
    if (page === "admin-avatar-template") {
      window.location.replace("#/dashboard/avatar-items?tab=template");
    } else if (page === "admin-body-custom") {
      window.location.replace("#/dashboard/avatar-items?tab=body");
    } else if (page === "admin-studio") {
      window.location.replace("#/dashboard/ai-studio");
    } else if (page === "admin-studio-edit" && legacyLessonId) {
      window.location.replace(`#/dashboard/ai-lesson-creator/${legacyLessonId}`);
    } else if (page === "admin-all-questions") {
      try { sessionStorage.setItem("edu_qb_open", "byGame"); } catch { /* bỏ qua */ }
      window.location.replace("#/dashboard/question-bank");
    }
  }, [page, legacyLessonId]);

  const content = (
    <Suspense fallback={<div className="p-12 flex items-center justify-center"><Loader label="Đang tải dữ liệu..." /></div>}>
        {page === "admin-dashboard" && <TeacherDashboard key={refreshFlag} user={user} onLogout={onLogout} onOpenLibrary={goLibrary} onCreate={goCreate} onEdit={(id) => navigate(`/dashboard/edit/${id}`)} onResults={(id) => navigate(`/dashboard/results/${id}`)} showToast={showToast} />}
        {page === "admin-library" && <GameLibraryManagement key={refreshFlag} onCreate={goCreate} onEdit={(id) => navigate(`/dashboard/edit/${id}`)} onResults={(id) => navigate(`/dashboard/results/${id}`)} showToast={showToast} onChanged={bump} />}
        {page === "admin-create" && <CreateGameFlow key="create" gameId={null} showToast={showToast} onDone={() => { bump(); goLibrary(); }} onCancel={goLibrary} />}
        {page === "admin-edit" && <CreateGameFlow key={route.params.gameId} gameId={route.params.gameId} showToast={showToast} onDone={() => { bump(); goLibrary(); }} onCancel={goLibrary} />}
        {page === "admin-results" && <TeacherResults gameId={route.params.gameId} onBack={goLibrary} />}
        {page === "admin-users" && <UserManagement user={user} showToast={showToast} />}
        {page === "admin-roles" && <RoleListManagement user={user} showToast={showToast} />}
        {page === "admin-permissions" && <PermissionManagement user={user} showToast={showToast} />}
        {page === "admin-coins" && <CoinManagement user={user} showToast={showToast} />}
        {page === "admin-daily-tasks" && <DailyTaskManagement showToast={showToast} />}
        {page === "admin-templates" && <TemplateManagement showToast={showToast} />}
        {page === "admin-template-storage" && <TemplateStoragePage showToast={showToast} />}
        {page === "admin-template-new" && <TemplateFormPage showToast={showToast} />}
        {page === "admin-template-edit" && <TemplateFormPage key={route.params.templateId} showToast={showToast} route={route} />}
        {page === "admin-birthday" && <BirthdayPageManagement showToast={showToast} />}
        {page === "admin-lesson-creator" && <StudioLessons showToast={showToast} />}
        {page === "admin-lesson-creator-generate" && <AiLessonGenerator showToast={showToast} />}
        {page === "admin-lesson-creator-edit" && <StudioEditor key={route.params.lessonId} lessonId={route.params.lessonId} showToast={showToast} />}
        {page === "admin-ai-studio" && <AiStudioPage showToast={showToast} />}
        {/* Route cũ trước khi tách: render tạm đúng trang đích trong lúc
            effect chuyển hướng thay URL (tránh nháy trang trống/404). */}
        {page === "admin-studio" && <AiStudioPage showToast={showToast} />}
        {page === "admin-studio-edit" && <StudioEditor key={route.params.lessonId} lessonId={route.params.lessonId} showToast={showToast} />}
        {page === "admin-documents" && <DocumentStudio showToast={showToast} />}
        {page === "admin-document-templates" && <DocumentTemplates showToast={showToast} />}
        {page === "admin-document-edit" && <DocumentStudioEditor key={route.params.documentId} documentId={route.params.documentId} showToast={showToast} />}
        {page === "admin-pdf-editor" && <PdfEditorPage showToast={showToast} />}
        {page === "admin-game-config" && <GameConfigEditor key={refreshFlag} showToast={showToast} />}
        {page === "admin-vth-config" && <VthConfigManagement showToast={showToast} />}
        {page === "admin-settings" && <AdminSettings user={user} showToast={showToast} />}
        {page === "admin-categories" && <CategoryManagement showToast={showToast} />}
        {page === "admin-subjects" && <SubjectManagement showToast={showToast} />}
        {/* Route cũ /dashboard/all-questions: render tạm trang đích trong
            lúc effect chuyển hướng thay URL (tránh nháy trang trống/404). */}
        {page === "admin-all-questions" && <QuestionBankManagement showToast={showToast} />}
        {page === "admin-question-bank" && <QuestionBankManagement showToast={showToast} />}
        {page === "admin-chat" && <TeacherChat user={user} showToast={showToast} />}
        {page === "admin-profile" && <TeacherProfile user={user} onLogout={onLogout} showToast={showToast} />}
        {page === "admin-classes" && <ClassManagement showToast={showToast} />}
        {page === "admin-class-tools" && <ClassToolsPage showToast={showToast} />}
        {page === "admin-heatmap" && <KnowledgeHeatmapPage showToast={showToast} />}
        {page === "admin-schedule" && <ClassScheduleManagement showToast={showToast} />}
        {page === "admin-events" && <EventManagement showToast={showToast} />}
        {page === "admin-class-students" && <ClassStudents classId={route.params?.classId} />}
        {page === "admin-assignments" && <AssignmentList showToast={showToast} />}
        {page === "admin-assignment-new" && <AssignmentCreate />}
        {page === "admin-assignment-edit" && <AssignmentEdit assignmentId={route.params?.assignmentId} />}
        {page === "admin-assignment-detail" && <AssignmentDetail assignmentId={route.params?.assignmentId} />}
        {page === "admin-avatar-items" && <AvatarManagement showToast={showToast} />}
        {page === "admin-avatar-template" && <AvatarManagement showToast={showToast} defaultTab="template" />}
        {page === "admin-pet-catalog" && <PetCatalogManagement showToast={showToast} />}
        {page === "admin-plant-types" && <PlantTypeManagement showToast={showToast} />}
        {page === "admin-body-custom" && <AvatarManagement showToast={showToast} defaultTab="body" />}
        {page === "admin-images" && <ImageLibrary user={user} showToast={showToast} />}
        {page === "admin-upload-items" && <UploadItems showToast={showToast} />}
        {page === "admin-reminders" && <ReminderManagement showToast={showToast} />}
        {page === "admin-notifications" && <NotificationCenterPage showToast={showToast} />}
        {page === "admin-student-alerts" && <StudentAlertsPage showToast={showToast} />}
        {page === "admin-attendance" && <AttendanceManagement showToast={showToast} />}
        {page === "admin-ai-analysis" && <AiStudentAnalysisPage />}
        {page === "admin-ai-history" && <AiChatHistoryPage showToast={showToast} />}
        {page === "admin-ai-manage" && <AiManagementPage showToast={showToast} />}
        {page === "admin-novel-reader" && <NovelReaderPage showToast={showToast} />}
        {page === "admin-support" && <SupportTicketManagement user={user} showToast={showToast} />}
        {page === "admin-teacher-support" && <TeacherSupportTickets user={user} showToast={showToast} />}
    </Suspense>
  );

  if (STANDALONE_EDITORS.has(page)) {
    return (
      <>
        {content}
        <Toast toast={toast} />
      </>
    );
  }

  return (
    <>
      <TeacherLayout screen={page} user={user} onLogout={onLogout}>
        {content}
      </TeacherLayout>
      <Toast toast={toast} />
    </>
  );
}
