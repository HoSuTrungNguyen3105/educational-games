import { CalendarDays, Clock } from "lucide-react";
import { parentApi } from "../../../services/parentApi.js";
import { EmptyState } from "../../../components/ui";
import { gradeForAgeCode } from "../../../lib/ageCodes.js";
import { cardCls } from "./parentStyles.js";
import SectionState from "./SectionState.jsx";
import { useChildData } from "./useChildData.js";

// ── Lịch học tuần của lớp con (chỉ đọc) ───────────────────────────────────
const WEEKDAYS = ["Thứ 2", "Thứ 3", "Thứ 4", "Thứ 5", "Thứ 6", "Thứ 7", "Chủ nhật"];

export default function ScheduleSection({ child }) {
  const { data, loading, error, reload } = useChildData(child.id, parentApi.childSchedule);
  const todayWeekday = ((new Date().getDay() + 6) % 7) + 1; // 1=Thứ 2 … 7=Chủ nhật
  return (
    <SectionState loading={loading} error={error} onRetry={reload}>
      {data && (
        <div className="edu-space-y-4">
          <div>
            <h1 className="edu-text-xl edu-font-bold edu-text-1e293b">Lịch học tuần{data.class?.name ? ` · Lớp ${data.class.name}` : ""}</h1>
            <p className="edu-text-sm edu-text-64748b edu-mt-0-5-f8e47d">Thời khóa biểu giáo viên đặt cho lớp của {child.name} (chỉ xem).</p>
          </div>
          {!data.class && (
            <EmptyState
              icon={<CalendarDays className="edu-w-10 edu-h-10 edu-text-3b82f6" />}
              title={gradeForAgeCode(child.ageCode) ? `Con đang học Lớp ${gradeForAgeCode(child.ageCode)}, chưa xếp lớp học cụ thể` : "Con chưa vào lớp nào"}
              subtitle="Lịch học tuần theo lớp học cụ thể — khi con được xếp lớp, lịch sẽ hiện tại đây."
            />
          )}
          {data.class && data.entries.length === 0 && (
            <EmptyState
              icon={<CalendarDays className="edu-w-10 edu-h-10 edu-text-3b82f6" />}
              title="Lớp chưa có lịch học tuần"
              subtitle="Giáo viên chưa đặt buổi học nào cho lớp này."
            />
          )}
          {data.entries.length > 0 && (
            <div className="edu-grid edu-grid-cols-2 edu-md-grid-cols-4 edu-xl-grid-cols-7 edu-gap-3">
              {WEEKDAYS.map((label, i) => {
                const weekday = i + 1;
                const dayEntries = data.entries.filter((e) => e.weekday === weekday);
                const isToday = weekday === todayWeekday;
                return (
                  <div
                    key={weekday}
                    className={`${cardCls} edu-p-3-5 ${isToday ? "edu-imp-border-3b82f6 edu-ring-2 edu-ring-dbeafe" : ""}`}
                  >
                    <p className={`edu-text-xs edu-font-bold edu-uppercase edu-tracking-wide edu-mb-2-5 ${isToday ? "edu-text-3b82f6" : "edu-text-64748b"}`}>
                      {label}{isToday ? " · Hôm nay" : ""}
                    </p>
                    {dayEntries.length === 0 && <p className="edu-text-xs edu-text-slate-400">Không có buổi học</p>}
                    <div className="edu-space-y-2">
                      {dayEntries.map((e) => (
                        <div key={e.id} className="edu-rounded-xl edu-bg-eff6ff edu-border edu-border-dbeafe edu-px-2-5 edu-py-2">
                          <p className="edu-text-13px edu-font-bold edu-text-1e293b edu-leading-snug">{e.title}</p>
                          {e.subject && <p className="edu-text-11px edu-text-64748b">{e.subject}</p>}
                          <p className="edu-text-11px edu-font-semibold edu-text-3b82f6 edu-mt-0-5-f8e47d edu-flex edu-items-center edu-gap-1">
                            <Clock className="edu-w-3 edu-h-3" /> {e.startTime}–{e.endTime}
                          </p>
                          {e.note && <p className="edu-text-11px edu-text-64748b edu-mt-0-5-f8e47d">{e.note}</p>}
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
