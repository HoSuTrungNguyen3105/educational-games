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
  inactive: "bg-slate-100 text-slate-700",
  overdue: "bg-red-50 text-red-600",
  "accuracy-drop": "bg-amber-50 text-amber-700",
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

  if (loading) return <div className="py-16 flex justify-center"><Loader label="Đang rà soát học sinh cần chú ý..." /></div>;
  if (error) return <ErrorState subtitle={error} onRetry={load} />;

  const total = data?.alerts?.length || 0;
  const counts = {
    inactive: (data?.alerts || []).filter((a) => a.reasons.some((r) => r.type === "inactive")).length,
    overdue: (data?.alerts || []).filter((a) => a.reasons.some((r) => r.type === "overdue")).length,
    "accuracy-drop": (data?.alerts || []).filter((a) => a.reasons.some((r) => r.type === "accuracy-drop")).length,
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start gap-3">
        <div className="flex-1 min-w-[240px]">
          <h1 className="text-xl font-bold text-[#1E293B] flex items-center gap-2">
            <TriangleAlert className="w-5 h-5 text-amber-500" /> Học sinh cần chú ý
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            {data?.scope === "own-classes"
              ? `Phạm vi: ${data.classCount} lớp bạn phụ trách.`
              : "Phạm vi: tất cả các lớp."}{" "}
            Tiêu chí: không hoạt động từ 7 ngày, từ 2 bài quá hạn chưa nộp, độ chính xác tụt từ 20 điểm % so với tuần trước.
          </p>
        </div>
        <button
          onClick={load}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-white border border-slate-200 text-sm font-bold rounded-full hover:bg-slate-50 transition-colors"
        >
          <RefreshCw className="w-4 h-4" /> Rà soát lại
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          { id: "all", label: `Tất cả (${total})` },
          { id: "inactive", label: `Không hoạt động (${counts.inactive})` },
          { id: "overdue", label: `Bài quá hạn (${counts.overdue})` },
          { id: "accuracy-drop", label: `Độ chính xác tụt (${counts["accuracy-drop"]})` },
        ].map((f) => (
          <button
            key={f.id}
            onClick={() => setFilter(f.id)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition-colors ${
              filter === f.id
                ? "bg-[#3B82F6] text-white border-[#3B82F6]"
                : "bg-white text-[#1E293B] border-slate-200 hover:bg-slate-50"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {data?.scope === "own-classes" && data?.classCount === 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5 text-sm text-amber-800">
          Bạn chưa được phân công phụ trách lớp nào nên chưa có học sinh để rà soát.
          Quản trị viên phân công lớp trong trang Lớp học, hoặc đăng nhập bằng tài khoản quản trị để xem tất cả.
        </div>
      )}

      {alerts.length === 0 && !(data?.scope === "own-classes" && data?.classCount === 0) && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-8 text-center">
          <PartyPopper className="w-10 h-10 text-emerald-500 mx-auto mb-3" />
          <p className="font-bold text-[#1E293B]">Không có học sinh nào cần chú ý</p>
          <p className="text-sm text-slate-500 mt-1">Tất cả học sinh đều đang hoạt động tốt theo các tiêu chí trên.</p>
        </div>
      )}

      <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-3">
        {alerts.map((a) => (
          <div
            key={a.studentId}
            className={`bg-white rounded-2xl border shadow-sm p-4 ${
              a.severity === "high" ? "border-red-200" : "border-slate-200"
            }`}
          >
            <div className="flex items-center gap-2.5">
              <div className={`w-10 h-10 rounded-full flex items-center justify-center font-display text-lg shrink-0 ${
                a.severity === "high" ? "bg-red-50 text-red-500" : "bg-amber-50 text-amber-600"
              }`}>
                {(a.name || "?").trim().charAt(0).toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-bold text-sm text-[#1E293B] truncate">{a.name}</p>
                <p className="text-xs text-slate-400 truncate">
                  @{a.username}{a.className ? ` · Lớp ${a.className}` : " · Chưa vào lớp"}
                </p>
              </div>
              {a.severity === "high" && (
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-red-500 text-white shrink-0">Ưu tiên</span>
              )}
            </div>
            <div className="mt-3 space-y-1.5">
              {a.reasons.map((r) => {
                const Icon = REASON_ICON[r.type] || TriangleAlert;
                return (
                  <div key={r.type} className={`rounded-xl px-3 py-2 ${REASON_CLS[r.type] || "bg-slate-100 text-slate-700"}`}>
                    <p className="text-xs font-bold flex items-center gap-1.5">
                      <Icon className="w-3.5 h-3.5 shrink-0" /> {r.label}
                    </p>
                    {r.detail && <p className="text-[11px] opacity-80 mt-0.5 truncate" title={r.detail}>{r.detail}</p>}
                  </div>
                );
              })}
            </div>
            <div className="mt-3 flex gap-2">
              <button
                onClick={() => navigate("/dashboard/heatmap")}
                className="text-xs font-bold text-[#3B82F6] hover:underline"
              >
                Xem bản đồ nhiệt
              </button>
              <span className="text-slate-200">|</span>
              <button
                onClick={() => navigate("/dashboard/communication?tab=broadcast")}
                className="text-xs font-bold text-[#3B82F6] hover:underline"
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
