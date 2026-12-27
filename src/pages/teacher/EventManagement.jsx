// pages/teacher/EventManagement.jsx
//
// Sự kiện & Thử thách Theo Mùa (Đợt 3) — trang quản trị cho ADMIN:
// tạo chiến dịch giới hạn thời gian (vd "Tuần lễ Vui Toán") KHÔNG cần
// sửa code: tên, cửa sổ thời gian, phạm vi (toàn trường / theo khối lớp)
// và chuỗi cột mốc nhiệm vụ kèm phần thưởng giới hạn.
//
// Trung thực theo dữ liệu thật:
//  · Loại nhiệm vụ CHỈ gồm những gì server đo được từ lịch sử ván chơi:
//    số ván hoàn thành / số ván theo chủ đề / tổng XP. KHÔNG có nhiệm vụ
//    "tích lũy Sao/coin" vì hệ thống không ghi sổ sao/coin theo từng ván
//    (ghi chú này cũng hiện ngay trong form).
//  · Phần thưởng CHỈ gồm Huy hiệu (ghi vào user_badges) và Hạt giống
//    cây quý (chọn từ danh mục cây thật). KHÔNG có Khung avatar — hệ
//    avatar chưa có loại "khung" lẫn đường hiển thị khung.
//  · Bật/tắt có hiệu lực ngay ở lần tải tiếp theo phía học sinh; sự kiện
//    kết thúc được server tự tổng kết (trao thưởng + chốt bảng xếp
//    hạng), admin cũng bấm tổng kết tay được khi đã qua giờ kết thúc.

import { useCallback, useEffect, useState } from "react";
import { CalendarRange, Flag, Pencil, Plus, Power, Trash2, Trophy } from "lucide-react";
import { BulkDeleteBar, Checkbox, ConfirmModal, Loader, Modal, Button, Input, Select } from "../../components/ui";
import { useBulkSelection, bulkInChunks } from "../../lib/hooks.js";
import RangePagination from "../../components/RangePagination.jsx";
import { useRangePager } from "../../hooks/useRangePager.js";
import { eventService, gardenService } from "../../services/api.js";
import { formatDateTimeVN } from "../../lib/formatVi.js";

const QUEST_TYPE_OPTIONS = [
  { value: "plays", label: "Số ván hoàn thành" },
  { value: "topic_plays", label: "Số ván theo chủ đề" },
  { value: "xp", label: "Tổng XP" },
];
const questTypeLabel = (t) => QUEST_TYPE_OPTIONS.find((o) => o.value === t)?.label || t;

const emptyQuestForm = () => ({
  id: null,
  title: "",
  type: "plays",
  target: 5,
  topicKey: "",
  rewardKind: "badge",
  badgeName: "",
  badgeIcon: "🏅",
  plantTypeId: "",
});
const emptyForm = () => ({
  name: "",
  description: "",
  startsAt: "",
  endsAt: "",
  scopeType: "all",
  grades: [],
  enabled: true,
  quests: [emptyQuestForm()],
});

