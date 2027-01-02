import { useCallback, useEffect, useMemo, useState } from 'react';
import { Button, Input, Select, BulkDeleteBar, Checkbox, ConfirmModal, ErrorState, Field, GridCard, IconClose, Loader, ManagementHeader, ManagementTable, Modal, StatGrid } from "../../components/ui";
import { apiFetch } from '../../services/api.js';
import { useConfirm } from '../../hooks/useConfirm.js';
import { useBulkSelection, bulkInChunks } from '../../lib/hooks.js';
import { matchesQuery } from '../../lib/searchText.js';
import PetRenderer, { OutfitPreview } from '../../components/pet/PetRenderer.jsx';
import { getOutfitAsset } from '../../pet/petAssets.js';
import { AlertTriangle, Gift, Images, Info, Palette, PawPrint, RotateCcw, Save, Shirt, UtensilsCrossed } from 'lucide-react';
import PixelSprite from '../../components/avatar/PixelSprite.jsx';
import { PIXEL_CHARACTERS } from '../../lib/pixelCharacters.js';
import { FOODS } from '../../pet/petApi.js';
import { publicImage } from '../../lib/gameThumbnail.js';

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
const PET_ART = PIXEL_CHARACTERS.filter((c) => c.kind === 'pet');
const TABS = [
  { kind: 'species', key: 'species', label: 'Loài', icon: <PawPrint className="pet-catalog__paw-print" /> },
  { kind: 'color', key: 'colors', label: 'Màu thân', icon: <Palette className="pet-catalog__palette" /> },
  { kind: 'outfit', key: 'outfits', label: 'Trang phục', icon: <Shirt className="pet-catalog__shirt" /> },
  // Tab xem trước ảnh đã tạo (chỉ đọc): pet Bản 3 học sinh chọn ở Tùy chỉnh
  // Thú cưng + ảnh thức ăn tự tạo — trước đây Danh mục Pet không hiện hai
  // phần này nên admin không kiểm tra được ảnh pet/thức ăn đang dùng.
  { kind: 'pet-art', key: null, label: 'Ảnh pet Bản 3', icon: <Images className="pet-catalog__paw-print" />, count: PET_ART.length },
  { kind: 'food', key: null, label: 'Thức ăn', icon: <UtensilsCrossed className="pet-catalog__paw-print" />, count: FOODS.length },
];
const isArtTab = (kind) => kind === 'pet-art' || kind === 'food';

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

