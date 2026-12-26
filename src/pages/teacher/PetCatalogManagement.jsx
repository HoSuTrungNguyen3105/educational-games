import { useCallback, useEffect, useMemo, useState } from 'react';
import { apiFetch } from '../../services/api.js';
import { useConfirm } from '../../hooks/useConfirm.js';
import { BulkDeleteBar, Checkbox, ConfirmModal, ErrorState, Field, GhostButton, GridCard, IconClose, Loader, ManagementHeader, ManagementTable, Modal, PrimaryButton, StatGrid } from '../../components/ui';
import { useBulkSelection, bulkInChunks } from '../../lib/hooks.js';
import { matchesQuery } from '../../lib/searchText.js';
import PetRenderer, { OutfitPreview } from '../../components/pet/PetRenderer.jsx';
import { getOutfitAsset } from '../../pet/petAssets.js';
import { AlertTriangle, Gift, Info, Palette, PawPrint, RotateCcw, Save, Shirt } from 'lucide-react';

/**
 * Quản lý DANH MỤC PET (loài / màu / trang phục).
 *
 * Dữ liệu nằm trong collection `petCatalog` trên server — sửa ở đây có hiệu
 * lực ngay với mọi người chơi, không cần build lại frontend.
 *
 * Hình vẽ (SVG) KHÔNG nằm ở đây: frontend giữ art trong `src/data/petAssets.js`
 * và tra bằng `id`. Thêm món có hình mới vẫn phải vẽ SVG + đăng ký registry.
 * Trang này cảnh báo khi admin tạo id chưa có hình để tránh tạo món vô hình.
 */

/**
 * `kind` là giá trị gửi lên server và lưu trong DB (`/users/admin/pet-catalog/<kind>`).
 * `key` là tên trường server TRẢ VỆ — số nhiều, khác `kind`. Tra nhầm hai thứ
 * này làm bảng rỗng im lặng.
 */
const TABS = [
  { kind: 'species', key: 'species', label: 'Loài', icon: <PawPrint className="edu-w-4 edu-h-4" /> },
  { kind: 'color', key: 'colors', label: 'Màu thân', icon: <Palette className="edu-w-4 edu-h-4" /> },
  { kind: 'outfit', key: 'outfits', label: 'Trang phục', icon: <Shirt className="edu-w-4 edu-h-4" /> },
];

/** `kind` (số ít, gửi lên server) → key trong response (số nhiều). */
const LIST_KEY = { species: 'species', color: 'colors', outfit: 'outfits' };

const EMPTY_SPECIES = {
  id: '', name: '', emoji: '🐾', shape: '', art: '', desc: '', trait: '',
  likes: '', minLevel: 1, defaultColor: '',
};
const EMPTY_COLOR = { id: '', name: '', body: '#F4AF66', accent: '#FFF7EE', minLevel: 1 };
const EMPTY_OUTFIT = { id: '', name: '', slot: 'hat', colors: '#FACC15', minLevel: 1 };

const emptyFor = (kind) =>
  kind === 'species' ? { ...EMPTY_SPECIES } : kind === 'color' ? { ...EMPTY_COLOR } : { ...EMPTY_OUTFIT };

const inputCls = "edu-w-full note-card edu-px-3 edu-py-2 edu-mt-0-5-f8e47d edu-border-ink-10 edu-focus-border-ticket edu-text-sm";

/** Màu ô xem trước: chọn màu đầu tiên của món, hoặc màu thân cho bảng màu. */
function firstColor(entry) {
  if (Array.isArray(entry.colors) && entry.colors.length) return entry.colors[0];
  if (typeof entry.colors === 'string') return entry.colors.split(/[,\s]+/)[0] || '#FACC15';
  return entry.body || '#F4AF66';
}

/**
 * Cảnh báo: id có trong catalog server nhưng chưa có SVG trong registry
 * frontend → người chơi chọn món đó sẽ không thấy gì.
 */
function MissingArtNote({ kind, id }) {
  if (kind !== 'outfit') return null;
  if (!id || getOutfitAsset(id)) return null;
  return (
    <p className="edu-text-11px edu-text-amber-700 edu-bg-amber-50 edu-border edu-border-amber-200 edu-rounded-lg edu-px-2 edu-py-1-5 edu-flex edu-items-start edu-gap-1-5">
      <AlertTriangle className="edu-w-3-5 edu-h-3-5 edu-shrink-0 edu-mt-0-5-f8e47d" />
      <span>Chưa có hình vẽ cho id <code className="edu-font-mono">{id}</code>. Thêm mục vào
      <code className="edu-font-mono"> src/data/petAssets.js </code>rồi vẽ SVG trong
      <code className="edu-font-mono"> src/assets/pets/outfits/</code>, nếu không người chơi sẽ không thấy món này.</span>
    </p>
  );
}

