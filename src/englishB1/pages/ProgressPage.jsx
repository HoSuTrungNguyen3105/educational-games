// ProgressPage.jsx — báo cáo tiến độ English B1 (spec §12): tổng quan học
// tập, biểu đồ hoạt động/điểm, phân tích kỹ năng mạnh–yếu, đề xuất bài tiếp
// theo. Mọi số liệu lấy từ englishB1Service.getProgressReport() — không tự
// tính lại ở trang.
import { useState } from "react";
import {
  AlertTriangle, ArrowRight, BarChart3, BookOpen, CheckCircle2, Clock, Cloud,
  CloudOff, Eraser, Flame, LineChart, RefreshCw, Sparkles, Target,
  TrendingDown, TrendingUp, Trophy,
} from "lucide-react";
import { EnglishB1Shell, ProgressChart } from "../components/index.js";
import { GhostButton, ConfirmModal } from "../../components/ui";
import { navigate } from "../../lib/router.js";
import { useEnglishB1Progress } from "../services/progressService.js";
import {
  resetEnglishB1Progress, syncEnglishB1Progress, useEnglishB1SyncState,
} from "../services/cloudSyncService.js";
import { getProgressReport, hrefFor } from "../services/englishB1Service.js";
import { formatDuration } from "../utils/examTimerUtils.js";

function StatCard({ icon: Icon, label, value, hint }) {
  return (
    <div className="rounded-2xl border border-ink/10 bg-paper2 p-4">
      <div className="flex items-center gap-2 text-[#8A7C63]">
        <Icon className="w-4 h-4 text-teal" />
        <span className="font-mono text-[11px] uppercase">{label}</span>
      </div>
      <p className="mt-1.5 font-display text-2xl font-bold text-ink">{value}</p>
      {hint && <p className="text-xs font-body text-[#8A7C63]">{hint}</p>}
    </div>
  );
}

