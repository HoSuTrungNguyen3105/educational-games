import { useEffect, useState } from 'react';
import { Button, IconCheck, Input, StatGrid } from "../../components/ui";
import { Ban, BookOpen, Check, Layers, Lightbulb, Palette, PersonStanding, RotateCcw, Save, X } from 'lucide-react';
import {
  KID_LAYERS, kidAllTabs, kidApplyBody, kidBodies, kidBodySlots, kidCatalogStats, kidDefaults,
  kidItemLabel, kidPreset, kidPresets, kidTabCfg, kidTabs, renderKid, sanitizeKid,
} from '../../lib/dressUpCatalog.js';
import {
  AVATAR_ITEMS_CONFIG_KEY, setAvatarItemOverrides,
} from '../../lib/dressUpAvatar.js';
import { gameConfigStore } from '../../services/api.js';

const DATA_FILE = 'src/games/_shared/lib/dressUpAvatarData.js';

function ItemThumb({ cfg, id, selected, onClick }) {
  const vb = cfg.vbFor ? cfg.vbFor(id) : cfg.vb;
  return (
    <Button
      onClick={onClick}
      aria-pressed={selected}
      title={id === null ? 'Không dùng' : id}
      className={`avatar-item__button admin-outline-button admin-flex-row ${
        selected ? "avatar-item__button--2 admin-flat-shadow" : "avatar-item__button--3"
      }`}
      style={{ background: 'var(--stage, #f7f1e7)' }}
    >
      {id === null ? (
        <Ban className="avatar-item__ban admin-muted-text" />
      ) : cfg.kind === 'dot' ? (
        <span
          className="avatar-item__text admin-pill"
          style={{ background: cfg.dot(id) }}
        />
      ) : (
        <svg viewBox={vb} width="100%" height="100%">
          <g dangerouslySetInnerHTML={{ __html: cfg.pv(id) }} />
        </svg>
      )}
    </Button>
  );
}

/* Panel tab "Vật phẩm" của trang gộp AvatarManagement — trước đây là trang
 * riêng /dashboard/avatar-items. onSwitchTab do trang gộp truyền xuống. */
