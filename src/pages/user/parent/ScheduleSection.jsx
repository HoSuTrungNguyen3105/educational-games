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
