import fs from "fs";
const read=p=>fs.readFileSync(p,"utf8");
const checks=[
 ["server/src/routes/classOps.js","lesson-plan"],["server/src/routes/classOps.js","photo-consent"],
 ["server/src/routes/classOps.js","makeup-plan"],["server/src/routes/classOps.js","parentLinks"],
 ["src/pages/teacher/ClassOpsPage.jsx","Giáo án"],["src/pages/teacher/ClassOpsPage.jsx","Mục tiêu gia đình"],
 ["src/pages/teacher/DashboardSidebar.jsx","edu-menu-new-badge"],["src/lib/sidebarMenu.js","update:2027-01-01"],
 ["src/lib/parentSidebarMenu.js","class-ops"],["server/src/app.js","/api/class-ops"],
 ["src/pages/teacher/ClassOpsPage.jsx","class-ops__tab"],["src/pages/teacher/ClassOpsPage.jsx","class-ops__field"],
 ["src/pages/teacher/ClassOpsPage.jsx","Thử lại"],["src/styles/pages/class-ops.css","@media (max-width:720px)"],["server/src/routes/classOps.js","/overview"],["server/src/routes/classOps.js","/fees/bulk"],
 ["server/src/routes/classOps.js","remind-fee"],["server/src/routes/classOps.js","/roster"],
 ["src/pages/teacher/ClassOpsPage.jsx","Tạo học phí cho cả lớp"],["src/pages/teacher/ClassOpsPage.jsx","Xuất CSV"],
 ["src/pages/teacher/ClassOpsPage.jsx","Nhắc phụ huynh"],["src/pages/teacher/DashboardSidebar.jsx","freshKey"],["server/src/routes/classOps.js","/morning"],["server/src/routes/classOps.js","tutoring-session"],["src/pages/teacher/ClassOpsPage.jsx","✨ Trợ lí"],["src/pages/teacher/ClassOpsPage.jsx","Chế độ cuối tháng"],["src/styles/pages/class-ops.css","morning-hub"],["src/pages/teacher/ClassOpsPage.jsx","Sao Nhỏ"],["src/pages/teacher/ClassOpsPage.jsx","Đổi tên trợ lí"],["src/pages/teacher/ClassOpsPage.jsx","morning-hub__face"],["server/src/routes/classOps.js","/assistant-name"],["server/src/routes/classOps.js","DEFAULT_ASSISTANT_NAME"],["src/styles/pages/class-ops.css","morning-eye-blink"],
 ["src/pages/teacher/ClassOpsPage.jsx","Kho bài dạy của cô"],["src/pages/teacher/ClassOpsPage.jsx","Sổ tay học sinh 360°"],
 ["src/pages/teacher/ClassOpsPage.jsx","Bản đồ điểm yếu"],["server/src/routes/classOps.js","teaching-resource"],
 ["server/src/routes/classOps.js","/student-360/"],["server/src/routes/classOps.js","/weakness-map"],
 ["server/src/routes/classOps.js","getStudentHeatmap"],["server/src/routes/classOps.js","linkedChildIds"],
 ["src/lib/sidebarMenu.js","tro-li-sang-rieng"],["src/lib/parentSidebarMenu.js","tro-li-sang-rieng"],["app/root.jsx","class-ops.css?url"],["app/root.jsx","classOpsCss"],["src/main.jsx","class-ops.css"],
 ["src/lib/sidebarMenu.js","morning-assistant"],["src/lib/sidebarMenu.js","update:2027-01-02-tro-li-mobile"],["src/lib/router.js","/dashboard/morning-assistant"],
 ["src/pages/teacher/TeacherApp.jsx","admin-morning-assistant"],["src/pages/teacher/ClassOpsPage.jsx","assistantOnly"],["src/lib/adminAccess.js","admin-morning-assistant"]];
