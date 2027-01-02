import { useEffect, useState, lazy, Suspense } from 'react'
import { navigate } from '../../lib/router.js'
import TeacherLayout from './TeacherLayout.jsx'
import { SystemToast } from '../../components/ui';import { ADMIN_PAGE_IMPORTERS, ADMIN_IDLE_PREFETCH, prefetchAdminPage } from './adminPages.js'
import NoAccessPage from '../NoAccessPage.jsx'
import { adminPageGuard, canAccessAdminPage } from '../../lib/adminAccess.js'
import { useToastStore, toastFromItems } from '../../stores/toast.store.js'

// Lazy-loaded teacher subpages & tools
const TeacherDashboard = lazy(ADMIN_PAGE_IMPORTERS['admin-dashboard']);
const CreateGameFlow = lazy(ADMIN_PAGE_IMPORTERS['admin-create']);
const TeacherResults = lazy(ADMIN_PAGE_IMPORTERS['admin-results']);
const UserManagement = lazy(ADMIN_PAGE_IMPORTERS['admin-users']);
const ParentManagement = lazy(ADMIN_PAGE_IMPORTERS['admin-parents']);
const RoleListManagement = lazy(ADMIN_PAGE_IMPORTERS['admin-roles']);
const PermissionManagement = lazy(ADMIN_PAGE_IMPORTERS['admin-permissions']);
const TemplateManagement = lazy(ADMIN_PAGE_IMPORTERS['admin-templates']);
const TemplateFormPage = lazy(ADMIN_PAGE_IMPORTERS['admin-template-form']);
const BirthdayPageManagement = lazy(ADMIN_PAGE_IMPORTERS['admin-birthday']);
const StudioLessons = lazy(ADMIN_PAGE_IMPORTERS['admin-lesson-creator']);
const AiLessonGenerator = lazy(ADMIN_PAGE_IMPORTERS['admin-lesson-generate']);
const StudioEditor = lazy(ADMIN_PAGE_IMPORTERS['admin-lesson-edit']);
const AiStudioPage = lazy(ADMIN_PAGE_IMPORTERS['admin-ai-studio']);
const DocumentStudio = lazy(ADMIN_PAGE_IMPORTERS['admin-documents']);
const DocumentTemplates = lazy(ADMIN_PAGE_IMPORTERS['admin-document-templates']);
const DocumentStudioEditor = lazy(ADMIN_PAGE_IMPORTERS['admin-document-edit']);

