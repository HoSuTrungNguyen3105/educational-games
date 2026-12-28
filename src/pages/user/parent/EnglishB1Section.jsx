import {
  BookOpen, Clock, Flame, ListChecks, Target, Trophy, BarChart3, CheckCircle2,
} from "lucide-react";
import { parentApi } from "../../../services/parentApi.js";
import { EmptyState } from "../../../components/ui";
import { formatDateTimeVN } from "../../../lib/formatVi.js";
import { getProgressReport, getRecentActivity } from "../../../englishB1/services/englishB1Service.js";
import { formatDuration } from "../../../englishB1/utils/examTimerUtils.js";
import { cardCls } from "./parentStyles.js";
import SectionState from "./SectionState.jsx";
import { useChildData } from "./useChildData.js";

function clampPercent(value) {
  return Math.max(0, Math.min(100, Number(value) || 0));
}

// Góc phụ huynh: tiến độ English B1 con đã đồng bộ lên tài khoản. Chỉ đọc,
// backend đã kiểm tra liên kết và bản cloud không chứa bản ghi âm.
export default function EnglishB1Section({ child }) {
  const { data, loading, error, reload } = useChildData(child.id, parentApi.childEnglishB1);

  return (
    <SectionState loading={loading} error={error} onRetry={reload}>
      {data && (
        <div className="english-b1-section__block">
          <div>
            <h1 className="english-b1-section__title">English B1 của {child.name}</h1>
            <p className="english-b1-section__text">
              Tiến độ học tiếng Anh B1 con đã đồng bộ từ thiết bị lên tài khoản.
              {data.hasData && data.updatedAt ? ` Cập nhật lần cuối: ${formatDateTimeVN(data.updatedAt)}.` : ""}
            </p>
            <p className="english-b1-section__note">
              Bản ghi âm Speaking chỉ lưu trên thiết bị của con, không đồng bộ và không hiển thị ở đây.
            </p>
          </div>

          {!data.hasData || !data.progress ? (
            <div className={cardCls}>
              <EmptyState
                icon={<BookOpen className="english-b1-section__empty-icon" />}
                title="Con chưa đồng bộ tiến độ English B1"
                subtitle="Khi con đăng nhập và học English B1 trên thiết bị có mạng, tiến độ sẽ tự đồng bộ lên tài khoản và hiện tại đây."
              />
            </div>
          ) : (
            <EnglishB1Report progress={data.progress} />
          )}
        </div>
      )}
    </SectionState>
  );
}

function EnglishB1Report({ progress }) {
  const report = getProgressReport(progress);
  const recent = getRecentActivity(progress, 8);
  const daily = report.dailyGoal;

  const stats = [
    {
      icon: Clock, label: "Thời gian học",
      value: formatDuration(report.studyMinutes * 60),
      hint: "Tổng thời gian học trên thiết bị",
    },
    {
      icon: Trophy, label: "Điểm trung bình",
      value: `${report.avgScore}%`,
      hint: "Trung bình các kỹ năng có điểm",
    },
    {
      icon: Target, label: "Độ chính xác",
      value: `${report.accuracyPercent}%`,
      hint: `${report.questionsTotal} câu đã luyện`,
    },
    {
      icon: Flame, label: "Chuỗi ngày học",
      value: `${report.streakDays} ngày`,
      hint: "Số ngày học liên tục",
    },
    {
      icon: BarChart3, label: "Hoàn thành khóa học",
      value: `${report.coursePercent}%`,
      hint: `${report.lessonsDone} bài đã học`,
    },
    {
      icon: ListChecks, label: "Mục tiêu hôm nay",
      value: `${daily.done}/${daily.target}`,
      hint: `${daily.correct} câu đúng · ${daily.minutes} phút`,
    },
    {
      icon: CheckCircle2, label: "Đề thi đã làm",
      value: `${report.examsDone} đề`,
      hint: `${report.examAttempts} lượt · cao nhất ${report.examBest}%`,
    },
  ];

  return (
    <>
      <div className="english-b1-section__cards">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div key={stat.label} className={`${cardCls} english-b1-section__card`}>
              <p className="english-b1-section__card-label">
                <Icon className="english-b1-section__card-icon" />
                {stat.label}
              </p>
              <p className="english-b1-section__card-value">{stat.value}</p>
              <p className="english-b1-section__card-hint">{stat.hint}</p>
            </div>
          );
        })}
      </div>

      <div className="english-b1-section__panels">
        <section className={`${cardCls} english-b1-section__panel`}>
          <h2 className="english-b1-section__section-title">Tiến độ theo phần học</h2>
          <div className="english-b1-section__bars">
            {report.progressBars.map((bar) => (
              <div key={bar.key} className="english-b1-section__bar-row">
                <div className="english-b1-section__bar-head">
                  <span className="english-b1-section__bar-label">{bar.label}</span>
                  <span className="english-b1-section__bar-count">{bar.done}/{bar.total}</span>
                </div>
                <div className="english-b1-section__bar-track" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={bar.percent} aria-label={bar.label}>
                  <div className="english-b1-section__bar-fill" style={{ width: `${clampPercent(bar.percent)}%` }} />
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className={`${cardCls} english-b1-section__panel`}>
          <h2 className="english-b1-section__section-title">Phân tích kỹ năng</h2>
          <div className="english-b1-section__bars">
            {report.skills.map((skill) => (
              <div key={skill.key} className="english-b1-section__skill">
                <div className="english-b1-section__bar-head">
                  <span className="english-b1-section__bar-label">{skill.label}</span>
                  <span className="english-b1-section__bar-count">
                    {skill.scored && skill.percent !== null ? `${skill.percent}%` : "Chưa chấm"}
                  </span>
                </div>
                {skill.scored && skill.percent !== null && (
                  <div className="english-b1-section__bar-track" aria-hidden="true">
                    <div className="english-b1-section__bar-fill" style={{ width: `${clampPercent(skill.percent)}%` }} />
                  </div>
                )}
                <p className="english-b1-section__skill-detail">{skill.detailVi} · {skill.hintVi}</p>
              </div>
            ))}
          </div>
        </section>
      </div>

      <section className={`${cardCls} english-b1-section__panel`}>
        <h2 className="english-b1-section__section-title">Hoạt động gần đây</h2>
        {recent.length === 0 ? (
          <p className="english-b1-section__text">Chưa có hoạt động nào được ghi nhận.</p>
        ) : (
          <ul className="english-b1-section__activity-list">
            {recent.map((item, index) => (
              <li key={`${item.at}-${item.type}-${item.refId}-${index}`} className="english-b1-section__activity-row">
                <span className="english-b1-section__activity-kind">{item.kindLabel}</span>
                <span className="english-b1-section__activity-label">{item.label}</span>
                <span className="english-b1-section__activity-meta">
                  {item.dateLabel}{item.score > 0 ? ` · ${item.score}%` : ""}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {report.suggestions.length > 0 && (
        <section className={`${cardCls} english-b1-section__panel`}>
          <h2 className="english-b1-section__section-title">Gợi ý bài tiếp theo cho con</h2>
          <ul className="english-b1-section__suggestion-list">
            {report.suggestions.map((item) => (
              <li key={`${item.kind}-${item.refId}`} className="english-b1-section__suggestion-row">
                <span className="english-b1-section__suggestion-title">{item.title}</span>
                <span className="english-b1-section__suggestion-reason">{item.reasonVi}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