export default function AvatarItemManagement({ showToast, onSwitchTab }) {
  const [state, setState] = useState(() => kidDefaults());
  const [tab, setTab] = useState('body');
  // Overlay admin sửa tên/ẩn món — lưu server (game-configs/avatar-items),
  // modal chọn đồ của học sinh đọc cùng bản này.
  const [overrides, setOverrides] = useState({});
  const [savedOverrides, setSavedOverrides] = useState({});
  const [savingOverrides, setSavingOverrides] = useState(false);
  useEffect(() => {
    let alive = true;
    gameConfigStore.get(AVATAR_ITEMS_CONFIG_KEY)
      .then((r) => {
        if (!alive) return;
        const loaded = r?.config?.values?.overrides || {};
        setOverrides(loaded);
        setSavedOverrides(loaded);
        setAvatarItemOverrides(loaded);
      })
      .catch(() => {});
    return () => { alive = false; };
  }, []);

  const tabs = kidTabs(state);
  const activeTab = tabs.find((item) => item.k === tab) || tabs[0];
  const cfg = activeTab ? kidTabCfg(activeTab.k, state) : null;
  const stats = kidCatalogStats(state);
  const svg = renderKid(state);

  /* Bảng tương thích thân × linh kiện: tab chỉ hiện nhóm mà thân đang chọn
   * nhận, các nhóm còn lại bị sanitizeKid bỏ thật khi lưu hồ sơ. */
  const groups = kidAllTabs().filter((item) => item.k !== 'body');
  const slots = kidBodySlots(state.body);
  const bodyName = kidBodies()[state.body]?.n || state.body;

  const pick = (id) => {
    const field = activeTab?.k;
    if (!field) return;
    /* Chọn thân = đổi luôn "diện" chuẩn (tóc, áo/váy, giày) giống modal ở
     * client, để admin nhìn đúng bộ đồ mà bé sẽ nhận. */
    if (field === 'body') {
      setState((current) => kidApplyBody(current, id));
      return;
    }
    setState((current) => sanitizeKid({ ...current, [field]: id }));
  };

  const applyPreset = (kind) => {
    setState(kidPreset(kind));
    setTab('body');
  };

  const reset = () => {
    setState(kidDefaults());
    setTab('body');
  };

  const selectedId = activeTab ? state[activeTab.k] : null;
  const selectedKey = activeTab && selectedId != null ? `${activeTab.k}:${selectedId}` : null;
  const selectedOverride = selectedKey ? (overrides[selectedKey] || {}) : {};
  const overridesDirty = JSON.stringify(overrides) !== JSON.stringify(savedOverrides);
  const patchOverride = (patch) => {
    if (!selectedKey) return;
    setOverrides((current) => {
      const next = { ...current };
      const merged = { ...(next[selectedKey] || {}), ...patch };
      if (!String(merged.label || '').trim()) delete merged.label;
      if (!merged.hidden) delete merged.hidden;
      if (Object.keys(merged).length) next[selectedKey] = merged;
      else delete next[selectedKey];
      return next;
    });
  };
  const saveOverrides = async () => {
    setSavingOverrides(true);
    try {
      const saved = await gameConfigStore.set(AVATAR_ITEMS_CONFIG_KEY, { overrides });
      const confirmed = saved?.config?.values?.overrides || {};
      setOverrides(confirmed);
      setSavedOverrides(confirmed);
      setAvatarItemOverrides(confirmed);
      showToast?.('Đã lưu tên/hiển thị vật phẩm — modal chọn đồ của học sinh dùng bản mới', 'success');
    } catch (e) {
      showToast?.(e?.message || 'Không lưu được vật phẩm avatar', 'error');
    } finally { setSavingOverrides(false); }
  };

  const copyDataPath = async () => {
    try {
      await navigator.clipboard.writeText(DATA_FILE);
      showToast(`Đã copy "${DATA_FILE}"`, 'success');
    } catch {
      showToast('Trình duyệt chặn copy - hãy copy tay', 'error');
    }
  };

  return (
    <div className="avatar-item__block">
      <div className="avatar-item__layout admin-muted-text admin-flex-row note-card">
        <Lightbulb className="avatar-item__lightbulb" />
        <span>
          Hình vẽ nằm trong file mã nguồn (dressUpAvatarData.js); tên hiển thị và ẩn/hiện món sửa ngay ở panel dưới và lưu lên máy chủ.
          Đây là danh mục phụ kiện của hệ avatar mới. Mắt, mũi, miệng, lông mày, má nằm trong tab <strong>Mặt</strong>.
          Không phải thân nào cũng mặc được mọi thứ — bảng <strong>Linh kiện của {bodyName}</strong> bên cạnh cho biết
          thân đang chọn nhận nhóm nào, và tab chỉ hiện đúng các nhóm đó.
          Hình vẽ nằm trong mã frontend <code className="avatar-item__text--2">{DATA_FILE}</code>; tên/ẩn món lưu ở máy chủ (game-configs/avatar-items).
          Hồ sơ người chơi chỉ lưu <strong>ID</strong> món đồ; client tự render bằng đúng bộ dữ liệu này nên
          admin và trang cá nhân luôn khớp nhau — không phụ thuộc markup từ backend.
        </span>
      </div>

      <StatGrid stats={[
        { icon: <Layers />, value: stats.tabs.length, label: 'Nhóm phụ kiện' },
        { icon: <Palette />, value: stats.itemCount, label: 'Lựa chọn' },
        { icon: <PersonStanding />, value: stats.bodyCount, label: 'Body' },
        { icon: <BookOpen />, value: KID_LAYERS.length, label: 'Lớp vẽ' },
      ]} />

      <div className="avatar-item__grid admin-min-width-zero">
        <div className="avatar-item__block--2 admin-min-width-zero note-card">
          <div className="avatar-item__panel" style={{ background: 'var(--stage, #f7f1e7)' }}>
            <svg viewBox="0 0 512 700" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg"
              dangerouslySetInnerHTML={{ __html: svg }} />
          </div>
          <div className="avatar-item__layout--2 admin-flex-row">
            {/* Một nút cho mỗi thân trong BODIES — thêm body mới là nút tự xuất hiện */}
            {kidPresets().map((preset) => (
              <Button key={preset.kind} onClick={() => applyPreset(preset.kind)}
                className={`avatar-item__button--4 ${
                  preset.overlays
                    ? "avatar-item__button--5 admin-muted-text admin-bg-surface admin-accent-surface"
                    : "avatar-item__button--6 admin-bg-surface admin-accent-surface"
                }`}>
                {preset.label}
              </Button>
            ))}
            <Button onClick={reset}
              className="avatar-item__button--7 admin-muted-text admin-flex-row admin-bg-surface admin-accent-surface">
              <RotateCcw className="avatar-item__rotate-ccw" /> Mặc lại
            </Button>
          </div>
          <div className="avatar-item__panel--2">
            <div className="avatar-item__layout--3 admin-flex-row">
              <h3 className="avatar-item__subsection-title">Linh kiện của {bodyName}</h3>
              <span className="avatar-item__text--3 admin-muted-text">{slots.length}/{groups.length}</span>
            </div>
            <ul className="avatar-item__list">
              {groups.map((item) => {
                const ok = slots.includes(item.k);
                return (
                  <li key={item.k}>
                    <Button
                      onClick={() => ok && setTab(item.k)}
                      disabled={!ok}
                      aria-pressed={item.k === activeTab?.k}
                      title={ok ? `Xem nhóm ${item.l}` : `${bodyName} không dùng nhóm ${item.l}`}
                      className={`avatar-item__button--8 admin-flex-row ${
                        ok
                          ? "avatar-item__button--9 admin-muted-text"
                          : "avatar-item__button--10 admin-muted-text"
                      }`}
                    >
                      {ok ? <Check className="avatar-item__check" /> : <X className="avatar-item__x admin-muted-text" />}
                      <span className="avatar-item__text--4">{item.l}</span>
                    </Button>
                  </li>
                );
              })}
            </ul>
            <p className="avatar-item__text--5 admin-muted-text">
              Các nhóm thân này không nhận: tab ẩn và hồ sơ lưu về null/mặc định (khai báo ở
              <code className="avatar-item__text--6"> BODIES[code].slots</code>).
            </p>
          </div>

          <p className="avatar-item__text--7 admin-muted-text">
            Chọn item bên phải để xem thay đổi trực tiếp
          </p>
        </div>

        <div className="avatar-item__block--3 admin-min-width-zero note-card">
          <div className="avatar-item__layout--4 admin-flex-row admin-min-width-zero">
            {tabs.map((item) => (
              <Button
                key={item.k}
                onClick={() => setTab(item.k)}
                className={`avatar-item__button--11 admin-pill ${
                  item.k === activeTab?.k ? "avatar-item__button--12 admin-white-text admin-bg-surface admin-accent-surface" : "avatar-item__button--5 admin-muted-text admin-bg-surface admin-accent-surface"
                }`}
              >
                {item.l}
              </Button>
            ))}
          </div>

          <div className="avatar-item__layout--5 admin-flex-row">
            <div className="avatar-item__text--8">{activeTab?.l}</div>
            <div className="avatar-item__text--3 admin-muted-text">
              {cfg?.ids?.length || 0} lựa chọn
            </div>
          </div>

          <div className="avatar-item__grid--2">
            {cfg?.nullable && (
              <ItemThumb cfg={cfg} id={null} selected={!state[activeTab.k]} onClick={() => pick(null)} />
            )}
            {(cfg?.ids || []).map((id) => (
              <ItemThumb
                key={String(id)}
                cfg={cfg}
                id={id}
                selected={state[activeTab.k] === id}
                onClick={() => pick(id)}
              />
            ))}
          </div>

          <div className="avatar-item__layout--6 admin-muted-text admin-flex-row">
            <IconCheck className="avatar-item__icon-check" />
            {activeTab ? kidItemLabel(activeTab.k, state[activeTab.k]) : ''}
          </div>
        </div>
      </div>

      <div className="avatar-item__grid--3">
        <div className="avatar-item__block--4 note-card">
          <h3 className="avatar-item__subsection-title--2">Thứ tự lớp trên body</h3>
          <div className="avatar-item__block--5">
            {KID_LAYERS.map((layer, index) => (
              <div key={layer.key} className="avatar-item__layout--7 admin-flex-row">
                <span className="avatar-item__text--9 admin-muted-text">{index + 1}</span>
                <div>
                  <span className="avatar-item__text--10 admin-muted-text">{layer.name}</span>
                  <span className="avatar-item__text--11 admin-muted-text"> — {layer.detail}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="avatar-item__block--4 note-card">
          <h3 className="avatar-item__subsection-title--2">Vị trí mặt trên body</h3>
          <div className="avatar-item__text--12 admin-muted-text">
            <p><strong>Mắt:</strong> <code className="avatar-item__block--6">x=224 / 288, y=210</code></p>
            <p><strong>Lông mày:</strong> <code className="avatar-item__block--6">y≈186</code></p>
            <p><strong>Má:</strong> <code className="avatar-item__block--6">x=205 / 307, y=244</code></p>
            <p><strong>Mũi:</strong> <code className="avatar-item__block--6">x=256, y=218–241</code></p>
            <p><strong>Miệng:</strong> <code className="avatar-item__block--6">y≈258–280</code></p>
            <p className="avatar-item__text--13 admin-muted-text">
              Các toạ độ này dùng chung viewBox <code className="avatar-item__block--6">512 × 700</code> với body và phụ kiện.
            </p>
          </div>
        </div>
      </div>

      <div className="avatar-item__edit-panel note-card">
        <h3 className="avatar-item__subsection-title--2">Sửa vật phẩm đang chọn</h3>
        {selectedId == null ? (
          <p className="avatar-item__text--14 admin-muted-text">Chọn một món ở lưới trên để đổi tên hiển thị hoặc ẩn khỏi modal chọn đồ của học sinh.</p>
        ) : (
          <>
            <p className="avatar-item__text--14 admin-muted-text">
              {activeTab?.l}: <strong>{kidItemLabel(activeTab.k, selectedId)}</strong> ({String(selectedId)})
              {selectedOverride.hidden ? ' — đang ẩn khỏi modal chọn đồ' : ''}
            </p>
            <div className="avatar-item__edit-row">
              <label className="avatar-item__edit-label">
                Tên hiển thị (để trống = tên gốc)
                <Input variant="plain" eventChange value={selectedOverride.label || ''}
                  placeholder={kidItemLabel(activeTab.k, selectedId)} maxLength={60}
                  onChange={(e) => patchOverride({ label: e.target.value })}
                  className="avatar-item__edit-field" />
              </label>
              <label className="avatar-item__edit-toggle">
                <Input variant="plain" eventChange type="checkbox" checked={Boolean(selectedOverride.hidden)}
                  onChange={(e) => patchOverride({ hidden: e.target.checked })} />
                Ẩn khỏi modal chọn đồ (bé đang mặc vẫn giữ nguyên)
              </label>
            </div>
          </>
        )}
        <div className="avatar-item__edit-actions">
          <span className="avatar-item__text--14 admin-muted-text">
            {Object.keys(overrides).length} món đã sửa{overridesDirty ? ' · có thay đổi chưa lưu' : ''}
          </span>
          <Button variant="primary" disabled={!overridesDirty || savingOverrides} onClick={saveOverrides}>
            <Save className="avatar-item__save-icon" /> {savingOverrides ? 'Đang lưu…' : 'Lưu lên máy chủ'}
          </Button>
        </div>
      </div>

      <div className="avatar-item__layout--2 admin-flex-row">
        <Button variant="ghost" onClick={() => onSwitchTab?.('body')}>
          Xem Thân Avatar
        </Button>
        <Button variant="primary" onClick={copyDataPath}>
          Copy đường dẫn dữ liệu
        </Button>
      </div>

      <div className="avatar-item__text--14 admin-muted-text">
        Có {Object.keys(kidBodies()).length} body trong hệ DressUp. Thêm hình vẽ mới vẫn sửa file dữ liệu rồi build lại; đổi tên/ẩn món thì lưu ở panel trên.
      </div>
    </div>
  );
}