const PdfEditorPage = lazy(ADMIN_PAGE_IMPORTERS['admin-pdf-editor']);
const GameConfigEditor = lazy(ADMIN_PAGE_IMPORTERS['admin-game-config']);
const CategoryManagement = lazy(ADMIN_PAGE_IMPORTERS['admin-categories']);
const SubjectManagement = lazy(ADMIN_PAGE_IMPORTERS['admin-subjects']);
const QuestionBankManagement = lazy(ADMIN_PAGE_IMPORTERS['admin-question-bank']);
const GameLibraryManagement = lazy(ADMIN_PAGE_IMPORTERS['admin-library']);
const CoinManagement = lazy(ADMIN_PAGE_IMPORTERS['admin-coins']);
const DailyTaskManagement = lazy(ADMIN_PAGE_IMPORTERS['admin-daily-tasks']);
const SpinWheelAdmin = lazy(ADMIN_PAGE_IMPORTERS['admin-spin-wheel']);
const CommunicationCenterPage = lazy(ADMIN_PAGE_IMPORTERS['admin-communication']);
const TeacherProfile = lazy(ADMIN_PAGE_IMPORTERS['admin-profile']);
const ClassManagement = lazy(ADMIN_PAGE_IMPORTERS['admin-classes']);
const ClassAccessPage = lazy(ADMIN_PAGE_IMPORTERS['admin-class-access']);
const ClassToolsPage = lazy(ADMIN_PAGE_IMPORTERS['admin-class-tools']);
const KnowledgeHeatmapPage = lazy(ADMIN_PAGE_IMPORTERS['admin-heatmap']);
const ClassScheduleManagement = lazy(ADMIN_PAGE_IMPORTERS['admin-schedule']);
const EventManagement = lazy(ADMIN_PAGE_IMPORTERS['admin-events']);
const ClassStudents = lazy(ADMIN_PAGE_IMPORTERS['admin-class-students']);
const AssignmentCreate = lazy(ADMIN_PAGE_IMPORTERS['admin-assignment-new']);
const AssignmentEdit = lazy(ADMIN_PAGE_IMPORTERS['admin-assignment-edit']);
const AssignmentDetail = lazy(ADMIN_PAGE_IMPORTERS['admin-assignment-detail']);
const AssignmentList = lazy(ADMIN_PAGE_IMPORTERS['admin-assignments']);
const AvatarManagement = lazy(ADMIN_PAGE_IMPORTERS['admin-avatar-items']);
const PetCatalogManagement = lazy(ADMIN_PAGE_IMPORTERS['admin-pet-catalog']);
const UploadItems = lazy(ADMIN_PAGE_IMPORTERS['admin-upload-items']);
const PlantTypeManagement = lazy(ADMIN_PAGE_IMPORTERS['admin-plant-types']);
const InventoryCatalogAdmin = lazy(ADMIN_PAGE_IMPORTERS['admin-inventory-catalog']);
const ImageLibrary = lazy(ADMIN_PAGE_IMPORTERS['admin-images']);
const ReminderManagement = lazy(ADMIN_PAGE_IMPORTERS['admin-reminders']);
const ContactBookPage = lazy(ADMIN_PAGE_IMPORTERS['admin-contact-book']);
const ClassOpsPage = lazy(ADMIN_PAGE_IMPORTERS['admin-class-ops']);
const StudentAlertsPage = lazy(ADMIN_PAGE_IMPORTERS['admin-student-alerts']);
const AttendanceManagement = lazy(ADMIN_PAGE_IMPORTERS['admin-attendance']);
const AiStudentAnalysisPage = lazy(ADMIN_PAGE_IMPORTERS['admin-ai-analysis']);
const AiChatHistoryPage = lazy(ADMIN_PAGE_IMPORTERS['admin-ai-history']);
const AiManagementPage = lazy(ADMIN_PAGE_IMPORTERS['admin-ai-manage']);
const ZaloOaAdminPage = lazy(ADMIN_PAGE_IMPORTERS['admin-zalo-oa']);
const NovelReaderPage = lazy(ADMIN_PAGE_IMPORTERS['admin-novel-reader']);
const BranchingNovelPage = lazy(ADMIN_PAGE_IMPORTERS['admin-branching-novel']);
const VthConfigManagement = lazy(ADMIN_PAGE_IMPORTERS['admin-vth-config']);
const KurodaStoryManagement = lazy(ADMIN_PAGE_IMPORTERS['admin-kuroda-stories']);
const CurriculumManagement = lazy(ADMIN_PAGE_IMPORTERS['admin-curriculum']);
const GradebookPage = lazy(ADMIN_PAGE_IMPORTERS['admin-gradebook']);
const ClientErrorsPage = lazy(ADMIN_PAGE_IMPORTERS['admin-client-errors']);
const AuditLogPage = lazy(ADMIN_PAGE_IMPORTERS['admin-audit-logs']);
const SystemStatusPage = lazy(ADMIN_PAGE_IMPORTERS['admin-system-status']);
const DevApiExplorerPage = lazy(ADMIN_PAGE_IMPORTERS['admin-dev-api']);
const AdminSettings = lazy(ADMIN_PAGE_IMPORTERS['admin-settings']);
const AnimeThemePage = lazy(ADMIN_PAGE_IMPORTERS['admin-anime-theme']);

/* Hai trang EDITOR được render toàn màn hình, KHÔNG có sidebar quản trị:
 *   • /dashboard/ai-lesson-creator/:lessonId — Tạo bài học AI (soạn bài học)
 *   • /dashboard/documents/:documentId — Teacher Document Studio (Word/PPT)
 * Danh sách (…/ai-lesson-creator, …/documents) vẫn nằm trong TeacherLayout
 * như cũ. "admin-studio-edit" là route cũ của editor — giữ trong set để
 * link cũ mở vào không nháy layout trước khi effect bên dưới thay URL. */
const STANDALONE_EDITORS = new Set(["admin-lesson-creator-edit", "admin-studio-edit", "admin-document-edit", "admin-pdf-editor-edit"]);