export default function ProgressPage({ userAuth, showToast }) {
  const progress = useEnglishB1Progress(); // re-render khi progress đổi / sau reset
  const sync = useEnglishB1SyncState();
  const [confirmReset, setConfirmReset] = useState(false);
  const report = getProgressReport(progress);
  const streak = report.streakDays;
  const userId = userAuth?.user?.id || userAuth?.user?._id || null;

  const activeDays = report.history.filter((d) => d.count > 0);
  const activityPoints = activeDays.map((d) => ({
    label: d.label,
    value: d.count,
  }));
  const scorePoints = activeDays
    .filter((d) => d.score > 0)
    .map((d) => ({ label: d.label, value: d.score }));

  const syncIcon = sync.status === "synced"
    ? <CheckCircle2 className="w-4 h-4 text-teal" />
    : sync.status === "offline"
      ? <CloudOff className="w-4 h-4 text-[#8A7C63]" />
      : (sync.status === "error" || sync.status === "mismatch")
        ? <AlertTriangle className="w-4 h-4 text-ticket" />
        : <Cloud className="w-4 h-4 text-teal" />;
  const syncLabel = sync.status === "syncing"
    ? "Đang đồng bộ…"
    : sync.status === "synced"
      ? `Đã đồng bộ${sync.lastSyncedAt ? ` lúc ${new Date(sync.lastSyncedAt).toLocaleString("vi-VN")}` : ""}`
      : sync.status === "offline"
        ? "Ngoại tuyến — tiến độ vẫn lưu trên máy"
        : (sync.status === "error" || sync.status === "mismatch")
          ? (sync.error || "Chưa đồng bộ được")
          : "Chưa đồng bộ";

  const handleSyncNow = async () => {
    if (!userId) return;
    const result = await syncEnglishB1Progress(userId);
    if (result.status === "synced") {
      showToast("Đã đồng bộ tiến độ English B1 lên tài khoản.", "success");
    } else if (result.status === "offline") {
      showToast("Không có mạng — tiến độ vẫn được lưu trên máy và sẽ tự đồng bộ khi có mạng.", "info");
    } else if (result.status === "mismatch") {
      showToast("Tiến độ trên thiết bị này đang gắn với tài khoản khác, không thể đồng bộ.", "error");
    } else {
      showToast(result.error || "Chưa thể đồng bộ, vui lòng thử lại.", "error");
    }
  };

  const handleReset = async () => {
    setConfirmReset(false);
    const result = await resetEnglishB1Progress(userId);
    if (!userId) {
      showToast("Đã xóa toàn bộ tiến độ English B1 trên máy.", "success");
    } else if (result.pending) {
      showToast("Đã xóa tiến độ trên máy. Bản đồng bộ trên tài khoản sẽ được xóa khi có mạng trở lại.", "info");
    } else if (result.status === "synced") {
      showToast("Đã xóa toàn bộ tiến độ English B1 trên máy và tài khoản.", "success");
    } else {
      showToast("Đã xóa tiến độ trên máy; chưa xóa được bản đồng bộ, hệ thống sẽ thử lại sau.", "info");
    }
  };

  return (
    <EnglishB1Shell
      active="progress"
      title="Tiến độ học tập"
      subtitle="Tổng hợp toàn bộ quá trình học English B1 trên thiết bị này"
      userAuth={userAuth}
      streak={streak}
    >
      <div className="space-y-5">
        {/* Đồng bộ tài khoản + phụ huynh */}
        <div className="rounded-2xl border border-ink/10 bg-paper2 p-4 flex flex-wrap items-start gap-3">
          <div className="flex items-start gap-2.5 min-w-0 flex-1">
            <Cloud className="w-5 h-5 text-teal shrink-0 mt-0.5" />
            <div className="min-w-0">
              <p className="font-display font-semibold text-ink">Đồng bộ tài khoản &amp; phụ huynh</p>
              {userId ? (
                <>
                  <p className="text-xs font-body text-[#8A7C63] mt-0.5">
                    Tiến độ vẫn lưu trên máy để học offline; khi đăng nhập, dữ liệu tự đồng bộ lên tài khoản để phụ huynh đã liên kết xem được.
                  </p>
                  <p className="text-[11px] font-body text-[#8A7C63] mt-1 inline-flex items-center gap-1.5">
                    {syncIcon} {syncLabel}
                  </p>
                  <p className="text-[11px] font-body text-[#8A7C63] mt-0.5">
                    Không gồm bản ghi âm Speaking (chỉ lưu trên thiết bị này). Phụ huynh xem tại mục “English B1 của con”.
                  </p>
                </>
              ) : (
                <p className="text-xs font-body text-[#8A7C63] mt-0.5">
                  Đăng nhập để đồng bộ tiến độ lên tài khoản và cho phụ huynh đã liên kết xem. Khi chưa đăng nhập, tiến độ vẫn được lưu trên máy.
                </p>
              )}
            </div>
          </div>
          {userId && (
            <GhostButton
              className="ml-auto shrink-0"
              onClick={handleSyncNow}
              disabled={sync.status === "syncing"}
            >
              <span className="inline-flex items-center gap-1">
                <RefreshCw className={`w-4 h-4 ${sync.status === "syncing" ? "animate-spin" : ""}`} />
                Đồng bộ ngay
              </span>
            </GhostButton>
          )}
        </div>

        {/* Thống kê tổng */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <StatCard icon={Clock} label="Thời gian học" value={formatDuration(report.studyMinutes * 60)} hint="Tổng từ khi bắt đầu" />
          <StatCard icon={BookOpen} label="Bài đã hoàn thành" value={report.lessonsDone} hint="Ngữ pháp · Nghe · Đọc · Viết · Nói" />
          <StatCard icon={Trophy} label="Đề thi" value={`${report.examsDone} đề`} hint={`${report.examAttempts} lượt làm · cao nhất ${report.examBest}%`} />
          <StatCard icon={Target} label="Độ chính xác" value={`${report.accuracyPercent}%`} hint={`${report.questionsTotal} câu đã làm`} />
          <StatCard icon={BarChart3} label="Điểm TB bài tập" value={`${report.avgScore}%`} hint="Trên các bài đã nộp" />
          <StatCard icon={Flame} label="Chuỗi ngày học" value={`${streak} ngày`} hint={streak > 0 ? "Giữ nhịp học đều nhé!" : "Học hôm nay để bắt đầu chuỗi"} />
          <StatCard icon={TrendingUp} label="Tiến độ khóa học" value={`${report.coursePercent}%`} hint="Theo toàn bộ nội dung B1" />
          <StatCard icon={BookOpen} label="Mục tiêu hôm nay" value={`${report.dailyGoal.done}/${report.dailyGoal.target}`} hint={`${report.dailyGoal.correct} câu đúng · ${report.dailyGoal.minutes} phút`} />
        </div>

        {/* Biểu đồ */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="rounded-2xl border border-ink/10 bg-paper2 p-4">
            <p className="inline-flex items-center gap-2 font-display font-semibold text-ink mb-3">
              <BarChart3 className="w-4 h-4 text-teal" /> Số hoạt động theo ngày (30 ngày gần đây)
            </p>
            <ProgressChart
              points={activityPoints}
              type="bar"
              height={180}
              ariaLabel="Biểu đồ số hoạt động học theo ngày"
              emptyLabel="Chưa có dữ liệu — hãy học một bài để bắt đầu."
            />
          </div>
          <div className="rounded-2xl border border-ink/10 bg-paper2 p-4">
            <p className="inline-flex items-center gap-2 font-display font-semibold text-ink mb-3">
              <LineChart className="w-4 h-4 text-teal" /> Điểm trung bình theo ngày (%)
            </p>
            <ProgressChart
              points={scorePoints}
              type="line"
              height={180}
              ariaLabel="Biểu đồ điểm trung bình theo ngày"
              emptyLabel="Chưa có ngày nào có bài được chấm điểm."
            />
          </div>
        </div>

        {/* Tiến độ theo nội dung */}
        <div className="rounded-2xl border border-ink/10 bg-paper2 p-4">
          <p className="font-display font-semibold text-ink mb-3">Tiến độ theo nội dung</p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-3">
            {report.progressBars.map((bar) => (
              <div key={bar.key}>
                <div className="flex items-center justify-between gap-2 text-sm font-body">
                  <span className="text-ink">{bar.label}</span>
                  <span className="font-mono text-xs text-[#8A7C63]">{bar.done}/{bar.total} · {bar.percent}%</span>
                </div>
                <div className="mt-1 h-2 rounded-full bg-ink/10 overflow-hidden" aria-hidden="true">
                  <div className="h-full bg-teal transition-all" style={{ width: `${bar.percent}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Phân tích kỹ năng */}
        <div className="rounded-2xl border border-ink/10 bg-paper2 p-4 space-y-3">
          <p className="font-display font-semibold text-ink">Phân tích kỹ năng</p>
          {(report.strongest || report.weakest) && (
            <div className="flex flex-wrap gap-2 text-sm font-body">
              {report.strongest && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-teal/10 border border-teal/30 text-teal">
                  <TrendingUp className="w-4 h-4" /> Mạnh nhất: {report.strongest.label} ({report.strongest.percent}%)
                </span>
              )}
              {report.weakest && report.weakest.key !== report.strongest?.key && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-ticket/10 border border-ticket/30 text-ticket">
                  <TrendingDown className="w-4 h-4" /> Cần luyện thêm: {report.weakest.label} ({report.weakest.percent}%)
                </span>
              )}
            </div>
          )}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-3">
            {report.skills.map((s) => (
              <div key={s.key}>
                <div className="flex items-center justify-between gap-2 text-sm font-body">
                  <span className="text-ink">{s.label}</span>
                  <span className="font-mono text-xs text-[#8A7C63]">
                    {s.scored ? `${s.percent}%` : "Chưa có điểm"}
                  </span>
                </div>
                {s.scored ? (
                  <div className="mt-1 h-2 rounded-full bg-ink/10 overflow-hidden" aria-hidden="true">
                    <div className="h-full bg-teal transition-all" style={{ width: `${s.percent}%` }} />
                  </div>
                ) : (
                  <p className="mt-0.5 text-xs font-body text-[#8A7C63]">{s.detailVi} {s.hintVi}</p>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Đề xuất */}
        {report.suggestions.length > 0 && (
          <div className="rounded-2xl border border-teal/25 bg-paper2 p-4">
            <p className="inline-flex items-center gap-2 font-display font-semibold text-ink mb-2">
              <Sparkles className="w-4 h-4 text-gold" /> Bài học đề xuất tiếp theo
            </p>
            <div className="flex flex-wrap gap-2">
              {report.suggestions.map((s) => (
                <button
                  key={`${s.kind}:${s.refId}`}
                  type="button"
                  onClick={() => navigate(hrefFor(s.kind, s.refId))}
                  title={s.reasonVi}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-ink/15 text-sm font-body text-ink transition hover:border-teal/60 hover:bg-teal/5"
                >
                  {s.title} <ArrowRight className="w-3.5 h-3.5 text-teal" />
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Vùng nguy hiểm */}
        <div className="rounded-2xl border border-dashed border-ticket/40 bg-paper2 p-4 flex flex-wrap items-center gap-3">
          <div>
            <p className="font-display font-semibold text-ink">Xóa toàn bộ tiến độ</p>
            <p className="text-xs font-body text-[#8A7C63]">
              Xóa mọi dữ liệu học English B1 đã lưu trên máy này (từ vựng, bài làm, điểm thi…)
              {userId ? " và bản đồng bộ trên tài khoản của bạn" : ""}. Không thể khôi phục.
            </p>
          </div>
          <GhostButton className="ml-auto !border-ticket/50 !text-ticket" onClick={() => setConfirmReset(true)}>
            <span className="inline-flex items-center gap-1"><Eraser className="w-4 h-4" /> Xóa tiến độ</span>
          </GhostButton>
        </div>
      </div>

      <ConfirmModal
        open={confirmReset}
        title="Xóa toàn bộ tiến độ English B1?"
        message={userId
          ? "Mọi dữ liệu học tập (từ vựng đã học, điểm bài tập, lịch sử thi, bản ghi nói, bài viết) trên máy này và bản đồng bộ trên tài khoản của bạn sẽ bị xóa vĩnh viễn."
          : "Mọi dữ liệu học tập (từ vựng đã học, điểm bài tập, lịch sử thi, bản ghi nói, bài viết) trên máy này sẽ bị xóa vĩnh viễn."}
        confirmLabel="Xóa hết"
        onConfirm={handleReset}
        onClose={() => setConfirmReset(false)}
      />
    </EnglishB1Shell>
  );
}
