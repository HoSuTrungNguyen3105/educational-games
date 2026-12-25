/* Registry chunk của từng trang admin: TeacherApp lazy-load qua đây,
 * sidebar prefetch khi hover/focus, TeacherApp prefetch idle các mục hay dùng.
 * Nhờ vậy bấm chuyển mục không còn chờ tải chunk + nháy spinner. */
export const ADMIN_PAGE_IMPORTERS = {
  'admin-dashboard': () => import('./TeacherDashboard.jsx'),
  'admin-create': () => import('./CreateGameFlow.jsx'),
  'admin-results': () => import('./TeacherResults.jsx'),
  'admin-users': () => import('./UserManagement.jsx'),
  'admin-parents': () => import('./ParentManagement.jsx'),
  'admin-roles': () => import('./RoleListManagement.jsx'),
  'admin-permissions': () => import('./PermissionManagement.jsx'),
  'admin-templates': () => import('./TemplateManagement.jsx'),
  'admin-template-storage': () => import('./TemplateStoragePage.jsx'),
  'admin-template-form': () => import('./TemplateFormPage.jsx'),
  'admin-birthday': () => import('./BirthdayPageManagement.jsx'),
  'admin-lesson-creator': () => import('./StudioLessons.jsx'),
  'admin-lesson-generate': () => import('./studio/AiLessonGenerator.jsx'),
  'admin-lesson-edit': () => import('./StudioEditor.jsx'),
  'admin-ai-studio': () => import('./AiStudioPage.jsx'),
  'admin-documents': () => import('./DocumentStudio.jsx'),
  'admin-document-templates': () => import('./DocumentTemplates.jsx'),
  'admin-document-edit': () => import('./DocumentStudioEditor.jsx'),
  'admin-pdf-editor': () => import('./pdf-editor/PdfEditorPage.jsx'),
  'admin-game-config': () => import('./GameConfigEditor.jsx'),
  'admin-categories': () => import('./CategoryManagement.jsx'),
  'admin-subjects': () => import('./SubjectManagement.jsx'),
  'admin-question-bank': () => import('./QuestionBankManagement.jsx'),
  'admin-library': () => import('./GameLibraryManagement.jsx'),
  'admin-coins': () => import('./CoinManagement.jsx'),
  'admin-daily-tasks': () => import('./DailyTaskManagement.jsx'),
  'admin-chat': () => import('./TeacherChat.jsx'),
  'admin-profile': () => import('./TeacherProfile.jsx'),
  'admin-classes': () => import('./ClassManagement.jsx'),
  'admin-class-tools': () => import('./class-tools/ClassToolsPage.jsx'),
  'admin-heatmap': () => import('./KnowledgeHeatmapPage.jsx'),
  'admin-schedule': () => import('./ClassScheduleManagement.jsx'),
  'admin-events': () => import('./EventManagement.jsx'),
  'admin-class-students': () => import('./ClassStudents.jsx'),
  'admin-assignments': () => import('./AssignmentList.jsx'),
  'admin-assignment-new': () => import('./AssignmentCreate.jsx'),
  'admin-assignment-edit': () => import('./AssignmentEdit.jsx'),
  'admin-assignment-detail': () => import('./AssignmentDetail.jsx'),
  'admin-avatar-items': () => import('./AvatarManagement.jsx'),
  'admin-pet-catalog': () => import('./PetCatalogManagement.jsx'),
  'admin-upload-items': () => import('./UploadItems.jsx'),
  'admin-plant-types': () => import('./PlantTypeManagement.jsx'),
  'admin-images': () => import('./ImageLibrary.jsx'),
  'admin-reminders': () => import('./ReminderManagement.jsx'),
  'admin-notifications': () => import('./NotificationCenterPage.jsx'),
  'admin-student-alerts': () => import('./StudentAlertsPage.jsx'),
  'admin-attendance': () => import('./AttendanceManagement.jsx'),
  'admin-contact-book': () => import('./ContactBookPage.jsx'),
  'admin-ai-analysis': () => import('./AiStudentAnalysisPage.jsx'),
  'admin-ai-history': () => import('./AiChatHistoryPage.jsx'),
  'admin-ai-manage': () => import('./AiManagementPage.jsx'),
  'admin-novel-reader': () => import('./NovelReaderPage.jsx'),
  'admin-branching-novel': () => import('./BranchingNovelPage.jsx'),
  'admin-vth-config': () => import('./VthConfigManagement.jsx'),
  'admin-kuroda-stories': () => import('./KurodaStoryManagement.jsx'),
  'admin-curriculum': () => import('./CurriculumManagement.jsx'),
  'admin-gradebook': () => import('./GradebookPage.jsx'),
  'admin-client-errors': () => import('./ClientErrorsPage.jsx'),
  'admin-audit-logs': () => import('./AuditLogPage.jsx'),
  'admin-system-status': () => import('./SystemStatusPage.jsx'),
  'admin-settings': () => import('./AdminSettings.jsx'),
  'admin-anime-theme': () => import('./AnimeThemePage.jsx'),
  'admin-support': () => import('./SupportTicketManagement.jsx'),
  'admin-teacher-support': () => import('./TeacherSupportTickets.jsx'),
};

const prefetched = new Set();
export function prefetchAdminPage(id) {
  const load = ADMIN_PAGE_IMPORTERS[id];
  if (!load || prefetched.has(id)) return;
  prefetched.add(id);
  load().catch(() => prefetched.delete(id));
}

/* Các mục admin mở thường xuyên nhất — prefetch lúc trình duyệt rảnh. */
export const ADMIN_IDLE_PREFETCH = [
  'admin-dashboard', 'admin-library', 'admin-users', 'admin-classes',
  'admin-assignments', 'admin-question-bank', 'admin-lesson-creator',
  'admin-documents', 'admin-notifications', 'admin-attendance',
];