export default function TeacherApp({ user, route, onLogout, showToast, toast: toastProp }) {
  // Toast tự lấy từ store để App không render lại khi có thông báo.
  const toastItems = useToastStore((s) => s.items);
  const toast = toastProp ?? toastFromItems(toastItems);
  const [refreshFlag, setRefreshFlag] = useState(0);
  const bump = () => setRefreshFlag(f => f + 1);

  // Prefetch chunk các mục hay dùng khi trình duyệt rảnh (so le 150ms,
  // không tranh băng thông với trang đang xem).
  useEffect(() => {
    let timer;
    const run = () => {
      ADMIN_IDLE_PREFETCH.forEach((id, i) => {
        timer = setTimeout(() => prefetchAdminPage(id), i * 150);
      });
    };
    const idle = window.requestIdleCallback ? window.requestIdleCallback(run, { timeout: 3000 }) : setTimeout(run, 800);
    return () => {
      if (window.cancelIdleCallback && typeof idle === 'number') window.cancelIdleCallback(idle);
      clearTimeout(timer);
    };
  }, []);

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
    } else if (page === "admin-chat") {
      window.location.replace("#/dashboard/communication?tab=messages");
    } else if (page === "admin-notifications") {
      window.location.replace("#/dashboard/communication?tab=broadcast");
    } else if (page === "admin-support" || page === "admin-teacher-support") {
      // Giữ ?m=supportDetail&tid=… của link cũ để modal ticket vẫn mở.
      const oldQuery = new URLSearchParams(window.location.hash.split("?")[1] || "");
      oldQuery.set("tab", "support");
      window.location.replace(`#/dashboard/communication?${oldQuery.toString()}`);
    } else if (page === "admin-template-storage") {
      window.location.replace("#/dashboard/templates?tab=storage");
    } else if (page === "admin-all-questions") {
      try { sessionStorage.setItem("edu_qb_open", "byGame"); } catch { /* bỏ qua */ }
      window.location.replace("#/dashboard/question-bank");
    }
  }, [page, legacyLessonId]);

  /* Guard từng trang theo đúng quyền menu sidebar (dùng chung
   * canSeeMenuItem): mở thẳng URL trang thiếu quyền → trang
   * "Không có quyền" kèm tên quyền cần, thay vì render trang rồi
   * API mới báo lỗi bên trong. Trang con xét theo trang cha. */
  const guardItem = adminPageGuard(page);
  const denied = !canAccessAdminPage(user, page);

  const pageContent = (
    <Suspense fallback={(
      <div className="teacher-app__suspense" aria-label="Đang tải dữ liệu">
        <div className="teacher-app__suspense--2 admin-bg-surface admin-accent-surface" />
        <div className="teacher-app__suspense--3">
          {[0,1,2,3].map(i => <div key={i} className="teacher-app__suspense--4 admin-bg-surface admin-accent-surface" />)}
        </div>
        <div className="teacher-app__suspense--5 admin-bg-surface admin-accent-surface" />
      </div>
    )}>
        {page === "admin-dashboard" && <TeacherDashboard key={refreshFlag} user={user} onLogout={onLogout} onOpenLibrary={goLibrary} onCreate={goCreate} onEdit={(id) => navigate(`/dashboard/edit/${id}`)} onResults={(id) => navigate(`/dashboard/results/${id}`)} showToast={showToast} />}
        {page === "admin-library" && <GameLibraryManagement key={refreshFlag} onCreate={goCreate} onEdit={(id) => navigate(`/dashboard/edit/${id}`)} onResults={(id) => navigate(`/dashboard/results/${id}`)} showToast={showToast} onChanged={bump} />}
        {page === "admin-create" && <CreateGameFlow key="create" gameId={null} showToast={showToast} onDone={() => { bump(); goLibrary(); }} onCancel={goLibrary} />}
        {page === "admin-edit" && <CreateGameFlow key={route.params.gameId} gameId={route.params.gameId} showToast={showToast} onDone={() => { bump(); goLibrary(); }} onCancel={goLibrary} />}
        {page === "admin-results" && <TeacherResults gameId={route.params.gameId} onBack={goLibrary} />}
        {page === "admin-users" && <UserManagement user={user} showToast={showToast} />}
        {page === "admin-parents" && <ParentManagement user={user} showToast={showToast} />}
        {page === "admin-roles" && <RoleListManagement user={user} showToast={showToast} />}
        {page === "admin-permissions" && <PermissionManagement user={user} showToast={showToast} />}
        {page === "admin-coins" && <CoinManagement user={user} showToast={showToast} />}
        {page === "admin-daily-tasks" && <DailyTaskManagement showToast={showToast} />}
        {page === "admin-spin-wheel" && <SpinWheelAdmin showToast={showToast} />}
        {page === "admin-templates" && <TemplateManagement showToast={showToast} />}
        {page === "admin-template-storage" && <TemplateManagement showToast={showToast} defaultTab="storage" />}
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
        {page === "admin-pdf-editor-edit" && <PdfEditorPage key={route.params.fileId} fileId={route.params.fileId} showToast={showToast} />}
        {page === "admin-game-config" && <GameConfigEditor key={refreshFlag} showToast={showToast} />}
        {page === "admin-vth-config" && <VthConfigManagement showToast={showToast} />}
        {page === "admin-kuroda-stories" && <KurodaStoryManagement showToast={showToast} />}
        {page === "admin-curriculum" && <CurriculumManagement showToast={showToast} />}
        {page === "admin-gradebook" && <GradebookPage showToast={showToast} />}
        {page === "admin-client-errors" && <ClientErrorsPage showToast={showToast} />}
        {page === "admin-audit-logs" && <AuditLogPage showToast={showToast} />}
        {page === "admin-system-status" && <SystemStatusPage user={user} showToast={showToast} />}
        {page === "admin-dev-api" && <DevApiExplorerPage user={user} showToast={showToast} />}
        {page === "admin-settings" && <AdminSettings user={user} showToast={showToast} />}
        {page === "admin-anime-theme" && <AnimeThemePage user={user} />}
        {page === "admin-categories" && <CategoryManagement showToast={showToast} />}
        {page === "admin-subjects" && <SubjectManagement showToast={showToast} />}
        {/* Route cũ /dashboard/all-questions: render tạm trang đích trong
            lúc effect chuyển hướng thay URL (tránh nháy trang trống/404). */}
        {page === "admin-all-questions" && <QuestionBankManagement showToast={showToast} />}
        {page === "admin-question-bank" && <QuestionBankManagement showToast={showToast} />}
        {page === "admin-communication" && <CommunicationCenterPage user={user} showToast={showToast} />}
        {page === "admin-chat" && <CommunicationCenterPage user={user} showToast={showToast} initialTab="messages" />}
        {page === "admin-profile" && <TeacherProfile user={user} onLogout={onLogout} showToast={showToast} />}
        {page === "admin-classes" && <ClassManagement user={user} showToast={showToast} />}
        {page === "admin-class-access" && <ClassAccessPage user={user} showToast={showToast} />}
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
        {page === "admin-inventory-catalog" && <InventoryCatalogAdmin showToast={showToast} />}
        {page === "admin-body-custom" && <AvatarManagement showToast={showToast} defaultTab="body" />}
        {page === "admin-images" && <ImageLibrary user={user} showToast={showToast} />}
        {page === "admin-upload-items" && <UploadItems showToast={showToast} />}
        {page === "admin-reminders" && <ReminderManagement showToast={showToast} />}
        {page === "admin-notifications" && <CommunicationCenterPage user={user} showToast={showToast} initialTab="broadcast" />}
        {page === "admin-student-alerts" && <StudentAlertsPage showToast={showToast} />}
        {page === "admin-attendance" && <AttendanceManagement showToast={showToast} />}
        {page === "admin-contact-book" && <ContactBookPage showToast={showToast} />}
        {page === "admin-morning-assistant" && <ClassOpsPage showToast={showToast} assistantOnly />}
        {page === "admin-class-ops" && <ClassOpsPage showToast={showToast} />}
        {page === "admin-ai-analysis" && <AiStudentAnalysisPage />}
        {page === "admin-ai-history" && <AiChatHistoryPage showToast={showToast} />}
        {page === "admin-ai-manage" && <AiManagementPage showToast={showToast} />}
        {page === "admin-zalo-oa" && <ZaloOaAdminPage showToast={showToast} />}
        {page === "admin-novel-reader" && <NovelReaderPage showToast={showToast} />}
        {page === "admin-branching-novel" && <BranchingNovelPage showToast={showToast} />}
        {(page === "admin-support" || page === "admin-teacher-support") && <CommunicationCenterPage user={user} showToast={showToast} initialTab="support" />}
    </Suspense>
  );

  const content = denied ? (
    <NoAccessPage
      user={user}
      pageLabel={guardItem?.label}
      permission={guardItem?.permission}
      inDashboard
    />
  ) : pageContent;

  if (STANDALONE_EDITORS.has(page) && !denied) {
    return (
      <>
        {content}
        <SystemToast toast={toast} />
      </>
    );
  }

  return (
    <>
      <TeacherLayout screen={page} user={user} onLogout={onLogout}>
        {content}
      </TeacherLayout>
      <SystemToast toast={toast} />
    </>
  );
}
