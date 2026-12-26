import { useState } from 'react';
import { GhostButton, IconCheck, PrimaryButton, StatGrid } from '../../components/ui';
import { Ban, BookOpen, Check, Layers, Lightbulb, Palette, PersonStanding, RotateCcw, X } from 'lucide-react';
import {
  KID_LAYERS, kidAllTabs, kidApplyBody, kidBodies, kidBodySlots, kidCatalogStats, kidDefaults,
  kidItemLabel, kidPreset, kidPresets, kidTabCfg, kidTabs, renderKid, sanitizeKid,
} from '../../lib/dressUpCatalog.js';

const DATA_FILE = 'src/games/_shared/lib/dressUpAvatarData.js';

function ItemThumb({ cfg, id, selected, onClick }) {
  const vb = cfg.vbFor ? cfg.vbFor(id) : cfg.vb;
  return (
    <button
      onClick={onClick}
      aria-pressed={selected}
      title={id === null ? 'Không dùng' : id}
      className={`edu-aspect-square edu-rounded-xl edu-border-2 edu-flex edu-items-center edu-justify-center edu-overflow-hidden edu-transition ${
        selected ? "edu-border-pink edu-shadow-md" : "edu-border-ink-10 edu-hover-border-pink-40"
      }`}
      style={{ background: 'var(--stage, #f7f1e7)' }}
    >
      {id === null ? (
        <Ban className="edu-w-5 edu-h-5 edu-text-ink-40" />
      ) : cfg.kind === 'dot' ? (
        <span
          className="edu-w-58 edu-aspect-square edu-rounded-full edu-border edu-border-black-10"
          style={{ background: cfg.dot(id) }}
        />
      ) : (
        <svg viewBox={vb} width="100%" height="100%">
          <g dangerouslySetInnerHTML={{ __html: cfg.pv(id) }} />
        </svg>
      )}
    </button>
  );
}

/* Panel tab "Vật phẩm" của trang gộp AvatarManagement — trước đây là trang
 * riêng /dashboard/avatar-items. onSwitchTab do trang gộp truyền xuống. */
