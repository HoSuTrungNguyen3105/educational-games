import { useCallback, useEffect, useMemo, useState } from "react";
import { AlertTriangle, ClipboardList, Coins, RefreshCw, ShipWheel, Trophy } from "lucide-react";
import { Button, EmptyState, ErrorState, Input, Loader, Select, StatGrid } from "../../components/ui";
import { taskService } from "../../services/taskService.js";
import { navigate } from "../../lib/router.js";
import { formatNumberVN } from "../../lib/formatVi.js";
import {
  SPIN_WHEEL_SEGMENTS, SPIN_WHEEL_TOTAL_WEIGHT,
  isRareTask, normalizeRareTask, RARE_TASK_CODE,
} from "../../lib/spinWheel.js";

// Khu quản lý vòng quay may mắn (admin): xem ô thưởng/weight/xác suất/ô
// HIẾM và nhiệm vụ liên quan. Ô thưởng lấy từ cấu hình dùng chung
// src/lib/spinWheel.js — đúng số trang học sinh đang quay; server chưa có
// API cấu hình vòng quay nên trang này chỉ xem/lọc, không có nút lưu giả.
// Nhiệm vụ liên quan lấy từ API hiện có GET /tasks/admin/stats
// (taskService.adminStats): SPIN_WHEEL (lượt quay) + PLAY_23 (ô hiếm).

const RELATED_CODES = ["SPIN_WHEEL", RARE_TASK_CODE];
const SCOPE_LABEL = { DAILY: "Hàng ngày", WEEKLY: "Hàng tuần", TOTAL: "Tổng cộng" };

const fold = (value) => String(value || "")
  .normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D")
  .toLowerCase();

function probability(weight) {
  return SPIN_WHEEL_TOTAL_WEIGHT > 0 ? (weight / SPIN_WHEEL_TOTAL_WEIGHT) * 100 : 0;
}

function formatProbability(weight) {
  const pct = probability(weight);
  return `${(pct < 1 ? pct.toFixed(2) : pct.toFixed(1)).replace(".", ",")}%`;
}

