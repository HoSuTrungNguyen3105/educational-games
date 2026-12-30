import { useEffect, useState } from "react";
import { apiFetch, gardenService } from "../../services/api.js";
import { matchesQuery } from "../../lib/searchText.js";
import { rangeAll } from "../../lib/rangePagination.js";
import { CrudManagementPage, Modal, Field, Checkbox, Button, Input, Select } from "../../components/ui";
import { formatNumberVN } from "../../lib/formatVi.js";

// Trang Loại cây: logic danh sách/tìm kiếm/chọn nhiều/form nằm ở
// CrudManagementPage dùng chung (mode="client": nạp toàn bộ, lọc phía
// client) — ở đây chỉ khai cấu hình + form riêng (bảng màu, select).

const RARITY_OPTIONS = [
  { value: "common", label: "Thường" },
  { value: "rare", label: "Hiếm" },
  { value: "epic", label: "Sử thi" },
  { value: "legendary", label: "Huyền thoại" },
];

const PLANT_KINDS = [
  { value: "bloom", label: "Hoa (Bloom)" },
  { value: "fruitTree", label: "Cây trái (Fruit Tree)" },
  { value: "cactus", label: "Xương rồng (Cactus)" },
  { value: "bamboo", label: "Tre (Bamboo)" },
  { value: "vine", label: "Dây leo (Vine)" },
  { value: "aura", label: "Aura / Huyền thoại" },
];

const DEFAULT_PALETTE = { stem: "#5B8C3A", leaf: "#7CB342", leafDark: "#4C7A2A", accent: "#F4B93E", accentLight: "#FFE08A", accentDark: "#C97F17" };

const emptyForm = {
  id: "", name: "", icon: "sunflower", kind: "bloom", stages: 3,
  growthTime: 300000, harvestCoin: 20, seedPrice: 5, rarity: "common", spinChancePercent: 0,
  palette: { ...DEFAULT_PALETTE },
};

function formatMs(ms) {
  const s = Math.floor(ms / 1000);
  const m = Math.floor(s / 60);
  const h = Math.floor(m / 60);
  const d = Math.floor(h / 24);
  if (d > 0) return `${d}d ${h % 24}h`;
  if (h > 0) return `${h}h ${m % 60}m`;
  return `${m}m ${s % 60}s`;
}

const RARITY_COLORS = {
  common: { bg: "#EEF0EC", text: "#6B7264" },
  rare: { bg: "#E4EEFA", text: "#3D6FA8" },
  epic: { bg: "#F0E6FA", text: "#7A4EA8" },
  legendary: { bg: "#FCEFD6", text: "#B8791A" },
};
const rarityLabel = (t) => RARITY_OPTIONS.find((r) => r.value === t.rarity)?.label || t.rarity;
const kindLabel = (t) => PLANT_KINDS.find((k) => k.value === (t.kind || "bloom"))?.label || t.kind || "bloom";


