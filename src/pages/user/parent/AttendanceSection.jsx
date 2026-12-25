import { useState } from "react";
import { parentApi } from "../../../services/parentApi.js";
import { EmptyState } from "../../../components/ui";
import { cardCls } from "./parentStyles.js";
import SectionState from "./SectionState.jsx";
import { useChildData } from "./useChildData.js";

// ── Sổ liên lạc điện tử (Nguyên giao 2026-12-20) ─────────────────────────
const ATT_META = {
  present: { label: "Có mặt", cls: "bg-emerald-100 text-emerald-700" },
  absent: { label: "Vắng", cls: "bg-red-100 text-red-700" },
  late: { label: "Đi muộn", cls: "bg-amber-100 text-amber-700" },
};

export default function AttendanceSection({ child }) {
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