export default function PetCatalogManagement({ showToast }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [tab, setTab] = useState('species');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyFor('species'));
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState(null);

  const { askConfirm, confirmProps } = useConfirm();

  const load = useCallback(async () => {
    setData(null);
    setError(null);
    try {
      const res = await apiFetch('/users/admin/pet-catalog');
      setData(res);
    } catch (e) { setError(e.message); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const rows = useMemo(() => {
    if (!data) return [];
    return data[LIST_KEY[tab]] || [];
  }, [data, tab]);

  const [query, setQuery] = useState('');
  const filteredRows = useMemo(
    () => rows.filter((e) => matchesQuery(query, e.name, e.id, e.trait, tab === 'outfit' ? data?.slotLabels?.[e.slot] : null)),
    [rows, query, tab, data]
  );

  const usageOf = (entry) => data?.usage?.[`${tab}:${entry.id}`] ?? 0;
  const setF = (key, val) => { setForm(f => ({ ...f, [key]: val })); setFormError(null); };

  const openCreate = () => {
    setEditingId(null);
    setForm(emptyFor(tab));
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (entry) => {
    setEditingId(entry.id);
    setForm({
      ...emptyFor(tab),
      ...entry,
      // Ô nhập dùng chuỗi, DB lưu mảng.
      colors: Array.isArray(entry.colors) ? entry.colors.join(', ') : (entry.colors || ''),
      likes: Array.isArray(entry.likes) ? entry.likes.join(', ') : (entry.likes || ''),
      defaultColor: entry.defaultColor || '',
    });
    setFormError(null);
    setModalOpen(true);
  };

  const closeModal = () => { setModalOpen(false); setFormError(null); };

  const handleSave = async () => {
    if (!form.id?.trim() || !form.name?.trim()) {
      setFormError('Thiếu id hoặc tên');
      return;
    }
    setSaving(true);
    setFormError(null);

    // Chuyển đúng kiểu dữ liệu trước khi gửi — server nhận `colors`/`likes`
    // dạng mảng, không tự tách chuỗi cho dễ kiểm tra.
    const body = { ...form, minLevel: Number(form.minLevel) || 1 };
    if (tab === 'species') {
      body.likes = String(form.likes || '').split(',').map(s => s.trim()).filter(Boolean);
      body.defaultColor = form.defaultColor || null;
    }
    if (tab === 'outfit') body.colors = String(form.colors || '').split(/[,\s]+/).map(s => s.trim()).filter(Boolean);

    try {
      if (editingId) {
        delete body.id;   // id là khoá, không cho đổi
        await apiFetch(`/users/admin/pet-catalog/${tab}/${editingId}`, { method: 'PUT', body });
        showToast(`Đã cập nhật "${form.name}"`, 'success');
      } else {
        await apiFetch(`/users/admin/pet-catalog/${tab}`, { method: 'POST', body });
        showToast(`Đã thêm "${form.name}"`, 'success');
      }
      closeModal();
      load();
    } catch (e) { setFormError(e.message || 'Lỗi lưu'); }
    finally { setSaving(false); }
  };

  const handleDelete = (entry) => {
    const used = usageOf(entry);
    askConfirm({
      title: `Xóa "${entry.name}"?`,
      message: used > 0
        ? `Có ${used} thú cưng đang dùng mục này. Xóa sẽ tự đặt chúng về giá trị mặc định.`
        : 'Mục này chưa có thú cưng nào dùng.',
      confirmLabel: 'Xóa',
      onConfirm: async () => {
        try {
          const res = await apiFetch(`/users/admin/pet-catalog/${tab}/${entry.id}`, { method: 'DELETE' });
          showToast(res.affectedPets > 0 ? `Đã xóa, cập nhật ${res.affectedPets} pet` : 'Đã xóa', 'success');
          load();
        } catch (e) { showToast(e.message || 'Lỗi xóa', 'error'); }
      },
    });
  };

  const handleReset = () => {
    askConfirm({
      title: 'Khôi phục danh mục mặc định?',
      message: 'Toàn bộ loài / màu / trang phục sẽ bị xóa và nạp lại từ danh mục mặc định trên server. Mọi chỉnh sửa sẽ mất.',
      confirmLabel: 'Khôi phục',
      onConfirm: async () => {
        try {
          await apiFetch('/users/admin/pet-catalog/reset', { method: 'POST', body: {} });
          showToast('Đã khôi phục danh mục pet', 'success');
          load();
        } catch (e) { showToast(e.message || 'Lỗi khôi phục', 'error'); }
      },
    });
  };

  const stats = data ? [
    { icon: <PawPrint />, value: data.species.length, label: 'Loài' },
    { icon: <Palette />, value: data.colors.length, label: 'Màu thân' },
    { icon: <Shirt />, value: data.outfits.length, label: 'Trang phục' },
    { icon: <Gift />, value: rows.filter(r => (r.minLevel || 1) === 1).length, label: 'Mở khoá cấp 1' },
  ] : [];

  // Chọn nhiều để xóa hàng loạt trong TAB hiện tại (endpoint
  // DELETE /users/admin/pet-catalog/bulk { kind, ids }) — đổi tab thì
  // bỏ chọn vì id chỉ có nghĩa trong kind của tab đó.
  const sel = useBulkSelection();
  const [bulkDeleting, setBulkDeleting] = useState(false);
  useEffect(() => { sel.clear(); }, [tab]); // eslint-disable-line react-hooks/exhaustive-deps
  const doBulkRemove = async () => {
    if (!sel.count) return;
    setBulkDeleting(true);
    try {
      const r = await bulkInChunks(sel.selected, (ids) =>
        apiFetch('/users/admin/pet-catalog/bulk', { method: 'DELETE', body: { kind: tab, ids } }));
      const parts = [];
      if (r.deleted.length) parts.push(`Đã xóa ${r.deleted.length} mục`);
      if (r.failed.length) parts.push(`${r.failed.length} không xóa được`);
      showToast(parts.join("; ") || "Không có gì thay đổi", r.failed.length && !r.deleted.length ? "error" : undefined);
      sel.clear(); load();
    } catch (e) { showToast(e.message || "Không thể xóa hàng loạt", "error"); }
    finally { setBulkDeleting(false); }
  };

  const headers = [<Checkbox key="sel-all" checked={sel.allSelected(filteredRows.map((e) => e.id))} onChange={() => sel.toggleAll(filteredRows.map((e) => e.id))} />, 'Xem trước', 'Tên', 'ID', ...(tab === 'outfit' ? ['Ô'] : []), 'Mở khoá', 'Đang dùng', ''];

  const renderRow = (entry) => {
    const used = usageOf(entry);
    const noArt = tab === 'outfit' && !getOutfitAsset(entry.id);
    return (
      <tr key={entry.id} className="edu-border-b edu-border-ink-5 edu-last-border-0 edu-align-middle">
        <td className="edu-px-4 edu-py-2">
          <Checkbox checked={sel.isSelected(entry.id)} onChange={() => sel.toggle(entry.id)} />
        </td>
        <td className="edu-px-4 edu-py-2">
          {tab === 'outfit' ? (
            // Chỉ món đồ, KHÔNG vẽ con pet — mặt pet giữa lúc chỉnh sửa gây rối
            // và lớp SVG của nó có thể lấn lên hộp thoại đang mở.
            <OutfitPreview id={entry.id} color={firstColor(entry)} size={44} />
          ) : tab === 'color' ? (
            <span className="edu-block edu-w-9 edu-h-9 edu-rounded-lg edu-border edu-border-ink-10" style={{ background: entry.body }} />
          ) : (
            <span className="edu-text-2xl">{entry.emoji || '🐾'}</span>
          )}
        </td>
        <td className="edu-px-4 edu-py-2">
          <span className="edu-font-semibold edu-text-sm edu-text-ink">{entry.name}</span>
          {noArt && <span className="edu-ml-2 edu-text-10px edu-font-bold edu-text-amber-700">chưa có hình</span>}
          {tab === 'species' && entry.trait && (
            <div className="edu-text-11px edu-text-ink-45 edu-mt-0-5-f8e47d">{entry.trait}</div>
          )}
        </td>
        <td className="edu-px-4 edu-py-2 edu-font-mono edu-text-11px edu-text-ink-50">{entry.id}</td>
        {tab === 'outfit' && (
          <td className="edu-px-4 edu-py-2 edu-text-xs edu-text-ink-60">{data.slotLabels?.[entry.slot] || entry.slot}</td>
        )}
        <td className="edu-px-4 edu-py-2">
          <span className={`edu-px-2 edu-py-0-5 edu-rounded edu-text-10px edu-font-bold ${(entry.minLevel || 1) === 1 ? "edu-bg-teal-15 edu-text-teal" : "edu-bg-gold-20 edu-text-8a6a10"}`}>
            Cấp {entry.minLevel || 1}
          </span>
        </td>
        <td className="edu-px-4 edu-py-2">
          <span className={`edu-text-xs edu-font-mono ${used > 0 ? "edu-text-ink-70" : "edu-text-ink-25"}`}>{used}</span>
        </td>
        <td className="edu-px-4 edu-py-2">
          <div className="edu-flex edu-items-center edu-justify-end edu-gap-2">
            <button onClick={() => openEdit(entry)} className="edu-text-xs edu-font-semibold edu-text-ticket edu-hover-underline">Sửa</button>
            <button onClick={() => handleDelete(entry)} className="edu-text-xs edu-font-semibold edu-text-red-400 edu-hover-underline">Xóa</button>
          </div>
        </td>
      </tr>
    );
  };

  const slotOptions = Object.entries(data?.slotLabels || {});

  return (
    <div className="edu-space-y-4">
      <ManagementHeader subtitle="Thú cưng" title="Danh mục Pet">
        {data && (
          <PrimaryButton onClick={openCreate}>{`+ Thêm ${TABS.find(t => t.kind === tab).label.toLowerCase()}`}</PrimaryButton>
        )}
      </ManagementHeader>

      <StatGrid stats={stats} />

      <div className="note-card edu-p-3 edu-text-xs edu-text-ink-60 edu-flex edu-items-start edu-gap-2">
        <span className="edu-text-base edu-leading-none"><Info className="edu-w-3-5 edu-h-3-5 edu-text-ink-40" /></span>
        <span>
          Danh mục lưu trong collection <code className="edu-font-mono edu-text-11px">petCatalog</code> trên server.
          Thêm / sửa / xoá ở đây áp dụng cho <strong>toàn bộ</strong> người chơi ngay lập tức.
          Hình vẽ SVG vẫn nằm ở frontend (<code className="edu-font-mono edu-text-11px">src/data/petAssets.js</code>) — mục không có hình sẽ bị đánh dấu.
        </span>
      </div>

      {error && !data && <ErrorState subtitle={error} onRetry={load} />}
      {!error && !data && <Loader label="Đang tải danh mục pet..." />}

      {data && (
        <>
          <div className="edu-flex edu-gap-2">
            {TABS.map(t => (
              <button key={t.kind} onClick={() => setTab(t.kind)}
                className={`edu-flex edu-items-center edu-gap-1-5 edu-px-4 edu-py-2 edu-rounded-xl edu-text-sm edu-font-semibold edu-transition
                  ${tab === t.kind ? "edu-bg-pink edu-text-white" : "edu-bg-ink-5 edu-text-ink-50 edu-hover-bg-ink-10"}`}>
                {t.icon}
                {t.label}
                <span className="edu-text-10px edu-font-mono edu-opacity-70">({data[t.key]?.length ?? 0})</span>
              </button>
            ))}
            <button onClick={handleReset} title="Xóa toàn bộ và nạp lại danh mục mặc định"
              className="edu-ml-auto edu-flex edu-items-center edu-gap-1-5 edu-text-xs edu-font-semibold edu-text-ink-40 edu-hover-text-ticket">
              <RotateCcw className="edu-w-3-5 edu-h-3-5" />
              Khôi phục mặc định
            </button>
          </div>

          <BulkDeleteBar count={sel.count} itemLabel="mục" deleting={bulkDeleting}
            onDeleteSelected={doBulkRemove} onClear={sel.clear} />

          <ManagementTable
            title={`Danh sách ${TABS.find(t => t.kind === tab).label.toLowerCase()}`}
            count={filteredRows.length}
            data={filteredRows}
            emptyLabel={query ? "Không tìm thấy mục nào khớp tìm kiếm." : "Chưa có mục nào."}
            search={{ value: query, onChange: setQuery, placeholder: "Tìm trong tab này" }}
            headers={headers}
            renderRow={renderRow}
            renderGridCard={(entry) => {
              const used = usageOf(entry);
              const noArt = tab === 'outfit' && !getOutfitAsset(entry.id);
              return (
                <GridCard
                  key={entry.id}
                  title={entry.name}
                  badge={{ label: `Cấp ${entry.minLevel || 1}`, tone: (entry.minLevel || 1) === 1 ? "mint" : "gold" }}
                  mono={entry.id}
                  media={tab === 'outfit' ? (
                    <OutfitPreview id={entry.id} color={firstColor(entry)} size={40} />
                  ) : tab === 'color' ? (
                    <span className="edu-block edu-w-9 edu-h-9 edu-rounded-lg edu-border edu-border-ink-10 edu-shrink-0" style={{ background: entry.body }} />
                  ) : (
                    <span className="edu-text-2xl edu-shrink-0">{entry.emoji || '🐾'}</span>
                  )}
                  description={tab === 'species'
                    ? (entry.trait || undefined)
                    : tab === 'outfit'
                      ? (data.slotLabels?.[entry.slot] || entry.slot)
                      : [entry.body, entry.accent].filter(Boolean).join(' · ') || undefined}
                  extra={(
                    <div className="edu-flex edu-flex-col edu-items-start edu-gap-1">
                      <Checkbox checked={sel.isSelected(entry.id)} onChange={() => sel.toggle(entry.id)} label="Chọn để xóa" />
                      {noArt && <p className="edu-text-11px edu-font-bold edu-text-amber-700">Chưa có hình vẽ</p>}
                    </div>
                  )}
                  meta={`${used} đang dùng`}
                  onEdit={() => openEdit(entry)}
                  onRemove={() => handleDelete(entry)}
                />
              );
            }}
          />
        </>
      )}

      {modalOpen && (
        <Modal onClose={closeModal} wide>
          <div className="edu-flex edu-items-center edu-justify-between edu-mb-3">
            <h3 className="edu-font-display edu-text-lg edu-text-ink">
              {editingId ? 'Sửa' : 'Thêm'} {TABS.find(t => t.kind === tab).label.toLowerCase()}
            </h3>
            <button onClick={closeModal} className="edu-p-1-5 edu-rounded-lg edu-hover-bg-ink-5"><IconClose className="edu-w-5 edu-h-5 edu-text-ink-50" /></button>
          </div>

          <div className="edu-grid edu-sm-grid-cols-2 edu-gap-x-4 edu-gap-y-2">
            <Field label="ID *" hint={editingId ? 'ID không thể đổi sau khi phát hành' : 'chữ thường / số / gạch dưới'}>
              <input value={form.id} onChange={e => setF('id', e.target.value)} disabled={!!editingId}
                className={`${inputCls} edu-font-mono`} placeholder="hat_wizard_01" />
            </Field>
            <Field label="Tên hiển thị *">
              <input value={form.name} onChange={e => setF('name', e.target.value)} className={inputCls} placeholder="Mũ phù thủy" />
            </Field>

            {tab === 'species' && (
              <>
                <Field label="Emoji">
                  <input value={form.emoji} onChange={e => setF('emoji', e.target.value)} className={`${inputCls} edu-text-lg`} placeholder="🐶" />
                </Field>
                <Field label="Mã hình vẽ" hint="Khớp loại trong src/data/petAssets.js (dog, cat, …)">
                  <input value={form.shape || ''} onChange={e => setF('shape', e.target.value)} className={`${inputCls} edu-font-mono`} placeholder="dog" />
                </Field>
                <Field label="Có hình SVG?" hint="Bỏ trống = chỉ hiện emoji">
                  <select value={form.art || ''} onChange={e => setF('art', e.target.value)} className={`${inputCls} edu-bg-paper2`}>
                    <option value="">Không (chỉ emoji)</option>
                    <option value="svg">Có (vẽ bằng SVG)</option>
                  </select>
                </Field>
                <Field label="Màu mặc định" hint={data?.colors?.map(c => c.id).join(', ')}>
                  <select value={form.defaultColor || ''} onChange={e => setF('defaultColor', e.target.value)} className={`${inputCls} edu-bg-paper2`}>
                    <option value="">— Mặc định —</option>
                    {(data?.colors || []).map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </Field>
                <Field label="Đặc điểm" className="edu-sm-col-span-2">
                  <input value={form.trait || ''} onChange={e => setF('trait', e.target.value)} className={inputCls} placeholder="Nhanh nhẹn · Trung thành" />
                </Field>
                <Field label="Mô tả" className="edu-sm-col-span-2">
                  <textarea value={form.desc || ''} onChange={e => setF('desc', e.target.value)} rows={2} className={`${inputCls} edu-min-h-60px`} />
                </Field>
                <Field label="Sở thích" hint="ngăn cách bằng dấu phẩy" className="edu-sm-col-span-2">
                  <input value={form.likes || ''} onChange={e => setF('likes', e.target.value)} className={inputCls} placeholder="bone, ball, walk" />
                </Field>
              </>
            )}

            {tab === 'color' && (
              <>
                <Field label="Màu thân">
                  <div className="edu-flex edu-gap-2 edu-mt-0-5-f8e47d">
                    <input type="color" value={form.body} onChange={e => setF('body', e.target.value)} className="edu-w-10 edu-h-10 edu-rounded-xl edu-border edu-border-ink-10 edu-cursor-pointer edu-shrink-0" />
                    <input value={form.body} onChange={e => setF('body', e.target.value)} className={`${inputCls} edu-font-mono`} />
                  </div>
                </Field>
                <Field label="Màu nhấn">
                  <div className="edu-flex edu-gap-2 edu-mt-0-5-f8e47d">
                    <input type="color" value={form.accent} onChange={e => setF('accent', e.target.value)} className="edu-w-10 edu-h-10 edu-rounded-xl edu-border edu-border-ink-10 edu-cursor-pointer edu-shrink-0" />
                    <input value={form.accent} onChange={e => setF('accent', e.target.value)} className={`${inputCls} edu-font-mono`} />
                  </div>
                </Field>
              </>
            )}

            {tab === 'outfit' && (
              <>
                <Field label="Ô trang phục *" hint="Ô này phải khớp OUTFIT_SLOTS ở frontend, nếu không sẽ không hiện">
                  <select value={form.slot} onChange={e => setF('slot', e.target.value)} className={`${inputCls} edu-bg-paper2`}>
                    {slotOptions.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
                  </select>
                </Field>
                <Field label="Cấp mở khoá">
                  <input type="number" min={1} value={form.minLevel} onChange={e => setF('minLevel', e.target.value)} className={inputCls} />
                </Field>
                <Field label="Bảng màu *" hint="ngăn cách bằng dấu phẩy — phải khớp token trong SVG" className="edu-sm-col-span-2">
                  <input value={form.colors} onChange={e => setF('colors', e.target.value)} className={`${inputCls} edu-font-mono`} placeholder="#FACC15, #FFD75E" />
                </Field>
              </>
            )}

            {tab !== 'outfit' && (
              <Field label="Cấp mở khoá">
                <input type="number" min={1} value={form.minLevel} onChange={e => setF('minLevel', e.target.value)} className={inputCls} />
              </Field>
            )}
          </div>

          {tab === 'outfit' && <div className="edu-mt-3"><MissingArtNote kind={tab} id={form.id} /></div>}

          <div className="edu-mt-4 edu-flex edu-justify-center edu-py-3 edu-rounded-xl edu-bg-ink-0-03">
            {tab === 'outfit' ? (
              <PetRenderer
                species="dog" color="cream" size={96}
                outfits={{ [form.slot]: { id: editingId || form.id, color: firstColor({ colors: form.colors }) } }}
                showEmojiFallback={false}
              />
            ) : tab === 'color' ? (
              <PetRenderer species="dog" color={editingId || form.id} size={96} />
            ) : (
              <span className="edu-text-6xl">{form.emoji || '🐾'}</span>
            )}
          </div>

          {formError && <p className="edu-text-ticket edu-text-sm edu-mt-2-2c9310">{formError}</p>}

          <div className="edu-mt-4 edu-flex edu-items-center edu-gap-2 edu-justify-end">
            <GhostButton onClick={closeModal}>Hủy</GhostButton>
            <PrimaryButton onClick={handleSave} disabled={saving}>
              <span className="edu-flex edu-items-center edu-gap-1-5"><Save className="edu-w-4 edu-h-4" />{saving ? 'Đang lưu...' : editingId ? 'Cập nhật' : 'Thêm mới'}</span>
            </PrimaryButton>
          </div>
        </Modal>
      )}

      <ConfirmModal {...confirmProps} />
    </div>
  );
}
