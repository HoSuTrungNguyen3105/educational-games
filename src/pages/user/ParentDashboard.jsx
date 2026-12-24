/* eslint-disable react-hooks/set-state-in-effect */
import { useState, useEffect, useCallback, lazy, Suspense } from "react";
import {
  LayoutDashboard, Users, Flame, Image as ImageIcon, CalendarDays,
  ClipboardList, ListChecks, Bell, Gamepad2, Settings, LogOut, Plus, X,
  Check, Clock, AlertTriangle, KeyRound, BarChart3, MoonStar, Trash2,
  CalendarCheck, FileText, MessageCircle, Send, NotebookPen, Target, History, Ban,
} from "lucide-react";
import { parentApi } from "../../services/parentApi.js";
import { setupService } from "../../services/setupService.js";
import { notificationService, authService, apiFetch, userService } from "../../services/api.js";
import { Loader, EmptyState, ErrorState, ThemeToggle } from "../../components/ui";
import { navigate } from "../../lib/router.js";
import { ChildReport, OfflineGamesBrowser, ParentHome } from "./ParentPage.jsx";
import HomeNotificationStrip, { normalizeNotifDest } from "../../components/HomeNotificationStrip.jsx";
import { gradeForAgeCode } from "../../lib/ageCodes.js";

/** Nhãn lớp khớp hồ sơ học sinh: khối lớp (Lớp 2) + lớp học cụ thể nếu có. */
function childClassLabel(child) {
  const grade = gradeForAgeCode(child?.ageCode);
  const parts = [];
  if (grade) parts.push(`Lớp ${grade}`);
  if (child?.className) parts.push(`lớp ${child.className}`);
  else if (grade) parts.push("chưa xếp lớp học cụ thể");
  return parts.join(" · ");
}

// Trang phụ huynh style admin (Nguyên giao 2026-12-11): khung quản trị
// (thanh trên tối + sidebar tối + nội dung xám, dùng chung class .edu-admin*
// của TeacherLayout) nhưng chỉ gồm các mục dành cho phụ huynh:
//   Tổng quan của con · Quản lí con · Bản đồ nhiệt điểm mù · Thư viện ảnh ·
//   Lịch học tuần · Bài tập đã giao · Nhiệm vụ ngày · Thông báo ·
//   Chơi cùng con · Cài đặt tài khoản.
// Sáu mục đầu là yêu cầu của Nguyên; bốn mục sau là phần bổ sung đã đề xuất
// (Tổng quan/Thông báo/Chơi cùng con/Cài đặt). Dữ liệu của con đọc qua API
// /api/parents/children/:id/* — backend kiểm tra liên kết ở từng request.

const ImageLibrary = lazy(() => import("../teacher/ImageLibrary.jsx"));

const SECTIONS = [
  { id: "overview", label: "Tổng quan của con", icon: LayoutDashboard, childScoped: true },
  { id: "weekly-report", label: "Báo cáo tuần", icon: BarChart3, childScoped: true },
  { id: "children", label: "Quản lí con", icon: Users },
  { id: "heatmap", label: "Bản đồ nhiệt điểm mù", icon: Flame, childScoped: true },
  { id: "images", label: "Thư viện ảnh", icon: ImageIcon },
  { id: "schedule", label: "Lịch học tuần", icon: CalendarDays, childScoped: true },
  { id: "assignments", label: "Bài tập đã giao", icon: ClipboardList, childScoped: true },
  { id: "daily-tasks", label: "Nhiệm vụ ngày", icon: ListChecks, childScoped: true },
  { id: "controls", label: "Giới hạn giờ chơi", icon: MoonStar, childScoped: true },
  { id: "attendance", label: "Điểm danh của con", icon: CalendarCheck, childScoped: true },
  { id: "leave", label: "Xin nghỉ học", icon: FileText, childScoped: true },
  { id: "comments", label: "Nhận xét giáo viên", icon: NotebookPen, childScoped: true },
  { id: "messages", label: "Nhắn giáo viên", icon: MessageCircle, childScoped: true },
  { id: "goals", label: "Mục tiêu & thưởng", icon: Target, childScoped: true },
  { id: "login-history", label: "Lịch sử đăng nhập", icon: History, childScoped: true },
  { id: "notifications", label: "Thông báo", icon: Bell },
  { id: "play", label: "Chơi cùng con", icon: Gamepad2 },
  { id: "settings", label: "Cài đặt tài khoản", icon: Settings },
];

const cardCls = "bg-white rounded-[16px] border border-[#E8EDF3] shadow-[0_1px_2px_rgba(0,0,0,0.04),0_8px_24px_-10px_rgba(0,0,0,0.12)]";
const inputCls = "w-full px-4 py-3 rounded-2xl border border-slate-200 bg-white text-[15px] outline-none focus:border-[#3B82F6] focus:ring-2 focus:ring-[#DBEAFE] transition";
const btnPrimary = "flex items-center justify-center gap-1.5 px-5 py-3 bg-[#3B82F6] text-white text-sm font-bold rounded-full hover:bg-[#2563EB] transition-colors disabled:opacity-60";
const btnGhostSm = "flex items-center gap-1.5 px-3.5 py-2 bg-white border border-slate-200 text-[#1E293B] text-xs font-bold rounded-full hover:bg-slate-50 transition-colors shrink-0 disabled:opacity-60";

