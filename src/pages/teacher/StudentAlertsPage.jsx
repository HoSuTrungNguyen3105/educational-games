/* eslint-disable react-hooks/set-state-in-effect */
import { useState, useEffect, useCallback, useMemo } from "react";
import { TriangleAlert, MoonStar, ClipboardX, TrendingDown, RefreshCw, PartyPopper } from "lucide-react";
import { adminNotifyApi } from "../../services/adminNotifyApi.js";
import { navigate } from "../../lib/router.js";
import { Loader, ErrorState, Button, Input, Select, GridPager } from "../../components/ui";
import { matchesQuery } from "../../lib/searchText.js";
import { usePagedList } from "../../hooks/usePagedList.js";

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

const DEFAULT_THRESHOLDS = { inactiveDays: 7, overdueMin: 2, dropPoints: 20, minAnswered: 10 };

export default function StudentAlertsPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [classFilter, setClassFilter] = useState("");
  const [severityFilter, setSeverityFilter] = useState("");
  const [thresholdDraft, setThresholdDraft] = useState(DEFAULT_THRESHOLDS);
  const [thresholds, setThresholds] = useState(DEFAULT_THRESHOLDS);

  const load = useCallback(async (applied = thresholds) => {
    setLoading(true);
    setError("");
    try {
      const next = await adminNotifyApi.studentAlerts(applied);
      setData(next);
      if (next?.thresholds) {
        setThresholds(next.thresholds);
        setThresholdDraft(next.thresholds);
      }
    } catch (e) {
      setError(e.message || "Không tải được cảnh báo học sinh.");
    } finally {
      setLoading(false);
    }
  }, [thresholds]);

  useEffect(() => { load(DEFAULT_THRESHOLDS); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const classOptions = useMemo(() => {
    const byId = new Map();
    for (const a of data?.alerts || []) {
      if (a.classId) byId.set(String(a.classId), a.className || String(a.classId));
    }
    return [...byId.entries()]
      .map(([value, label]) => ({ value, label: `Lớp ${label}` }))
      .sort((a, b) => a.label.localeCompare(b.label, "vi"));
  }, [data]);

  const alerts = useMemo(() => {
    const all = data?.alerts || [];
    return all.filter((a) => {
      if (filter !== "all" && !a.reasons.some((r) => r.type === filter)) return false;
      if (classFilter && String(a.classId || "") !== classFilter) return false;
      if (severityFilter && a.severity !== severityFilter) return false;
      return matchesQuery(
        query, a.name, a.username, a.className,
        ...a.reasons.flatMap((r) => [r.label, r.detail]),
      );
    });
  }, [data, filter, classFilter, severityFilter, query]);
  const pager = usePagedList(alerts, 12, `${filter}|${classFilter}|${severityFilter}|${query}`);

  if (loading && !data) return <div className="student-alerts__layout admin-flex-row"><Loader label="Đang rà soát học sinh cần chú ý..." /></div>;
  if (error && !data) return <ErrorState subtitle={error} onRetry={() => load(thresholds)} />;

  const total = data?.counts?.total ?? data?.alerts?.length ?? 0;
  const counts = data?.counts || {
    inactive: (data?.alerts || []).filter((a) => a.reasons.some((r) => r.type === "inactive")).length,
    overdue: (data?.alerts || []).filter((a) => a.reasons.some((r) => r.type === "overdue")).length,
    "accuracy-drop": (data?.alerts || []).filter((a) => a.reasons.some((r) => r.type === "accuracy-drop")).length,
  };
  const applied = data?.thresholds || thresholds;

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
            Tiêu chí: không hoạt động từ {applied.inactiveDays} ngày, từ {applied.overdueMin} bài quá hạn chưa nộp, độ chính xác tụt từ {applied.dropPoints} điểm % so với tuần trước (mỗi kỳ tối thiểu {applied.minAnswered} câu).
          </p>
        </div>
        <Button
          onClick={() => load(thresholds)}
          className="student-alerts__button admin-bg-surface admin-pill"
        >
          <RefreshCw className="student-alerts__refresh-cw" /> Rà soát lại
        </Button>
      </div>

      {error && data && (
        <div className="student-alerts__panel admin-bg-surface admin-accent-surface">
          {error} Đang hiện kết quả rà soát gần nhất.
        </div>
      )}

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

      <div className="student-alerts__layout--3 admin-flex-row">
        <Input
          value={query}
          onChange={setQuery}
          placeholder="Tìm học sinh / lớp / lý do"
          aria-label="Tìm học sinh cần chú ý"
        />
        <Select
          value={classFilter}
          onChange={setClassFilter}
          aria-label="Lọc theo lớp"
          options={[{ value: "", label: "Tất cả lớp" }, ...classOptions]}
        />
        <Select
          value={severityFilter}
          onChange={setSeverityFilter}
          aria-label="Lọc theo mức ưu tiên"
          options={[
            { value: "", label: "Mọi mức" },
            { value: "high", label: `Ưu tiên (${counts.high ?? 0})` },
            { value: "medium", label: "Thường" },
          ]}
        />
      </div>

      <div className="student-alerts__panel--2 admin-flat-shadow admin-bg-surface">
        <p className="student-alerts__text--2">Ngưỡng cảnh báo</p>
        <div className="student-alerts__layout--3 admin-flex-row">
          {[
            ["inactiveDays", "Không hoạt động (ngày)", 1, 90],
            ["overdueMin", "Bài quá hạn tối thiểu", 1, 20],
            ["dropPoints", "Độ chính xác tụt (điểm %)", 1, 100],
            ["minAnswered", "Câu tối thiểu mỗi kỳ", 1, 200],
          ].map(([key, label, min, max]) => (
            <Input
              key={key}
              label={label}
              type="number"
              min={min}
              max={max}
              value={thresholdDraft[key]}
              onChange={(v) => setThresholdDraft((prev) => ({ ...prev, [key]: v }))}
            />
          ))}
          <Button
            onClick={() => load(thresholdDraft)}
            className="student-alerts__button admin-bg-surface admin-pill"
          >
            Áp dụng ngưỡng
          </Button>
          <Button
            onClick={() => { setThresholdDraft(DEFAULT_THRESHOLDS); load(DEFAULT_THRESHOLDS); }}
            className="student-alerts__button--4 admin-bg-surface admin-pill"
          >
            Về mặc định
          </Button>
        </div>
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
          <p className="student-alerts__text--2">
            {total === 0 ? "Không có học sinh nào cần chú ý" : "Không có học sinh nào khớp tìm kiếm/bộ lọc"}
          </p>
          <p className="student-alerts__text--3">
            {total === 0
              ? "Tất cả học sinh đều đang hoạt động tốt theo các tiêu chí trên."
              : `Đang có ${total} học sinh cần chú ý — thử xoá tìm kiếm hoặc đổi bộ lọc/ngưỡng.`}
          </p>
        </div>
      )}

      {alerts.length > 0 && (
        <div className="student-alerts__layout--3 admin-flex-row">
          <span className="student-alerts__text">Hiển thị {pager.from}–{pager.to} / {pager.total} học sinh</span>
          <GridPager
            from={pager.from} to={pager.to} total={pager.total}
            canPrev={pager.canPrev} canNext={pager.canNext}
            onPrev={pager.prev} onNext={pager.next}
            page={pager.page} totalPages={pager.pageCount}
          />
        </div>
      )}

      <div className="student-alerts__grid">
        {pager.pageItems.map((a) => (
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
