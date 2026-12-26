import { apiFetch, gardenService } from "../../services/api.js";
import { matchesQuery } from "../../lib/searchText.js";
import { rangeAll } from "../../lib/rangePagination.js";
import {
  CrudManagementPage, Modal, PrimaryButton, GhostButton, Field, Checkbox,
} from "../../components/ui";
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
  growthTime: 300000, harvestCoin: 20, seedPrice: 5, rarity: "common",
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

export default function PlantTypeManagement({ showToast }) {
  const inputCls = "edu-w-full note-card edu-px-3 edu-py-2 edu-mt-0-5-f8e47d edu-border-ink-10 edu-focus-border-ticket edu-text-sm edu-disabled-opacity-50";
  return (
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
        harvestCoin: t.harvestCoin || 10, seedPrice: t.seedPrice || 5,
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
        { header: "ID", className: "edu-px-5 edu-py-3 edu-font-mono edu-text-xs edu-text-ink-50", cell: (t) => t.id },
        { header: "Tên", className: "edu-px-5 edu-py-3 edu-font-semibold edu-text-ink edu-text-sm", cell: (t) => (<span>{t.name}{(t.rewardWarnings || []).length > 0 && <span className="edu-ml-2 edu-rounded-full edu-bg-red-100 edu-px-2 edu-py-0-5 edu-text-10px edu-font-extrabold edu-text-red-700">Vượt trần</span>}</span>) },
        { header: "Loại", className: "edu-px-5 edu-py-3 edu-text-ink-60 edu-text-sm", cell: (t) => t.kind || "bloom" },
        { header: "Giai đoạn", className: "edu-px-5 edu-py-3 edu-text-center edu-text-sm", cell: (t) => t.stages },
        { header: "Thời gian", className: "edu-px-5 edu-py-3 edu-text-ink-60 edu-text-sm", cell: (t) => formatMs(t.growthTime) },
        { header: "Giá hạt", className: "edu-px-5 edu-py-3 edu-text-gold edu-font-bold edu-text-sm", cell: (t) => t.seedPrice },
        { header: "Thu hoạch", className: "edu-px-5 edu-py-3 edu-text-green-600 edu-font-bold edu-text-sm", cell: (t) => `+${t.harvestCoin}` },
        {
          header: "Độ hiếm",
          cell: (t) => {
            const rc = RARITY_COLORS[t.rarity] || RARITY_COLORS.common;
            return (
              <span className="edu-px-2 edu-py-0-5 edu-rounded edu-text-10px edu-font-bold" style={{ background: rc.bg, color: rc.text }}>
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
          <h3 className="edu-font-display edu-text-lg edu-text-ink edu-mb-3">{editingId ? "Sửa loại cây" : "Thêm loại cây"}</h3>
          <div className="edu-grid edu-sm-grid-cols-2 edu-gap-x-4 edu-gap-y-2">
            <Field label="ID (không dấu, không khoảng trắng)">
              <input value={form.id} onChange={(e) => setField("id", e.target.value)} disabled={!!editingId}
                className={inputCls} placeholder="sunflower" />
            </Field>
            <Field label="Tên hiển thị">
              <input value={form.name} onChange={(e) => setField("name", e.target.value)}
                className={inputCls} placeholder="Hoa hướng dương" />
            </Field>
            <Field label="Biểu tượng">
              <input value={form.icon} onChange={(e) => setField("icon", e.target.value)}
                className={inputCls} placeholder="sunflower" />
            </Field>
            <Field label="Loại cây">
              <select value={form.kind} onChange={(e) => setField("kind", e.target.value)} className={`${inputCls} edu-bg-paper2`}>
                {PLANT_KINDS.map((k) => <option key={k.value} value={k.value}>{k.label}</option>)}
              </select>
            </Field>
            <Field label="Số giai đoạn">
              <input type="number" min={2} max={6} value={form.stages} onChange={(e) => setField("stages", +e.target.value)} className={inputCls} />
            </Field>
            <Field label="Độ hiếm">
              <select value={form.rarity} onChange={(e) => setField("rarity", e.target.value)} className={`${inputCls} edu-bg-paper2`}>
                {RARITY_OPTIONS.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
              </select>
            </Field>
            <Field label="Thời gian mọc (ms)" hint={`≈ ${formatMs(form.growthTime)}`}>
              <input type="number" value={form.growthTime} onChange={(e) => setField("growthTime", +e.target.value)} className={inputCls} />
            </Field>
            <Field label="Giá hạt giống (tối đa 5.000)">
              <input type="number" min="0" max="5000" step="1" value={form.seedPrice} onChange={(e) => setField("seedPrice", +e.target.value)} className={inputCls} />
            </Field>
            <Field label="Xu thu hoạch (tối đa 5.000)">
              <input type="number" min="0" max="5000" step="1" value={form.harvestCoin} onChange={(e) => setField("harvestCoin", +e.target.value)} className={inputCls} />
            </Field>
            <Field label="Bảng màu SVG" className="edu-sm-col-span-2">
              <div className="edu-grid edu-grid-cols-3 edu-gap-2 edu-mt-0-5-f8e47d">
                {Object.keys(DEFAULT_PALETTE).map((key) => (
                  <div key={key} className="edu-flex edu-items-center edu-gap-2">
                    <input type="color" value={form.palette[key] || "#000000"}
                      onChange={(e) => setField("palette", { ...form.palette, [key]: e.target.value })}
                      className="edu-w-7 edu-h-7 edu-rounded edu-border edu-border-ink-10 edu-cursor-pointer" />
                    <span className="edu-text-10px edu-text-ink-40 edu-font-mono">{key}</span>
                  </div>
                ))}
              </div>
            </Field>
          </div>
          <div className="edu-mt-4 edu-flex edu-items-center edu-gap-2 edu-justify-end">
            <GhostButton onClick={closeModal}>Hủy</GhostButton>
            <PrimaryButton onClick={submit} disabled={saving}>
              {saving ? "Đang lưu..." : editingId ? "Cập nhật" : "Tạo mới"}
            </PrimaryButton>
          </div>
        </Modal>
      )}
    />
  );
}
