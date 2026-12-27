/* eslint-disable react-hooks/set-state-in-effect */
import { useState, useEffect, useCallback, useMemo } from "react";
import { TriangleAlert, MoonStar, ClipboardX, TrendingDown, RefreshCw, PartyPopper } from "lucide-react";
import { adminNotifyApi } from "../../services/adminNotifyApi.js";
import { navigate } from "../../lib/router.js";
import { Loader, ErrorState, Button } from "../../components/ui";

// Cảnh báo học sinh cần chú ý (Nguyên giao 2026-12-11): tự gom học sinh
// không hoạt động ≥7 ngày, ≥2 bài quá hạn chưa nộp, độ chính xác tụt mạnh.
// Admin thấy mọi lớp, giáo viên chỉ lớp mình phụ trách (backend chặn).

const REASON_ICON = {
  inactive: MoonStar,
  overdue: ClipboardX,
  "accuracy-drop": TrendingDown,
};
const REASON_CLS = {
  inactive: "student-alerts__inactive admin-bg-surface",
  overdue: "student-alerts__overdue admin-bg-surface admin-accent-surface",
  "accuracy-drop": "student-alerts__reason-cls admin-bg-surface admin-accent-surface",
};

export default function StudentAlertsPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("all");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setData(await adminNotifyApi.studentAlerts());
    } catch (e) {
      setError(e.message || "Không tải được cảnh báo học sinh.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const alerts = useMemo(() => {
    const all = data?.alerts || [];
    if (filter === "all") return all;
    return all.filter((a) => a.reasons.some((r) => r.type === filter));
  }, [data, filter]);

  if (loading) return <div className="student-alerts__layout admin-flex-row"><Loader label="Đang rà soát học sinh cần chú ý..." /></div>;
  if (error) return <ErrorState subtitle={error} onRetry={load} />;

  const total = data?.alerts?.length || 0;
  const counts = {
    inactive: (data?.alerts || []).filter((a) => a.reasons.some((r) => r.type === "inactive")).length,
    overdue: (data?.alerts || []).filter((a) => a.reasons.some((r) => r.type === "overdue")).length,
    "accuracy-drop": (data?.alerts || []).filter((a) => a.reasons.some((r) => r.type === "accuracy-drop")).length,
  };

  return (
    <div className="student-alerts__block">
      <div className="student-alerts__layout--2 admin-flex-row">
        <div className="student-alerts__block--2 admin-flex-grow">
          <h1 className="student-alerts__title admin-flex-row">
            <TriangleAlert className="student-alerts__triangle-alert" /> Học sinh cần chú ý
          </h1>
          <p className="student-alerts__text">
            {data?.scope === "own-classes"
              ? `Phạm vi: ${data.classCount} lớp bạn phụ trách.`
              : "Phạm vi: tất cả các lớp."}{" "}
            Tiêu chí: không hoạt động từ 7 ngày, từ 2 bài quá hạn chưa nộp, độ chính xác tụt từ 20 điểm % so với tuần trước.
          </p>
        </div>
        <Button
          onClick={load}
          className="student-alerts__button admin-bg-surface admin-pill"
        >
          <RefreshCw className="student-alerts__refresh-cw" /> Rà soát lại
        </Button>
      </div>

      <div className="student-alerts__layout--3 admin-flex-row">
        {[
          { id: "all", label: `Tất cả (${total})` },
          { id: "inactive", label: `Không hoạt động (${counts.inactive})` },
          { id: "overdue", label: `Bài quá hạn (${counts.overdue})` },
          { id: "accuracy-drop", label: `Độ chính xác tụt (${counts["accuracy-drop"]})` },
        ].map((f) => (
          <Button
            key={f.id}
            onClick={() => setFilter(f.id)}
            className={`student-alerts__button--2 admin-pill ${
              filter === f.id
                ? "student-alerts__button--3 admin-white-text admin-bg-surface"
                : "student-alerts__button--4 admin-bg-surface"
            }`}
          >
            {f.label}
          </Button>
        ))}
      </div>

      {data?.scope === "own-classes" && data?.classCount === 0 && (
        <div className="student-alerts__panel admin-bg-surface admin-accent-surface">
          Bạn chưa được phân công phụ trách lớp nào nên chưa có học sinh để rà soát.
          Quản trị viên phân công lớp trong trang Lớp học, hoặc đăng nhập bằng tài khoản quản trị để xem tất cả.
        </div>
      )}

      {alerts.length === 0 && !(data?.scope === "own-classes" && data?.classCount === 0) && (
        <div className="student-alerts__panel--2 admin-flat-shadow admin-bg-surface">
          <PartyPopper className="student-alerts__party-popper" />
          <p className="student-alerts__text--2">Không có học sinh nào cần chú ý</p>
          <p className="student-alerts__text--3">Tất cả học sinh đều đang hoạt động tốt theo các tiêu chí trên.</p>
        </div>
      )}

      <div className="student-alerts__grid">
        {alerts.map((a) => (
          <div
            key={a.studentId}
            className={`student-alerts__panel--3 admin-flat-shadow admin-bg-surface ${
              a.severity === "high" ? "student-alerts__panel--4 admin-border-danger" : "student-alerts__panel--5"
            }`}
          >
            <div className="student-alerts__layout--4 admin-flex-row">
              <div className={`student-alerts__layout--5 admin-flex-row admin-pill ${
                a.severity === "high" ? "student-alerts__panel--6 admin-bg-surface admin-accent-surface" : "student-alerts__panel--7 admin-bg-surface admin-accent-surface"
              }`}>
                {(a.name || "?").trim().charAt(0).toUpperCase()}
              </div>
              <div className="student-alerts__block--3 admin-flex-grow admin-min-width-zero">
                <p className="student-alerts__text--4">{a.name}</p>
                <p className="student-alerts__text--5">
                  @{a.username}{a.className ? ` · Lớp ${a.className}` : " · Chưa vào lớp"}
                </p>
              </div>
              {a.severity === "high" && (
                <span className="student-alerts__badge admin-white-text admin-bg-surface admin-accent-surface admin-pill">Ưu tiên</span>
              )}
            </div>
            <div className="student-alerts__block--4">
              {a.reasons.map((r) => {
                const Icon = REASON_ICON[r.type] || TriangleAlert;
                return (
                  <div key={r.type} className={`student-alerts__panel--8 ${REASON_CLS[r.type] || "student-alerts__panel--9 admin-bg-surface"}`}>
                    <p className="student-alerts__text--6 admin-flex-row">
                      <Icon className="student-alerts__icon" /> {r.label}
                    </p>
                    {r.detail && <p className="student-alerts__text--7" title={r.detail}>{r.detail}</p>}
                  </div>
                );
              })}
            </div>
            <div className="student-alerts__layout--6 admin-flex-row">
              <Button
                onClick={() => navigate("/dashboard/heatmap")}
                className="student-alerts__button--5"
              >
                Xem bản đồ nhiệt
              </Button>
              <span className="student-alerts__text--8">|</span>
              <Button
                onClick={() => navigate("/dashboard/communication?tab=broadcast")}
                className="student-alerts__button--5"
              >
                Gửi thông báo cho lớp
              </Button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