function fmtDateTime(value) {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

/** Tải dữ liệu theo con đang chọn; đổi con là tải lại, lỗi hiện riêng từng mục. */
function useChildData(childId, fetcher) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const load = useCallback(async () => {
    if (!childId) { setData(null); return; }
    setLoading(true);
    setError("");
    try {
      setData(await fetcher(childId));
    } catch (e) {
      setError(e.message || "Không tải được dữ liệu.");
    } finally {
      setLoading(false);
    }
    // fetcher là hàm ổn định từ parentApi, chỉ phụ thuộc childId.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [childId]);
  useEffect(() => { load(); }, [load]);
  return { data, loading, error, reload: load };
}

function SectionState({ loading, error, onRetry, children }) {
  if (loading) return <div className="flex justify-center py-10"><Loader label="Đang tải..." /></div>;
  if (error) return <ErrorState title="Có lỗi xảy ra" subtitle={error} onRetry={onRetry} />;
  return children;
}

// ── Tổng quan của con: báo cáo học tập (dùng lại ChildReport) ─────────────
function OverviewSection({ child, showToast, go }) {
  const { data, loading, error, reload } = useChildData(child.id, parentApi.report);
  return (
    <SectionState loading={loading} error={error} onRetry={reload}>
      {data && <ChildReport report={data} onBack={() => go("children")} showToast={showToast} />}
    </SectionState>
  );
}

// ── Bản đồ nhiệt điểm mù của con ──────────────────────────────────────────
const LEVEL_META = {
  red: { label: "Điểm mù", chip: "bg-red-100 text-red-700", bar: "#DC2626" },
  yellow: { label: "Cần lưu ý", chip: "bg-amber-100 text-amber-700", bar: "#D97706" },
  green: { label: "Thành thạo", chip: "bg-emerald-100 text-emerald-700", bar: "#059669" },
  insufficient: { label: "Chưa đủ dữ liệu", chip: "bg-slate-100 text-slate-600", bar: "#94A3B8" },
  none: { label: "Chưa làm", chip: "bg-slate-100 text-slate-500", bar: "#CBD5E1" },
};
const LEVEL_ORDER = { red: 0, yellow: 1, insufficient: 2, green: 3, none: 4 };

function HeatmapSection({ child }) {
  const { data, loading, error, reload } = useChildData(child.id, parentApi.childHeatmap);
  return (
    <SectionState loading={loading} error={error} onRetry={reload}>
      {data && (
        <div className="space-y-4">
          <div>
            <h1 className="text-xl font-bold text-[#1E293B]">Bản đồ nhiệt điểm mù của {child.name}</h1>
            <p className="text-sm text-[#64748B] mt-0.5">
              Mức thành thạo theo chủ đề/kỹ năng từ bài tập và ván game thật của con
              {data.class?.name ? ` · Lớp ${data.class.name}` : ""}.
            </p>
          </div>

          {!data.hasData && (
            <EmptyState
              icon={<Flame className="w-10 h-10 text-[#D97706]" />}
              title="Chưa có dữ liệu làm bài"
              subtitle="Khi con làm bài tập hoặc chơi game học tập, bản đồ nhiệt sẽ hiện mức thành thạo từng chủ đề tại đây."
            />
          )}

          {data.alerts?.length > 0 && (
            <div className="space-y-2">
              {data.alerts.map((a, i) => (
                <div
                  key={i}
                  className={`flex items-center gap-2.5 rounded-2xl border px-4 py-3 text-sm font-semibold ${
                    a.type === "red"
                      ? "bg-red-50 border-red-200 text-red-700"
                      : "bg-amber-50 border-amber-200 text-amber-800"
                  }`}
                >
                  <AlertTriangle className="w-4 h-4 shrink-0" /> {a.text}
                </div>
              ))}
            </div>
          )}

          {data.hasData && (
            <div className={`${cardCls} p-5`}>
              <h2 className="font-bold text-[#1E293B] mb-3">Theo chủ đề / kỹ năng</h2>
              <div className="space-y-3">
                {[...(data.topics || [])]
                  .map((t) => ({
                    topic: t,
                    cell: (data.cells || []).find((c) => c.topicKey === t.key && c.studentId === child.id) || null,
                  }))
                  .sort((a, b) =>
                    (LEVEL_ORDER[a.cell?.level || "none"] - LEVEL_ORDER[b.cell?.level || "none"]) ||
                    ((a.cell?.accuracy ?? 0) - (b.cell?.accuracy ?? 0))
                  )
                  .map(({ topic, cell }) => {
                    const meta = LEVEL_META[cell?.level || "none"];
                    return (
                      <div key={topic.key} className="flex flex-wrap items-center gap-3">
                        <div className="flex-1 min-w-[180px]">
                          <p className="font-semibold text-sm text-[#1E293B]">{topic.label}</p>
                          <p className="text-xs text-[#64748B]">
                            {cell
                              ? `${cell.correct}/${cell.answered} câu đúng · ${cell.sessions} lượt làm${cell.avgResponseSec != null ? ` · TB ${cell.avgResponseSec}s/câu` : ""}`
                              : "Chưa làm câu nào ở chủ đề này"}
                          </p>
                        </div>
                        <div className="w-36 h-2.5 rounded-full bg-slate-100 overflow-hidden shrink-0">
                          <div
                            className="h-full rounded-full"
                            style={{ width: `${cell?.accuracy || 0}%`, background: meta.bar }}
                          />
                        </div>
                        <span className="text-sm font-bold text-[#1E293B] w-12 text-right shrink-0">
                          {cell ? `${cell.accuracy}%` : "—"}
                        </span>
                        <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold shrink-0 ${meta.chip}`}>
                          {meta.label}
                        </span>
                      </div>
                    );
                  })}
              </div>
            </div>
          )}

          {data.questionStats?.length > 0 && (
            <div className={`${cardCls} p-5`}>
              <h2 className="font-bold text-[#1E293B] mb-1">Câu con hay sai nhất</h2>
              <p className="text-xs text-[#64748B] mb-3">Để bố/mẹ ôn lại cùng con đúng những câu này.</p>
              <div className="space-y-2">
                {data.questionStats.slice(0, 10).map((q) => (
                  <div key={q.questionId} className="flex items-start gap-3 rounded-xl bg-slate-50 border border-slate-100 px-3.5 py-2.5">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-[#1E293B] leading-snug">{q.content || "(Câu hỏi không có nội dung chữ)"}</p>
                      <p className="text-[11px] text-[#64748B] mt-0.5">{q.topicKey}</p>
                    </div>
                    <span className="text-xs font-bold text-red-600 shrink-0">
                      Sai {q.wrongCount}/{q.attempts} lần
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </SectionState>
  );
}

// ── Lịch học tuần của lớp con (chỉ đọc) ───────────────────────────────────
const WEEKDAYS = ["Thứ 2", "Thứ 3", "Thứ 4", "Thứ 5", "Thứ 6", "Thứ 7", "Chủ nhật"];

function ScheduleSection({ child }) {
  const { data, loading, error, reload } = useChildData(child.id, parentApi.childSchedule);
  const todayWeekday = ((new Date().getDay() + 6) % 7) + 1; // 1=Thứ 2 … 7=Chủ nhật
  return (
    <SectionState loading={loading} error={error} onRetry={reload}>
      {data && (
        <div className="space-y-4">
          <div>
            <h1 className="text-xl font-bold text-[#1E293B]">Lịch học tuần{data.class?.name ? ` · Lớp ${data.class.name}` : ""}</h1>
            <p className="text-sm text-[#64748B] mt-0.5">Thời khóa biểu giáo viên đặt cho lớp của {child.name} (chỉ xem).</p>
          </div>
          {!data.class && (
            <EmptyState
              icon={<CalendarDays className="w-10 h-10 text-[#3B82F6]" />}
              title={gradeForAgeCode(child.ageCode) ? `Con đang học Lớp ${gradeForAgeCode(child.ageCode)}, chưa xếp lớp học cụ thể` : "Con chưa vào lớp nào"}
              subtitle="Lịch học tuần theo lớp học cụ thể — khi con được xếp lớp, lịch sẽ hiện tại đây."
            />
          )}
          {data.class && data.entries.length === 0 && (
            <EmptyState
              icon={<CalendarDays className="w-10 h-10 text-[#3B82F6]" />}
              title="Lớp chưa có lịch học tuần"
              subtitle="Giáo viên chưa đặt buổi học nào cho lớp này."
            />
          )}
          {data.entries.length > 0 && (
            <div className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-7 gap-3">
              {WEEKDAYS.map((label, i) => {
                const weekday = i + 1;
                const dayEntries = data.entries.filter((e) => e.weekday === weekday);
                const isToday = weekday === todayWeekday;
                return (
                  <div
                    key={weekday}
                    className={`${cardCls} p-3.5 ${isToday ? "!border-[#3B82F6] ring-2 ring-[#DBEAFE]" : ""}`}
                  >
                    <p className={`text-xs font-bold uppercase tracking-wide mb-2.5 ${isToday ? "text-[#3B82F6]" : "text-[#64748B]"}`}>
                      {label}{isToday ? " · Hôm nay" : ""}
                    </p>
                    {dayEntries.length === 0 && <p className="text-xs text-slate-400">Không có buổi học</p>}
                    <div className="space-y-2">
                      {dayEntries.map((e) => (
                        <div key={e.id} className="rounded-xl bg-[#EFF6FF] border border-[#DBEAFE] px-2.5 py-2">
                          <p className="text-[13px] font-bold text-[#1E293B] leading-snug">{e.title}</p>
                          {e.subject && <p className="text-[11px] text-[#64748B]">{e.subject}</p>}
                          <p className="text-[11px] font-semibold text-[#3B82F6] mt-0.5 flex items-center gap-1">
                            <Clock className="w-3 h-3" /> {e.startTime}–{e.endTime}
                          </p>
                          {e.note && <p className="text-[11px] text-[#64748B] mt-0.5">{e.note}</p>}
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </SectionState>
  );
}

// ── Bài tập cô giáo đã giao cho con ───────────────────────────────────────
function AssignmentsSection({ child }) {
  const { data, loading, error, reload } = useChildData(child.id, parentApi.childAssignments);
  const [filter, setFilter] = useState("all");
  const [detailFor, setDetailFor] = useState(null); // bài đã nộp đang xem chi tiết
  const rows = data?.assignments || [];
  const counts = {
    all: rows.length,
    todo: rows.filter((a) => !a.submission && !a.overdue && a.status !== "CLOSED").length,
    overdue: rows.filter((a) => !a.submission && a.overdue).length,
    done: rows.filter((a) => a.submission).length,
  };
  const visible = rows.filter((a) => filter === "all" || (filter === "done" ? a.submission : filter === "overdue" ? (!a.submission && a.overdue) : (!a.submission && !a.overdue && a.status !== "CLOSED")));
  return (
    <SectionState loading={loading} error={error} onRetry={reload}>
      {data && (
        <div className="space-y-4">
          <div>
            <h1 className="text-xl font-bold text-[#1E293B]">Bài tập đã giao cho {child.name}</h1>
            <p className="text-sm text-[#64748B] mt-0.5">
              Bài cô giáo giao cho lớp{data.class?.name ? ` ${data.class.name}` : ""} và trạng thái nộp của con.
            </p>
          </div>
          {!data.class && data.assignments.length === 0 && (
            <EmptyState
              icon={<ClipboardList className="w-10 h-10 text-[#3B82F6]" />}
              title={gradeForAgeCode(child.ageCode) ? `Con đang học Lớp ${gradeForAgeCode(child.ageCode)}, chưa xếp lớp học cụ thể` : "Con chưa vào lớp nào"}
              subtitle="Bài tập giao theo lớp học cụ thể sẽ hiện khi con được xếp lớp; bài giao riêng cho con vẫn hiện ở dưới."
            />
          )}
          {data.class && data.assignments.length === 0 && (
            <EmptyState
              icon={<ClipboardList className="w-10 h-10 text-[#3B82F6]" />}
              title="Chưa có bài tập nào được giao"
              subtitle="Khi cô giáo giao bài cho lớp, bài sẽ hiện tại đây kèm hạn nộp."
            />
          )}
          {rows.length > 0 && (
            <div className="flex flex-wrap gap-2" role="tablist" aria-label="Lọc bài tập">
              {[["all","Tất cả"],["todo","Chưa nộp"],["overdue","Quá hạn"],["done","Đã nộp"]].map(([id,label]) => (
                <button key={id} onClick={() => setFilter(id)} aria-pressed={filter===id}
                  className={`px-3.5 py-2 rounded-full text-xs font-bold border ${filter===id ? "bg-[#3B82F6] text-white border-[#3B82F6]" : "bg-white text-[#1E293B] border-slate-200"}`}>
                  {label} ({counts[id]})
                </button>
              ))}
            </div>
          )}
          {rows.length > 0 && visible.length === 0 && <p className="text-sm text-[#64748B]">Không có bài tập nào ở mục này.</p>}
          <div className="space-y-2.5">
            {visible.map((a) => {
              const sub = a.submission;
              const chip = sub
                ? { label: `Đã nộp · ${sub.score ?? "—"} điểm`, cls: "bg-emerald-100 text-emerald-700" }
                : a.overdue
                  ? { label: "Quá hạn, chưa nộp", cls: "bg-red-100 text-red-700" }
                  : a.status === "CLOSED"
                    ? { label: "Đã đóng, chưa nộp", cls: "bg-slate-100 text-slate-600" }
                    : { label: "Chưa nộp", cls: "bg-amber-100 text-amber-700" };
              return (
                <div key={a.id} className={`${cardCls} p-4 flex flex-wrap items-center gap-3`}>
                  <div className="flex-1 min-w-[220px]">
                    <p className="font-bold text-[15px] text-[#1E293B] leading-snug">
                      {a.title}
                      {a.isExam && <span className="ml-2 px-2 py-0.5 rounded-full bg-violet-100 text-violet-700 text-[10px] font-bold uppercase">Bài kiểm tra</span>}
                    </p>
                    <p className="text-xs text-[#64748B] mt-0.5">
                      {a.subject ? `${a.subject} · ` : ""}{a.questionCount} câu
                      {a.deadline ? ` · Hạn nộp ${fmtDateTime(a.deadline)}` : " · Không có hạn nộp"}
                      {sub ? ` · Nộp lúc ${fmtDateTime(sub.submittedAt)} · Đúng ${sub.correctCount}/${sub.totalQuestions} câu${sub.attempts > 1 ? ` · ${sub.attempts} lượt nộp` : ""}` : ""}
                    </p>
                  </div>
                  <span className={`px-3 py-1.5 rounded-full text-xs font-bold shrink-0 ${chip.cls}`}>{chip.label}</span>
                  {sub && (
                    <button
                      onClick={() => setDetailFor(a)}
                      className="px-3.5 py-2 rounded-full text-xs font-bold bg-[#3B82F6] text-white shrink-0 hover:bg-[#2563EB] active:scale-95 transition"
                    >
                      Xem bài làm
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
      {detailFor && (
        <AssignmentDetailModal child={child} assignment={detailFor} onClose={() => setDetailFor(null)} />
      )}
    </SectionState>
  );
}

/** Modal chi tiết từng câu bài con đã nộp: câu hỏi, đáp án của con,
 * đáp án đúng, đúng/sai. Nhiều lượt nộp thì chọn lượt để xem. */
function AssignmentDetailModal({ child, assignment, onClose }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [attemptIdx, setAttemptIdx] = useState(0);

  useEffect(() => {
    let alive = true;
    parentApi.childAssignmentDetail(child.id, assignment.id)
      .then((r) => { if (alive) setData(r); })
      .catch((e) => { if (alive) setError(e.message || "Không tải được bài làm của con"); });
    return () => { alive = false; };
  }, [child.id, assignment.id]);

  const attempts = data?.submissions?.length ? data.submissions : null;
  const current = attempts ? attempts[Math.min(attemptIdx, attempts.length - 1)] : null;
  const detail = current?.detail || data?.detail || [];
  const sub = current?.submission || data?.submission;
  const correctCount = detail.filter((d) => d.isCorrect).length;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 p-0 sm:p-4" onClick={onClose}>
      <div
        className="w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-white p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={`Bài làm: ${assignment.title}`}
      >
        <div className="flex items-start gap-3">
          <div className="flex-1 min-w-0">
            <h2 className="font-bold text-lg text-[#1E293B] leading-snug">{assignment.title}</h2>
            <p className="text-xs text-[#64748B] mt-0.5">
              Bài làm của {child.name}
              {assignment.subject ? ` · ${assignment.subject}` : ""}
              {sub ? ` · Nộp lúc ${fmtDateTime(sub.submittedAt)} · ${sub.score ?? "—"} điểm · Đúng ${correctCount}/${detail.length} câu` : ""}
            </p>
          </div>
          <button onClick={onClose} aria-label="Đóng" className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-slate-100 text-slate-500 hover:text-slate-800">
            <X className="w-4 h-4" />
          </button>
        </div>

        {attempts && attempts.length > 1 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {attempts.map((s, i) => (
              <button
                key={i}
                onClick={() => setAttemptIdx(i)}
                aria-pressed={attemptIdx === i}
                className={`px-3 py-1.5 rounded-full text-xs font-bold border ${attemptIdx === i ? "bg-[#3B82F6] text-white border-[#3B82F6]" : "bg-white text-[#1E293B] border-slate-200"}`}
              >
                Lượt {attempts.length - i} · {s.submission?.score ?? "—"} điểm
              </button>
            ))}
          </div>
        )}

        {!data && !error && <p className="py-10 text-center text-sm text-[#64748B] animate-pulse">Đang tải bài làm của con…</p>}
        {error && <p className="py-8 text-center text-sm font-semibold text-red-500">{error}</p>}
        {data && detail.length === 0 && (
          <p className="py-8 text-center text-sm text-[#64748B]">Bài này không có câu hỏi chi tiết để hiển thị.</p>
        )}

        <ol className="mt-4 space-y-2.5">
          {detail.map((d, i) => (
            <li
              key={d.questionId || i}
              className={`rounded-2xl border p-3.5 ${d.isCorrect ? "border-emerald-200 bg-emerald-50/60" : "border-red-200 bg-red-50/60"}`}
            >
              <div className="flex items-start gap-2">
                <span className={`mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full text-[11px] font-extrabold text-white ${d.isCorrect ? "bg-emerald-500" : "bg-red-500"}`}>
                  {i + 1}
                </span>
                <p className="flex-1 font-semibold text-sm text-[#1E293B] leading-snug">{d.question || `Câu ${i + 1}`}</p>
                <span className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold ${d.isCorrect ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700"}`}>
                  {d.isCorrect ? "Đúng" : "Sai"}
                </span>
              </div>
              <div className="mt-2 pl-8 text-sm space-y-0.5">
                <p className="text-[#334155]">
                  <span className="font-semibold">Con trả lời:</span>{" "}
                  {d.userAnswer != null && d.userAnswer !== "" ? String(d.userAnswer) : <em className="text-slate-400">chưa trả lời</em>}
                </p>
                {!d.isCorrect && d.correctAnswer != null && (
                  <p className="text-emerald-700">
                    <span className="font-semibold">Đáp án đúng:</span> {String(d.correctAnswer)}
                  </p>
                )}
              </div>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

// ── Nhiệm vụ ngày của con ─────────────────────────────────────────────────
function DailyTasksSection({ child }) {
  const { data, loading, error, reload } = useChildData(child.id, parentApi.childDailyTasks);
  return (
    <SectionState loading={loading} error={error} onRetry={reload}>
      {data && (
        <div className="space-y-4">
          <div>
            <h1 className="text-xl font-bold text-[#1E293B]">Nhiệm vụ ngày của {child.name}</h1>
            <p className="text-sm text-[#64748B] mt-0.5">
              Hôm nay con đã hoàn thành {data.completedCount}/{data.totalCount} nhiệm vụ.
            </p>
          </div>
          {data.tasks.length === 0 && (
            <EmptyState
              icon={<ListChecks className="w-10 h-10 text-[#3B82F6]" />}
              title="Chưa có nhiệm vụ ngày"
              subtitle="Hệ thống chưa mở nhiệm vụ ngày nào."
            />
          )}
          <div className="grid md:grid-cols-2 gap-3">
            {data.tasks.map((t) => {
              const pct = t.target > 0 ? Math.min(100, Math.round((t.progress / t.target) * 100)) : 0;
              return (
                <div key={t.id} className={`${cardCls} p-4`}>
                  <div className="flex items-start gap-3">
                    <span className="text-2xl leading-none" aria-hidden>{t.icon || "⭐"}</span>
                    <div className="flex-1 min-w-0">
                      <p className="font-bold text-sm text-[#1E293B] leading-snug">{t.name}</p>
                      {t.description && <p className="text-xs text-[#64748B] mt-0.5">{t.description}</p>}
                      <p className="text-[11px] text-[#64748B] mt-1">
                        Thưởng {t.rewardCoin ? `${t.rewardCoin} xu` : ""}{t.rewardCoin && t.rewardXp ? " · " : ""}{t.rewardXp ? `${t.rewardXp} XP` : ""}
                      </p>
                    </div>
                    {t.claimed ? (
                      <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-700 text-[11px] font-bold shrink-0 flex items-center gap-1">
                        <Check className="w-3 h-3" /> Đã nhận thưởng
                      </span>
                    ) : t.completed ? (
                      <span className="px-2.5 py-1 rounded-full bg-amber-100 text-amber-700 text-[11px] font-bold shrink-0">
                        Xong, chờ nhận thưởng
                      </span>
                    ) : null}
                  </div>
                  <div className="flex items-center gap-2.5 mt-3">
                    <div className="flex-1 h-2.5 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{ width: `${pct}%`, background: t.completed ? "#059669" : "#3B82F6" }}
                      />
                    </div>
                    <span className="text-xs font-bold text-[#1E293B] shrink-0">{t.progress}/{t.target}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </SectionState>
  );
}

// Vào phòng chơi cùng con bằng mã phòng (dùng chung: bấm thông báo lời
// mời + thẻ game ở Chơi cùng con). Ghi phiên coop rồi mở game — StudentApp
// ở /play nhận phiên này để hai bố con/mẹ con chơi cùng.
async function joinInviteRoom(gameCode) {
  const joined = await apiFetch("/game-invites/join-by-code", {
    method: "POST",
    body: { code: gameCode },
  });
  const session = joined?.data || joined;
  if (!session?.gameId) throw new Error("Không vào được phòng chơi của bé.");
  try {
    sessionStorage.setItem("edu_parent_invite", String(session.gameId));
    sessionStorage.setItem("edu_coop_session", JSON.stringify(session));
  } catch { /* ignore */ }
  navigate(`/play/${session.gameId}`);
}

// ── Thông báo của phụ huynh ───────────────────────────────────────────────
function NotificationsSection({ showToast }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("all");
  const [confirmClear, setConfirmClear] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setItems(await notificationService.list());
    } catch (e) {
      setError(e.message || "Không tải được thông báo.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  async function openItem(n) {
    if (!n.read) {
      setItems((prev) => prev.map((x) => (x.id === n.id ? { ...x, read: true } : x)));
      notificationService.markRead(n.id).catch(() => {});
    }
    // Lời mời chơi của con: bấm là vào thẳng phòng game con đang đợi,
    // không chỉ đánh dấu đã đọc (Nguyên bắt 2026-12-11). Phòng hết hạn/
    // đã đóng thì sang trang Chơi cùng con để xem lời mời còn hiệu lực.
    if (n.type === "game_invite" && n.data?.gameCode) {
      try {
        await joinInviteRoom(n.data.gameCode);
        return;
      } catch (e) {
        if (showToast) showToast(e.message || "Phòng chơi đã hết hạn, nhờ bé mời lại nhé!", "error");
        navigate("/parent/play");
        return;
      }
    }
    const link = n.data?.link || n.link;
    if (link) navigate(link.replace(/^#/, ""));
  }

  async function markAll() {
    try {
      await notificationService.markAllRead();
      setItems((prev) => prev.map((x) => ({ ...x, read: true })));
      if (showToast) showToast("Đã đánh dấu tất cả thông báo là đã đọc", "success");
    } catch (e) {
      setError(e.message || "Thao tác thất bại.");
    }
  }

  async function clearAll() {
    if (!confirmClear) { setConfirmClear(true); return; }
    try {
      await notificationService.deleteAll();
      setItems([]); setConfirmClear(false);
      if (showToast) showToast("Đã xoá tất cả thông báo", "success");
    } catch (e) { setError(e.message || "Xoá thông báo thất bại."); }
  }
  const unread = items.filter((n) => !n.read).length;
  const visibleItems = filter === "unread" ? items.filter((n) => !n.read) : items;
  return (
    <SectionState loading={loading} error={error} onRetry={load}>
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex-1 min-w-[220px]">
            <h1 className="text-xl font-bold text-[#1E293B]">Thông báo</h1>
            <p className="text-sm text-[#64748B] mt-0.5">
              {unread > 0 ? `Bạn có ${unread} thông báo chưa đọc.` : "Bạn đã đọc hết thông báo."}
            </p>
          </div>
          {unread > 0 && <button onClick={markAll} className={btnGhostSm}>Đánh dấu đã đọc tất cả</button>}
          {items.length > 0 && (
            <button onClick={clearAll} className={`${btnGhostSm} ${confirmClear ? "!bg-red-600 !text-white !border-red-600" : ""}`}>
              <Trash2 className="w-3.5 h-3.5" />{confirmClear ? "Bấm nữa để xoá hết" : "Xoá tất cả"}
            </button>
          )}
        </div>
        {items.length === 0 && (
          <EmptyState
            icon={<Bell className="w-10 h-10 text-[#3B82F6]" />}
            title="Chưa có thông báo nào"
            subtitle="Thông báo về bài tập, lời mời chơi cùng con và hoạt động của con sẽ hiện tại đây."
          />
        )}
        {items.length > 0 && (
          <div className="flex gap-2">
            {[["all",`Tất cả (${items.length})`],["unread",`Chưa đọc (${unread})`]].map(([id,label]) => (
              <button key={id} onClick={() => setFilter(id)} aria-pressed={filter===id}
                className={`px-3.5 py-2 rounded-full text-xs font-bold border ${filter===id ? "bg-[#3B82F6] text-white border-[#3B82F6]" : "bg-white text-[#1E293B] border-slate-200"}`}>{label}</button>
            ))}
          </div>
        )}
        {items.length > 0 && visibleItems.length === 0 && <p className="text-sm text-[#64748B]">Không còn thông báo chưa đọc.</p>}
        <div className="space-y-2.5">
          {visibleItems.map((n) => (
            <button
              key={n.id}
              onClick={() => openItem(n)}
              className={`${cardCls} p-4 w-full text-left flex items-start gap-3 hover:border-[#BFDBFE] transition-colors ${n.read ? "opacity-75" : ""}`}
            >
              <span className={`mt-1.5 w-2.5 h-2.5 rounded-full shrink-0 ${n.read ? "bg-slate-200" : "bg-[#3B82F6]"}`} />
              <span className="flex-1 min-w-0">
                <span className="block font-bold text-sm text-[#1E293B] leading-snug">{n.title}</span>
                {n.message && <span className="block text-[13px] text-[#64748B] mt-0.5 leading-relaxed">{n.message}</span>}
                <span className="block text-[11px] text-slate-400 mt-1">{fmtDateTime(n.createdAt)}</span>
              </span>
            </button>
          ))}
        </div>
      </div>
    </SectionState>
  );
}

// ── Chơi cùng con: lời mời đang chờ của con + game offline ───────────────
function PlayTogetherSection({ user, showToast }) {
  const [invites, setInvites] = useState([]);
  const [thumbs, setThumbs] = useState({});
  const [joining, setJoining] = useState("");
  const [loaded, setLoaded] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await apiFetch("/game-invites/pending");
      setInvites(res?.data?.invites || res?.invites || []);
      setLoaded(true);
      return true;
    } catch { return false; /* giữ danh sách cũ, chưa đánh dấu đã tải */ }
  }, []);

  useEffect(() => {
    // Lần mở đầu tiên từng hiện rỗng dù con đang mời (kiểm chứng
    // 2026-12-11), tải lại trang mới thấy: thử lại vài nhịp đầu + nạp
    // lại khi quay lại tab, ngoài nhịp 15 giây sẵn có.
    let alive = true;
    load().then((ok) => { if (alive && !ok) setTimeout(load, 2000); });
    const retry = setTimeout(load, 3000);
    const t = setInterval(load, 15000);
    const onFocus = () => load();
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onFocus);
    return () => {
      alive = false;
      clearTimeout(retry);
      clearInterval(t);
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onFocus);
    };
  }, [load]);

  useEffect(() => {
    if (!invites.length) return;
    apiFetch("/games?status=published")
      .then((res) => {
        const rows = res?.data?.games || res?.data || res?.games || [];
        const map = {};
        for (const g of Array.isArray(rows) ? rows : []) {
          const id = g._id?.toString() || g.id;
          if (id && (g.thumbnail || g.image)) map[id] = g.thumbnail || g.image;
        }
        setThumbs(map);
      })
      .catch(() => {});
  }, [invites.length]);

  async function join(inv) {
    setJoining(inv.sessionId);
    try {
      await joinInviteRoom(inv.gameCode);
    } catch (e) {
      if (showToast) showToast(e.message || "Không vào được phòng chơi của bé.", "error");
      load();
    } finally {
      setJoining("");
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-[#1E293B]">Con đang mời chơi cùng</h1>
        <p className="text-sm text-[#64748B] mt-0.5">
          Game con đã tạo phòng và đang đợi bố/mẹ vào. Bấm vào thẻ để chơi cùng con ngay.
        </p>
        {invites.length === 0 ? (
          <div className={`${cardCls} p-5 mt-3 text-sm text-[#64748B]`}>
            {loaded
              ? "Chưa có lời mời nào đang chờ. Khi con bấm mời chơi cùng, game sẽ hiện tại đây."
              : "Đang kiểm tra lời mời của con..."}
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3.5 mt-3">
            {invites.map((inv) => {
              // Server là nguồn sự thật về hạn phòng (joinable/expiresAt);
              // phòng hết hạn không hiện nút vào (server pending đã lọc,
              // đây là lớp phòng thủ khi danh sách cũ còn nằm trên màn hình).
              const expired = inv.joinable === false
                || (inv.expiresAt && new Date(inv.expiresAt).getTime() <= Date.now());
              return (
              <div key={inv.sessionId} className={`${cardCls} overflow-hidden ${expired ? "opacity-60" : ""}`}>
                <div className="h-36 bg-[#F8FAFC] flex items-center justify-center overflow-hidden">
                  {thumbs[inv.gameId] ? (
                    <img src={thumbs[inv.gameId]} alt={inv.gameName || "Game"} className="w-full h-full object-cover" loading="lazy" />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-violet-400 to-indigo-500 flex items-center justify-center text-5xl" aria-hidden>🎮</div>
                  )}
                </div>
                <div className="p-3.5">
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-bold text-[15px] text-[#1E293B] leading-snug">{inv.gameName || "Game cùng con"}</p>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#FEF3C7] text-[#B45309] text-[10px] font-bold uppercase tracking-wide shrink-0">
                      {expired ? "Đã hết hạn" : inv.status === "active" ? "Đang chơi" : "Đang đợi bố/mẹ"}
                    </span>
                  </div>
                  <p className="text-xs text-[#64748B] mt-1">
                    {inv.hostName || "Con"} đã tạo phòng · {fmtDateTime(inv.createdAt)}
                  </p>
                  {expired ? (
                    <p className="mt-3 text-xs text-[#64748B]">Phòng này đã hết hạn — nhờ con tạo phòng mới nhé.</p>
                  ) : (
                    <button
                      type="button"
                      disabled={joining === inv.sessionId}
                      onClick={() => join(inv)}
                      className="mt-3 w-full py-2.5 px-4 rounded-full bg-[#3B82F6] text-white text-[13px] font-bold inline-flex items-center justify-center gap-1.5 hover:bg-[#2563EB] transition-colors disabled:opacity-60"
                    >
                      <Gamepad2 className="w-4 h-4" />
                      {joining === inv.sessionId ? "Đang vào phòng..." : "Vào chơi cùng con"}
                    </button>
                  )}
                </div>
              </div>
              );
            })}
          </div>
        )}
      </div>
      <OfflineGamesBrowser user={user} />
    </div>
  );
}

// ── Cài đặt tài khoản ─────────────────────────────────────────────────────
function SettingsSection({ user, showToast }) {
  const [name, setName] = useState(user?.name || "");
  const [fullName, setFullName] = useState(user?.fullName || user?.name || "");
  const [phone, setPhone] = useState(user?.phone || "");
  const [email, setEmail] = useState(user?.email || "");
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileError, setProfileError] = useState("");
  async function saveProfile(e) {
    e.preventDefault();
    if (!name.trim()) { setProfileError("Họ tên không được để trống."); return; }
    setSavingProfile(true); setProfileError("");
    try {
      await userService.updateProfile({ name: name.trim(), fullName: fullName.trim() || name.trim(), phone: phone.trim(), email: email.trim() });
      if (showToast) showToast("Đã cập nhật thông tin tài khoản", "success");
    } catch (err) { setProfileError(err.message || "Cập nhật thất bại, vui lòng thử lại."); }
    finally { setSavingProfile(false); }
  }
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [next2, setNext2] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e) {
    e.preventDefault();
    if (next.length < 6) { setError("Mật khẩu mới phải có ít nhất 6 ký tự."); return; }
    if (next !== next2) { setError("Mật khẩu nhập lại chưa khớp."); return; }
    setBusy(true);
    setError("");
    try {
      await authService.changePassword(current, next);
      setCurrent(""); setNext(""); setNext2("");
      if (showToast) showToast("Đã đổi mật khẩu thành công", "success");
    } catch (err) {
      setError(err.message || "Đổi mật khẩu thất bại, vui lòng thử lại.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4 max-w-2xl">
      <div>
        <h1 className="text-xl font-bold text-[#1E293B]">Cài đặt tài khoản</h1>
        <p className="text-sm text-[#64748B] mt-0.5">Thông tin tài khoản phụ huynh của bạn.</p>
      </div>
      <div className={`${cardCls} p-5 space-y-2 text-sm`}>
        <p><span className="text-[#64748B]">Họ tên đầy đủ:</span> <b className="text-[#1E293B]">{user?.fullName || user?.name || "—"}</b></p>
        <p><span className="text-[#64748B]">Số điện thoại:</span> <b className="text-[#1E293B]">{user?.phone || "—"}</b></p>
        <p><span className="text-[#64748B]">Tên đăng nhập:</span> <b className="text-[#1E293B]">@{user?.username || "—"}</b></p>
        {user?.email && <p><span className="text-[#64748B]">Email:</span> <b className="text-[#1E293B]">{user.email}</b></p>}
        <p><span className="text-[#64748B]">Vai trò:</span> <b className="text-[#1E293B]">Phụ huynh</b></p>
      </div>
      <form onSubmit={saveProfile} className={`${cardCls} p-5 space-y-3`}>
        <h2 className="font-bold text-[#1E293B]">Thông tin cá nhân</h2>
        <label className="block text-xs font-bold text-[#64748B]">Tên hiển thị
          <input value={name} onChange={(e) => setName(e.target.value)} className={`${inputCls} mt-1`} autoComplete="nickname" required />
        </label>
        <label className="block text-xs font-bold text-[#64748B]">Họ tên đầy đủ
          <input value={fullName} onChange={(e) => setFullName(e.target.value)} className={`${inputCls} mt-1`} autoComplete="name" required />
        </label>
        <label className="block text-xs font-bold text-[#64748B]">Số điện thoại / Zalo
          <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className={`${inputCls} mt-1`} autoComplete="tel" placeholder="0901234567" />
        </label>
        <label className="block text-xs font-bold text-[#64748B]">Email
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={`${inputCls} mt-1`} autoComplete="email" placeholder="email@vidu.vn" />
        </label>
        {profileError && <p className="px-3 py-2 rounded-xl bg-red-50 border border-red-200 text-red-600 text-xs font-semibold">{profileError}</p>}
        <button type="submit" disabled={savingProfile} className={btnPrimary}>{savingProfile ? "Đang lưu..." : "Lưu thông tin"}</button>
      </form>
      <form onSubmit={submit} className={`${cardCls} p-5 space-y-3`}>
        <h2 className="font-bold text-[#1E293B] flex items-center gap-2">
          <KeyRound className="w-4 h-4 text-[#3B82F6]" /> Đổi mật khẩu
        </h2>
        <input type="password" value={current} onChange={(e) => setCurrent(e.target.value)} placeholder="Mật khẩu hiện tại" className={inputCls} autoComplete="current-password" required />
        <input type="password" value={next} onChange={(e) => setNext(e.target.value)} placeholder="Mật khẩu mới (ít nhất 6 ký tự)" className={inputCls} autoComplete="new-password" required />
        <input type="password" value={next2} onChange={(e) => setNext2(e.target.value)} placeholder="Nhập lại mật khẩu mới" className={inputCls} autoComplete="new-password" required />
        {error && <p className="px-3 py-2 rounded-xl bg-red-50 border border-red-200 text-red-600 text-xs font-semibold">{error}</p>}
        <button type="submit" disabled={busy} className={btnPrimary}>
          {busy ? "Đang đổi..." : "Đổi mật khẩu"}
        </button>
      </form>
    </div>
  );
}


// ── Báo cáo tuần của con ──────────────────────────────────────────────────
function DeltaChip({ current, prev, suffix = "", invert = false }) {
  if (current == null || prev == null) return null;
  const diff = current - prev;
  if (diff === 0) return <span className="text-[11px] font-semibold text-slate-400">bằng tuần trước</span>;
  const good = invert ? diff < 0 : diff > 0;
  return (
    <span className={`text-[11px] font-bold ${good ? "text-emerald-600" : "text-red-500"}`}>
      {diff > 0 ? "▲" : "▼"} {Math.abs(diff)}{suffix} so với tuần trước
    </span>
  );
}

/** Công tắc nhận báo cáo tuần tự động (thông báo + email mỗi thứ Hai). */
function WeeklyReportToggle() {
  const [pref, setPref] = useState(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let alive = true;
    parentApi.weeklyReportPreference()
      .then((p) => { if (alive) setPref(p); })
      .catch(() => { if (alive) setPref({ enabled: true, email: null }); });
    return () => { alive = false; };
  }, []);
  const toggle = async () => {
    if (!pref || busy) return;
    setBusy(true);
    try {
      setPref(await parentApi.setWeeklyReportPreference(!pref.enabled));
    } catch { /* giữ nguyên trạng thái cũ */ } finally {
      setBusy(false);
    }
  };
  if (!pref) return null;
  return (
    <div className={`${cardCls} flex flex-wrap items-center gap-3 p-4`}>
      <div className="min-w-0 flex-1">
        <p className="font-bold text-[#1E293B]">Nhận báo cáo tuần tự động</p>
        <p className="text-xs text-[#64748B]">
          Mỗi thứ Hai, EduPlay gửi tóm tắt tuần của con qua thông báo
          {pref.email ? ` và email ${pref.email}` : " (thêm email ở Cài đặt tài khoản để nhận qua email)"}.
        </p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={pref.enabled}
        aria-label="Nhận báo cáo tuần tự động"
        disabled={busy}
        onClick={toggle}
        className={`relative h-7 w-12 shrink-0 rounded-full transition disabled:opacity-50 ${pref.enabled ? "bg-[#3B82F6]" : "bg-slate-300"}`}
      >
        <span className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-all ${pref.enabled ? "left-[22px]" : "left-0.5"}`} />
      </button>
      <span className="text-sm font-bold text-[#1E293B]">{pref.enabled ? "Đang bật" : "Đã tắt"}</span>
    </div>
  );
}

function WeeklyReportSection({ child }) {
  const { data, loading, error, reload } = useChildData(child.id, parentApi.childWeeklyReport);
  return (
    <SectionState loading={loading} error={error} onRetry={reload}>
      {data && (
        <div className="space-y-4">
          <div>
            <h1 className="text-xl font-bold text-[#1E293B]">Báo cáo tuần của {child.name}</h1>
            <p className="text-sm text-[#64748B] mt-0.5">7 ngày gần nhất, so với 7 ngày trước đó.</p>
          </div>

          <WeeklyReportToggle />

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              { label: "Ván game đã chơi", value: data.thisWeek.plays, delta: <DeltaChip current={data.thisWeek.plays} prev={data.prevWeek.plays} /> },
              { label: "Độ chính xác", value: data.thisWeek.accuracy != null ? `${data.thisWeek.accuracy}%` : "—", delta: <DeltaChip current={data.thisWeek.accuracy} prev={data.prevWeek.accuracy} suffix="%" /> },
              { label: "Phút chơi game", value: data.thisWeek.playMinutes, delta: <DeltaChip current={data.thisWeek.playMinutes} prev={data.prevWeek.playMinutes} suffix=" phút" invert /> },
              { label: "XP nhận được", value: data.thisWeek.xpGained, delta: <DeltaChip current={data.thisWeek.xpGained} prev={data.prevWeek.xpGained} /> },
              { label: "Bài tập đã nộp", value: data.thisWeek.assignmentsSubmitted, delta: <DeltaChip current={data.thisWeek.assignmentsSubmitted} prev={data.prevWeek.assignmentsSubmitted} /> },
              { label: "Điểm bài tập TB", value: data.thisWeek.avgScore != null ? data.thisWeek.avgScore : "—", delta: <DeltaChip current={data.thisWeek.avgScore} prev={data.prevWeek.avgScore} /> },
              { label: "Bài tới hạn đã nộp", value: `${data.thisWeek.assignmentsDone}/${data.thisWeek.assignmentsDue}`, delta: null },
              { label: "Nhiệm vụ đã nhận thưởng", value: data.thisWeek.tasksClaimed, delta: <DeltaChip current={data.thisWeek.tasksClaimed} prev={data.prevWeek.tasksClaimed} /> },
            ].map((c) => (
              <div key={c.label} className={`${cardCls} p-4`}>
                <p className="text-[11px] font-bold uppercase tracking-wide text-[#64748B]">{c.label}</p>
                <p className="font-display text-3xl text-[#1E293B] mt-1">{c.value}</p>
                <div className="mt-1 min-h-[16px]">{c.delta}</div>
              </div>
            ))}
          </div>

          <div className={`${cardCls} p-5`}>
            <h2 className="font-bold text-[#1E293B] mb-3">Hoạt động từng ngày</h2>
            <div className="flex items-end gap-2 h-32">
              {data.daily.map((d) => {
                const max = Math.max(1, ...data.daily.map((x) => x.plays));
                const weekday = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"][new Date(`${d.date}T00:00:00Z`).getUTCDay()];
                return (
                  <div key={d.date} className="flex-1 flex flex-col items-center gap-1.5 min-w-0">
                    <span className="text-[11px] font-bold text-[#1E293B]">{d.plays || ""}</span>
                    <div
                      className="w-full max-w-[44px] rounded-t-lg bg-[#3B82F6] transition-all"
                      style={{ height: `${Math.max(4, (d.plays / max) * 84)}px`, opacity: d.plays ? 1 : 0.15 }}
                      title={`${d.date}: ${d.plays} ván, ${d.playMinutes} phút`}
                    />
                    <span className="text-[11px] font-semibold text-[#64748B]">{weekday}</span>
                  </div>
                );
              })}
            </div>
            <p className="text-[11px] text-slate-400 mt-2">Số ván game mỗi ngày trong 7 ngày gần nhất.</p>
          </div>

          <div className="grid md:grid-cols-2 gap-3">
            <div className={`${cardCls} p-5`}>
              <h2 className="font-bold text-[#1E293B] mb-3">Chủ đề cần ôn thêm</h2>
              {data.weakest.length === 0 && <p className="text-sm text-[#64748B]">Chưa đủ dữ liệu làm bài để kết luận.</p>}
              <div className="space-y-2">
                {data.weakest.map((t) => (
                  <div key={t.label} className="flex items-center gap-2.5 text-sm">
                    <span className="flex-1 min-w-0 truncate font-semibold text-[#1E293B]">{t.label}</span>
                    <span className="text-xs text-[#64748B]">{t.answered} câu</span>
                    <span className="font-bold text-red-500 w-12 text-right">{t.accuracy}%</span>
                  </div>
                ))}
              </div>
            </div>
            <div className={`${cardCls} p-5`}>
              <h2 className="font-bold text-[#1E293B] mb-3">Chủ đề con làm tốt nhất</h2>
              {data.strongest.length === 0 && <p className="text-sm text-[#64748B]">Chưa đủ dữ liệu làm bài để kết luận.</p>}
              <div className="space-y-2">
                {data.strongest.map((t) => (
                  <div key={t.label} className="flex items-center gap-2.5 text-sm">
                    <span className="flex-1 min-w-0 truncate font-semibold text-[#1E293B]">{t.label}</span>
                    <span className="text-xs text-[#64748B]">{t.answered} câu</span>
                    <span className="font-bold text-emerald-600 w-12 text-right">{t.accuracy}%</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </SectionState>
  );
}

// ── Ô giờ 12h + switch gạt Sáng/Chiều (lưu backend vẫn 24h "HH:MM") ─────
// Không dùng <input type="time"> vì trình duyệt hiện SA/CH (AM/PM) theo locale.
export function to12h(value) {
  const m = /^(\d{1,2}):(\d{2})$/.exec(value || "");
  if (!m) return { hour: 9, minute: 0, period: "sang" };
  const h24 = Number(m[1]) % 24;
  return {
    hour: h24 % 12 === 0 ? 12 : h24 % 12,
    minute: Number(m[2]),
    period: h24 >= 12 ? "chieu" : "sang",
  };
}

export function to24h({ hour, minute, period }) {
  const h12 = ((Number(hour) + 11) % 12) + 1;
  const h24 = period === "chieu" ? (h12 % 12) + 12 : h12 % 12;
  return `${String(h24).padStart(2, "0")}:${String(Number(minute) || 0).padStart(2, "0")}`;
}

function Time12Field({ value, disabled, onChange, label }) {
  const { hour, minute, period } = to12h(value);
  const isChieu = period === "chieu";
  const selectCls =
    "px-2 py-2 rounded-xl border border-slate-200 text-sm font-semibold bg-white disabled:opacity-50";
  return (
    <span className="inline-flex items-center gap-1.5">
      <select
        aria-label={`${label} — giờ`}
        value={hour}
        disabled={disabled}
        onChange={(e) => onChange(to24h({ hour: e.target.value, minute, period }))}
        className={selectCls}
      >
        {Array.from({ length: 12 }, (_, i) => i + 1).map((h) => (
          <option key={h} value={h}>{String(h).padStart(2, "0")}</option>
        ))}
      </select>
      <span className="font-bold text-[#64748B]">:</span>
      <select
        aria-label={`${label} — phút`}
        value={minute}
        disabled={disabled}
        onChange={(e) => onChange(to24h({ hour, minute: e.target.value, period }))}
        className={selectCls}
      >
        {Array.from({ length: 60 }, (_, i) => i).map((mi) => (
          <option key={mi} value={mi}>{String(mi).padStart(2, "0")}</option>
        ))}
      </select>
      {/* Switch gạt Sáng ⇄ Chiều */}
      <button
        type="button"
        role="switch"
        aria-checked={isChieu}
        aria-label={`${label} — buổi ${isChieu ? "chiều" : "sáng"}, gạt để đổi`}
        disabled={disabled}
        onClick={() => onChange(to24h({ hour, minute, period: isChieu ? "sang" : "chieu" }))}
        className={`relative w-[84px] h-9 rounded-full transition-colors shrink-0 disabled:opacity-50 ${
          isChieu ? "bg-[#6366F1]" : "bg-amber-200"
        }`}
      >
        <span className={`absolute inset-y-0 left-2.5 flex items-center text-[11px] font-bold ${isChieu ? "text-white/70" : "text-amber-800"}`}>
          Sáng
        </span>
        <span className={`absolute inset-y-0 right-2 flex items-center text-[11px] font-bold ${isChieu ? "text-white" : "text-amber-800/50"}`}>
          Chiều
        </span>
        <span
          className={`absolute top-1 w-7 h-7 rounded-full bg-white shadow transition-all ${
            isChieu ? "left-[52px]" : "left-1"
          }`}
        />
      </button>
    </span>
  );
}

// ── Giới hạn giờ chơi của con ─────────────────────────────────────────────
function ControlsSection({ child, showToast }) {
  const { data, loading, error, reload } = useChildData(child.id, parentApi.childControls);
  const [form, setForm] = useState(null);
  const [busy, setBusy] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [subjects, setSubjects] = useState([]);

  useEffect(() => { if (data) setForm({ blockedSubjects: [], ...data }); }, [data]);
  useEffect(() => {
    setupService.listSubjects()
      .then((list) => setSubjects((Array.isArray(list) ? list : list?.items || []).map((x) => x.name || x).filter(Boolean)))
      .catch(() => setSubjects([]));
  }, []);

  async function submit(e) {
    e.preventDefault();
    if (!form) return;
    setBusy(true);
    setSaveError("");
    try {
      const saved = await parentApi.setChildControls(child.id, {
        curfewEnabled: form.curfewEnabled,
        curfewStart: form.curfewStart,
        curfewEnd: form.curfewEnd,
        dailyLimitMinutes: Number(form.dailyLimitMinutes) || 0,
        blockedSubjects: form.blockedSubjects || [],
      });
      setForm(saved);
      if (showToast) showToast(`Đã lưu giới hạn giờ chơi cho ${child.name}`, "success");
    } catch (err) {
      setSaveError(err.message || "Lưu thất bại, vui lòng thử lại.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <SectionState loading={loading} error={error} onRetry={reload}>
      {form && (
        <form onSubmit={submit} className="space-y-4 max-w-2xl">
          <div>
            <h1 className="text-xl font-bold text-[#1E293B]">Giới hạn giờ chơi của {child.name}</h1>
            <p className="text-sm text-[#64748B] mt-0.5">
              Áp dụng cho game học tập và game offline. Bài tập cô giáo giao vẫn làm được bình thường,
              kể cả trong giờ giới nghiêm.
            </p>
          </div>

          <div className={`${cardCls} p-5`}>
            <div className="flex items-center gap-3">
              <MoonStar className={`w-5 h-5 shrink-0 ${form.curfewEnabled ? "text-[#6366F1]" : "text-[#94A3B8]"}`} />
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-sm text-[#1E293B]">Giờ giới nghiêm</p>
                <p className="text-xs text-[#64748B]">Trong khung giờ này con không vào được game.</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={!!form.curfewEnabled}
                aria-label="Bật giờ giới nghiêm"
                onClick={() => setForm({ ...form, curfewEnabled: !form.curfewEnabled })}
                className={`relative w-11 h-6 rounded-full transition-colors shrink-0 ${form.curfewEnabled ? "bg-[#6366F1]" : "bg-slate-200"}`}
              >
                <span className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-all ${form.curfewEnabled ? "left-[22px]" : "left-0.5"}`} />
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 mt-4">
              <label className="text-sm text-[#64748B]">Từ</label>
              <Time12Field
                label="Từ"
                value={form.curfewStart}
                disabled={!form.curfewEnabled}
                onChange={(v) => setForm({ ...form, curfewStart: v })}
              />
              <label className="text-sm text-[#64748B]">đến</label>
              <Time12Field
                label="Đến"
                value={form.curfewEnd}
                disabled={!form.curfewEnabled}
                onChange={(v) => setForm({ ...form, curfewEnd: v })}
              />
              <span className="text-xs text-slate-400">(gạt switch Sáng/Chiều; qua nửa đêm được, vd 09:00 Chiều–06:00 Sáng)</span>
            </div>
            {form.curfewEnabled && form.curfewStart && form.curfewEnd && form.curfewStart !== form.curfewEnd && (
              <p className="mt-3 px-3 py-2 rounded-xl bg-indigo-50 border border-indigo-100 text-xs font-semibold text-indigo-700">
                Con sẽ không vào được game từ {form.curfewStart} đến {form.curfewEnd}
                {form.curfewStart > form.curfewEnd ? " sáng hôm sau" : " cùng ngày"}.
                Muốn con chơi tới giờ nào rồi mới tắt thì đặt ô "Từ" là giờ đó.
              </p>
            )}
          </div>

          <div className={`${cardCls} p-5`}>
            <p className="font-semibold text-sm text-[#1E293B]">Giới hạn phút chơi mỗi ngày</p>
            <p className="text-xs text-[#64748B] mt-0.5">
              Cộng thời gian các ván game trong ngày; đủ hạn mức con không vào được ván mới.
              Để 0 là không giới hạn.
            </p>
            <div className="flex items-center gap-2.5 mt-3">
              <input
                type="number"
                min="0"
                max="1440"
                step="5"
                value={form.dailyLimitMinutes}
                onChange={(e) => setForm({ ...form, dailyLimitMinutes: e.target.value })}
                className="w-28 px-3 py-2 rounded-xl border border-slate-200 text-sm font-semibold"
              />
              <span className="text-sm text-[#64748B]">phút/ngày</span>
              {[30, 60, 90, 120].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setForm({ ...form, dailyLimitMinutes: m })}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold border ${
                    Number(form.dailyLimitMinutes) === m
                      ? "bg-[#3B82F6] text-white border-[#3B82F6]"
                      : "bg-white text-[#1E293B] border-slate-200"
                  }`}
                >
                  {m} phút
                </button>
              ))}
            </div>
          </div>

          <div className={`${cardCls} p-5`}>
            <p className="font-semibold text-sm text-[#1E293B] flex items-center gap-2">
              <Ban className="w-4 h-4 text-red-500" /> Chặn game theo môn học
            </p>
            <p className="text-xs text-[#64748B] mt-0.5">
              Môn bị chặn sẽ không hiện trong danh sách game của con. Bài tập giáo viên giao vẫn làm bình thường.
            </p>
            {subjects.length === 0 ? (
              <p className="text-sm text-slate-400 mt-3">Chưa tải được danh sách môn học.</p>
            ) : (
              <div className="flex flex-wrap gap-2 mt-3">
                {subjects.map((name) => {
                  const blocked = (form.blockedSubjects || []).includes(name);
                  return (
                    <button
                      key={name}
                      type="button"
                      onClick={() => setForm({
                        ...form,
                        blockedSubjects: blocked
                          ? form.blockedSubjects.filter((x) => x !== name)
                          : [...(form.blockedSubjects || []), name],
                      })}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition-colors ${blocked ? "bg-red-600 text-white border-red-600" : "bg-white text-[#1E293B] border-slate-200 hover:bg-slate-50"}`}
                    >
                      {blocked ? `Đã chặn: ${name}` : name}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {saveError && <p className="px-3 py-2 rounded-xl bg-red-50 border border-red-200 text-red-600 text-xs font-semibold">{saveError}</p>}
          <button type="submit" disabled={busy} className={btnPrimary}>
            {busy ? "Đang lưu..." : "Lưu giới hạn"}
          </button>
        </form>
      )}
    </SectionState>
  );
}

// ── Khung trang phụ huynh style admin ─────────────────────────────────────

// ── Sổ liên lạc điện tử (Nguyên giao 2026-12-20) ─────────────────────────
const ATT_META = {
  present: { label: "Có mặt", cls: "bg-emerald-100 text-emerald-700" },
  absent: { label: "Vắng", cls: "bg-red-100 text-red-700" },
  late: { label: "Đi muộn", cls: "bg-amber-100 text-amber-700" },
};

function AttendanceSection({ child }) {
  const now = new Date();
  const [month, setMonth] = useState(
    `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`,
  );
  const { data, loading, error, reload } = useChildData(
    `${child.id}:${month}`,
    () => parentApi.childAttendance(child.id, month),
  );
  const records = data?.records || [];
  const stats = data?.stats || { present: 0, absent: 0, late: 0 };
  return (
    <div className="space-y-4 max-w-3xl">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-xl font-bold text-[#1E293B]">Điểm danh của con</h1>
        <input type="month" value={month} onChange={(e) => setMonth(e.target.value)}
          className="ml-auto px-3.5 py-2 rounded-full border border-slate-200 bg-white text-sm font-semibold outline-none focus:border-[#3B82F6]" />
      </div>
      <div className="grid grid-cols-3 gap-3">
        {Object.entries(ATT_META).map(([key, meta]) => (
          <div key={key} className={`${cardCls} p-4 text-center`}>
            <p className="text-2xl font-bold text-[#1E293B]">{stats[key] || 0}</p>
            <span className={`inline-block mt-1 px-2.5 py-0.5 rounded-full text-xs font-bold ${meta.cls}`}>{meta.label}</span>
          </div>
        ))}
      </div>
      <SectionState loading={loading} error={error} onRetry={reload}>
        <div className={`${cardCls} p-5`}>
          {records.length === 0 ? (
            <EmptyState title="Chưa có điểm danh tháng này" subtitle="Khi giáo viên điểm danh lớp, kết quả của con sẽ hiện ở đây." />
          ) : (
            <div className="divide-y divide-slate-100">
              {records.map((r) => (
                <div key={r.id} className="py-2.5 flex items-center gap-3">
                  <span className="font-semibold text-sm text-[#1E293B]">
                    {new Date(`${r.date}T00:00:00`).toLocaleDateString("vi-VN", { weekday: "short", day: "2-digit", month: "2-digit", year: "numeric" })}
                  </span>
                  <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${ATT_META[r.status]?.cls || "bg-slate-100 text-slate-600"}`}>
                    {ATT_META[r.status]?.label || r.status}
                  </span>
                  {r.notes && <span className="text-sm text-slate-500 truncate">{typeof r.notes === "string" ? r.notes : ""}</span>}
                </div>
              ))}
            </div>
          )}
        </div>
      </SectionState>
    </div>
  );
}

const LEAVE_META = {
  pending: { label: "Chờ duyệt", cls: "bg-amber-100 text-amber-700" },
  approved: { label: "Đã duyệt", cls: "bg-emerald-100 text-emerald-700" },
  rejected: { label: "Từ chối", cls: "bg-red-100 text-red-700" },
};

function LeaveSection({ child, showToast }) {
  const today = new Date().toISOString().slice(0, 10);
  const [form, setForm] = useState({ dateFrom: today, dateTo: today, reason: "" });
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState("");
  const { data, loading, error, reload } = useChildData(child.id, () => parentApi.myLeaveRequests());
  const mine = (data || []).filter((r) => r.studentId === child.id);
  async function submit(e) {
    e.preventDefault();
    setBusy(true); setFormError("");
    try {
      await parentApi.createLeaveRequest(child.id, form);
      showToast?.("Đã gửi đơn xin nghỉ tới giáo viên", "success");
      setForm({ dateFrom: today, dateTo: today, reason: "" });
      reload();
    } catch (err) {
      setFormError(err.message || "Gửi đơn thất bại");
    } finally { setBusy(false); }
  }
  return (
    <div className="space-y-4 max-w-3xl">
      <h1 className="text-xl font-bold text-[#1E293B]">Xin nghỉ học cho con</h1>
      <form onSubmit={submit} className={`${cardCls} p-5 space-y-4`}>
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide mb-1.5">Từ ngày</label>
            <input type="date" required value={form.dateFrom}
              onChange={(e) => setForm({ ...form, dateFrom: e.target.value, dateTo: form.dateTo < e.target.value ? e.target.value : form.dateTo })}
              className={inputCls} />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide mb-1.5">Đến ngày</label>
            <input type="date" required value={form.dateTo} min={form.dateFrom}
              onChange={(e) => setForm({ ...form, dateTo: e.target.value })} className={inputCls} />
          </div>
        </div>
        <div>
          <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide mb-1.5">Lý do</label>
          <textarea required rows={3} maxLength={500} value={form.reason}
            onChange={(e) => setForm({ ...form, reason: e.target.value })}
            placeholder="Ví dụ: Con bị sốt, gia đình xin cho con nghỉ 1 ngày..."
            className={`${inputCls} resize-y`} />
        </div>
        {formError && <p className="px-3 py-2 rounded-xl bg-red-50 border border-red-200 text-red-600 text-xs font-semibold">{formError}</p>}
        <button type="submit" disabled={busy} className={btnPrimary}>
          <Send className="w-4 h-4" /> {busy ? "Đang gửi..." : "Gửi đơn xin nghỉ"}
        </button>
      </form>
      <SectionState loading={loading} error={error} onRetry={reload}>
        <div className={`${cardCls} p-5`}>
          <h2 className="font-bold text-[#1E293B] mb-3">Đơn đã gửi</h2>
          {mine.length === 0 ? (
            <EmptyState title="Chưa gửi đơn nào" subtitle="Đơn xin nghỉ của con sẽ hiện ở đây kèm kết quả duyệt của giáo viên." />
          ) : (
            <div className="divide-y divide-slate-100">
              {mine.map((r) => (
                <div key={r.id} className="py-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-sm text-[#1E293B]">
                      {r.dateFrom === r.dateTo ? r.dateFrom : `${r.dateFrom} → ${r.dateTo}`}
                    </span>
                    <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${LEAVE_META[r.status]?.cls}`}>
                      {LEAVE_META[r.status]?.label || r.status}
                    </span>
                    {r.decidedByName && <span className="text-xs text-slate-400">bởi {r.decidedByName}</span>}
                  </div>
                  <p className="text-sm text-slate-500 mt-0.5">{r.reason}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </SectionState>
    </div>
  );
}

function CommentsSection({ child }) {
  const { data, loading, error, reload } = useChildData(child.id, (id) => parentApi.childComments(id));
  return (
    <div className="space-y-4 max-w-3xl">
      <h1 className="text-xl font-bold text-[#1E293B]">Nhận xét của giáo viên</h1>
      <SectionState loading={loading} error={error} onRetry={reload}>
        <div className={`${cardCls} p-5`}>
          {!data?.length ? (
            <EmptyState title="Chưa có nhận xét nào" subtitle="Nhận xét định kỳ của giáo viên về con sẽ hiện ở đây." />
          ) : (
            <div className="space-y-3">
              {data.map((c) => (
                <div key={c.id} className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
                  <p className="text-sm text-[#1E293B] whitespace-pre-wrap">{c.content}</p>
                  <p className="text-xs text-slate-400 mt-2">
                    {c.teacherName || "Giáo viên"} · {new Date(c.createdAt).toLocaleString("vi-VN")}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </SectionState>
    </div>
  );
}

function MessagesSection({ child, showToast }) {
  const { data, loading, error, reload } = useChildData(child.id, (id) => parentApi.childMessages(id));
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault();
    if (!text.trim()) return;
    setBusy(true);
    try {
      await parentApi.sendChildMessage(child.id, text.trim());
      setText("");
      reload();
    } catch (err) {
      showToast?.(err.message || "Gửi tin nhắn thất bại", "error");
    } finally { setBusy(false); }
  }
  return (
    <div className="space-y-4 max-w-3xl">
      <div>
        <h1 className="text-xl font-bold text-[#1E293B]">Nhắn giáo viên chủ nhiệm</h1>
        <p className="text-sm text-slate-500 mt-0.5">Trao đổi trực tiếp với giáo viên phụ trách lớp của {child.name}.</p>
      </div>
      <SectionState loading={loading} error={error} onRetry={reload}>
        <div className={`${cardCls} p-5`}>
          <div className="space-y-3 max-h-[50vh] overflow-y-auto pr-1">
            {!data?.length && (
              <EmptyState title="Chưa có tin nhắn nào" subtitle="Gửi lời nhắn đầu tiên tới giáo viên của con ở ô bên dưới." />
            )}
            {(data || []).map((m) => (
              <div key={m.id} className={`flex ${m.fromRole === "parent" ? "justify-end" : "justify-start"}`}>
                <div className={`max-w-[80%] rounded-2xl px-4 py-2.5 ${m.fromRole === "parent" ? "bg-[#3B82F6] text-white" : "bg-slate-100 text-[#1E293B]"}`}>
                  <p className="text-sm whitespace-pre-wrap">{m.content}</p>
                  <p className={`text-[11px] mt-1 ${m.fromRole === "parent" ? "text-white/70" : "text-slate-400"}`}>
                    {m.fromRole === "parent" ? "Bạn" : m.fromName || "Giáo viên"} · {new Date(m.createdAt).toLocaleString("vi-VN")}
                  </p>
                </div>
              </div>
            ))}
          </div>
          <form onSubmit={submit} className="flex gap-2 mt-4">
            <input value={text} onChange={(e) => setText(e.target.value)} maxLength={1000}
              placeholder="Nhập tin nhắn tới giáo viên..." className={inputCls} />
            <button type="submit" disabled={busy || !text.trim()} className={`${btnPrimary} shrink-0`}>
              <Send className="w-4 h-4" /> Gửi
            </button>
          </form>
        </div>
      </SectionState>
    </div>
  );
}


const GOAL_META = {
  active: { label: "Đang thực hiện", cls: "bg-blue-100 text-blue-700" },
  achieved: { label: "Đã đạt 🎉", cls: "bg-emerald-100 text-emerald-700" },
  expired: { label: "Hết tuần", cls: "bg-slate-100 text-slate-500" },
};

const GOAL_METRIC_LABEL = {
  assignments: (g) => `Làm xong ${g.target} bài tập`,
  games: (g) => `Chơi ${g.target} ván game`,
  subject_assignments: (g) => `Nộp ${g.target} bài môn ${g.subject || ""}`,
  subject_avg: (g) => `Điểm TB môn ${g.subject || ""} ≥ ${g.target}`,
};

function GoalsSection({ child, showToast }) {
  const { data, loading, error, reload } = useChildData(child.id, (id) => parentApi.childGoals(id));
  const [form, setForm] = useState({ metric: "assignments", subject: "", target: 5, rewardCoins: 100 });
  const [subjects, setSubjects] = useState([]);
  const [editing, setEditing] = useState(null);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState("");

  useEffect(() => {
    setupService.listSubjects()
      .then((list) => {
        const names = (Array.isArray(list) ? list : list?.subjects || [])
          .map((s) => (typeof s === "string" ? s : s?.name)).filter(Boolean);
        setSubjects(names);
        setForm((f) => (f.subject ? f : { ...f, subject: names[0] || "" }));
      })
      .catch(() => {});
  }, []);

  const isSubjectMetric = form.metric.startsWith("subject_");
  async function submit(e) {
    e.preventDefault();
    setBusy(true); setFormError("");
    const payload = {
      metric: form.metric,
      target: Number(form.target),
      rewardCoins: Number(form.rewardCoins),
      subject: isSubjectMetric ? form.subject : null,
    };
    try {
      if (editing) {
        await parentApi.updateGoal(editing, payload);
        showToast?.("Đã cập nhật mục tiêu", "success");
        setEditing(null);
      } else {
        await parentApi.createGoal(child.id, payload);
        showToast?.("Đã đặt mục tiêu tuần cho con", "success");
      }
      reload();
    } catch (err) {
      setFormError(err.message || "Lưu mục tiêu thất bại");
    } finally { setBusy(false); }
  }
  function startEdit(g) {
    setEditing(g.id);
    setForm({
      metric: g.metric,
      subject: g.subject || subjects[0] || "",
      target: g.target,
      rewardCoins: g.rewardCoins,
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  async function remove(goal) {
    try {
      await parentApi.deleteGoal(goal.id);
      if (editing === goal.id) setEditing(null);
      reload();
    } catch (err) {
      showToast?.(err.message || "Xoá mục tiêu thất bại", "error");
    }
  }
  return (
    <div className="space-y-4 max-w-3xl">
      <div>
        <h1 className="text-xl font-bold text-[#1E293B]">Mục tiêu & thưởng của con</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Đặt mục tiêu chung hoặc riêng từng môn cho tuần này (thứ 2 đến chủ nhật);
          con đạt mục tiêu sẽ tự nhận xu thưởng. Mục tiêu điểm TB môn cần ít nhất 3 bài nộp trong tuần.
        </p>
      </div>
      <form onSubmit={submit} className={`${cardCls} p-5 space-y-4`}>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide mb-1.5">Loại mục tiêu</label>
            <select value={form.metric} onChange={(e) => setForm({ ...form, metric: e.target.value })} className={inputCls}>
              <option value="assignments">Bài tập làm xong (chung)</option>
              <option value="games">Ván game đã chơi</option>
              <option value="subject_assignments">Số bài nộp theo môn</option>
              <option value="subject_avg">Điểm trung bình theo môn</option>
            </select>
          </div>
          {isSubjectMetric && (
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide mb-1.5">Môn học</label>
              <select value={form.subject} required onChange={(e) => setForm({ ...form, subject: e.target.value })} className={inputCls}>
                {subjects.length === 0 && <option value="">Chưa có môn nào</option>}
                {subjects.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
          )}
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide mb-1.5">
              {form.metric === "subject_avg" ? "Điểm TB cần đạt" : "Số lượng cần đạt"}
            </label>
            <input type="number" min="1" max={form.metric === "subject_avg" ? 100 : 200} required value={form.target}
              onChange={(e) => setForm({ ...form, target: e.target.value })} className={inputCls} />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide mb-1.5">Thưởng (xu)</label>
            <input type="number" min="0" max="100000" step="10" required value={form.rewardCoins}
              onChange={(e) => setForm({ ...form, rewardCoins: e.target.value })} className={inputCls} />
          </div>
        </div>
        {formError && <p className="px-3 py-2 rounded-xl bg-red-50 border border-red-200 text-red-600 text-xs font-semibold">{formError}</p>}
        <div className="flex gap-2">
          <button type="submit" disabled={busy} className={btnPrimary}>
            <Target className="w-4 h-4" /> {busy ? "Đang lưu..." : editing ? "Lưu mục tiêu" : "Đặt mục tiêu tuần này"}
          </button>
          {editing && (
            <button type="button" onClick={() => setEditing(null)}
              className="rounded-xl px-4 py-2 text-sm font-semibold text-slate-500 hover:text-slate-800">
              Huỷ sửa
            </button>
          )}
        </div>
      </form>
      <SectionState loading={loading} error={error} onRetry={reload}>
        <div className={`${cardCls} p-5`}>
          {!data?.length ? (
            <EmptyState title="Chưa có mục tiêu nào" subtitle="Đặt mục tiêu đầu tiên cho con ở form bên trên." />
          ) : (
            <div className="space-y-3">
              {data.map((g) => {
                const pct = Math.min(100, Math.round(((g.progress || 0) / g.target) * 100));
                const label = (GOAL_METRIC_LABEL[g.metric] || GOAL_METRIC_LABEL.assignments)(g);
                return (
                  <div key={g.id} className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-sm text-[#1E293B]">{label}</span>
                      {g.subject && (
                        <span className="px-2 py-0.5 rounded-full bg-violet-100 text-violet-700 text-xs font-bold">{g.subject}</span>
                      )}
                      <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${GOAL_META[g.status]?.cls}`}>
                        {GOAL_META[g.status]?.label || g.status}
                      </span>
                      <span className="text-xs font-bold text-amber-600">Thưởng {g.rewardCoins} xu</span>
                      <span className="ml-auto flex gap-1">
                        {g.status === "active" && (
                          <button onClick={() => startEdit(g)} aria-label="Sửa mục tiêu"
                            className="px-2.5 py-1 rounded-lg text-xs font-bold text-slate-500 hover:text-blue-600 hover:bg-blue-50">
                            Sửa
                          </button>
                        )}
                        <button onClick={() => remove(g)} aria-label="Xoá mục tiêu"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </span>
                    </div>
                    <div className="h-2.5 rounded-full bg-slate-200 mt-3 overflow-hidden">
                      <div className={`h-full rounded-full transition-all ${g.status === "achieved" ? "bg-emerald-500" : "bg-[#3B82F6]"}`} style={{ width: `${pct}%` }} />
                    </div>
                    <p className="text-xs text-slate-500 mt-1.5">
                      {g.metric === "subject_avg"
                        ? `Điểm TB hiện tại ${g.progress || 0}/${g.target}`
                        : `Đã đạt ${Math.min(g.progress || 0, g.target)}/${g.target}`}
                      {" "}· tuần {new Date(g.weekStart).toLocaleDateString("vi-VN")} – {new Date(g.weekEnd).toLocaleDateString("vi-VN")}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </SectionState>
    </div>
  );
}

function LoginHistorySection({ child, showToast }) {
  const { data, loading, error, reload } = useChildData(child.id, (id) => parentApi.childLoginHistory(id));
  const [busy, setBusy] = useState(false);
  async function revoke() {
    setBusy(true);
    try {
      await parentApi.revokeChildSessions(child.id);
      showToast?.(`Đã đăng xuất ${child.name} khỏi mọi thiết bị`, "success");
    } catch (err) {
      showToast?.(err.message || "Đăng xuất từ xa thất bại", "error");
    } finally { setBusy(false); }
  }
  return (
    <div className="space-y-4 max-w-3xl">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-xl font-bold text-[#1E293B]">Lịch sử đăng nhập của con</h1>
        <button onClick={revoke} disabled={busy}
          className="ml-auto inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-red-50 text-red-600 text-sm font-bold hover:bg-red-100 disabled:opacity-50">
          <LogOut className="w-4 h-4" /> {busy ? "Đang xử lý..." : "Đăng xuất mọi thiết bị"}
        </button>
      </div>
      <SectionState loading={loading} error={error} onRetry={reload}>
        <div className={`${cardCls} p-5`}>
          {!data?.length ? (
            <EmptyState title="Chưa có lịch sử đăng nhập" subtitle="Từ lần đăng nhập tiếp theo, thời gian và thiết bị của con sẽ hiện ở đây." />
          ) : (
            <div className="divide-y divide-slate-100">
              {data.map((r, i) => (
                <div key={r.id || i} className="py-2.5">
                  <p className="font-semibold text-sm text-[#1E293B]">{new Date(r.at).toLocaleString("vi-VN")}</p>
                  <p className="text-xs text-slate-400 truncate">{r.ua || "Thiết bị không rõ"}{r.ip ? ` · IP ${r.ip}` : ""}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </SectionState>
    </div>
  );
}

export default function ParentDashboard({ user, section, onLogout, showToast }) {
  const active = SECTIONS.some((s) => s.id === section) ? section : "overview";
  const go = useCallback((id) => navigate(id === "overview" ? "/parent" : `/parent/${id}`), []);

  const [bannerNotifs, setBannerNotifs] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  useEffect(() => {
    let alive = true;
    notificationService.unreadCount()
      .then((r) => { if (alive) setUnreadCount(Number(r?.count ?? r?.unread ?? r ?? 0) || 0); })
      .catch(() => {});
    return () => { alive = false; };
  }, [section]);
  const [moreOpen, setMoreOpen] = useState(false);
  const [children, setChildren] = useState([]);
  const [childrenLoading, setChildrenLoading] = useState(true);
  const [childrenError, setChildrenError] = useState("");
  const [childId, setChildId] = useState(() => {
    try { return localStorage.getItem("edu_parent_child") || ""; } catch { return ""; }
  });

  const loadChildren = useCallback(async () => {
    try {
      const kids = await parentApi.children();
      setChildren(kids);
      setChildrenError("");
      setChildId((prev) => (kids.some((k) => k.id === prev) ? prev : kids[0]?.id || ""));
    } catch (e) {
      // Lỗi API (403 quyền/phiên…) KHÔNG được nuốt thành "chưa liên kết con":
      // phụ huynh đã liên kết mà mọi mục đều báo chưa liên kết là sai lệch
      // khó truy. Giữ lỗi thật để hiện kèm nút Thử lại.
      setChildren([]);
      setChildrenError(e.message || "Không tải được danh sách con.");
    } finally {
      setChildrenLoading(false);
    }
  }, []);

  useEffect(() => { loadChildren(); }, [loadChildren]);
  // Banner thông báo trên cùng khung phụ huynh (như home học sinh):
  // phụ huynh vào home bị chuyển #/parent nên banner phải hiện tại đây.
  useEffect(() => {
    let alive = true;
    notificationService.listBanner()
      .then((items) => { if (alive) setBannerNotifs(Array.isArray(items) ? items : []); })
      .catch(() => {});
    return () => { alive = false; };
  }, []);
  function openBannerNotif(n) {
    const dest = normalizeNotifDest(n?.data?.link || n?.link);
    if (!dest) return;
    if (/^https?:\/\//.test(dest)) window.open(dest, "_blank", "noopener");
    else navigate(dest);
  }
  // Vào mục Quản lí con rồi quay lại: danh sách con có thể đã đổi (liên kết
  // thêm/gỡ) nên tải lại khi rời mục đó.
  useEffect(() => { if (active !== "children") loadChildren(); }, [active, loadChildren]);

  const child = children.find((k) => k.id === childId) || children[0] || null;
  const activeMeta = SECTIONS.find((s) => s.id === active);

  function pickChild(id) {
    setChildId(id);
    try { localStorage.setItem("edu_parent_child", id); } catch { /* bỏ qua */ }
  }

  const noChildYet = (
    <EmptyState
      icon={<Users className="w-10 h-10 text-[#8B5CF6]" />}
      title="Chưa liên kết với con nào"
      subtitle="Liên kết với con bằng mã 6 số ở mục Quản lí con để xem dữ liệu học tập của con tại đây."
    />
  );

  return (
    <div className="edu-admin edu-parent-shell flex flex-col">
      <HomeNotificationStrip notifications={bannerNotifs} onOpen={openBannerNotif} onMarkAll={async () => { try { await notificationService.markAllBannerRead(); setBannerNotifs((prev) => prev.map((x) => ({ ...x, read: true }))); } catch { /* giữ nguyên */ } }} />
      <header className="edu-admin-bar">
        <div className="flex items-center gap-2 min-w-0">
          <span className="font-semibold whitespace-nowrap">EduPlay</span>
          <span className="hidden sm:inline text-[#a7aaad] text-xs">Phụ huynh</span>
        </div>
        <div className="ml-auto flex items-center gap-0.5 sm:gap-1 min-w-0">
          <span className="hidden lg:inline text-[#a7aaad] px-1">|</span>
          <span className="hidden lg:inline edu-bar-user">
            Xin chào, <b>{user?.name || "bạn"}</b>
          </span>
          <ThemeToggle className="edu-bar-btn" />
          <button onClick={onLogout} title="Đăng xuất" className="edu-bar-btn">
            <LogOut />
            <span className="hidden md:inline">Đăng xuất</span>
          </button>
        </div>
      </header>

      <div className="edu-admin-body">
        <aside className="edu-admin-sidebar">
          <nav className="edu-menu" aria-label="Menu phụ huynh">
            <div className="edu-menu-section">
              {SECTIONS.map((s) => (
                <button
                  key={s.id}
                  onClick={() => go(s.id)}
                  className={`edu-menu-item ${active === s.id ? "is-active" : ""}`}
                  aria-current={active === s.id ? "page" : undefined}
                >
                  <s.icon />
                  <span>{s.label}</span>
                  {s.id === "notifications" && unreadCount > 0 && (
                    <span className="ml-auto px-2 py-0.5 rounded-full bg-red-500 text-white text-[10px] font-bold">{unreadCount > 99 ? "99+" : unreadCount}</span>
                  )}
                </button>
              ))}
            </div>
          </nav>
          <div className="edu-side-user">
            <span className="edu-side-avatar">{(user?.name || "?").charAt(0).toUpperCase()}</span>
            <span className="min-w-0">
              <span className="edu-side-name block truncate">{user?.name || "Phụ huynh"}</span>
              <span className="edu-side-role block truncate">@{user?.username || ""} · Phụ huynh</span>
            </span>
          </div>
        </aside>

        <main className="edu-admin-content">

          {activeMeta?.childScoped && child && children.length === 1 && childClassLabel(child) && (
            <p className="mb-4 inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-white border border-slate-200 text-sm font-semibold text-[#1E293B]">
              {child.name} · {childClassLabel(child)}
            </p>
          )}
          {activeMeta?.childScoped && children.length > 1 && (
            <div className="flex items-center gap-2.5 mb-4">
              <label htmlFor="parent-child-picker" className="text-sm font-semibold text-[#1E293B] shrink-0">
                Đang xem con:
              </label>
              <select
                id="parent-child-picker"
                value={child?.id || ""}
                onChange={(e) => pickChild(e.target.value)}
                className="px-3.5 py-2 rounded-full border border-slate-200 bg-white text-sm font-semibold text-[#1E293B] outline-none focus:border-[#3B82F6]"
              >
                {children.map((k) => (
                  <option key={k.id} value={k.id}>
                    {k.name}{childClassLabel(k) ? ` · ${childClassLabel(k)}` : ""}
                  </option>
                ))}
              </select>
            </div>
          )}

          {active === "children" && (
            <ParentHome user={user} showToast={showToast} onLogout={onLogout} embedded />
          )}
          {active === "images" && (
            <Suspense fallback={<div className="flex justify-center py-10"><Loader label="Đang tải thư viện ảnh..." /></div>}>
              <ImageLibrary user={user} showToast={showToast} />
            </Suspense>
          )}
          {active === "notifications" && <NotificationsSection showToast={showToast} />}
          {active === "play" && <PlayTogetherSection user={user} showToast={showToast} />}
          {active === "settings" && <SettingsSection user={user} showToast={showToast} />}

          {activeMeta?.childScoped && (
            childrenLoading ? (
              <div className="flex justify-center py-10"><Loader label="Đang tải danh sách con..." /></div>
            ) : childrenError ? (
              <ErrorState title="Không tải được danh sách con" subtitle={childrenError} onRetry={loadChildren} />
            ) : !child ? (
              <div className="space-y-3">
                {noChildYet}
                <div className="flex justify-center">
                  <button onClick={() => go("children")} className={btnPrimary}>Tới mục Quản lí con</button>
                </div>
              </div>
            ) : (
              <>
                {active === "overview" && <OverviewSection child={child} showToast={showToast} go={go} />}
                {active === "weekly-report" && <WeeklyReportSection child={child} />}
                {active === "controls" && <ControlsSection child={child} showToast={showToast} />}
                {active === "heatmap" && <HeatmapSection child={child} />}
                {active === "schedule" && <ScheduleSection child={child} />}
                {active === "assignments" && <AssignmentsSection child={child} />}
                {active === "daily-tasks" && <DailyTasksSection child={child} />}
                {active === "attendance" && <AttendanceSection child={child} />}
                {active === "leave" && <LeaveSection child={child} showToast={showToast} />}
                {active === "comments" && <CommentsSection child={child} />}
                {active === "messages" && <MessagesSection child={child} showToast={showToast} />}
                {active === "goals" && <GoalsSection child={child} showToast={showToast} />}
                {active === "login-history" && <LoginHistorySection child={child} showToast={showToast} />}
              </>
            )
          )}
        </main>
      </div>
      {/* Bottom nav mobile như dashboard admin: mục chính + nút "+"
          mở panel toàn màn hình chứa đủ mọi mục phụ huynh. */}
      <nav className="sm:hidden edu-mobile-nav" aria-label="Điều hướng phụ huynh">
        <div className="flex items-center justify-around h-16 px-2">
          {SECTIONS.slice(0, 2).map((s) => (
            <button key={s.id} onClick={() => go(s.id)} aria-current={active === s.id ? "page" : undefined}
              className={`edu-mobile-nav-btn ${active === s.id ? "is-active" : ""}`}>
              <s.icon /><span className="leading-tight">{s.label}</span>
            </button>
          ))}
          <div className="relative flex items-center justify-center">
            <button onClick={() => setMoreOpen((v) => !v)} aria-label="Mở bảng quản lí phụ huynh"
              className={`edu-mobile-plus ${moreOpen ? "is-open" : ""}`}><Plus /></button>
          </div>
          {SECTIONS.slice(2, 4).map((s) => (
            <button key={s.id} onClick={() => go(s.id)} aria-current={active === s.id ? "page" : undefined}
              className={`edu-mobile-nav-btn ${active === s.id ? "is-active" : ""}`}>
              <s.icon /><span className="leading-tight">{s.label}</span>
            </button>
          ))}
        </div>
      </nav>
      {moreOpen && (
        <div className="sm:hidden fixed inset-0 z-[60] edu-more-panel flex flex-col anim-pop"
          style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}>
          <header className="shrink-0 flex items-center gap-3 px-3 h-12 edu-more-head">
            <button onClick={() => setMoreOpen(false)} aria-label="Đóng" className="w-8 h-8 rounded grid place-items-center bg-white/10 hover:bg-white/20 transition"><X className="w-4 h-4" /></button>
            <div className="flex-1 min-w-0">
              <p className="edu-more-title">Quản lí phụ huynh</p>
              <p className="edu-more-sub">{SECTIONS.length} mục</p>
            </div>
          </header>
          <div className="flex-1 overflow-y-auto overscroll-contain p-3">
            <div className="grid grid-cols-3 gap-2">
              {SECTIONS.map((s) => (
                <button key={s.id} onClick={() => { go(s.id); setMoreOpen(false); }}
                  className={`edu-more-tile ${active === s.id ? "is-active" : ""}`}>
                  <s.icon /><span className="leading-tight line-clamp-2">{s.label}</span>
                </button>
              ))}
              <button onClick={() => { setMoreOpen(false); onLogout?.(); }} className="edu-more-tile" style={{ color: "#d63638" }}>
                <LogOut /><span className="leading-tight">Đăng xuất</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
