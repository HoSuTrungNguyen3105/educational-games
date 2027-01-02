import { useCallback, useEffect, useMemo, useState } from "react";
import { AlertTriangle, ClipboardList, Coins, RefreshCw, RotateCcw, Save, ShipWheel, Trophy } from "lucide-react";
import { Button, EmptyState, ErrorState, Input, Loader, Select, StatGrid } from "../../components/ui";
import { taskService } from "../../services/taskService.js";
import { imageService, spinWheelService } from "../../services/api.js";
import { navigate } from "../../lib/router.js";
import { formatNumberVN, enumLabel, TASK_SCOPE_LABEL } from "../../lib/formatVi.js";
import {
  SPIN_WHEEL_SEGMENTS,
  normalizeSpinSegments, normalizeSpinConfig, spinTotalWeight, spinSegmentImage, handleSpinImageError,
  isRareTask, normalizeRareTask, RARE_TASK_CODE, RARE_TASK_REWARD_COIN,
} from "../../lib/spinWheel.js";

// Khu quản lý vòng quay may mắn (admin): sửa ô thưởng/weight/xác suất/ô
// HIẾM và xem nhiệm vụ liên quan. Lưu qua PUT /api/game-configs/spin-wheel
// (server validate + ghi nhật ký); trang học sinh đọc cùng key này, chưa
// có bản lưu thì dùng mặc định src/lib/spinWheel.js. Ô HIẾM cố định
// 100 xu theo nhiệm vụ PLAY_23 — chỉ sửa được weight/nhãn/màu/ảnh.
// Nhiệm vụ liên quan lấy từ GET /tasks/admin/stats (taskService.adminStats).

const RELATED_CODES = ["SPIN_WHEEL", RARE_TASK_CODE];

const fold = (value) => String(value || "")
  .normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D")
  .toLowerCase();

function formatProbability(weight, total) {
  const pct = total > 0 ? (weight / total) * 100 : 0;
  return `${(pct < 1 ? pct.toFixed(2) : pct.toFixed(1)).replace(".", ",")}%`;
}

const cloneSegments = (list) => list.map((seg) => ({ ...seg }));