// Panel admin set tỉ lệ % vòng quay hạt giống từng cây, tổng đúng 100%.
function SpinChancePanel({ showToast }) {
  const [types, setTypes] = useState([]);
  const [chances, setChances] = useState({});
  const [saving, setSaving] = useState(false);
  const load = async () => {
    try {
      const res = await gardenService.getPlantTypes();
      const list = res?.types || [];
      setTypes(list);
      setChances(Object.fromEntries(list.map((t) => [t.id, t.spinChancePercent ?? 0])));
    } catch { /* danh sách chính vẫn hiện lỗi riêng */ }
  };
  useEffect(() => { load(); }, []);
  const total = Math.round(Object.values(chances).reduce((sum, n) => sum + (Number(n) || 0), 0) * 100) / 100;
  const save = async () => {
    if (total !== 100) { showToast(`Tổng tỉ lệ phải đúng 100% (hiện ${total}%)`, "error"); return; }
    setSaving(true);
    try {
      await gardenService.updateSpinChances(chances);
      showToast("Đã lưu tỉ lệ vòng quay hạt giống!", "success");
      await load();
    } catch (e) { showToast(e?.message || "Lưu tỉ lệ không được", "error"); }
    finally { setSaving(false); }
  };
  if (!types.length) return null;
  return (
    <section className="plant-type__spin-chances">
      <h3 className="plant-type__spin-chances-title">🎡 Tỉ lệ vòng quay hạt giống</h3>
      <p className="plant-type__spin-chances-note">Học sinh quay vòng ở Khu vườn, trúng cây theo tỉ lệ này. Tổng phải đúng 100%.</p>
      <div className="plant-type__spin-chances-grid">
        {types.map((t) => (
          <label key={t.id} className="plant-type__spin-chances-item">
            <span>{t.name} <small>({t.seedPrice ?? 0} xu)</small></span>
            <span className="plant-type__spin-chances-input">
              <Input variant="plain" eventChange type="number" min="0" max="100" step="0.01"
                value={chances[t.id] ?? 0}
                onChange={(e) => setChances((prev) => ({ ...prev, [t.id]: e.target.value === "" ? "" : +e.target.value }))} />
              %
            </span>
          </label>
        ))}
      </div>
      <div className="plant-type__spin-chances-foot">
        <strong className={total === 100 ? "plant-type__spin-chances-total--ok" : "plant-type__spin-chances-total--bad"}>
          Tổng: {total}%{total === 100 ? " ✓" : " — cần đúng 100%"}
        </strong>
        <Button variant="primary" onClick={save} disabled={saving || total !== 100}>
          {saving ? "Đang lưu..." : "Lưu tỉ lệ vòng quay"}
        </Button>
      </div>
    </section>
  );
}

