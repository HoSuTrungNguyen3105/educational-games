import { useState } from "react";
import { parentApi } from "../../../services/parentApi.js";
import { EmptyState } from "../../../components/ui";
import { cardCls } from "./parentStyles.js";
import SectionState from "./SectionState.jsx";
import { useChildData } from "./useChildData.js";

// ── Sổ liên lạc điện tử (Nguyên giao 2026-12-20) ─────────────────────────
const ATT_META = {
  present: { label: "Có mặt", cls: "edu-bg-emerald-100 edu-text-emerald-700" },
  absent: { label: "Vắng", cls: "edu-bg-red-100 edu-text-red-700" },
  late: { label: "Đi muộn", cls: "edu-bg-amber-100 edu-text-amber-700" },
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
    <div className="edu-space-y-4 edu-max-w-3xl">
      <div className="edu-flex edu-flex-wrap edu-items-center edu-gap-3">
        <h1 className="edu-text-xl edu-font-bold edu-text-1e293b">Điểm danh của con</h1>
        <input type="month" value={month} onChange={(e) => setMonth(e.target.value)}
          className="edu-ml-auto edu-px-3-5 edu-py-2 edu-rounded-full edu-border edu-border-slate-200 edu-bg-white edu-text-sm edu-font-semibold edu-outline-none edu-focus-border-3b82f6" />
      </div>
      <div className="edu-grid edu-grid-cols-3 edu-gap-3">
        {Object.entries(ATT_META).map(([key, meta]) => (
          <div key={key} className={`${cardCls} edu-p-4 edu-text-center`}>
            <p className="edu-text-2xl edu-font-bold edu-text-1e293b">{stats[key] || 0}</p>
            <span className={`edu-inline-block edu-mt-1-cc2c9a edu-px-2-5 edu-py-0-5 edu-rounded-full edu-text-xs edu-font-bold ${meta.cls}`}>{meta.label}</span>
          </div>
        ))}
      </div>
      <SectionState loading={loading} error={error} onRetry={reload}>
        <div className={`${cardCls} edu-p-5`}>
          {records.length === 0 ? (
            <EmptyState title="Chưa có điểm danh tháng này" subtitle="Khi giáo viên điểm danh lớp, kết quả của con sẽ hiện ở đây." />
          ) : (
            <div className="edu-divide-y edu-divide-slate-100">
              {records.map((r) => (
                <div key={r.id} className="edu-py-2-5 edu-flex edu-items-center edu-gap-3">
                  <span className="edu-font-semibold edu-text-sm edu-text-1e293b">
                    {new Date(`${r.date}T00:00:00`).toLocaleDateString("vi-VN", { weekday: "short", day: "2-digit", month: "2-digit", year: "numeric" })}
                  </span>
                  <span className={`edu-px-2-5 edu-py-0-5 edu-rounded-full edu-text-xs edu-font-bold ${ATT_META[r.status]?.cls || "edu-bg-slate-100 edu-text-slate-600"}`}>
                    {ATT_META[r.status]?.label || r.status}
                  </span>
                  {r.notes && <span className="edu-text-sm edu-text-slate-500 edu-truncate">{typeof r.notes === "string" ? r.notes : ""}</span>}
                </div>
              ))}
            </div>
          )}
        </div>
      </SectionState>
    </div>
  );
}