checks.push(
 ["server/src/services/assistantTaskService.js","processDueAssistantTasks"],
 ["server/src/services/assistantTaskService.js","parseCommandFallback"],
 ["server/src/routes/classOps.js","/assistant-tasks"],
 ["server/src/routes/classOps.js","/assistant-model"],
 ["server/src/app.js","AssistantTaskScheduler"],
 ["server/src/services/aiModelConfig.js","modelAssistant"],
 ["src/pages/teacher/ClassOpsPage.jsx","Giao việc cho"],
 ["src/pages/teacher/AiManagementPage.jsx","modelAssistant"],
 ["src/lib/sidebarMenu.js","tro-li-mobile"]);
for(const [p,s] of checks) if(!read(p).includes(s)) throw new Error(`${p} thiếu ${s}`);
checks.push(
 ["server/src/services/assistantTaskService.js","sendAssistantChat"],
 ["server/src/services/assistantTaskService.js","assistant_chat_messages"],
 ["server/src/services/assistantTaskService.js","isAssistantTaskCommand"],
 ["server/src/routes/classOps.js","/assistant-chat"],
 ["src/pages/teacher/ClassOpsPage.jsx","Nhắn tin với"],
 ["src/pages/teacher/ClassOpsPage.jsx","assistant-chat__bubble"],
 ["src/styles/pages/class-ops.css","assistant-chat__log"],
 ["src/styles/pages/class-ops.css","assistant-typing"]);
for(const [p,s] of checks.slice(-8)) if(!read(p).includes(s)) throw new Error(`${p} thiếu ${s}`);
checks.push(
 ["server/src/services/assistantTaskService.js","assistantMemoryStatus"],
 ["server/src/services/assistantTaskService.js","independentOfModel"],
 ["server/src/services/assistantTaskService.js","sort({ createdAt: -1 })"],
 ["server/src/routes/classOps.js","giữ nguyên"],
 ["src/pages/teacher/ClassOpsPage.jsx","Bộ nhớ độc lập model"],
 ["src/pages/teacher/AiManagementPage.jsx","đổi model không mất dữ liệu"],
 ["src/styles/pages/class-ops.css","assistant-memory"]);
for(const [p,s] of checks.slice(-7)) if(!read(p).includes(s)) throw new Error(`${p} thiếu ${s}`);
// Đổi model không được xoá chat/việc: route assistant-model chỉ updateConfig.
const modelRoute=read("server/src/routes/classOps.js").split('"/assistant-model"')[1].split('r.get("/morning"')[0];
if(/deleteMany|deleteOne|clearAssistantChat/.test(modelRoute)) throw new Error("assistant-model xoá bộ nhớ trợ lí");

checks.push(
 ["server/src/services/assistantTaskService.js","teacherName: c.teacherName"],
 ["server/src/services/assistantTaskService.js","directAssistantReply"],
 ["server/src/services/assistantTaskService.js","isMetaAssistantReply"],
 ["server/src/services/assistantTaskService.js","assistant_memory_facts"],
 ["server/src/services/assistantTaskService.js","TUYỆT ĐỐI không nói về đào tạo"],
 ["server/src/routes/classOps.js","teacherName:c.teacherName||null"]);
for(const [p,s] of checks.slice(-6)) if(!read(p).includes(s)) throw new Error(`${p} thiếu ${s}`);
const svc=read("server/src/services/assistantTaskService.js");
if(/classes: classes\.map\(\(c\) => c\.code\)/.test(svc)) throw new Error("ngữ cảnh Sao Nhỏ vẫn cắt teacherName");
checks.push(
 ["src/lib/sidebarMenu.js","'Trợ lí', Sparkles"],
 ["src/pages/teacher/ClassOpsPage.jsx","class-ops--assistant"],
 ["src/styles/pages/class-ops.css",".class-ops--assistant .morning-assistant{order:-1"],
 ["src/styles/pages/class-ops.css",".class-ops--assistant .class-ops__header{order:2"]);
for(const [p,s] of checks.slice(-4)) if(!read(p).includes(s)) throw new Error(`${p} thiếu ${s}`);
for(const p of ["src/lib/sidebarMenu.js","src/pages/teacher/ClassOpsPage.jsx","src/pages/teacher/AiManagementPage.jsx"])
  if(read(p).includes("Trợ lí sáng")) throw new Error(`${p} còn tên Trợ lí sáng`);
console.log("check-class-ops OK");
