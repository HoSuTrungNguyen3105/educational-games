import { useState } from 'react';
import { GhostButton } from '../../components/ui';
import { KID_LAYERS, kidPresets, kidPreset, renderKid } from '../../lib/dressUpCatalog.js';

/* Panel tab "Mẫu Avatar" của trang gộp AvatarManagement — trước đây là trang
 * riêng /dashboard/avatar-template. onSwitchTab do trang gộp truyền xuống. */
export default function AvatarTemplateEditor({ onSwitchTab }) {
  const [kind, setKind] = useState('boy');
  const svg = renderKid(kidPreset(kind));

  return (
    <div className="edu-space-y-4">
      <div className="note-card edu-p-3 edu-text-xs edu-text-ink-60">
        Chỉ tham khảo — dữ liệu nằm trong file mã nguồn (dressUpAvatarData.js), muốn thay đổi phải sửa file rồi build lại.
      </div>

      <div className="note-card edu-p-3 edu-text-xs edu-text-ink-60">
        Thứ tự lớp được render cố định trong <code className="edu-font-mono edu-text-11px">renderKid</code>.
        Mắt, mũi, miệng nằm trong lớp <strong>Mặt</strong>; kính và mũ luôn vẽ trên cùng.
      </div>

      <div className="edu-grid edu-gap-4 edu-lg-grid-cols-320px-1fr edu-items-start">
        <div className="note-card edu-p-4 edu-space-y-3">
          <div className="edu-rounded-xl edu-overflow-hidden" style={{ background: 'var(--stage, #f7f1e7)' }}>
            <svg viewBox="0 0 512 700" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg"
              dangerouslySetInnerHTML={{ __html: svg }} />
          </div>
          <div className="edu-flex edu-flex-wrap edu-gap-2">
            {/* Preset lấy thẳng từ BODIES (slug) → thêm thân mới là nút tự xuất hiện */}
            {kidPresets().map((preset) => (
              <button
                key={preset.kind}
                onClick={() => setKind(preset.kind)}
                className={`edu-px-2 edu-py-1-5 edu-rounded-lg edu-text-11px edu-font-semibold edu-transition ${
                  kind === preset.kind ? "edu-bg-pink edu-text-white" : "edu-bg-ink-5 edu-text-ink-60 edu-hover-bg-ink-10"
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        <div className="note-card edu-p-4">
          <h3 className="edu-font-display edu-text-sm edu-text-ink edu-mb-3">Thứ tự vẽ</h3>
          <div className="edu-space-y-2">
            {KID_LAYERS.map((layer, index) => (
              <div key={layer.key} className="edu-flex edu-items-start edu-gap-3 edu-px-3 edu-py-2 edu-rounded-xl edu-bg-ink-0-03">
                <span className="edu-w-5 edu-text-right edu-font-mono edu-text-11px edu-text-ink-30 edu-font-semibold">
                  {index + 1}
                </span>
                <div className="edu-min-w-0-179d12">
                  <div className="edu-text-sm edu-font-semibold edu-text-ink-80">{layer.name}</div>
                  <div className="edu-text-11px edu-text-ink-40">{layer.detail}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="note-card edu-p-4 edu-text-xs edu-text-ink-60 edu-leading-relaxed">
        <p><strong>Mắt:</strong> <code className="edu-font-mono">x=224 / 288, y=210</code> · <strong>Mũi:</strong> <code className="edu-font-mono">x=256, y=218–241</code> · <strong>Miệng:</strong> <code className="edu-font-mono">y≈258–280</code>.</p>
        <p className="edu-mt-1-cc2c9a">Body rồng bỏ qua toàn bộ lớp phụ kiện. Mặc váy sẽ tự ẩn lớp quần.</p>
      </div>

      <GhostButton onClick={() => onSwitchTab?.('items')}>
        Mở Avatar Items
      </GhostButton>
    </div>
  );
}
