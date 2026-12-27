import { useState } from "react";
import { parentApi } from "../../../services/parentApi.js";
import { EmptyState, Input } from "../../../components/ui";
import { cardCls } from "./parentStyles.js";
import SectionState from "./SectionState.jsx";
import { useChildData } from "./useChildData.js";

// ── Sổ liên lạc điện tử (Nguyên giao 2026-12-20) ─────────────────────────
const ATT_META = {
  present: { label: "Có mặt", cls: "attendance-section__cls admin-bg-surface admin-accent-surface" },
  absent: { label: "Vắng", cls: "attendance-section__cls--2 admin-bg-surface admin-accent-surface" },
  late: { label: "Đi muộn", cls: "attendance-section__cls--3 admin-bg-surface admin-accent-surface" },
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
    <div className="attendance-section__block">
      <div className="attendance-section__layout admin-flex-row">
        <h1 className="attendance-section__title">Điểm danh của con</h1>
        <Input variant="plain" eventChange type="month" value={month} onChange={(e) => setMonth(e.target.value)}
          className="attendance-section__field admin-bg-surface admin-pill" />
      </div>
      <div className="attendance-section__grid">
        {Object.entries(ATT_META).map(([key, meta]) => (
          <div key={key} className={`${cardCls} attendance-section__text`}>
            <p className="attendance-section__text--2">{stats[key] || 0}</p>
            <span className={`attendance-section__text--3 admin-pill ${meta.cls}`}>{meta.label}</span>
          </div>
        ))}
      </div>
      <SectionState loading={loading} error={error} onRetry={reload}>
        <div className={`${cardCls} attendance-section__block--2`}>
          {records.length === 0 ? (
            <EmptyState title="Chưa có điểm danh tháng này" subtitle="Khi giáo viên điểm danh lớp, kết quả của con sẽ hiện ở đây." />
          ) : (
            <div className="attendance-section__block--3">
              {records.map((r) => (
                <div key={r.id} className="attendance-section__layout--2 admin-flex-row">
                  <span className="attendance-section__text--4">
                    {new Date(`${r.date}T00:00:00`).toLocaleDateString("vi-VN", { weekday: "short", day: "2-digit", month: "2-digit", year: "numeric" })}
                  </span>
                  <span className={`attendance-section__text--5 admin-pill ${ATT_META[r.status]?.cls || "attendance-section__text--6 admin-bg-surface"}`}>
                    {ATT_META[r.status]?.label || r.status}
                  </span>
                  {r.notes && <span className="attendance-section__text--7">{typeof r.notes === "string" ? r.notes : ""}</span>}
                </div>
              ))}
            </div>
          )}
        </div>
      </SectionState>
    </div>
  );
}