export default function PlantTypeManagement({ showToast }) {
  const inputCls = "plant-type__field note-card";
  return (
    <>
    <SpinChancePanel showToast={showToast} />
    <CrudManagementPage
      showToast={showToast}
      mode="client"
      perPage={12}
      title="Loại cây"
      subtitle="Khu vườn"
      viewKey="Danh sách loại cây"
      itemLabel="loại cây"
      tableTitle="Danh sách loại cây"
      tableCount="filtered"
      createLabel="+ Thêm loại cây"
      searchPlaceholder="Tìm loại cây"
      actions="text"
      emptyForm={emptyForm}
      fetchAll={async () => {
        // Tìm kiếm phía client trên toàn bộ loại cây → from/to "lấy tất cả";
        // có range thì server trả data là MẢNG types (không còn bọc { types }).
        const { from, to } = rangeAll();
        const res = await apiFetch(`/plant-types?from=${from}&to=${to}`, { _withPagination: true });
        return res?.data || [];
      }}
      filterItem={(t, query) => matchesQuery(query, t.name, t.id, t.kind, rarityLabel(t))}
      onSave={(form, editingId) => editingId
        ? apiFetch(`/plant-types/${editingId}`, { method: "PUT", body: form })
        : apiFetch("/plant-types", { method: "POST", body: form })}
      onRemove={(t) => apiFetch(`/plant-types/${t.id}`, { method: "DELETE" })}
      onBulkRemove={(ids) => gardenService.bulkRemovePlantTypes(ids)}
      toForm={(t) => ({
        id: t.id, name: t.name, icon: t.icon || "sunflower", kind: t.kind || "bloom",
        stages: t.stages || 3, growthTime: t.growthTime || 300000,
        harvestCoin: t.harvestCoin ?? 10, seedPrice: t.seedPrice ?? 5, spinChancePercent: t.spinChancePercent ?? 0,
        rarity: t.rarity || "common",
        palette: { ...DEFAULT_PALETTE, ...(t.palette || {}) },
      })}
      validate={(form) => {
        if (!form.id.trim() || !form.name.trim()) { showToast("Thiếu ID hoặc tên", "error"); return "Thiếu ID hoặc tên"; }
        if (!Number.isInteger(Number(form.harvestCoin)) || Number(form.harvestCoin) < 0 || Number(form.harvestCoin) > 5000) return "Xu thu hoạch tối đa 5.000";
        if (!Number.isInteger(Number(form.seedPrice)) || Number(form.seedPrice) < 0 || Number(form.seedPrice) > 5000) return "Giá hạt giống tối đa 5.000";
        if (!Number.isInteger(Number(form.stages)) || Number(form.stages) < 1 || Number(form.stages) > 12) return "Số giai đoạn phải từ 1 đến 12";
        return null;
      }}
      describe={(t) => `"${t.name}" (${t.id})`}
      removeTitle="Xóa loại cây"
      messages={{ created: "Đã tạo mới!", updated: "Đã cập nhật!", removed: "Đã xóa!" }}
      emptyLabel="Chưa có loại cây nào."
      searchEmptyLabel="Không tìm thấy loại cây nào khớp tìm kiếm."
      columns={[
        { header: "ID", className: "plant-type__crud-management-page admin-muted-text", cell: (t) => t.id },
        { header: "Tên", className: "plant-type__crud-management-page--2", cell: (t) => (<span>{t.name}{(t.rewardWarnings || []).length > 0 && <span className="plant-type__crud-management-page--3 admin-bg-surface admin-accent-surface admin-pill">Vượt trần</span>}</span>) },
        { header: "Loại", className: "plant-type__crud-management-page--4 admin-muted-text", cell: (t) => t.kind || "bloom" },
        { header: "Giai đoạn", className: "plant-type__crud-management-page--5", cell: (t) => t.stages },
        { header: "Thời gian", className: "plant-type__crud-management-page--4 admin-muted-text", cell: (t) => formatMs(t.growthTime) },
        { header: "Giá hạt", className: "plant-type__crud-management-page--6", cell: (t) => t.seedPrice },
        { header: "Tỉ lệ quay", className: "plant-type__crud-management-page--6", cell: (t) => `${t.spinChancePercent ?? 0}%` },
        { header: "Thu hoạch", className: "plant-type__crud-management-page--7", cell: (t) => `+${t.harvestCoin}` },
        {
          header: "Độ hiếm",
          cell: (t) => {
            const rc = RARITY_COLORS[t.rarity] || RARITY_COLORS.common;
            return (
              <span className="plant-type__crud-management-page--8" style={{ background: rc.bg, color: rc.text }}>
                {rarityLabel(t)}
              </span>
            );
          },
        },
      ]}
      card={{
        title: (t) => t.name,
        badge: (t) => ({
          label: rarityLabel(t),
          tone: t.rarity === "legendary" ? "gold" : t.rarity === "epic" ? "red" : t.rarity === "rare" ? "blue" : "gray",
        }),
        mono: (t) => t.id,
        description: (t) => `${kindLabel(t)} · ${t.stages} giai đoạn · ${formatMs(t.growthTime)}`,
        meta: (t) => `Giá hạt: ${formatNumberVN(Number(t.seedPrice || 0))} · Thu hoạch: +${formatNumberVN(Number(t.harvestCoin || 0))}${(t.rewardWarnings || []).length ? ` · ⚠ ${t.rewardWarnings.join("; ")}` : ""}`,
        extra: (t, _idx, { sel }) => (
          <Checkbox checked={sel.isSelected(t.id)} onChange={() => sel.toggle(t.id)} label="Chọn để xóa" />
        ),
      }}
      renderForm={({ form, setField, editingId, saving, submit, closeModal }) => (
        <Modal onClose={closeModal} wide>
          <h3 className="plant-type__crud-management-page--9">{editingId ? "Sửa loại cây" : "Thêm loại cây"}</h3>
          <div className="plant-type__crud-management-page--10">
            <Field label="ID (không dấu, không khoảng trắng)">
              <Input variant="plain" eventChange value={form.id} onChange={(e) => setField("id", e.target.value)} disabled={!!editingId}
                className={inputCls} placeholder="sunflower" />
            </Field>
            <Field label="Tên hiển thị">
              <Input variant="plain" eventChange value={form.name} onChange={(e) => setField("name", e.target.value)}
                className={inputCls} placeholder="Hoa hướng dương" />
            </Field>
            <Field label="Biểu tượng">
              <Input variant="plain" eventChange value={form.icon} onChange={(e) => setField("icon", e.target.value)}
                className={inputCls} placeholder="sunflower" />
            </Field>
            <Field label="Loại cây">
              <Select variant="plain" eventChange value={form.kind} onChange={(e) => setField("kind", e.target.value)} className={`${inputCls} plant-type__crud-management-page--11 admin-panel-surface admin-bg-surface`}>
                {PLANT_KINDS.map((k) => <option key={k.value} value={k.value}>{k.label}</option>)}
              </Select>
            </Field>
            <Field label="Số giai đoạn">
              <Input variant="plain" eventChange type="number" min={2} max={6} value={form.stages} onChange={(e) => setField("stages", +e.target.value)} className={inputCls} />
            </Field>
            <Field label="Độ hiếm">
              <Select variant="plain" eventChange value={form.rarity} onChange={(e) => setField("rarity", e.target.value)} className={`${inputCls} plant-type__crud-management-page--11 admin-panel-surface admin-bg-surface`}>
                {RARITY_OPTIONS.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
              </Select>
            </Field>
            <Field label="Thời gian mọc (ms)" hint={`≈ ${formatMs(form.growthTime)}`}>
              <Input variant="plain" eventChange type="number" value={form.growthTime} onChange={(e) => setField("growthTime", +e.target.value)} className={inputCls} />
            </Field>
            <Field label="Giá hạt giống (tối đa 5.000)">
              <Input variant="plain" eventChange type="number" min="0" max="5000" step="1" value={form.seedPrice} onChange={(e) => setField("seedPrice", +e.target.value)} className={inputCls} />
            </Field>
            <Field label="Tỉ lệ trúng vòng quay (%)" hint="Tổng mọi cây phải đúng 100% — sửa hàng loạt ở panel phía trên">
              <Input variant="plain" eventChange type="number" min="0" max="100" step="0.01" value={form.spinChancePercent} onChange={(e) => setField("spinChancePercent", +e.target.value)} className={inputCls} />
            </Field>
            <Field label="Xu thu hoạch (tối đa 5.000)">
              <Input variant="plain" eventChange type="number" min="0" max="5000" step="1" value={form.harvestCoin} onChange={(e) => setField("harvestCoin", +e.target.value)} className={inputCls} />
            </Field>
            <Field label="Bảng màu SVG" className="plant-type__crud-management-page--12">
              <div className="plant-type__crud-management-page--13">
                {Object.keys(DEFAULT_PALETTE).map((key) => (
                  <div key={key} className="plant-type__crud-management-page--14 admin-flex-row">
                    <Input variant="plain" eventChange type="color" value={form.palette[key] || "#000000"}
                      onChange={(e) => setField("palette", { ...form.palette, [key]: e.target.value })}
                      className="plant-type__crud-management-page--15" />
                    <span className="plant-type__crud-management-page--16 admin-muted-text">{key}</span>
                  </div>
                ))}
              </div>
            </Field>
          </div>
          <div className="plant-type__crud-management-page--17 admin-flex-row">
            <Button variant="ghost" onClick={closeModal}>Hủy</Button>
            <Button variant="primary" onClick={submit} disabled={saving}>
              {saving ? "Đang lưu..." : editingId ? "Cập nhật" : "Tạo mới"}
            </Button>
          </div>
        </Modal>
      )}
    />
    </>
  );
}