/** ISO → giá trị cho input datetime-local (giờ địa phương). */
function toLocalInput(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
const fmtDateTime = (iso) => {
  if (!iso) return "—";
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "—" : formatDateTimeVN(d);
};

function eventStatus(ev, nowMs) {
  if (ev.finalizedAt) return { key: "finalized", label: "Đã tổng kết", cls: "event__cls admin-bg-surface" };
  if (!ev.enabled) return { key: "off", label: "Đang tắt", cls: "event__cls--2 admin-bg-surface admin-accent-surface" };
  if (nowMs < new Date(ev.startsAt).getTime()) return { key: "upcoming", label: "Sắp diễn ra", cls: "event__cls--3 admin-bg-surface admin-accent-surface" };
  if (nowMs > new Date(ev.endsAt).getTime()) return { key: "ended", label: "Đã kết thúc · chờ tổng kết", cls: "event__cls--4 admin-bg-surface admin-accent-surface" };
  return { key: "running", label: "Đang diễn ra", cls: "event__cls--5 admin-bg-surface admin-accent-surface" };
}

function formFromEvent(ev) {
  return {
    name: ev.name || "",
    description: ev.description || "",
    startsAt: toLocalInput(ev.startsAt),
    endsAt: toLocalInput(ev.endsAt),
    scopeType: ev.scope?.type === "grades" ? "grades" : "all",
    grades: ev.scope?.grades || [],
    enabled: ev.enabled !== false,
    quests: (ev.quests || []).map((q) => ({
      id: q.id,
      title: q.title || "",
      type: q.type || "plays",
      target: q.target || 1,
      topicKey: q.topicKey || "",
      rewardKind: q.reward?.kind === "seed" ? "seed" : "badge",
      badgeName: q.reward?.name || "",
      badgeIcon: q.reward?.icon || "🏅",
      plantTypeId: q.reward?.plantTypeId || "",
    })),
  };
}

function formToBody(f) {
  return {
    name: f.name.trim(),
    description: f.description.trim(),
    startsAt: f.startsAt ? new Date(f.startsAt).toISOString() : "",
    endsAt: f.endsAt ? new Date(f.endsAt).toISOString() : "",
    scope: f.scopeType === "grades" ? { type: "grades", grades: f.grades } : { type: "all" },
    enabled: f.enabled,
    quests: f.quests.map((q) => ({
      ...(q.id ? { id: q.id } : {}),
      title: q.title.trim(),
      type: q.type,
      target: Number(q.target) || 0,
      ...(q.type === "topic_plays" ? { topicKey: q.topicKey } : {}),
      reward:
        q.rewardKind === "seed"
          ? { kind: "seed", plantTypeId: q.plantTypeId }
          : { kind: "badge", name: q.badgeName.trim(), icon: q.badgeIcon || "🏅" },
    })),
  };
}

export default function EventManagement({ showToast }) {
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [topics, setTopics] = useState([]);
  const [plantTypes, setPlantTypes] = useState([]);
  const pager = useRangePager(total, 10);

  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  const [deleteTarget, setDeleteTarget] = useState(null);

  // Chọn nhiều: xóa hàng loạt + Bật/Tắt hàng loạt (bulk /events/admin).
  const sel = useBulkSelection();
  const [bulkBusy, setBulkBusy] = useState(false);
  const reportBulk = (r, okLabel, okKey) => {
    const parts = [];
    if (r[okKey]?.length) parts.push(`${okLabel} ${r[okKey].length} sự kiện`);
    if (r.failed.length) parts.push(`${r.failed.length} không thực hiện được`);
    showToast?.(parts.join("; ") || "Không có gì thay đổi", r.failed.length && !r[okKey]?.length ? "error" : undefined);
  };
  const doBulkRemove = async () => {
    if (!sel.count) return;
    setBulkBusy(true);
    try {
      const r = await bulkInChunks(sel.selected, (ids) => eventService.bulkRemove(ids));
      reportBulk(r, "Đã xoá", "deleted");
      sel.clear(); refresh();
    } catch (e) { showToast?.(e.message || "Không thể xóa hàng loạt", "error"); }
    finally { setBulkBusy(false); }
  };
  const doBulkEnabled = (enabled) => async () => {
    if (!sel.count) return;
    setBulkBusy(true);
    try {
      const r = await bulkInChunks(sel.selected, (ids) => eventService.bulkUpdate(ids, { enabled }));
      reportBulk(r, enabled ? "Đã bật" : "Đã tắt", "updated");
      sel.clear(); refresh();
    } catch (e) { showToast?.(e.message || "Không thể cập nhật hàng loạt", "error"); }
    finally { setBulkBusy(false); }
  };
  const [finalizeTarget, setFinalizeTarget] = useState(null);
  const [board, setBoard] = useState(null); // { event, leaderboard } | null
  const [nowMs] = useState(() => Date.now());

  // Nạp danh sách theo đoạn from/to hiện tại (mẫu KnowledgeHeatmapPage:
  // fetch trong effect với cờ cancelled, setState trong callback async).
  // Các thao tác ghi xong thì bump refreshTick để effect nạp lại.
  const [refreshTick, setRefreshTick] = useState(0);
  const refresh = useCallback(() => setRefreshTick((t) => t + 1), []);
  const rangeFrom = pager.range.from;
  const rangeTo = pager.range.to;
  useEffect(() => {
    let cancelled = false;
    eventService
      .listAdmin({ from: rangeFrom, to: rangeTo })
      .then((res) => {
        if (cancelled) return;
        setItems(res.items || []);
        setTotal(res.total || 0);
        setLoading(false);
      })
      .catch((e) => {
        if (cancelled) return;
        showToast?.(e.message || "Không tải được danh sách sự kiện", "error");
        setLoading(false);
      });
    return () => { cancelled = true; };
  }, [rangeFrom, rangeTo, refreshTick, showToast]);

  // Dữ liệu cho form: chủ đề THẬT từ games + danh mục cây THẬT.
  useEffect(() => {
    eventService.topics().then((t) => setTopics(Array.isArray(t) ? t : [])).catch(() => setTopics([]));
    gardenService.getPlantTypes().then((t) => setPlantTypes(Array.isArray(t) ? t : [])).catch(() => setPlantTypes([]));
  }, []);

  const openCreate = () => {
    setEditingId(null);
    setForm(emptyForm());
    setFormError("");
    setFormOpen(true);
  };
  const openEdit = (ev) => {
    setEditingId(ev.id);
    setForm(formFromEvent(ev));
    setFormError("");
    setFormOpen(true);
  };

  const save = async () => {
    setFormError("");
    setSaving(true);
    try {
      const body = formToBody(form);
      if (editingId) await eventService.update(editingId, body);
      else await eventService.create(body);
      showToast?.(editingId ? "Đã lưu sự kiện" : "Đã tạo sự kiện", "success");
      setFormOpen(false);
      refresh();
    } catch (e) {
      setFormError(e.message || "Không lưu được sự kiện");
    } finally {
      setSaving(false);
    }
  };

  const toggleEnabled = async (ev) => {
    try {
      await eventService.setEnabled(ev.id, !ev.enabled);
      showToast?.(!ev.enabled ? `Đã bật "${ev.name}"` : `Đã tắt "${ev.name}"`, "success");
      refresh();
    } catch (e) {
      showToast?.(e.message || "Không đổi được trạng thái sự kiện", "error");
    }
  };

  const doDelete = async () => {
    if (!deleteTarget) return;
    try {
      await eventService.remove(deleteTarget.id);
      showToast?.(`Đã xoá sự kiện "${deleteTarget.name}"`, "success");
      setDeleteTarget(null);
      refresh();
    } catch (e) {
      showToast?.(e.message || "Không xoá được sự kiện", "error");
    }
  };

  const doFinalize = async () => {
    if (!finalizeTarget) return;
    try {
      const r = await eventService.finalize(finalizeTarget.id);
      showToast?.(`Đã tổng kết "${finalizeTarget.name}" — trao thêm ${r?.grantedCount ?? 0} phần thưởng`, "success");
      setFinalizeTarget(null);
      refresh();
    } catch (e) {
      showToast?.(e.message || "Không tổng kết được sự kiện", "error");
    }
  };

  const openBoard = async (ev) => {
    try {
      const r = await eventService.leaderboard(ev.id);
      setBoard(r);
    } catch (e) {
      showToast?.(e.message || "Không tải được bảng xếp hạng", "error");
    }
  };

  const setQuest = (idx, patch) =>
    setForm((f) => ({ ...f, quests: f.quests.map((q, i) => (i === idx ? { ...q, ...patch } : q)) }));

  const plantName = (id) => plantTypes.find((p) => p.id === id)?.name || id;

  return (
    <div className="event__block">
      <div className="event__block--2 edu-page-head-row">
        <div className="edu-page-title__text">
          <h1 className="event__title admin-flex-row">
            <CalendarRange className="event__calendar-range" /> Sự kiện & thử thách theo mùa
          </h1>
          <p className="event__text edu-page-subtitle">
            Tạo chiến dịch giới hạn thời gian với chuỗi cột mốc nhiệm vụ — tiến độ của học sinh được tính từ
            lịch sử ván chơi thật, phần thưởng (huy hiệu / hạt giống cây quý) trao tự động khi đạt mốc và khi
            sự kiện kết thúc.
          </p>
        </div>
        <Button
          type="button"
          onClick={openCreate}
          className="event__button admin-flat-shadow admin-white-text admin-bg-surface admin-accent-surface"
        >
          <Plus className="event__plus" /> Tạo sự kiện
        </Button>
      </div>

      {loading ? (
        <div className="event__layout admin-flex-row"><Loader /></div>
      ) : items.length === 0 ? (
        <div className="event__panel admin-bg-surface">
          Chưa có sự kiện nào. Bấm “Tạo sự kiện” để mở chiến dịch đầu tiên.
        </div>
      ) : (
        <div className="event__block--3">
          <BulkDeleteBar count={sel.count} itemLabel="sự kiện" deleting={bulkBusy}
            onDeleteSelected={doBulkRemove} onClear={sel.clear}
            actions={[
              { key: "on", label: "Bật", onAction: doBulkEnabled(true) },
              { key: "off", label: "Tắt", onAction: doBulkEnabled(false) },
            ]} />
          <label className="event__label admin-muted-text admin-flex-row">
            <Checkbox checked={sel.allSelected(items.map((e) => e.id))} onChange={() => sel.toggleAll(items.map((e) => e.id))} />
            Chọn tất cả sự kiện đang hiển thị
          </label>
          {items.map((ev) => {
            const st = eventStatus(ev, nowMs);
            return (
              <div key={ev.id} className="event__panel--2 admin-flat-shadow admin-bg-surface">
                <div className="event__layout--2 admin-flex-row">
                  <Checkbox checked={sel.isSelected(ev.id)} onChange={() => sel.toggle(ev.id)} />
                  <div className="event__block--4 admin-flex-grow admin-min-width-zero">
                    <div className="event__layout--3 admin-flex-row">
                      <h2 className="event__section-title">{ev.name}</h2>
                      <span className={`event__text--2 admin-pill ${st.cls}`}>{st.label}</span>
                    </div>
                    {ev.description && <p className="event__text--3">{ev.description}</p>}
                    <p className="event__text--4">
                      {fmtDateTime(ev.startsAt)} → {fmtDateTime(ev.endsAt)} ·{" "}
                      {ev.scope?.type === "grades" ? `Khối ${(ev.scope.grades || []).join(", ")}` : "Toàn trường"} ·{" "}
                      {(ev.quests || []).length} cột mốc
                    </p>
                  </div>
                  <div className="event__layout--4 admin-flex-row">
                    <Button type="button" onClick={() => openBoard(ev)} className="event__button--2 admin-bg-surface admin-accent-surface">
                      <Trophy className="event__trophy" /> Xếp hạng
                    </Button>
                    {st.key === "ended" && (
                      <Button type="button" onClick={() => setFinalizeTarget(ev)} className="event__button--3 admin-bg-surface admin-accent-surface">
                        <Flag className="event__flag" /> Tổng kết
                      </Button>
                    )}
                    <Button type="button" onClick={() => toggleEnabled(ev)} className={`event__button--4 ${ev.enabled ? "event__button--5 admin-bg-surface admin-accent-surface" : "event__button--6 admin-bg-surface"}`}>
                      <Power className="event__power" /> {ev.enabled ? "Đang bật" : "Đang tắt"}
                    </Button>
                    <Button type="button" onClick={() => openEdit(ev)} className="event__button--7 admin-bg-surface admin-accent-surface">
                      <Pencil className="event__pencil" /> Sửa
                    </Button>
                    <Button type="button" onClick={() => setDeleteTarget(ev)} className="event__button--8 admin-bg-surface admin-accent-surface">
                      <Trash2 className="event__trash2" /> Xoá
                    </Button>
                  </div>
                </div>
                <div className="event__grid">
                  {(ev.quests || []).map((q) => (
                    <div key={q.id} className="event__panel--3 admin-bg-surface">
                      <span className="event__text--5">{q.title}</span>
                      <span className="event__text--6"> — {questTypeLabel(q.type)}: {q.target}{q.type === "topic_plays" && q.topicKey ? ` · chủ đề “${q.topicKey}”` : ""}</span>
                      <span className="event__text--7">
                        {q.reward?.kind === "seed" ? (
                          <>Thưởng: hạt giống {plantName(q.reward.plantTypeId)}</>
                        ) : (
                          <>Thưởng: huy hiệu {q.reward?.icon || "🏅"} {q.reward?.name || ""}</>
                        )}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
          <RangePagination {...pager.props} />
        </div>
      )}

      {/* ── Form tạo/sửa ─────────────────────────────────────────── */}
      {formOpen && (
        <Modal onClose={() => setFormOpen(false)} wide>
          <div className="event__block--5">
            <h2 className="event__section-title--2">{editingId ? "Sửa sự kiện" : "Tạo sự kiện mới"}</h2>
            {formError && <div className="event__panel--4 admin-bg-surface admin-accent-surface">{formError}</div>}
            <div className="event__block--3">
              <label className="event__label--2">
                <span className="event__text--8">Tên sự kiện *</span>
                <Input variant="plain" eventChange className="event__field" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Tuần lễ Vui Toán" />
              </label>
              <label className="event__label--2">
                <span className="event__text--8">Mô tả</span>
                <Input type="textarea" variant="plain" eventChange className="event__textarea" rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </label>
              <div className="event__grid--2">
                <label className="event__label--2">
                  <span className="event__text--8">Bắt đầu *</span>
                  <Input variant="plain" eventChange type="datetime-local" className="event__field" value={form.startsAt} onChange={(e) => setForm({ ...form, startsAt: e.target.value })} />
                </label>
                <label className="event__label--2">
                  <span className="event__text--8">Kết thúc *</span>
                  <Input variant="plain" eventChange type="datetime-local" className="event__field" value={form.endsAt} onChange={(e) => setForm({ ...form, endsAt: e.target.value })} />
                </label>
              </div>
              <div>
                <span className="event__text--8">Phạm vi áp dụng</span>
                <div className="event__layout--5 admin-flex-row">
                  {[["all", "Toàn trường"], ["grades", "Theo khối lớp"]].map(([v, label]) => (
                    <Button key={v} type="button" onClick={() => setForm({ ...form, scopeType: v })} className={`event__button--9 ${form.scopeType === v ? "event__button--10 admin-white-text admin-bg-surface admin-accent-surface" : "event__button--11 admin-bg-surface"}`}>
                      {label}
                    </Button>
                  ))}
                </div>
                {form.scopeType === "grades" && (
                  <div className="event__layout--6 admin-flex-row">
                    {[1, 2, 3, 4, 5].map((g) => (
                      <Button
                        key={g}
                        type="button"
                        onClick={() => setForm((f) => ({ ...f, grades: f.grades.includes(g) ? f.grades.filter((x) => x !== g) : [...f.grades, g].sort() }))}
                        className={`event__button--12 ${form.grades.includes(g) ? "event__button--13 admin-white-text admin-bg-surface admin-accent-surface" : "event__button--14 admin-bg-surface"}`}
                      >
                        {g}
                      </Button>
                    ))}
                    <span className="event__text--9">Khối của học sinh suy từ mã tuổi trong hồ sơ.</span>
                  </div>
                )}
              </div>

              <div>
                <div className="event__layout--7 admin-flex-row">
                  <span className="event__text--8">Chuỗi cột mốc nhiệm vụ *</span>
                  <Button type="button" onClick={() => setForm((f) => ({ ...f, quests: [...f.quests, emptyQuestForm()] }))} className="event__button--15">
                    <Plus className="event__plus" /> Thêm cột mốc
                  </Button>
                </div>
                <p className="event__text--4">
                  Chỉ có loại nhiệm vụ đo được từ lịch sử ván chơi thật. Không có nhiệm vụ “tích lũy Sao/coin”
                  (hệ thống không ghi sổ sao/coin theo từng ván) và không có thưởng Khung avatar (hệ avatar
                  chưa có loại khung) — tránh hứa phần thưởng không trao được thật.
                </p>
                <div className="event__block--6">
                  {form.quests.map((q, idx) => (
                    <div key={idx} className="event__panel--5 admin-bg-surface">
                      <div className="event__layout--8 admin-flex-row">
                        <Input variant="plain" eventChange className="event__field--2 admin-flex-grow" placeholder={`Tên cột mốc ${idx + 1}`} value={q.title} onChange={(e) => setQuest(idx, { title: e.target.value })} />
                        {form.quests.length > 1 && (
                          <Button type="button" onClick={() => setForm((f) => ({ ...f, quests: f.quests.filter((_, i) => i !== idx) }))} className="event__button--16" aria-label="Xoá cột mốc">
                            <Trash2 className="event__trash2" />
                          </Button>
                        )}
                      </div>
                      <div className="event__grid--3">
                        <Select variant="plain" eventChange className="event__select" value={q.type} onChange={(e) => setQuest(idx, { type: e.target.value })}>
                          {QUEST_TYPE_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                        </Select>
                        <Input variant="plain" eventChange type="number" min={1} className="event__field--3" value={q.target} onChange={(e) => setQuest(idx, { target: e.target.value })} placeholder="Chỉ tiêu" />
                      </div>
                      {q.type === "topic_plays" && (
                        <Select variant="plain" eventChange className="event__select--2" value={q.topicKey} onChange={(e) => setQuest(idx, { topicKey: e.target.value })}>
                          <option value="">— Chọn chủ đề (từ các trò chơi hiện có) —</option>
                          {topics.map((t) => <option key={t} value={t}>{t}</option>)}
                        </Select>
                      )}
                      <div className="event__layout--3 admin-flex-row">
                        <Select variant="plain" eventChange className="event__select" value={q.rewardKind} onChange={(e) => setQuest(idx, { rewardKind: e.target.value })}>
                          <option value="badge">Thưởng: Huy hiệu</option>
                          <option value="seed">Thưởng: Hạt giống cây</option>
                        </Select>
                        {q.rewardKind === "badge" ? (
                          <>
                            <Input variant="plain" eventChange className="event__field--4" value={q.badgeIcon} onChange={(e) => setQuest(idx, { badgeIcon: e.target.value })} aria-label="Icon huy hiệu" />
                            <Input variant="plain" eventChange className="event__field--5 admin-flex-grow" placeholder="Tên huy hiệu" value={q.badgeName} onChange={(e) => setQuest(idx, { badgeName: e.target.value })} />
                          </>
                        ) : (
                          <Select variant="plain" eventChange className="event__select--3 admin-flex-grow" value={q.plantTypeId} onChange={(e) => setQuest(idx, { plantTypeId: e.target.value })}>
                            <option value="">— Chọn loại cây trong danh mục —</option>
                            {plantTypes.map((p) => <option key={p.id} value={p.id}>{p.icon || "🌱"} {p.name}{p.rarity ? ` (${p.rarity})` : ""}</option>)}
                          </Select>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <label className="event__label--3 admin-flex-row">
                <Input variant="plain" eventChange type="checkbox" checked={form.enabled} onChange={(e) => setForm({ ...form, enabled: e.target.checked })} className="event__field--6" />
                <span className="event__text--10">Bật sự kiện ngay (học sinh thấy ở lần tải trang tiếp theo)</span>
              </label>
            </div>
            <div className="event__layout--9 admin-flex-row">
              <Button type="button" onClick={() => setFormOpen(false)} className="event__button--17 admin-bg-surface">Huỷ</Button>
              <Button type="button" onClick={save} disabled={saving} className="event__button--18 admin-white-text admin-bg-surface admin-accent-surface">
                {saving ? "Đang lưu…" : editingId ? "Lưu thay đổi" : "Tạo sự kiện"}
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {/* ── Bảng xếp hạng ──────────────────────────────────────── */}
      {board && (
        <Modal onClose={() => setBoard(null)}>
          <div className="event__block--7">
            <h2 className="event__section-title--3 admin-flex-row">
              <Trophy className="event__trophy--2" /> Bảng xếp hạng — {board.event?.name}
            </h2>
            <p className="event__text--4">
              {board.event?.finalizedAt ? `Đã chốt lúc tổng kết (${fmtDateTime(board.event.finalizedAt)}).` : "Đang tính trực tiếp từ lịch sử ván chơi trong cửa sổ sự kiện."}
            </p>
            {(board.leaderboard || []).length === 0 ? (
              <p className="event__text--11">Chưa có học sinh nào có hoạt động trong sự kiện này.</p>
            ) : (
              <div className="event__block--8"><table className="event__table">
                <thead>
                  <tr className="event__table-row">
                    <th className="event__header-cell">#</th><th className="event__header-cell">Học sinh</th>
                    <th className="event__header-cell--2">Cột mốc đạt</th><th className="event__header-cell--2">XP</th><th className="event__header-cell--3">Ván</th>
                  </tr>
                </thead>
                <tbody>
                  {board.leaderboard.map((r) => (
                    <tr key={r.userId} className="event__table-row--2">
                      <td className="event__cell">{r.rank}</td>
                      <td className="event__cell--2">{r.name}</td>
                      <td className="event__cell--3">{r.questsCompleted}</td>
                      <td className="event__cell--3">{r.xp}</td>
                      <td className="event__cell--4">{r.plays}</td>
                    </tr>
                  ))}
                </tbody>
              </table></div>
            )}
            <div className="event__layout--10 admin-flex-row">
              <Button type="button" onClick={() => setBoard(null)} className="event__button--17 admin-bg-surface">Đóng</Button>
            </div>
          </div>
        </Modal>
      )}

      {deleteTarget && (
        <ConfirmModal
          open
          title="Xoá sự kiện"
          message={`Xoá hẳn sự kiện "${deleteTarget.name}"? Sổ phần thưởng đã trao của sự kiện này cũng bị xoá (huy hiệu/hạt đã vào tài khoản học sinh thì giữ nguyên).`}
          onConfirm={doDelete}
          onClose={() => setDeleteTarget(null)}
        />
      )}
      {finalizeTarget && (
        <ConfirmModal
          open
          title="Tổng kết sự kiện"
          message={`Tổng kết "${finalizeTarget.name}" ngay? Server sẽ trao nốt phần thưởng cho học sinh đã đạt mốc mà chưa nhận và chốt bảng xếp hạng. Sau khi tổng kết, không sửa được thời gian/phạm vi/cột mốc nữa.`}
          confirmLabel="Tổng kết"
          danger={false}
          onConfirm={doFinalize}
          onClose={() => setFinalizeTarget(null)}
        />
      )}
    </div>
  );
}
