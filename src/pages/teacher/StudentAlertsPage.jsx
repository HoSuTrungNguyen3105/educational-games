/* eslint-disable react-hooks/set-state-in-effect */
import { useState, useEffect, useCallback, useMemo } from "react";
import { TriangleAlert, MoonStar, ClipboardX, TrendingDown, RefreshCw, PartyPopper } from "lucide-react";
import { adminNotifyApi } from "../../services/adminNotifyApi.js";
import { navigate } from "../../lib/router.js";
import { Loader, ErrorState } from "../../components/ui";

// Cảnh báo học sinh cần chú ý (Nguyên giao 2026-12-11): tự gom học sinh
// không hoạt động ≥7 ngày, ≥2 bài quá hạn chưa nộp, độ chính xác tụt mạnh.
// Admin thấy mọi lớp, giáo viên chỉ lớp mình phụ trách (backend chặn).

const REASON_ICON = {
  inactive: MoonStar,
  overdue: ClipboardX,
  "accuracy-drop": TrendingDown,
};
const REASON_CLS = {
  inactive: "edu-bg-slate-100 edu-text-slate-700",
  overdue: "edu-bg-red-50 edu-text-red-600",
  "accuracy-drop": "edu-bg-amber-50 edu-text-amber-700",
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

  if (loading) return <div className="edu-py-16 edu-flex edu-justify-center"><Loader label="Đang rà soát học sinh cần chú ý..." /></div>;
  if (error) return <ErrorState subtitle={error} onRetry={load} />;

  const total = data?.alerts?.length || 0;
  const counts = {
    inactive: (data?.alerts || []).filter((a) => a.reasons.some((r) => r.type === "inactive")).length,
    overdue: (data?.alerts || []).filter((a) => a.reasons.some((r) => r.type === "overdue")).length,
    "accuracy-drop": (data?.alerts || []).filter((a) => a.reasons.some((r) => r.type === "accuracy-drop")).length,
  };

  return (
    <div className="edu-space-y-4">
      <div className="edu-flex edu-flex-wrap edu-items-start edu-gap-3">
        <div className="edu-flex-1 edu-min-w-240px">
          <h1 className="edu-text-xl edu-font-bold edu-text-1e293b edu-flex edu-items-center edu-gap-2">
            <TriangleAlert className="edu-w-5 edu-h-5 edu-text-amber-500" /> Học sinh cần chú ý
          </h1>
          <p className="edu-text-sm edu-text-slate-500 edu-mt-0-5-f8e47d">
            {data?.scope === "own-classes"
              ? `Phạm vi: ${data.classCount} lớp bạn phụ trách.`
              : "Phạm vi: tất cả các lớp."}{" "}
            Tiêu chí: không hoạt động từ 7 ngày, từ 2 bài quá hạn chưa nộp, độ chính xác tụt từ 20 điểm % so với tuần trước.
          </p>
        </div>
        <button
          onClick={load}
          className="edu-inline-flex edu-items-center edu-gap-1-5 edu-px-4 edu-py-2 edu-bg-white edu-border edu-border-slate-200 edu-text-sm edu-font-bold edu-rounded-full edu-hover-bg-slate-50 edu-transition-colors"
        >
          <RefreshCw className="edu-w-4 edu-h-4" /> Rà soát lại
        </button>
      </div>

      <div className="edu-flex edu-flex-wrap edu-gap-2">
        {[
          { id: "all", label: `Tất cả (${total})` },
          { id: "inactive", label: `Không hoạt động (${counts.inactive})` },
          { id: "overdue", label: `Bài quá hạn (${counts.overdue})` },
          { id: "accuracy-drop", label: `Độ chính xác tụt (${counts["accuracy-drop"]})` },
        ].map((f) => (
          <button
            key={f.id}
            onClick={() => setFilter(f.id)}
            className={`edu-px-3-5 edu-py-1-5 edu-rounded-full edu-text-xs edu-font-bold edu-border edu-transition-colors ${
              filter === f.id
                ? "edu-bg-3b82f6 edu-text-white edu-border-3b82f6"
                : "edu-bg-white edu-text-1e293b edu-border-slate-200 edu-hover-bg-slate-50"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {data?.scope === "own-classes" && data?.classCount === 0 && (
        <div className="edu-bg-amber-50 edu-border edu-border-amber-200 edu-rounded-2xl edu-p-5 edu-text-sm edu-text-amber-800">
          Bạn chưa được phân công phụ trách lớp nào nên chưa có học sinh để rà soát.
          Quản trị viên phân công lớp trong trang Lớp học, hoặc đăng nhập bằng tài khoản quản trị để xem tất cả.
        </div>
      )}

      {alerts.length === 0 && !(data?.scope === "own-classes" && data?.classCount === 0) && (
        <div className="edu-bg-white edu-rounded-2xl edu-border edu-border-slate-200 edu-shadow-sm edu-p-8 edu-text-center">
          <PartyPopper className="edu-w-10 edu-h-10 edu-text-emerald-500 edu-mx-auto edu-mb-3" />
          <p className="edu-font-bold edu-text-1e293b">Không có học sinh nào cần chú ý</p>
          <p className="edu-text-sm edu-text-slate-500 edu-mt-1-cc2c9a">Tất cả học sinh đều đang hoạt động tốt theo các tiêu chí trên.</p>
        </div>
      )}

      <div className="edu-grid edu-md-grid-cols-2 edu-xl-grid-cols-3 edu-gap-3">
        {alerts.map((a) => (
          <div
            key={a.studentId}
            className={`edu-bg-white edu-rounded-2xl edu-border edu-shadow-sm edu-p-4 ${
              a.severity === "high" ? "edu-border-red-200" : "edu-border-slate-200"
            }`}
          >
            <div className="edu-flex edu-items-center edu-gap-2-5">
              <div className={`edu-w-10 edu-h-10 edu-rounded-full edu-flex edu-items-center edu-justify-center edu-font-display edu-text-lg edu-shrink-0 ${
                a.severity === "high" ? "edu-bg-red-50 edu-text-red-500" : "edu-bg-amber-50 edu-text-amber-600"
              }`}>
                {(a.name || "?").trim().charAt(0).toUpperCase()}
              </div>
              <div className="edu-flex-1 edu-min-w-0-179d12">
                <p className="edu-font-bold edu-text-sm edu-text-1e293b edu-truncate">{a.name}</p>
                <p className="edu-text-xs edu-text-slate-400 edu-truncate">
                  @{a.username}{a.className ? ` · Lớp ${a.className}` : " · Chưa vào lớp"}
                </p>
              </div>
              {a.severity === "high" && (
                <span className="edu-text-11px edu-font-bold edu-px-2 edu-py-0-5 edu-rounded-full edu-bg-red-500 edu-text-white edu-shrink-0">Ưu tiên</span>
              )}
            </div>
            <div className="edu-mt-3 edu-space-y-1-5">
              {a.reasons.map((r) => {
                const Icon = REASON_ICON[r.type] || TriangleAlert;
                return (
                  <div key={r.type} className={`edu-rounded-xl edu-px-3 edu-py-2 ${REASON_CLS[r.type] || "edu-bg-slate-100 edu-text-slate-700"}`}>
                    <p className="edu-text-xs edu-font-bold edu-flex edu-items-center edu-gap-1-5">
                      <Icon className="edu-w-3-5 edu-h-3-5 edu-shrink-0" /> {r.label}
                    </p>
                    {r.detail && <p className="edu-text-11px edu-opacity-80 edu-mt-0-5-f8e47d edu-truncate" title={r.detail}>{r.detail}</p>}
                  </div>
                );
              })}
            </div>
            <div className="edu-mt-3 edu-flex edu-gap-2">
              <button
                onClick={() => navigate("/dashboard/heatmap")}
                className="edu-text-xs edu-font-bold edu-text-3b82f6 edu-hover-underline"
              >
                Xem bản đồ nhiệt
              </button>
              <span className="edu-text-slate-200">|</span>
              <button
                onClick={() => navigate("/dashboard/communication?tab=broadcast")}
                className="edu-text-xs edu-font-bold edu-text-3b82f6 edu-hover-underline"
              >
                Gửi thông báo cho lớp
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
