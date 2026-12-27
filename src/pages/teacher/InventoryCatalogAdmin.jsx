import { useCallback, useEffect, useMemo, useState } from "react";
import { Backpack, Plus, RefreshCw, RotateCcw, Save, Trash2 } from "lucide-react";
import { gardenService } from "../../services/api.js";
import { Button, ConfirmModal, Input, Select } from "../../components/ui";
import { INVENTORY_CATEGORIES, INVENTORY_ITEMS, RARITY_LABEL } from "../../lib/inventoryCatalog.js";

// Catalog Kho đồ (admin): thêm vật phẩm mới, sửa tên/mô tả/giá/bật-tắt,
// xoá khỏi cửa hàng và khôi phục. API: POST/PUT/DELETE /api/garden/catalog
// (server validate hiệu ứng + ghi nhật ký). Xoá là xoá mềm: học sinh đã
// sở hữu vẫn dùng được, chỉ không mua thêm được nữa.

const EFFECT_OPTIONS = [
  { value: "boost", label: "Thúc cây lớn thêm (%)", field: "percent", min: 1, max: 100, unit: "%" },
  { value: "lens", label: "Kính lúp vườn + thúc cây (%)", field: "percent", min: 0, max: 100, unit: "%" },
  { value: "water", label: "Nhận giọt nước", field: "amount", min: 1, max: 50, unit: "giọt" },
  { value: "seeds", label: "Nhận hạt giống", field: "seeds", min: 1, max: 10, unit: "hạt" },
  { value: "xp", label: "Nhận XP", field: "amount", min: 1, max: 1000, unit: "XP" },
  { value: "star", label: "Nhận sao", field: "amount", min: 1, max: 10, unit: "sao" },
  { value: "streak_shield", label: "Khiên giữ chuỗi", field: "amount", min: 1, max: 10, unit: "khiên" },
  { value: "spin", label: "Lượt quay may mắn", field: "amount", min: 1, max: 10, unit: "lượt" },
  { value: "pet_food", label: "Thức ăn thú cưng", field: "amount", min: 1, max: 20, unit: "phần" },
  { value: "pet_toy", label: "Đồ chơi thú cưng (vui vẻ +)", field: "amount", min: 1, max: 100, unit: "điểm" },
];
const ICON_OPTIONS = [...new Set(INVENTORY_ITEMS.map((i) => i.icon))];
const SEED_OPTIONS = [
  { value: "sunflower", label: "Hạt hướng dương" },
  { value: "rose", label: "Hạt hồng" },
  { value: "apple", label: "Hạt táo" },
  { value: "magic", label: "Hạt cây thần kỳ" },
];

const emptyForm = {
  id: "", name: "", desc: "", category: "garden", rarity: "common",
  price: 50, icon: "star", tone: "#0f766e",
  effectType: "boost", effectValue: 15, seedId: "sunflower",
};

function effectSummary(item) {
  const fx = item.effect || {};
  const opt = EFFECT_OPTIONS.find((o) => o.value === fx.type);
  if (!opt) return "Hiệu ứng chưa rõ";
  if (fx.type === "seeds") {
    return `Nhận hạt: ${Object.entries(fx.seeds || {}).map(([k, v]) => `${SEED_OPTIONS.find((s) => s.value === k)?.label || k} ×${v}`).join(", ")}`;
  }
  return `${opt.label}: ${fx[opt.field]}${opt.unit === "%" ? "%" : ` ${opt.unit}`}`;
}