export default function SpinWheelAdmin({ showToast }) {
  const [tasks, setTasks] = useState(null);
  const [segments, setSegments] = useState(() => cloneSegments(SPIN_WHEEL_SEGMENTS));
  const [savedSegments, setSavedSegments] = useState(() => cloneSegments(SPIN_WHEEL_SEGMENTS));
  const [fromStore, setFromStore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState("all"); // all | rare | coin | empty
  const [sort, setSort] = useState("wheel");
  const [pendingImages, setPendingImages] = useState({}); // id ô -> {file, preview} chờ submit mới upload Thư viện ảnh
  const [spinConfig,setSpinConfig]=useState(()=>normalizeSpinConfig());
  const [savedSpinConfig,setSavedSpinConfig]=useState(()=>normalizeSpinConfig());

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [stats, cfg] = await Promise.all([
        taskService.adminStats(),
        spinWheelService.getConfig().catch(() => null),
      ]);
      setTasks((stats?.tasks || []).map(normalizeRareTask));
      const values = cfg;
      const loaded = normalizeSpinSegments(values);
      setSegments(cloneSegments(loaded));
      setSavedSegments(cloneSegments(loaded)); const cfg2=normalizeSpinConfig(values); setSpinConfig(cfg2); setSavedSpinConfig(cfg2);
      setFromStore(Boolean(cfg?.saved));
    } catch (e) {
      setError(e?.message || "Không tải được cấu hình vòng quay");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const dirty = Object.keys(pendingImages).length > 0 || JSON.stringify(segments) !== JSON.stringify(savedSegments) || JSON.stringify(spinConfig)!==JSON.stringify(savedSpinConfig);
  const totalWeight = spinTotalWeight(segments);

  const validationError = useMemo(() => {
    for (const [i, seg] of segments.entries()) {
      if (!String(seg.label || "").trim()) return `Ô ${i + 1}: nhãn không được trống`;
      const coins = Number(seg.coins);
      if (!Number.isInteger(coins) || coins < 0 || coins > 1000) return `Ô ${i + 1}: xu phải là số nguyên 0–1000`;
      if (seg.rarity === "rare" && coins !== RARE_TASK_REWARD_COIN) return `Ô HIẾM cố định ${RARE_TASK_REWARD_COIN} xu`;
      const weight = Number(seg.weight);
      if (!Number.isFinite(weight) || weight <= 0 || weight > 1000) return `Ô ${i + 1}: weight phải > 0 và ≤ 1000`;
      if (!/^#[0-9a-fA-F]{6}$/.test(String(seg.color || ""))) return `Ô ${i + 1}: màu phải dạng #rrggbb`;
    }
    return "";
  }, [segments]);

  const patchSegment = (id, patch) => {
    setSegments((list) => list.map((seg) => (seg.id === id ? { ...seg, ...patch } : seg)));
  };

  const save = async () => {
    if (validationError) { showToast?.(validationError, "error"); return; }
    setSaving(true);
    try {
      // Ảnh admin chọn chỉ upload khi submit: lưu vào Thư viện ảnh
      // (folder spin-wheel) rồi mới gắn URL vào cấu hình ô thưởng.
      let nextSegments = segments;
      for (const [id, pending] of Object.entries(pendingImages)) {
        const uploaded = await imageService.upload(pending.file, "spin-wheel");
        if (!uploaded?.url) throw new Error("Upload ảnh vào Thư viện ảnh thất bại");
        nextSegments = nextSegments.map((seg) => (seg.id === id ? { ...seg, image: uploaded.url } : seg));
      }
      const values = { ...spinConfig,
        segments: nextSegments.map((seg) => ({
          id: seg.id,
          label: String(seg.label).trim(),
          coins: Number(seg.coins),
          weight: Number(seg.weight),
          color: seg.color,
          icon: String(seg.image || seg.imageUrl || seg.icon || "").trim(),
          image: String(seg.image || seg.imageUrl || seg.icon || "").trim(),
          imageUrl: String(seg.image || seg.imageUrl || seg.icon || "").trim(),
        })),
      };
      const saved = await spinWheelService.saveConfig(values);
      // Đọc lại từ API để chắc chắn xu/weight đã ghi thật trên máy chủ.
      const reread = await spinWheelService.getConfig();
      const confirmed = normalizeSpinSegments(reread);
      setSegments(cloneSegments(confirmed));
      setSavedSegments(cloneSegments(confirmed)); const cfg2=normalizeSpinConfig(reread); setSpinConfig(cfg2); setSavedSpinConfig(cfg2);
      setFromStore(Boolean(reread?.saved));
      Object.values(pendingImages).forEach((pending) => URL.revokeObjectURL(pending.preview));
      setPendingImages({});
      showToast?.("Đã lưu cấu hình vòng quay — học sinh quay theo bản mới", "success");
    } catch (e) {
      showToast?.(e?.message || "Không lưu được cấu hình vòng quay", "error");
    } finally {
      setSaving(false);
    }
  };

  const relatedTasks = useMemo(
    () => (tasks || []).filter((t) => RELATED_CODES.includes(t.code) || t.type === "SPIN"),
    [tasks],
  );
  const spinTask = relatedTasks.find((t) => t.code === "SPIN_WHEEL");
  const rareTask = relatedTasks.find((t) => t.code === RARE_TASK_CODE);
  const rareSegment = segments.find((seg) => seg.rarity === "rare");

  const shownSegments = useMemo(() => {
    const q = fold(query.trim());
    const filtered = segments.filter((seg) => {
      if (kind === "rare" && seg.rarity !== "rare") return false;
      if (kind === "coin" && !(seg.coins > 0 && seg.rarity !== "rare")) return false;
      if (kind === "empty" && seg.coins !== 0) return false;
      if (q && !fold(`${seg.label} ${seg.id} ${seg.coins} xu ${seg.rarity === "rare" ? "hiếm jackpot" : ""}`).includes(q)) return false;
      return true;
    });
    if (sort === "weight") return [...filtered].sort((a, b) => b.weight - a.weight);
    if (sort === "coins") return [...filtered].sort((a, b) => b.coins - a.coins);
    return filtered;
  }, [segments, query, kind, sort]);

  if (loading && !tasks) return <Loader label="Đang tải vòng quay…" />;

  return (
    <div className="spin-wheel-admin">
      <div className="spin-wheel-admin__header">
        <div>
          <h1 className="spin-wheel-admin__title">
            <ShipWheel className="spin-wheel-admin__title-icon" /> Vòng quay may mắn
          </h1>
          <p className="spin-wheel-admin__subtitle">
            Sửa nhãn, xu, weight, màu và ảnh của từng ô rồi bấm Lưu — ảnh chọn mới sẽ được lưu vào Thư viện ảnh khi submit — học sinh quay theo bản đã lưu trên máy chủ.
            {fromStore ? " Đang dùng bản đã lưu." : " Máy chủ chưa có bản lưu, đang hiện mặc định."}
            {dirty ? " Có thay đổi chưa lưu." : ""}
          </p>
        </div>
        <div className="spin-wheel-admin__header-actions">
          <Button variant="ghost" onClick={() => navigate("/dashboard/daily-tasks")}>
            <ClipboardList className="spin-wheel-admin__button-icon" /> Nhiệm vụ ngày
          </Button>
          <Button variant="ghost" onClick={() => setSegments(cloneSegments(SPIN_WHEEL_SEGMENTS))} disabled={saving}>
            <RotateCcw className="spin-wheel-admin__button-icon" /> Mặc định
          </Button>
          <Button variant="ghost" onClick={load} disabled={loading || saving}>
            <RefreshCw className="spin-wheel-admin__button-icon" /> {loading ? "Đang tải…" : "Tải lại"}
          </Button>
          <Button variant="primary" onClick={save} disabled={saving || !dirty || Boolean(validationError)}>
            <Save className="spin-wheel-admin__button-icon" /> {saving ? "Đang lưu…" : "Lưu cấu hình"}
          </Button>
        </div>
      </div>

      <StatGrid stats={[
        { label: "Ô thưởng", value: segments.length, icon: <ShipWheel /> },
        { label: "Tổng weight", value: formatNumberVN(totalWeight), icon: <Coins /> },
        {
          label: "Ô HIẾM",
          value: rareSegment ? `+${rareSegment.coins} xu · ${formatProbability(rareSegment.weight, totalWeight)}` : "—",
          icon: <Trophy />,
        },
        {
          label: "Lượt quay / ngày",
          value: spinConfig.dailySpins,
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
            {!rareTask && <>Chưa thấy nhiệm vụ <b>{RARE_TASK_CODE}</b> — Phần thưởng hiếm {RARE_TASK_REWARD_COIN} xu. </>}
            Kiểm tra ở trang Nhiệm vụ ngày; vòng quay vẫn dùng cấu hình ô thưởng ở dưới.
          </p>
        </div>
      )}

      <section className="spin-wheel-admin__section"><h2 className="spin-wheel-admin__section-title">Lượt quay mỗi ngày</h2><div className="spin-wheel-admin__toolbar"><label>Bật vòng quay <Input variant="plain" eventChange type="checkbox" checked={spinConfig.enabled} onChange={e=>setSpinConfig(c=>({...c,enabled:e.target.checked}))}/></label><label>Lượt/ngày <Input variant="plain" eventChange type="number" min="0" max="20" value={spinConfig.dailySpins} onChange={e=>setSpinConfig(c=>({...c,dailySpins:Number(e.target.value)}))}/></label>{[["student","Học sinh"],["teacher","Giáo viên"],["parent","Phụ huynh"],["admin","Quản trị"]].map(([role,label])=><label key={role}><Input variant="plain" eventChange type="checkbox" checked={spinConfig.eligibleRoles.includes(role)} onChange={e=>setSpinConfig(c=>({...c,eligibleRoles:e.target.checked?[...c.eligibleRoles,role]:c.eligibleRoles.filter(r=>r!==role)}))}/> {label}</label>)}</div><p>Mặc định chỉ học sinh được cấp lượt mỗi ngày; vai không chọn có 0 lượt.</p></section>
      <section className="spin-wheel-admin__section">
        <h2 className="spin-wheel-admin__section-title">Ô thưởng &amp; weight</h2>
        <div className="spin-wheel-admin__toolbar">
          <Input
            variant="search"
            value={query}
            onChange={setQuery}
            placeholder="Tìm ô thưởng… (vd: hiếm, 100)"
            aria-label="Tìm ô thưởng"
            className="spin-wheel-admin__search"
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

        {validationError && <p className="spin-wheel-admin__error" role="alert">{validationError}</p>}

        {shownSegments.length === 0 ? (
          <EmptyState title="Không có ô thưởng nào khớp bộ lọc" />
        ) : (
          <div className="spin-wheel-admin__table-wrap">
            <table className="spin-wheel-admin__table">
              <thead>
                <tr>
                  <th>Nhãn ô</th>
                  <th>Ảnh ô thưởng</th>
                  <th>Màu</th>
                  <th>Xu</th>
                  <th>Weight</th>
                  <th>Xác suất</th>
                  <th>Độ hiếm</th>
                </tr>
              </thead>
              <tbody>
                {shownSegments.map((seg) => (
                  <tr key={seg.id} className={seg.rarity === "rare" ? "spin-wheel-admin__row--rare" : undefined}>
                    <td>
                      <span className="spin-wheel-admin__segment">
                        <span
                          className="spin-wheel-admin__swatch"
                          style={{ backgroundColor: seg.color }}
                          aria-hidden="true"
                        />
                        <Input
                          variant="plain"
                          eventChange
                          value={seg.label}
                          maxLength={30}
                          aria-label={`Nhãn ô ${seg.id}`}
                          className="spin-wheel-admin__edit-field spin-wheel-admin__edit-field--label"
                          onChange={(e) => patchSegment(seg.id, { label: e.target.value })}
                        />
                      </span>
                    </td>
                    <td>
                      <span className="spin-wheel-admin__image-cell">
                        <img
                          src={pendingImages[seg.id]?.preview || spinSegmentImage(seg)}
                          alt={`Ảnh ô ${seg.label}`}
                          className="spin-wheel-admin__segment-image"
                          loading="lazy"
                          decoding="async"
                          onError={pendingImages[seg.id] ? undefined : handleSpinImageError(seg)}
                        />
                        <label className="spin-wheel-admin__upload">
                          {pendingImages[seg.id] ? "Đã chọn — lưu để tải lên" : "Tải ảnh lên"}
                          <input
                            type="file"
                            accept="image/*"
                            aria-label={`Tải ảnh ô ${seg.id}`}
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              e.target.value = "";
                              if (!file) return;
                              setPendingImages((prev) => {
                                if (prev[seg.id]) URL.revokeObjectURL(prev[seg.id].preview);
                                return { ...prev, [seg.id]: { file, preview: URL.createObjectURL(file) } };
                              });
                            }}
                          />
                        </label>
                      </span>
                    </td>
                    <td>
                      <Input
                        variant="plain"
                        eventChange
                        type="color"
                        value={seg.color}
                        aria-label={`Màu ô ${seg.id}`}
                        className="spin-wheel-admin__edit-field spin-wheel-admin__edit-field--color"
                        onChange={(e) => patchSegment(seg.id, { color: e.target.value })}
                      />
                    </td>
                    <td>
                      <Input
                        variant="plain"
                        eventChange
                        type="number"
                        min={0}
                        max={1000}
                        step={1}
                        value={seg.coins}
                        disabled={seg.rarity === "rare"}
                        title={seg.rarity === "rare" ? `Ô HIẾM cố định ${RARE_TASK_REWARD_COIN} xu` : undefined}
                        aria-label={`Xu ô ${seg.id}`}
                        className="spin-wheel-admin__edit-field spin-wheel-admin__edit-field--number"
                        onChange={(e) => patchSegment(seg.id, { coins: e.target.value })}
                      />
                    </td>
                    <td>
                      <Input
                        variant="plain"
                        eventChange
                        type="number"
                        min={0}
                        max={1000}
                        step={0.1}
                        value={seg.weight}
                        aria-label={`Weight ô ${seg.id}`}
                        className="spin-wheel-admin__edit-field spin-wheel-admin__edit-field--number"
                        onChange={(e) => patchSegment(seg.id, { weight: e.target.value })}
                      />
                    </td>
                    <td>
                      <span className="spin-wheel-admin__percent">
                        <Input
                          variant="plain"
                          eventChange
                          type="number"
                          min={0.01}
                          max={100}
                          step={0.01}
                          key={`${seg.id}-${formatProbability(Number(seg.weight) || 0, totalWeight)}`}
                          defaultValue={totalWeight > 0 ? Number(((Number(seg.weight) || 0) / totalWeight * 100).toFixed(2)) : 0}
                          aria-label={`Phần trăm ô ${seg.id}`}
                          className="spin-wheel-admin__edit-field spin-wheel-admin__edit-field--number"
                          onBlur={(e) => {
                            const pct = Number(e.target.value);
                            if (Number.isFinite(pct) && pct > 0 && pct < 100) {
                              // weight = % mong muốn; các ô khác giữ weight,
                              // tổng mới tự tính lại phần trăm hiển thị.
                              const others = totalWeight - (Number(seg.weight) || 0);
                              patchSegment(seg.id, { weight: Math.round((pct / (100 - pct)) * others * 1000) / 1000 });
                            }
                          }}
                        />%
                      </span>
                    </td>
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
          Sửa trực tiếp ô Phần trăm (%) hoặc Weight, xu từng ô — bấm “Lưu cấu hình” là ghi qua API /api/spin-wheel/config, học sinh quay theo bản mới ngay. Xác suất = weight của ô ÷ tổng weight ({formatNumberVN(totalWeight)}).
          Ô HIẾM +{RARE_TASK_REWARD_COIN} xu có weight {rareSegment ? formatNumberVN(rareSegment.weight) : "—"} nên rất khó quay trúng.
          Sửa xong bấm “Lưu cấu hình” để ghi lên máy chủ.
        </p>
      </section>

      {dirty && (
        <div className="spin-wheel-admin__save-bar" role="status">
          <span>Có thay đổi xu/phần trăm chưa lưu.</span>
          <Button variant="primary" onClick={save} disabled={saving || Boolean(validationError)}>
            <Save className="spin-wheel-admin__button-icon" /> {saving ? "Đang lưu…" : "Lưu cấu hình ngay"}
          </Button>
        </div>
      )}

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
                <p className="spin-wheel-admin__task-code">{task.code} · {enumLabel(TASK_SCOPE_LABEL, task.scope)}</p>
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