const inputCls = "pet-catalog__field note-card";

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
    <p className="pet-catalog__badge admin-flex-row admin-bg-surface admin-accent-surface">
      <AlertTriangle className="pet-catalog__alert-triangle" />
      <span>Chưa có hình vẽ cho id <code className="pet-catalog__block">{id}</code>. Thêm mục vào
      <code className="pet-catalog__block"> src/data/petAssets.js </code>rồi vẽ SVG trong
      <code className="pet-catalog__block"> src/assets/pets/outfits/</code>, nếu không người chơi sẽ không thấy món này.</span>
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
    { icon: <Images />, value: PET_ART.length, label: 'Ảnh pet Bản 3' },
    { icon: <UtensilsCrossed />, value: FOODS.length, label: 'Thức ăn' },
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
      <tr key={entry.id} className="pet-catalog__table-row">
        <td className="pet-catalog__cell">
          <Checkbox checked={sel.isSelected(entry.id)} onChange={() => sel.toggle(entry.id)} />
        </td>
        <td className="pet-catalog__cell">
          {tab === 'outfit' ? (
            // Chỉ món đồ, KHÔNG vẽ con pet — mặt pet giữa lúc chỉnh sửa gây rối
            // và lớp SVG của nó có thể lấn lên hộp thoại đang mở.
            <OutfitPreview id={entry.id} color={firstColor(entry)} size={44} />
          ) : tab === 'color' ? (
            <span className="pet-catalog__text" style={{ background: entry.body }} />
          ) : (
            <span className="pet-catalog__text--2">{entry.emoji || '🐾'}</span>
          )}
        </td>
        <td className="pet-catalog__cell">
          <span className="pet-catalog__text--3">{entry.name}</span>
          {noArt && <span className="pet-catalog__text--4">chưa có hình</span>}
          {tab === 'species' && entry.trait && (
            <div className="pet-catalog__text--5 admin-muted-text">{entry.trait}</div>
          )}
        </td>
        <td className="pet-catalog__cell--2 admin-muted-text">{entry.id}</td>
        {tab === 'outfit' && (
          <td className="pet-catalog__cell--3 admin-muted-text">{data.slotLabels?.[entry.slot] || entry.slot}</td>
        )}
        <td className="pet-catalog__cell">
          <span className={`pet-catalog__text--6 ${(entry.minLevel || 1) === 1 ? "pet-catalog__text--7 admin-bg-surface admin-accent-surface" : "pet-catalog__text--8 admin-bg-surface admin-accent-surface"}`}>
            Cấp {entry.minLevel || 1}
          </span>
        </td>
        <td className="pet-catalog__cell">
          <span className={`pet-catalog__text--9 ${used > 0 ? "pet-catalog__text--10 admin-muted-text" : "pet-catalog__text--11 admin-muted-text"}`}>{used}</span>
        </td>
        <td className="pet-catalog__cell">
          <div className="pet-catalog__layout admin-flex-row">
            <Button onClick={() => openEdit(entry)} className="pet-catalog__button">Sửa</Button>
            <Button onClick={() => handleDelete(entry)} className="pet-catalog__button--2">Xóa</Button>
          </div>
        </td>
      </tr>
    );
  };

  const slotOptions = Object.entries(data?.slotLabels || {});

  return (
    <div className="pet-catalog__block--2">
      <ManagementHeader subtitle="Thú cưng" title="Danh mục Pet">
        {data && !isArtTab(tab) && (
          <Button variant="primary" onClick={openCreate}>{`+ Thêm ${TABS.find(t => t.kind === tab).label.toLowerCase()}`}</Button>
        )}
      </ManagementHeader>

      <StatGrid stats={stats} />

      <div className="pet-catalog__layout--2 admin-muted-text admin-flex-row note-card">
        <span className="pet-catalog__text--12"><Info className="pet-catalog__info admin-muted-text" /></span>
        <span>
          Danh mục lưu trong collection <code className="pet-catalog__text--13">petCatalog</code> trên server.
          Thêm / sửa / xoá ở đây áp dụng cho <strong>toàn bộ</strong> người chơi ngay lập tức.
          Hình vẽ SVG vẫn nằm ở frontend (<code className="pet-catalog__text--13">src/data/petAssets.js</code>) — mục không có hình sẽ bị đánh dấu.
        </span>
      </div>

      {error && !data && <ErrorState subtitle={error} onRetry={load} />}
      {!error && !data && <Loader label="Đang tải danh mục pet..." />}

      {data && (
        <>
          <div className="pet-catalog__layout--3 admin-flex-row">
            {TABS.map(t => (
              <Button key={t.kind} onClick={() => { setTab(t.kind); setQuery(''); }}
                className={`pet-catalog__button--3 admin-flex-row ${tab === t.kind ? "pet-catalog__button--4 admin-white-text admin-bg-surface admin-accent-surface" : "pet-catalog__button--5 admin-muted-text admin-bg-surface admin-accent-surface"}`}>
                {t.icon}
                {t.label}
                <span className="pet-catalog__text--14">({t.count ?? data[t.key]?.length ?? 0})</span>
              </Button>
            ))}
            {!isArtTab(tab) && <Button onClick={handleReset} title="Xóa toàn bộ và nạp lại danh mục mặc định"
              className="pet-catalog__button--6 admin-muted-text admin-flex-row">
              <RotateCcw className="pet-catalog__rotate-ccw" />
              Khôi phục mặc định
            </Button>}
          </div>

          {tab === 'pet-art' && (
            <section className="pet-catalog__art-section">
              <h3 className="pet-catalog__subsection-title">Ảnh pet Bản 3 ({PET_ART.length})</h3>
              <p className="pet-catalog__art-note admin-muted-text">Ảnh pet đã tạo mà học sinh chọn ở Tùy chỉnh Thú cưng → 2D · Bản 3. Xem trước chuyển động idle tại đây.</p>
              <div className="pet-catalog__art-grid">
                {PET_ART.filter((c) => matchesQuery(query, c.name, c.id)).map((c) => (
                  <article key={c.id} className="pet-catalog__art-card">
                    <div className="pet-catalog__art-media">
                      <PixelSprite character={c.id} clip="idle" height={110} label={c.name} fallback={<span className="pet-catalog__text--2">🐾</span>} />
                    </div>
                    <strong>{c.name}</strong>
                    <code className="pet-catalog__block">{c.id}</code>
                  </article>
                ))}
              </div>
            </section>
          )}

          {tab === 'food' && (
            <section className="pet-catalog__art-section">
              <h3 className="pet-catalog__subsection-title">Thức ăn cho pet ({FOODS.length})</h3>
              <p className="pet-catalog__art-note admin-muted-text">Ảnh thức ăn tự tạo cùng style pet, đang hiện ở Kho thức ăn và modal Cho ăn của học sinh.</p>
              <div className="pet-catalog__art-grid">
                {FOODS.filter((f) => matchesQuery(query, f.name, f.id)).map((f) => (
                  <article key={f.id} className="pet-catalog__art-card">
                    <div className="pet-catalog__art-media">
                      <img src={publicImage(f.image)} alt={f.name} width="110" height="110" loading="lazy" decoding="async" className="pet-catalog__art-food-img" />
                    </div>
                    <strong>{f.name}</strong>
                    <span className="admin-muted-text">{f.price} xu · +{f.hunger} Độ no · +{f.happiness} Vui vẻ</span>
                    <code className="pet-catalog__block">{f.image}</code>
                  </article>
                ))}
              </div>
            </section>
          )}

          {!isArtTab(tab) && <>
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
                    <span className="pet-catalog__management-table" style={{ background: entry.body }} />
                  ) : (
                    <span className="pet-catalog__management-table--2">{entry.emoji || '🐾'}</span>
                  )}
                  description={tab === 'species'
                    ? (entry.trait || undefined)
                    : tab === 'outfit'
                      ? (data.slotLabels?.[entry.slot] || entry.slot)
                      : [entry.body, entry.accent].filter(Boolean).join(' · ') || undefined}
                  extra={(
                    <div className="pet-catalog__management-table--3 admin-flex-row">
                      <Checkbox checked={sel.isSelected(entry.id)} onChange={() => sel.toggle(entry.id)} label="Chọn để xóa" />
                      {noArt && <p className="pet-catalog__management-table--4">Chưa có hình vẽ</p>}
                    </div>
                  )}
                  meta={`${used} đang dùng`}
                  onEdit={() => openEdit(entry)}
                  onRemove={() => handleDelete(entry)}
                />
              );
            }}
          />
          </>}
        </>
      )}

      {modalOpen && (
        <Modal onClose={closeModal} wide>
          <div className="pet-catalog__layout--4 admin-flex-row">
            <h3 className="pet-catalog__subsection-title">
              {editingId ? 'Sửa' : 'Thêm'} {TABS.find(t => t.kind === tab).label.toLowerCase()}
            </h3>
            <Button onClick={closeModal} className="pet-catalog__button--7"><IconClose className="pet-catalog__icon-close admin-muted-text" /></Button>
          </div>

          <div className="pet-catalog__grid">
            <Field label="ID *" hint={editingId ? 'ID không thể đổi sau khi phát hành' : 'chữ thường / số / gạch dưới'}>
              <Input variant="plain" eventChange value={form.id} onChange={e => setF('id', e.target.value)} disabled={!!editingId}
                className={`${inputCls} pet-catalog__field--2`} placeholder="hat_wizard_01" />
            </Field>
            <Field label="Tên hiển thị *">
              <Input variant="plain" eventChange value={form.name} onChange={e => setF('name', e.target.value)} className={inputCls} placeholder="Mũ phù thủy" />
            </Field>

            {tab === 'species' && (
              <>
                <Field label="Emoji">
                  <Input variant="plain" eventChange value={form.emoji} onChange={e => setF('emoji', e.target.value)} className={`${inputCls} pet-catalog__field--3`} placeholder="🐶" />
                </Field>
                <Field label="Mã hình vẽ" hint="Khớp loại trong src/data/petAssets.js (dog, cat, …)">
                  <Input variant="plain" eventChange value={form.shape || ''} onChange={e => setF('shape', e.target.value)} className={`${inputCls} pet-catalog__field--2`} placeholder="dog" />
                </Field>
                <Field label="Có hình SVG?" hint="Bỏ trống = chỉ hiện emoji">
                  <Select variant="plain" eventChange value={form.art || ''} onChange={e => setF('art', e.target.value)} className={`${inputCls} pet-catalog__select admin-panel-surface admin-bg-surface`}>
                    <option value="">Không (chỉ emoji)</option>
                    <option value="svg">Có (vẽ bằng SVG)</option>
                  </Select>
                </Field>
                <Field label="Màu mặc định" hint={data?.colors?.map(c => c.id).join(', ')}>
                  <Select variant="plain" eventChange value={form.defaultColor || ''} onChange={e => setF('defaultColor', e.target.value)} className={`${inputCls} pet-catalog__select admin-panel-surface admin-bg-surface`}>
                    <option value="">— Mặc định —</option>
                    {(data?.colors || []).map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </Select>
                </Field>
                <Field label="Đặc điểm" className="pet-catalog__field--4">
                  <Input variant="plain" eventChange value={form.trait || ''} onChange={e => setF('trait', e.target.value)} className={inputCls} placeholder="Nhanh nhẹn · Trung thành" />
                </Field>
                <Field label="Mô tả" className="pet-catalog__field--4">
                  <Input type="textarea" variant="plain" eventChange value={form.desc || ''} onChange={e => setF('desc', e.target.value)} rows={2} className={`${inputCls} pet-catalog__textarea`} />
                </Field>
                <Field label="Sở thích" hint="ngăn cách bằng dấu phẩy" className="pet-catalog__field--4">
                  <Input variant="plain" eventChange value={form.likes || ''} onChange={e => setF('likes', e.target.value)} className={inputCls} placeholder="bone, ball, walk" />
                </Field>
              </>
            )}

            {tab === 'color' && (
              <>
                <Field label="Màu thân">
                  <div className="pet-catalog__layout--5 admin-flex-row">
                    <Input variant="plain" eventChange type="color" value={form.body} onChange={e => setF('body', e.target.value)} className="pet-catalog__field--5" />
                    <Input variant="plain" eventChange value={form.body} onChange={e => setF('body', e.target.value)} className={`${inputCls} pet-catalog__field--2`} />
                  </div>
                </Field>
                <Field label="Màu nhấn">
                  <div className="pet-catalog__layout--5 admin-flex-row">
                    <Input variant="plain" eventChange type="color" value={form.accent} onChange={e => setF('accent', e.target.value)} className="pet-catalog__field--5" />
                    <Input variant="plain" eventChange value={form.accent} onChange={e => setF('accent', e.target.value)} className={`${inputCls} pet-catalog__field--2`} />
                  </div>
                </Field>
              </>
            )}

            {tab === 'outfit' && (
              <>
                <Field label="Ô trang phục *" hint="Ô này phải khớp OUTFIT_SLOTS ở frontend, nếu không sẽ không hiện">
                  <Select variant="plain" eventChange value={form.slot} onChange={e => setF('slot', e.target.value)} className={`${inputCls} pet-catalog__select admin-panel-surface admin-bg-surface`}>
                    {slotOptions.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
                  </Select>
                </Field>
                <Field label="Cấp mở khoá">
                  <Input variant="plain" eventChange type="number" min={1} value={form.minLevel} onChange={e => setF('minLevel', e.target.value)} className={inputCls} />
                </Field>
                <Field label="Bảng màu *" hint="ngăn cách bằng dấu phẩy — phải khớp token trong SVG" className="pet-catalog__field--4">
                  <Input variant="plain" eventChange value={form.colors} onChange={e => setF('colors', e.target.value)} className={`${inputCls} pet-catalog__field--2`} placeholder="#FACC15, #FFD75E" />
                </Field>
              </>
            )}

            {tab !== 'outfit' && (
              <Field label="Cấp mở khoá">
                <Input variant="plain" eventChange type="number" min={1} value={form.minLevel} onChange={e => setF('minLevel', e.target.value)} className={inputCls} />
              </Field>
            )}
          </div>

          {tab === 'outfit' && <div className="pet-catalog__block--3"><MissingArtNote kind={tab} id={form.id} /></div>}

          <div className="pet-catalog__layout--6 admin-flex-row admin-bg-surface admin-accent-surface">
            {tab === 'outfit' ? (
              <PetRenderer
                species="dog" color="cream" size={96}
                outfits={{ [form.slot]: { id: editingId || form.id, color: firstColor({ colors: form.colors }) } }}
                showEmojiFallback={false}
              />
            ) : tab === 'color' ? (
              <PetRenderer species="dog" color={editingId || form.id} size={96} />
            ) : (
              <span className="pet-catalog__text--15">{form.emoji || '🐾'}</span>
            )}
          </div>

          {formError && <p className="pet-catalog__text--16">{formError}</p>}

          <div className="pet-catalog__layout--7 admin-flex-row">
            <Button variant="ghost" onClick={closeModal}>Hủy</Button>
            <Button variant="primary" onClick={handleSave} disabled={saving}>
              <span className="pet-catalog__text--17 admin-flex-row"><Save className="pet-catalog__save" />{saving ? 'Đang lưu...' : editingId ? 'Cập nhật' : 'Thêm mới'}</span>
            </Button>
          </div>
        </Modal>
      )}

      <ConfirmModal {...confirmProps} />
    </div>
  );
}
