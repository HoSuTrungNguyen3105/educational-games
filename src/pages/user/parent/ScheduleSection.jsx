import { CalendarDays, Clock } from "lucide-react";
import { parentApi } from "../../../services/parentApi.js";
import { EmptyState } from "../../../components/ui";
import { gradeForAgeCode } from "../../../lib/ageCodes.js";
import { cardCls } from "./parentStyles.js";
import SectionState from "./SectionState.jsx";
import { useChildData } from "./useChildData.js";
import RemindChildButton from "./RemindChildButton.jsx";

// ── Lịch học tuần của lớp con (chỉ đọc) ───────────────────────────────────
const WEEKDAYS = ["Thứ 2", "Thứ 3", "Thứ 4", "Thứ 5", "Thứ 6", "Thứ 7", "Chủ nhật"];

export default function ScheduleSection({ child, showToast }) {
  const { data, loading, error, reload } = useChildData(child.id, parentApi.childSchedule);
  const todayWeekday = ((new Date().getDay() + 6) % 7) + 1; // 1=Thứ 2 … 7=Chủ nhật
  return (
    <SectionState loading={loading} error={error} onRetry={reload}>
      {data && (
        <div className="schedule-section__block">
          <div>
            <h1 className="schedule-section__title">Lịch học tuần{data.class?.name ? ` · Lớp ${data.class.name}` : ""}</h1>
            <p className="schedule-section__text">Thời khóa biểu giáo viên đặt cho lớp của {child.name} (chỉ xem).</p>
          </div>
          {!data.class && (
            <EmptyState
              icon={<CalendarDays className="schedule-section__empty-state" />}
              title={gradeForAgeCode(child.ageCode) ? `Con đang học Lớp ${gradeForAgeCode(child.ageCode)}, chưa xếp lớp học cụ thể` : "Con chưa vào lớp nào"}
              subtitle="Lịch học tuần theo lớp học cụ thể — khi con được xếp lớp, lịch sẽ hiện tại đây."
            />
          )}
          {data.class && data.entries.length === 0 && (
            <EmptyState
              icon={<CalendarDays className="schedule-section__empty-state" />}
              title="Lớp chưa có lịch học tuần"
              subtitle="Giáo viên chưa đặt buổi học nào cho lớp này."
            />
          )}
          {data.entries.length > 0 && (
            <div className="schedule-section__grid">
              {WEEKDAYS.map((label, i) => {
                const weekday = i + 1;
                const dayEntries = data.entries.filter((e) => e.weekday === weekday);
                const isToday = weekday === todayWeekday;
                return (
                  <div
                    key={weekday}
                    className={`${cardCls} schedule-section__block--2 ${isToday ? "schedule-section__block--3" : ""}`}
                  >
                    <p className={`schedule-section__text--2 ${isToday ? "schedule-section__text--3" : "schedule-section__text--4"}`}>
                      {label}{isToday ? " · Hôm nay" : ""}
                    </p>
                    {dayEntries.length === 0 && <p className="schedule-section__text--5">Không có buổi học</p>}
                    <div className="schedule-section__block--4">
                      {dayEntries.map((e) => (
                        <div key={e.id} className="schedule-section__panel admin-bg-surface">
                          <p className="schedule-section__text--6">{e.title}</p>
                          {e.subject && <p className="schedule-section__text--7">{e.subject}</p>}
                          <p className="schedule-section__text--8 admin-flex-row">
                            <Clock className="schedule-section__clock" /> {e.startTime}–{e.endTime}
                          </p>
                          {e.note && <p className="schedule-section__text--9">{e.note}</p>}
                          {weekday >= todayWeekday && (
                            <RemindChildButton childId={child.id} kind="schedule" refId={e.id} reminder={e.reminder} showToast={showToast} label="Nhắc con học" />
                          )}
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
