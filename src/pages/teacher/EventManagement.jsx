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
import { BulkDeleteBar, Checkbox, ConfirmModal, Loader, Modal } from "../../components/ui";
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
  if (ev.finalizedAt) return { key: "finalized", label: "Đã tổng kết", cls: "edu-bg-slate-200 edu-text-slate-700" };
  if (!ev.enabled) return { key: "off", label: "Đang tắt", cls: "edu-bg-rose-100 edu-text-rose-700" };
  if (nowMs < new Date(ev.startsAt).getTime()) return { key: "upcoming", label: "Sắp diễn ra", cls: "edu-bg-sky-100 edu-text-sky-700" };
  if (nowMs > new Date(ev.endsAt).getTime()) return { key: "ended", label: "Đã kết thúc · chờ tổng kết", cls: "edu-bg-amber-100 edu-text-amber-700" };
  return { key: "running", label: "Đang diễn ra", cls: "edu-bg-emerald-100 edu-text-emerald-700" };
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
    <div className="edu-p-4 edu-md-p-6 edu-max-w-6xl edu-mx-auto">
      <div className="edu-page-head-row edu-mb-4">
        <div className="edu-page-title__text">
          <h1 className="edu-text-xl edu-md-text-2xl edu-font-bold edu-text-ink edu-flex edu-items-center edu-gap-2">
            <CalendarRange className="edu-w-6 edu-h-6 edu-text-gold" /> Sự kiện & thử thách theo mùa
          </h1>
          <p className="edu-page-subtitle edu-text-sm edu-text-slate-500 edu-mt-1-cc2c9a">
            Tạo chiến dịch giới hạn thời gian với chuỗi cột mốc nhiệm vụ — tiến độ của học sinh được tính từ
            lịch sử ván chơi thật, phần thưởng (huy hiệu / hạt giống cây quý) trao tự động khi đạt mốc và khi
            sự kiện kết thúc.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="edu-inline-flex edu-items-center edu-gap-1-5 edu-px-4 edu-py-2 edu-rounded-xl edu-bg-gold edu-text-white edu-font-semibold edu-shadow edu-hover-opacity-90"
        >
          <Plus className="edu-w-4 edu-h-4" /> Tạo sự kiện
        </button>
      </div>

      {loading ? (
        <div className="edu-flex edu-justify-center edu-py-16"><Loader /></div>
      ) : items.length === 0 ? (
        <div className="edu-rounded-2xl edu-border edu-border-dashed edu-border-slate-300 edu-bg-white-60 edu-p-10 edu-text-center edu-text-slate-500">
          Chưa có sự kiện nào. Bấm “Tạo sự kiện” để mở chiến dịch đầu tiên.
        </div>
      ) : (
        <div className="edu-space-y-3">
          <BulkDeleteBar count={sel.count} itemLabel="sự kiện" deleting={bulkBusy}
            onDeleteSelected={doBulkRemove} onClear={sel.clear}
            actions={[
              { key: "on", label: "Bật", onAction: doBulkEnabled(true) },
              { key: "off", label: "Tắt", onAction: doBulkEnabled(false) },
            ]} />
          <label className="edu-flex edu-items-center edu-gap-2 edu-text-sm edu-font-body edu-text-ink-70 edu-cursor-pointer">
            <Checkbox checked={sel.allSelected(items.map((e) => e.id))} onChange={() => sel.toggleAll(items.map((e) => e.id))} />
            Chọn tất cả sự kiện đang hiển thị
          </label>
          {items.map((ev) => {
            const st = eventStatus(ev, nowMs);
            return (
              <div key={ev.id} className="edu-rounded-2xl edu-border edu-border-slate-200 edu-bg-white edu-p-4 edu-shadow-sm">
                <div className="edu-flex edu-flex-wrap edu-items-start edu-justify-between edu-gap-3">
                  <Checkbox checked={sel.isSelected(ev.id)} onChange={() => sel.toggle(ev.id)} />
                  <div className="edu-min-w-0-179d12 edu-flex-1">
                    <div className="edu-flex edu-flex-wrap edu-items-center edu-gap-2">
                      <h2 className="edu-font-bold edu-text-ink">{ev.name}</h2>
                      <span className={`edu-text-xs edu-font-semibold edu-px-2 edu-py-0-5 edu-rounded-full ${st.cls}`}>{st.label}</span>
                    </div>
                    {ev.description && <p className="edu-text-sm edu-text-slate-500 edu-mt-0-5-f8e47d">{ev.description}</p>}
                    <p className="edu-text-xs edu-text-slate-400 edu-mt-1-cc2c9a">
                      {fmtDateTime(ev.startsAt)} → {fmtDateTime(ev.endsAt)} ·{" "}
                      {ev.scope?.type === "grades" ? `Khối ${(ev.scope.grades || []).join(", ")}` : "Toàn trường"} ·{" "}
                      {(ev.quests || []).length} cột mốc
                    </p>
                  </div>
                  <div className="edu-flex edu-flex-wrap edu-items-center edu-gap-1-5">
                    <button type="button" onClick={() => openBoard(ev)} className="edu-inline-flex edu-items-center edu-gap-1 edu-px-3 edu-py-1-5 edu-rounded-lg edu-bg-amber-50 edu-text-amber-700 edu-text-sm edu-font-semibold edu-hover-bg-amber-100">
                      <Trophy className="edu-w-4 edu-h-4" /> Xếp hạng
                    </button>
                    {st.key === "ended" && (
                      <button type="button" onClick={() => setFinalizeTarget(ev)} className="edu-inline-flex edu-items-center edu-gap-1 edu-px-3 edu-py-1-5 edu-rounded-lg edu-bg-violet-50 edu-text-violet-700 edu-text-sm edu-font-semibold edu-hover-bg-violet-100">
                        <Flag className="edu-w-4 edu-h-4" /> Tổng kết
                      </button>
                    )}
                    <button type="button" onClick={() => toggleEnabled(ev)} className={`edu-inline-flex edu-items-center edu-gap-1 edu-px-3 edu-py-1-5 edu-rounded-lg edu-text-sm edu-font-semibold ${ev.enabled ? "edu-bg-emerald-50 edu-text-emerald-700 edu-hover-bg-emerald-100" : "edu-bg-slate-100 edu-text-slate-500 edu-hover-bg-slate-200"}`}>
                      <Power className="edu-w-4 edu-h-4" /> {ev.enabled ? "Đang bật" : "Đang tắt"}
                    </button>
                    <button type="button" onClick={() => openEdit(ev)} className="edu-inline-flex edu-items-center edu-gap-1 edu-px-3 edu-py-1-5 edu-rounded-lg edu-bg-sky-50 edu-text-sky-700 edu-text-sm edu-font-semibold edu-hover-bg-sky-100">
                      <Pencil className="edu-w-4 edu-h-4" /> Sửa
                    </button>
                    <button type="button" onClick={() => setDeleteTarget(ev)} className="edu-inline-flex edu-items-center edu-gap-1 edu-px-3 edu-py-1-5 edu-rounded-lg edu-bg-rose-50 edu-text-rose-600 edu-text-sm edu-font-semibold edu-hover-bg-rose-100">
                      <Trash2 className="edu-w-4 edu-h-4" /> Xoá
                    </button>
                  </div>
                </div>
                <div className="edu-mt-3 edu-grid edu-gap-2 edu-md-grid-cols-2">
                  {(ev.quests || []).map((q) => (
                    <div key={q.id} className="edu-rounded-xl edu-bg-slate-50 edu-border edu-border-slate-100 edu-px-3 edu-py-2 edu-text-sm">
                      <span className="edu-font-semibold edu-text-ink">{q.title}</span>
                      <span className="edu-text-slate-500"> — {questTypeLabel(q.type)}: {q.target}{q.type === "topic_plays" && q.topicKey ? ` · chủ đề “${q.topicKey}”` : ""}</span>
                      <span className="edu-block edu-text-xs edu-text-slate-400 edu-mt-0-5-f8e47d">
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
          <div className="edu-p-5 edu-max-h-85vh edu-overflow-y-auto">
            <h2 className="edu-text-lg edu-font-bold edu-text-ink edu-mb-4">{editingId ? "Sửa sự kiện" : "Tạo sự kiện mới"}</h2>
            {formError && <div className="edu-mb-3 edu-rounded-xl edu-bg-rose-50 edu-border edu-border-rose-200 edu-text-rose-700 edu-text-sm edu-px-3 edu-py-2">{formError}</div>}
            <div className="edu-space-y-3">
              <label className="edu-block">
                <span className="edu-text-sm edu-font-semibold edu-text-ink">Tên sự kiện *</span>
                <input className="edu-mt-1-cc2c9a edu-w-full edu-rounded-xl edu-border edu-border-slate-300 edu-px-3 edu-py-2" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Tuần lễ Vui Toán" />
              </label>
              <label className="edu-block">
                <span className="edu-text-sm edu-font-semibold edu-text-ink">Mô tả</span>
                <textarea className="edu-mt-1-cc2c9a edu-w-full edu-rounded-xl edu-border edu-border-slate-300 edu-px-3 edu-py-2" rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </label>
              <div className="edu-grid edu-grid-cols-2 edu-gap-3">
                <label className="edu-block">
                  <span className="edu-text-sm edu-font-semibold edu-text-ink">Bắt đầu *</span>
                  <input type="datetime-local" className="edu-mt-1-cc2c9a edu-w-full edu-rounded-xl edu-border edu-border-slate-300 edu-px-3 edu-py-2" value={form.startsAt} onChange={(e) => setForm({ ...form, startsAt: e.target.value })} />
                </label>
                <label className="edu-block">
                  <span className="edu-text-sm edu-font-semibold edu-text-ink">Kết thúc *</span>
                  <input type="datetime-local" className="edu-mt-1-cc2c9a edu-w-full edu-rounded-xl edu-border edu-border-slate-300 edu-px-3 edu-py-2" value={form.endsAt} onChange={(e) => setForm({ ...form, endsAt: e.target.value })} />
                </label>
              </div>
              <div>
                <span className="edu-text-sm edu-font-semibold edu-text-ink">Phạm vi áp dụng</span>
                <div className="edu-mt-1-cc2c9a edu-flex edu-gap-2">
                  {[["all", "Toàn trường"], ["grades", "Theo khối lớp"]].map(([v, label]) => (
                    <button key={v} type="button" onClick={() => setForm({ ...form, scopeType: v })} className={`edu-px-3 edu-py-1-5 edu-rounded-lg edu-text-sm edu-font-semibold ${form.scopeType === v ? "edu-bg-gold edu-text-white" : "edu-bg-slate-100 edu-text-slate-600"}`}>
                      {label}
                    </button>
                  ))}
                </div>
                {form.scopeType === "grades" && (
                  <div className="edu-mt-2-2c9310 edu-flex edu-gap-2">
                    {[1, 2, 3, 4, 5].map((g) => (
                      <button
                        key={g}
                        type="button"
                        onClick={() => setForm((f) => ({ ...f, grades: f.grades.includes(g) ? f.grades.filter((x) => x !== g) : [...f.grades, g].sort() }))}
                        className={`edu-w-9 edu-h-9 edu-rounded-lg edu-font-bold ${form.grades.includes(g) ? "edu-bg-sky-500 edu-text-white" : "edu-bg-slate-100 edu-text-slate-500"}`}
                      >
                        {g}
                      </button>
                    ))}
                    <span className="edu-text-xs edu-text-slate-400 edu-self-center">Khối của học sinh suy từ mã tuổi trong hồ sơ.</span>
                  </div>
                )}
              </div>

              <div>
                <div className="edu-flex edu-items-center edu-justify-between">
                  <span className="edu-text-sm edu-font-semibold edu-text-ink">Chuỗi cột mốc nhiệm vụ *</span>
                  <button type="button" onClick={() => setForm((f) => ({ ...f, quests: [...f.quests, emptyQuestForm()] }))} className="edu-inline-flex edu-items-center edu-gap-1 edu-text-sm edu-font-semibold edu-text-sky-600 edu-hover-text-sky-700">
                    <Plus className="edu-w-4 edu-h-4" /> Thêm cột mốc
                  </button>
                </div>
                <p className="edu-text-xs edu-text-slate-400 edu-mt-1-cc2c9a">
                  Chỉ có loại nhiệm vụ đo được từ lịch sử ván chơi thật. Không có nhiệm vụ “tích lũy Sao/coin”
                  (hệ thống không ghi sổ sao/coin theo từng ván) và không có thưởng Khung avatar (hệ avatar
                  chưa có loại khung) — tránh hứa phần thưởng không trao được thật.
                </p>
                <div className="edu-space-y-3 edu-mt-2-2c9310">
                  {form.quests.map((q, idx) => (
                    <div key={idx} className="edu-rounded-xl edu-border edu-border-slate-200 edu-bg-slate-50 edu-p-3 edu-space-y-2">
                      <div className="edu-flex edu-items-center edu-gap-2">
                        <input className="edu-flex-1 edu-rounded-lg edu-border edu-border-slate-300 edu-px-2-5 edu-py-1-5 edu-text-sm" placeholder={`Tên cột mốc ${idx + 1}`} value={q.title} onChange={(e) => setQuest(idx, { title: e.target.value })} />
                        {form.quests.length > 1 && (
                          <button type="button" onClick={() => setForm((f) => ({ ...f, quests: f.quests.filter((_, i) => i !== idx) }))} className="edu-text-rose-500 edu-hover-text-rose-600" aria-label="Xoá cột mốc">
                            <Trash2 className="edu-w-4 edu-h-4" />
                          </button>
                        )}
                      </div>
                      <div className="edu-grid edu-grid-cols-2 edu-gap-2">
                        <select className="edu-rounded-lg edu-border edu-border-slate-300 edu-px-2-5 edu-py-1-5 edu-text-sm" value={q.type} onChange={(e) => setQuest(idx, { type: e.target.value })}>
                          {QUEST_TYPE_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                        </select>
                        <input type="number" min={1} className="edu-rounded-lg edu-border edu-border-slate-300 edu-px-2-5 edu-py-1-5 edu-text-sm" value={q.target} onChange={(e) => setQuest(idx, { target: e.target.value })} placeholder="Chỉ tiêu" />
                      </div>
                      {q.type === "topic_plays" && (
                        <select className="edu-w-full edu-rounded-lg edu-border edu-border-slate-300 edu-px-2-5 edu-py-1-5 edu-text-sm" value={q.topicKey} onChange={(e) => setQuest(idx, { topicKey: e.target.value })}>
                          <option value="">— Chọn chủ đề (từ các trò chơi hiện có) —</option>
                          {topics.map((t) => <option key={t} value={t}>{t}</option>)}
                        </select>
                      )}
                      <div className="edu-flex edu-flex-wrap edu-items-center edu-gap-2">
                        <select className="edu-rounded-lg edu-border edu-border-slate-300 edu-px-2-5 edu-py-1-5 edu-text-sm" value={q.rewardKind} onChange={(e) => setQuest(idx, { rewardKind: e.target.value })}>
                          <option value="badge">Thưởng: Huy hiệu</option>
                          <option value="seed">Thưởng: Hạt giống cây</option>
                        </select>
                        {q.rewardKind === "badge" ? (
                          <>
                            <input className="edu-w-16 edu-rounded-lg edu-border edu-border-slate-300 edu-px-2-5 edu-py-1-5 edu-text-sm edu-text-center" value={q.badgeIcon} onChange={(e) => setQuest(idx, { badgeIcon: e.target.value })} aria-label="Icon huy hiệu" />
                            <input className="edu-flex-1 edu-min-w-40 edu-rounded-lg edu-border edu-border-slate-300 edu-px-2-5 edu-py-1-5 edu-text-sm" placeholder="Tên huy hiệu" value={q.badgeName} onChange={(e) => setQuest(idx, { badgeName: e.target.value })} />
                          </>
                        ) : (
                          <select className="edu-flex-1 edu-min-w-40 edu-rounded-lg edu-border edu-border-slate-300 edu-px-2-5 edu-py-1-5 edu-text-sm" value={q.plantTypeId} onChange={(e) => setQuest(idx, { plantTypeId: e.target.value })}>
                            <option value="">— Chọn loại cây trong danh mục —</option>
                            {plantTypes.map((p) => <option key={p.id} value={p.id}>{p.icon || "🌱"} {p.name}{p.rarity ? ` (${p.rarity})` : ""}</option>)}
                          </select>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <label className="edu-flex edu-items-center edu-gap-2 edu-cursor-pointer edu-select-none">
                <input type="checkbox" checked={form.enabled} onChange={(e) => setForm({ ...form, enabled: e.target.checked })} className="edu-w-4 edu-h-4" />
                <span className="edu-text-sm edu-text-ink">Bật sự kiện ngay (học sinh thấy ở lần tải trang tiếp theo)</span>
              </label>
            </div>
            <div className="edu-mt-5 edu-flex edu-justify-end edu-gap-2">
              <button type="button" onClick={() => setFormOpen(false)} className="edu-px-4 edu-py-2 edu-rounded-xl edu-bg-slate-100 edu-text-slate-600 edu-font-semibold">Huỷ</button>
              <button type="button" onClick={save} disabled={saving} className="edu-px-4 edu-py-2 edu-rounded-xl edu-bg-gold edu-text-white edu-font-semibold edu-disabled-opacity-50">
                {saving ? "Đang lưu…" : editingId ? "Lưu thay đổi" : "Tạo sự kiện"}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* ── Bảng xếp hạng ──────────────────────────────────────── */}
      {board && (
        <Modal onClose={() => setBoard(null)}>
          <div className="edu-p-5">
            <h2 className="edu-text-lg edu-font-bold edu-text-ink edu-flex edu-items-center edu-gap-2">
              <Trophy className="edu-w-5 edu-h-5 edu-text-gold" /> Bảng xếp hạng — {board.event?.name}
            </h2>
            <p className="edu-text-xs edu-text-slate-400 edu-mt-1-cc2c9a">
              {board.event?.finalizedAt ? `Đã chốt lúc tổng kết (${fmtDateTime(board.event.finalizedAt)}).` : "Đang tính trực tiếp từ lịch sử ván chơi trong cửa sổ sự kiện."}
            </p>
            {(board.leaderboard || []).length === 0 ? (
              <p className="edu-text-sm edu-text-slate-500 edu-mt-4">Chưa có học sinh nào có hoạt động trong sự kiện này.</p>
            ) : (
              <div className="edu-overflow-x-auto"><table className="edu-w-full edu-min-w-520px edu-mt-3 edu-text-sm">
                <thead>
                  <tr className="edu-text-left edu-text-slate-400">
                    <th className="edu-py-1 edu-pr-2">#</th><th className="edu-py-1 edu-pr-2">Học sinh</th>
                    <th className="edu-py-1 edu-pr-2 edu-text-right">Cột mốc đạt</th><th className="edu-py-1 edu-pr-2 edu-text-right">XP</th><th className="edu-py-1 edu-text-right">Ván</th>
                  </tr>
                </thead>
                <tbody>
                  {board.leaderboard.map((r) => (
                    <tr key={r.userId} className="edu-border-t edu-border-slate-100">
                      <td className="edu-py-1-5 edu-pr-2 edu-font-bold edu-text-ink">{r.rank}</td>
                      <td className="edu-py-1-5 edu-pr-2">{r.name}</td>
                      <td className="edu-py-1-5 edu-pr-2 edu-text-right">{r.questsCompleted}</td>
                      <td className="edu-py-1-5 edu-pr-2 edu-text-right">{r.xp}</td>
                      <td className="edu-py-1-5 edu-text-right">{r.plays}</td>
                    </tr>
                  ))}
                </tbody>
              </table></div>
            )}
            <div className="edu-mt-4 edu-flex edu-justify-end">
              <button type="button" onClick={() => setBoard(null)} className="edu-px-4 edu-py-2 edu-rounded-xl edu-bg-slate-100 edu-text-slate-600 edu-font-semibold">Đóng</button>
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