export default function AvatarItemManagement({ showToast, onSwitchTab }) {
  const [state, setState] = useState(() => kidDefaults());
  const [tab, setTab] = useState('body');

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

  const copyDataPath = async () => {
    try {
      await navigator.clipboard.writeText(DATA_FILE);
      showToast(`Đã copy "${DATA_FILE}"`, 'success');
    } catch {
      showToast('Trình duyệt chặn copy - hãy copy tay', 'error');
    }
  };

  return (
    <div className="edu-space-y-4">
      <div className="note-card edu-p-3 edu-text-xs edu-text-ink-60 edu-flex edu-items-start edu-gap-2">
        <Lightbulb className="edu-w-3-5 edu-h-3-5 edu-text-gold edu-shrink-0 edu-mt-0-5-f8e47d" />
        <span>
          Chỉ tham khảo — dữ liệu nằm trong file mã nguồn (dressUpAvatarData.js), muốn thay đổi phải sửa file rồi build lại.
          Đây là danh mục phụ kiện của hệ avatar mới. Mắt, mũi, miệng, lông mày, má nằm trong tab <strong>Mặt</strong>.
          Không phải thân nào cũng mặc được mọi thứ — bảng <strong>Linh kiện của {bodyName}</strong> bên cạnh cho biết
          thân đang chọn nhận nhóm nào, và tab chỉ hiện đúng các nhóm đó.
          Dữ liệu nằm trong mã frontend <code className="edu-font-mono edu-text-11px">{DATA_FILE}</code>, không lưu database.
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

      <div className="edu-grid edu-gap-4 edu-lg-grid-cols-300px-1fr edu-items-start edu-min-w-0-179d12">
        <div className="note-card edu-p-4 edu-space-y-3 edu-min-w-0-179d12">
          <div className="edu-rounded-xl edu-overflow-hidden edu-max-w-340px edu-mx-auto edu-lg-max-w-none edu-lg-mx-0" style={{ background: 'var(--stage, #f7f1e7)' }}>
            <svg viewBox="0 0 512 700" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg"
              dangerouslySetInnerHTML={{ __html: svg }} />
          </div>
          <div className="edu-flex edu-flex-wrap edu-gap-2">
            {/* Một nút cho mỗi thân trong BODIES — thêm body mới là nút tự xuất hiện */}
            {kidPresets().map((preset) => (
              <button key={preset.kind} onClick={() => applyPreset(preset.kind)}
                className={`edu-px-2 edu-py-1-5 edu-rounded-lg edu-text-11px edu-font-semibold ${
                  preset.overlays
                    ? "edu-bg-ink-5 edu-text-ink-60 edu-hover-bg-ink-10"
                    : "edu-bg-amber-100 edu-text-amber-700 edu-hover-bg-amber-200"
                }`}>
                {preset.label}
              </button>
            ))}
            <button onClick={reset}
              className="edu-px-2 edu-py-1-5 edu-rounded-lg edu-text-11px edu-font-semibold edu-bg-ink-5 edu-text-ink-60 edu-hover-bg-ink-10 edu-flex edu-items-center edu-justify-center edu-gap-1">
              <RotateCcw className="edu-w-3 edu-h-3" /> Mặc lại
            </button>
          </div>
          <div className="edu-border-t edu-border-ink-10 edu-pt-3">
            <div className="edu-flex edu-items-center edu-justify-between edu-mb-2">
              <h3 className="edu-font-display edu-text-sm edu-text-ink">Linh kiện của {bodyName}</h3>
              <span className="edu-text-11px edu-font-mono edu-text-ink-40">{slots.length}/{groups.length}</span>
            </div>
            <ul className="edu-grid edu-grid-cols-2 edu-gap-1">
              {groups.map((item) => {
                const ok = slots.includes(item.k);
                return (
                  <li key={item.k}>
                    <button
                      onClick={() => ok && setTab(item.k)}
                      disabled={!ok}
                      aria-pressed={item.k === activeTab?.k}
                      title={ok ? `Xem nhóm ${item.l}` : `${bodyName} không dùng nhóm ${item.l}`}
                      className={`edu-w-full edu-rounded-lg edu-px-2 edu-py-1 edu-text-left edu-text-11px edu-font-semibold edu-flex edu-items-center edu-gap-1-5 ${
                        ok
                          ? "edu-text-ink-70 edu-hover-bg-ink-10"
                          : "edu-text-ink-30 edu-cursor-not-allowed"
                      }`}
                    >
                      {ok ? <Check className="edu-w-3 edu-h-3 edu-text-teal edu-shrink-0" /> : <X className="edu-w-3 edu-h-3 edu-text-ink-25 edu-shrink-0" />}
                      <span className="edu-truncate">{item.l}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
            <p className="edu-text-11px edu-text-ink-40 edu-mt-2-2c9310">
              Các nhóm thân này không nhận: tab ẩn và hồ sơ lưu về null/mặc định (khai báo ở
              <code className="edu-font-mono edu-text-10px"> BODIES[code].slots</code>).
            </p>
          </div>

          <p className="edu-text-11px edu-text-ink-45 edu-text-center">
            Chọn item bên phải để xem thay đổi trực tiếp
          </p>
        </div>

        <div className="note-card edu-p-4 edu-min-w-0-179d12">
          <div className="edu-flex edu-gap-1-5 edu-overflow-x-auto edu-pb-2 edu-min-w-0-179d12">
            {tabs.map((item) => (
              <button
                key={item.k}
                onClick={() => setTab(item.k)}
                className={`edu-flex-none edu-rounded-full edu-px-3 edu-py-1-5 edu-text-xs edu-font-semibold edu-transition ${
                  item.k === activeTab?.k ? "edu-bg-pink edu-text-white" : "edu-bg-ink-5 edu-text-ink-60 edu-hover-bg-ink-10"
                }`}
              >
                {item.l}
              </button>
            ))}
          </div>

          <div className="edu-flex edu-items-center edu-justify-between edu-gap-3 edu-mt-3 edu-mb-2">
            <div className="edu-text-sm edu-font-semibold edu-text-ink">{activeTab?.l}</div>
            <div className="edu-text-11px edu-font-mono edu-text-ink-40">
              {cfg?.ids?.length || 0} lựa chọn
            </div>
          </div>

          <div className="edu-grid edu-grid-cols-4 edu-sm-grid-cols-5 edu-md-grid-cols-6 edu-gap-2">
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

          <div className="edu-mt-3 edu-flex edu-items-center edu-gap-2 edu-text-xs edu-text-ink-50">
            <IconCheck className="edu-w-3-5 edu-h-3-5 edu-text-teal" />
            {activeTab ? kidItemLabel(activeTab.k, state[activeTab.k]) : ''}
          </div>
        </div>
      </div>

      <div className="edu-grid edu-gap-4 edu-lg-grid-cols-2 edu-items-start">
        <div className="note-card edu-p-4">
          <h3 className="edu-font-display edu-text-sm edu-text-ink edu-mb-3">Thứ tự lớp trên body</h3>
          <div className="edu-space-y-1-5">
            {KID_LAYERS.map((layer, index) => (
              <div key={layer.key} className="edu-flex edu-items-start edu-gap-2 edu-text-xs">
                <span className="edu-w-5 edu-text-right edu-font-mono edu-text-ink-30">{index + 1}</span>
                <div>
                  <span className="edu-font-semibold edu-text-ink-75">{layer.name}</span>
                  <span className="edu-text-ink-40"> — {layer.detail}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="note-card edu-p-4">
          <h3 className="edu-font-display edu-text-sm edu-text-ink edu-mb-3">Vị trí mặt trên body</h3>
          <div className="edu-space-y-2 edu-text-xs edu-text-ink-60 edu-leading-relaxed">
            <p><strong>Mắt:</strong> <code className="edu-font-mono">x=224 / 288, y=210</code></p>
            <p><strong>Lông mày:</strong> <code className="edu-font-mono">y≈186</code></p>
            <p><strong>Má:</strong> <code className="edu-font-mono">x=205 / 307, y=244</code></p>
            <p><strong>Mũi:</strong> <code className="edu-font-mono">x=256, y=218–241</code></p>
            <p><strong>Miệng:</strong> <code className="edu-font-mono">y≈258–280</code></p>
            <p className="edu-text-ink-40 edu-pt-1">
              Các toạ độ này dùng chung viewBox <code className="edu-font-mono">512 × 700</code> với body và phụ kiện.
            </p>
          </div>
        </div>
      </div>

      <div className="edu-flex edu-flex-wrap edu-gap-2">
        <GhostButton onClick={() => onSwitchTab?.('body')}>
          Xem Thân Avatar
        </GhostButton>
        <PrimaryButton onClick={copyDataPath}>
          Copy đường dẫn dữ liệu
        </PrimaryButton>
      </div>

      <div className="edu-text-11px edu-text-ink-40">
        Có {Object.keys(kidBodies()).length} body trong hệ DressUp. Thay đổi item/giá trị tại file dữ liệu rồi build lại.
      </div>
    </div>
  );
}