export default function InventoryCatalogAdmin({ showToast }) {
  const [items, setItems] = useState(null);
  const [deletedItems, setDeletedItems] = useState([]);
  const [draft, setDraft] = useState({});
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("all");
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState(null);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [askDelete, setAskDelete] = useState(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const r = await gardenService.getCatalog();
      const list = r?.catalog || [];
      setItems(list);
      setDeletedItems(r?.deletedItems || []);
      setDraft(Object.fromEntries(list.map((i) => [i.id, {
        name: i.name, desc: i.desc || "", price: i.price, active: i.active !== false,
      }])));
    } catch (e) {
      setError(e?.message || "Không tải được catalog");
      setItems([]);
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  const shown = useMemo(() => (items || []).filter((i) =>
    (cat === "all" || i.category === cat)
    && (!q || `${i.name} ${i.id}`.toLowerCase().includes(q.toLowerCase()))), [items, cat, q]);

  async function save(item) {
    const d = draft[item.id];
    if (!d?.name?.trim()) { showToast?.("Tên vật phẩm không được trống", "error"); return; }
    const price = Number(d.price);
    if (!Number.isInteger(price) || price < 0 || price > 100000) {
      showToast?.("Giá phải là số nguyên 0–100.000 xu", "error"); return;
    }
    setBusy(item.id);
    try {
      const r = await gardenService.updateCatalogItem(item.id, {
        name: d.name.trim(), desc: d.desc, price, active: d.active,
      });
      setItems((list) => list.map((i) => (i.id === item.id ? r.item : i)));
      showToast?.(`Đã lưu ${r.item.name}`, "success");
    } catch (e) {
      showToast?.(e?.message || "Lưu thất bại", "error");
    } finally { setBusy(null); }
  }

  async function addItem() {
    const opt = EFFECT_OPTIONS.find((o) => o.value === form.effectType);
    const value = Number(form.effectValue);
    if (!/^[a-z][a-z0-9_]{2,59}$/.test(form.id.trim().toLowerCase())) {
      showToast?.("Mã vật phẩm: chữ thường/số/gạch dưới, bắt đầu bằng chữ, 3–60 ký tự", "error"); return;
    }
    if (!form.name.trim()) { showToast?.("Tên vật phẩm không được trống", "error"); return; }
    if (!Number.isInteger(value) || value < opt.min || value > opt.max) {
      showToast?.(`Hiệu ứng phải là số nguyên ${opt.min}–${opt.max}`, "error"); return;
    }
    const effect = form.effectType === "seeds"
      ? { type: "seeds", seeds: { [form.seedId]: value } }
      : { type: form.effectType, [opt.field]: value };
    setBusy("__add");
    try {
      const r = await gardenService.createCatalogItem({
        id: form.id.trim().toLowerCase(), name: form.name.trim(), desc: form.desc.trim(),
        category: form.category, rarity: form.rarity, price: Number(form.price),
        icon: form.icon, tone: form.tone, effect, active: true,
      });
      showToast?.(`Đã thêm ${r.item.name} vào Kho đồ`, "success");
      setForm(emptyForm);
      setShowAdd(false);
      await load();
    } catch (e) {
      showToast?.(e?.message || "Thêm vật phẩm thất bại", "error");
    } finally { setBusy(null); }
  }

  async function deleteItem(item) {
    setBusy(item.id);
    try {
      await gardenService.deleteCatalogItem(item.id);
      showToast?.(`Đã xoá ${item.name} khỏi cửa hàng (khôi phục được ở cuối trang)`, "success");
      setAskDelete(null);
      await load();
    } catch (e) {
      showToast?.(e?.message || "Xoá thất bại", "error");
    } finally { setBusy(null); }
  }

  async function restoreItem(item) {
    setBusy(item.id);
    try {
      await gardenService.updateCatalogItem(item.id, { deleted: false });
      showToast?.(`Đã khôi phục ${item.name}`, "success");
      await load();
    } catch (e) {
      showToast?.(e?.message || "Khôi phục thất bại", "error");
    } finally { setBusy(null); }
  }

  const setField = (key, value) => setForm((f) => ({ ...f, [key]: value }));
  const effectOpt = EFFECT_OPTIONS.find((o) => o.value === form.effectType);

  return (
    <div className="inventory-catalog-admin">
      <header className="inventory-catalog-admin__header">
        <div>
          <h1 className="inventory-catalog-admin__title">
            <Backpack className="inventory-catalog-admin__title-icon" /> Catalog Kho đồ
          </h1>
          <p className="inventory-catalog-admin__subtitle">
            Thêm vật phẩm mới, sửa tên/mô tả/giá, bật/tắt bán hoặc xoá khỏi cửa hàng.
            Học sinh đã sở hữu vẫn dùng được vật phẩm đã tắt bán hoặc đã xoá.
          </p>
        </div>
        <div className="inventory-catalog-admin__header-actions">
          <Button variant="primary" onClick={() => setShowAdd((v) => !v)}>
            <Plus className="inventory-catalog-admin__button-icon" /> Thêm vật phẩm
          </Button>
          <Button variant="ghost" onClick={load}>
            <RefreshCw className="inventory-catalog-admin__button-icon" /> Tải lại
          </Button>
        </div>
      </header>

      {showAdd && (
        <section className="inventory-catalog-admin__add" aria-label="Thêm vật phẩm mới">
          <h2 className="inventory-catalog-admin__add-title">Vật phẩm mới</h2>
          <div className="inventory-catalog-admin__form-grid">
            <label className="inventory-catalog-admin__label">Mã (không dấu, vd: golden_shield)
              <Input variant="plain" eventChange value={form.id} placeholder="golden_shield"
                onChange={(e) => setField("id", e.target.value)} className="inventory-catalog-admin__field" />
            </label>
            <label className="inventory-catalog-admin__label">Tên hiển thị
              <Input variant="plain" eventChange value={form.name} placeholder="Khiên vàng"
                onChange={(e) => setField("name", e.target.value)} className="inventory-catalog-admin__field" />
            </label>
            <label className="inventory-catalog-admin__label">Mô tả
              <Input variant="plain" eventChange value={form.desc} placeholder="Học sinh thấy dòng này trong Kho đồ"
                onChange={(e) => setField("desc", e.target.value)} className="inventory-catalog-admin__field" />
            </label>
            <label className="inventory-catalog-admin__label">Danh mục
              <Select variant="plain" eventChange value={form.category}
                onChange={(e) => setField("category", e.target.value)} className="inventory-catalog-admin__field"
                options={INVENTORY_CATEGORIES.filter((c) => c.id !== "all").map((c) => ({ value: c.id, label: c.label }))} />
            </label>
            <label className="inventory-catalog-admin__label">Độ hiếm
              <Select variant="plain" eventChange value={form.rarity}
                onChange={(e) => setField("rarity", e.target.value)} className="inventory-catalog-admin__field"
                options={Object.entries(RARITY_LABEL).map(([value, label]) => ({ value, label }))} />
            </label>
            <label className="inventory-catalog-admin__label">Giá xu
              <Input variant="plain" eventChange type="number" min="0" max="100000" value={form.price}
                onChange={(e) => setField("price", e.target.value)} className="inventory-catalog-admin__field" />
            </label>
            <label className="inventory-catalog-admin__label">Icon
              <Select variant="plain" eventChange value={form.icon}
                onChange={(e) => setField("icon", e.target.value)} className="inventory-catalog-admin__field"
                options={ICON_OPTIONS.map((icon) => ({ value: icon, label: icon }))} />
            </label>
            <label className="inventory-catalog-admin__label">Màu
              <Input variant="plain" eventChange type="color" value={form.tone}
                onChange={(e) => setField("tone", e.target.value)} className="inventory-catalog-admin__field inventory-catalog-admin__field--color" />
            </label>
            <label className="inventory-catalog-admin__label">Hiệu ứng khi dùng
              <Select variant="plain" eventChange value={form.effectType}
                onChange={(e) => setField("effectType", e.target.value)} className="inventory-catalog-admin__field"
                options={EFFECT_OPTIONS.map((o) => ({ value: o.value, label: o.label }))} />
            </label>
            {form.effectType === "seeds" && (
              <label className="inventory-catalog-admin__label">Loại hạt
                <Select variant="plain" eventChange value={form.seedId}
                  onChange={(e) => setField("seedId", e.target.value)} className="inventory-catalog-admin__field"
                  options={SEED_OPTIONS} />
              </label>
            )}
            <label className="inventory-catalog-admin__label">
              Mức hiệu ứng ({effectOpt.min}–{effectOpt.max} {effectOpt.unit})
              <Input variant="plain" eventChange type="number" min={effectOpt.min} max={effectOpt.max} value={form.effectValue}
                onChange={(e) => setField("effectValue", e.target.value)} className="inventory-catalog-admin__field" />
            </label>
          </div>
          <div className="inventory-catalog-admin__form-actions">
            <Button variant="ghost" onClick={() => setShowAdd(false)}>Huỷ</Button>
            <Button variant="primary" disabled={busy === "__add"} onClick={addItem}>
              <Plus className="inventory-catalog-admin__button-icon" />
              {busy === "__add" ? "Đang thêm…" : "Thêm vào Kho đồ"}
            </Button>
          </div>
        </section>
      )}

      <div className="inventory-catalog-admin__toolbar">
        <Input variant="search" value={q} onChange={setQ} placeholder="Tìm phụ kiện…"
          aria-label="Tìm phụ kiện" className="inventory-catalog-admin__search" />
        <Select variant="plain" eventChange value={cat} onChange={(e) => setCat(e.target.value)}
          aria-label="Lọc danh mục" className="inventory-catalog-admin__field"
          options={INVENTORY_CATEGORIES.map((c) => ({ value: c.id, label: c.label }))} />
      </div>
      {error && <p className="inventory-catalog-admin__error">{error}</p>}
      {items === null ? (
        <p className="inventory-catalog-admin__muted">Đang tải catalog…</p>
      ) : (
        <div className="inventory-catalog-admin__grid">
          {shown.map((item) => {
            const d = draft[item.id] || { name: item.name, desc: item.desc || "", price: item.price, active: true };
            const dirty = d.name !== item.name || d.desc !== (item.desc || "")
              || Number(d.price) !== item.price || d.active !== (item.active !== false);
            const setDraftField = (patch) => setDraft((x) => ({ ...x, [item.id]: { ...d, ...patch } }));
            return (
              <article key={item.id} className="inventory-catalog-admin__card">
                <div className="inventory-catalog-admin__card-head">
                  <span className="inventory-catalog-admin__swatch" style={{ background: item.tone }} />
                  <div>
                    <h2 className="inventory-catalog-admin__name">{item.name}</h2>
                    <p className="inventory-catalog-admin__meta">
                      {item.id} · {RARITY_LABEL[item.rarity] || "Chưa rõ"}{item.custom ? " · Tự thêm" : ""}
                    </p>
                  </div>
                </div>
                <p className="inventory-catalog-admin__desc">{effectSummary(item)}</p>
                <label className="inventory-catalog-admin__label">Tên
                  <Input variant="plain" eventChange value={d.name}
                    onChange={(e) => setDraftField({ name: e.target.value })} className="inventory-catalog-admin__field" />
                </label>
                <label className="inventory-catalog-admin__label">Mô tả
                  <Input variant="plain" eventChange value={d.desc}
                    onChange={(e) => setDraftField({ desc: e.target.value })} className="inventory-catalog-admin__field" />
                </label>
                <label className="inventory-catalog-admin__label">Giá xu
                  <Input variant="plain" eventChange type="number" min="0" max="100000" value={d.price}
                    onChange={(e) => setDraftField({ price: e.target.value })} className="inventory-catalog-admin__field" />
                </label>
                <label className="inventory-catalog-admin__toggle">
                  <Input variant="plain" eventChange type="checkbox" checked={d.active}
                    onChange={(e) => setDraftField({ active: e.target.checked })} /> Đang bán trong Kho đồ
                </label>
                <div className="inventory-catalog-admin__card-actions">
                  <Button disabled={!dirty || busy === item.id} onClick={() => save(item)}>
                    <Save className="inventory-catalog-admin__button-icon" />
                    {busy === item.id ? "Đang lưu…" : "Lưu"}
                  </Button>
                  <Button variant="ghost" disabled={busy === item.id} onClick={() => setAskDelete(item)}>
                    <Trash2 className="inventory-catalog-admin__button-icon" /> Xoá
                  </Button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {deletedItems.length > 0 && (
        <section className="inventory-catalog-admin__deleted" aria-label="Vật phẩm đã xoá">
          <h2 className="inventory-catalog-admin__add-title">Đã xoá khỏi cửa hàng</h2>
          <p className="inventory-catalog-admin__muted">
            Học sinh đã sở hữu vẫn dùng được. Khôi phục để bán lại.
          </p>
          <ul className="inventory-catalog-admin__deleted-list">
            {deletedItems.map((item) => (
              <li key={item.id} className="inventory-catalog-admin__deleted-row">
                <span>{item.name} <span className="inventory-catalog-admin__meta">({item.id})</span></span>
                <Button variant="ghost" disabled={busy === item.id} onClick={() => restoreItem(item)}>
                  <RotateCcw className="inventory-catalog-admin__button-icon" /> Khôi phục
                </Button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <ConfirmModal
        open={Boolean(askDelete)}
        title={askDelete ? `Xoá "${askDelete.name}" khỏi cửa hàng?` : ""}
        message="Vật phẩm sẽ biến mất khỏi Kho đồ của học sinh chưa sở hữu. Học sinh đã sở hữu vẫn dùng được, và khôi phục lại được ở cuối trang này."
        confirmLabel="Xoá khỏi cửa hàng"
        busy={busy === askDelete?.id}
        onConfirm={() => askDelete && deleteItem(askDelete)}
        onClose={() => setAskDelete(null)}
      />
    </div>
  );
}