export default function SpinWheelAdmin({ showToast }) {
  const [tasks, setTasks] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState("all"); // all | rare | coin | empty
  const [sort, setSort] = useState("wheel"); // wheel | weight | coins

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const stats = await taskService.adminStats();
      setTasks((stats?.tasks || []).map(normalizeRareTask));
    } catch (e) {
      setError(e?.message || "Không tải được nhiệm vụ liên quan tới vòng quay");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const relatedTasks = useMemo(
    () => (tasks || []).filter((t) => RELATED_CODES.includes(t.code) || t.type === "SPIN"),
    [tasks],
  );
  const spinTask = relatedTasks.find((t) => t.code === "SPIN_WHEEL");
  const rareTask = relatedTasks.find((t) => t.code === RARE_TASK_CODE);
  const rareSegment = SPIN_WHEEL_SEGMENTS.find((seg) => seg.rarity === "rare");

  const segments = useMemo(() => {
    const q = fold(query.trim());
    const filtered = SPIN_WHEEL_SEGMENTS.filter((seg) => {
      if (kind === "rare" && seg.rarity !== "rare") return false;
      if (kind === "coin" && !(seg.coins > 0 && seg.rarity !== "rare")) return false;
      if (kind === "empty" && seg.coins !== 0) return false;
      if (q && !fold(`${seg.label} ${seg.id} ${seg.coins} xu ${seg.rarity === "rare" ? "hiếm jackpot" : ""}`).includes(q)) return false;
      return true;
    });
    if (sort === "weight") return [...filtered].sort((a, b) => b.weight - a.weight);
    if (sort === "coins") return [...filtered].sort((a, b) => b.coins - a.coins);
    return filtered;
  }, [query, kind, sort]);

  if (loading && !tasks) return <Loader label="Đang tải vòng quay…" />;

  return (
    <div className="spin-wheel-admin">
      <div className="spin-wheel-admin__header">
        <div>
          <h1 className="spin-wheel-admin__title">
            <ShipWheel className="spin-wheel-admin__title-icon" /> Vòng quay may mắn
          </h1>
          <p className="spin-wheel-admin__subtitle">
            Ô thưởng, weight và xác suất trúng đang áp dụng cho học sinh, cùng nhiệm vụ liên quan.
            Cấu hình ô thưởng dùng chung với trang học sinh; hiện chưa có API sửa cấu hình nên khu này chỉ xem.
          </p>
        </div>
        <div className="spin-wheel-admin__header-actions">
          <Button variant="ghost" onClick={() => navigate("/dashboard/daily-tasks")}>
            <ClipboardList className="spin-wheel-admin__button-icon" /> Nhiệm vụ ngày
          </Button>
          <Button variant="primary" onClick={load} disabled={loading}>
            <RefreshCw className="spin-wheel-admin__button-icon" /> {loading ? "Đang tải…" : "Tải lại"}
          </Button>
        </div>
      </div>

      <StatGrid stats={[
        { label: "Ô thưởng", value: SPIN_WHEEL_SEGMENTS.length, icon: <ShipWheel /> },
        { label: "Tổng weight", value: formatNumberVN(SPIN_WHEEL_TOTAL_WEIGHT), icon: <Coins /> },
        {
          label: "Ô HIẾM",
          value: rareSegment ? `+${rareSegment.coins} xu · ${formatProbability(rareSegment.weight)}` : "—",
          icon: <Trophy />,
        },
        {
          label: "Lượt quay / ngày",
          value: spinTask ? spinTask.target : "—",
          icon: <RefreshCw />,
        },
      ]} />

      {error && (
        <ErrorState
          title="Không tải được nhiệm vụ liên quan"
          subtitle={error}
          onRetry={() => { load(); showToast?.("Đang tải lại nhiệm vụ vòng quay…", "info"); }}
        />
      )}

      {!error && tasks && (!spinTask || !rareTask) && (
        <div className="spin-wheel-admin__warning" role="alert">
          <AlertTriangle className="spin-wheel-admin__warning-icon" />
          <p>
            {!spinTask && <>Chưa thấy nhiệm vụ <b>SPIN_WHEEL</b> (lượt quay mỗi ngày). </>}
            {!rareTask && <>Chưa thấy nhiệm vụ <b>{RARE_TASK_CODE}</b> — Phần thưởng hiếm 100 xu. </>}
            Kiểm tra ở trang Nhiệm vụ ngày; vòng quay vẫn hiển thị ô thưởng theo cấu hình dùng chung.
          </p>
        </div>
      )}

      <section className="spin-wheel-admin__section">
        <h2 className="spin-wheel-admin__section-title">Ô thưởng &amp; weight</h2>
        <div className="spin-wheel-admin__toolbar">
          <Input
            variant="plain"
            eventChange
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm ô thưởng… (vd: hiếm, 100)"
            aria-label="Tìm ô thưởng"
            className="spin-wheel-admin__field"
          />
          <Select
            variant="plain"
            eventChange
            value={kind}
            onChange={(e) => setKind(e.target.value)}
            aria-label="Lọc loại ô thưởng"
            className="spin-wheel-admin__field"
          >
            <option value="all">Tất cả ô</option>
            <option value="rare">Chỉ ô HIẾM</option>
            <option value="coin">Ô có xu thường</option>
            <option value="empty">Ô không xu</option>
          </Select>
          <Select
            variant="plain"
            eventChange
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            aria-label="Sắp xếp ô thưởng"
            className="spin-wheel-admin__field"
          >
            <option value="wheel">Thứ tự trên vòng</option>
            <option value="weight">Weight cao → thấp</option>
            <option value="coins">Xu cao → thấp</option>
          </Select>
        </div>

        {segments.length === 0 ? (
          <EmptyState title="Không có ô thưởng nào khớp bộ lọc" />
        ) : (
          <div className="spin-wheel-admin__table-wrap">
            <table className="spin-wheel-admin__table">
              <thead>
                <tr>
                  <th>Ô thưởng</th>
                  <th>Xu</th>
                  <th>Weight</th>
                  <th>Xác suất</th>
                  <th>Độ hiếm</th>
                </tr>
              </thead>
              <tbody>
                {segments.map((seg) => (
                  <tr key={seg.id} className={seg.rarity === "rare" ? "spin-wheel-admin__row--rare" : undefined}>
                    <td>
                      <span className="spin-wheel-admin__segment">
                        <span
                          className="spin-wheel-admin__swatch"
                          style={{ backgroundColor: seg.color }}
                          aria-hidden="true"
                        />
                        <span aria-hidden="true">{seg.icon}</span> {seg.label}
                      </span>
                    </td>
                    <td>{seg.coins > 0 ? `+${formatNumberVN(seg.coins)}` : "0"}</td>
                    <td>{formatNumberVN(seg.weight)}</td>
                    <td>{formatProbability(seg.weight)}</td>
                    <td>
                      {seg.rarity === "rare"
                        ? <span className="spin-wheel-admin__rare-badge">HIẾM</span>
                        : <span className="spin-wheel-admin__muted">Thường</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="spin-wheel-admin__note">
          Xác suất = weight của ô ÷ tổng weight ({formatNumberVN(SPIN_WHEEL_TOTAL_WEIGHT)}).
          Ô HIẾM +100 xu có weight {rareSegment ? formatNumberVN(rareSegment.weight) : "—"} nên rất khó quay trúng.
        </p>
      </section>

      <section className="spin-wheel-admin__section">
        <h2 className="spin-wheel-admin__section-title">Nhiệm vụ liên quan</h2>
        {relatedTasks.length === 0 && !error ? (
          <EmptyState title="Chưa có nhiệm vụ vòng quay nào" />
        ) : (
          <div className="spin-wheel-admin__task-grid">
            {relatedTasks.map((task) => (
              <article key={task.id || task.code} className="spin-wheel-admin__task-card">
                <div className="spin-wheel-admin__task-head">
                  <h3 className="spin-wheel-admin__task-name">{task.name}</h3>
                  {isRareTask(task) && <span className="spin-wheel-admin__rare-badge">HIẾM</span>}
                </div>
                <p className="spin-wheel-admin__task-code">{task.code} · {SCOPE_LABEL[task.scope] || task.scope}</p>
                {task.description && <p className="spin-wheel-admin__task-desc">{task.description}</p>}
                <p className="spin-wheel-admin__task-meta">
                  Mục tiêu {task.target} · Thưởng +{formatNumberVN(Number(task.rewardCoin || 0))} xu
                  {task.rewardXp ? ` · +${task.rewardXp} XP` : ""}
                  {" · "}{task.isActive !== false ? "Đang hoạt động" : "Đã tắt"}
                </p>
                <p className="spin-wheel-admin__task-meta">
                  Hoàn thành {task.completedCount ?? 0} · Đã nhận {task.claimedCount ?? 0}
                </p>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
