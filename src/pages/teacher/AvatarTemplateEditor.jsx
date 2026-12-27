import { useState } from 'react';
import { Button } from "../../components/ui";
import { KID_LAYERS, kidPresets, kidPreset, renderKid } from '../../lib/dressUpCatalog.js';

/* Panel tab "Mẫu Avatar" của trang gộp AvatarManagement — trước đây là trang
 * riêng /dashboard/avatar-template. onSwitchTab do trang gộp truyền xuống. */
export default function AvatarTemplateEditor({ onSwitchTab }) {
  const [kind, setKind] = useState('boy');
  const svg = renderKid(kidPreset(kind));

  return (
    <div className="avatar-template-editor__block">
      <div className="avatar-template-editor__text admin-muted-text note-card">
        Chỉ tham khảo — dữ liệu nằm trong file mã nguồn (dressUpAvatarData.js), muốn thay đổi phải sửa file rồi build lại.
      </div>

      <div className="avatar-template-editor__text admin-muted-text note-card">
        Thứ tự lớp được render cố định trong <code className="avatar-template-editor__text--2">renderKid</code>.
        Mắt, mũi, miệng nằm trong lớp <strong>Mặt</strong>; kính và mũ luôn vẽ trên cùng.
      </div>

      <div className="avatar-template-editor__grid">
        <div className="avatar-template-editor__block--2 note-card">
          <div className="avatar-template-editor__panel" style={{ background: 'var(--stage, #f7f1e7)' }}>
            <svg viewBox="0 0 512 700" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg"
              dangerouslySetInnerHTML={{ __html: svg }} />
          </div>
          <div className="avatar-template-editor__layout admin-flex-row">
            {/* Preset lấy thẳng từ BODIES (slug) → thêm thân mới là nút tự xuất hiện */}
            {kidPresets().map((preset) => (
              <Button
                key={preset.kind}
                onClick={() => setKind(preset.kind)}
                className={`avatar-template-editor__button ${
                  kind === preset.kind ? "avatar-template-editor__button--2 admin-white-text admin-bg-surface admin-accent-surface" : "avatar-template-editor__button--3 admin-muted-text admin-bg-surface admin-accent-surface"
                }`}
              >
                {preset.label}
              </Button>
            ))}
          </div>
        </div>

        <div className="avatar-template-editor__block--3 note-card">
          <h3 className="avatar-template-editor__subsection-title">Thứ tự vẽ</h3>
          <div className="avatar-template-editor__block--4">
            {KID_LAYERS.map((layer, index) => (
              <div key={layer.key} className="avatar-template-editor__layout--2 admin-flex-row admin-bg-surface admin-accent-surface">
                <span className="avatar-template-editor__text--3 admin-muted-text">
                  {index + 1}
                </span>
                <div className="avatar-template-editor__block--5 admin-min-width-zero">
                  <div className="avatar-template-editor__text--4 admin-muted-text">{layer.name}</div>
                  <div className="avatar-template-editor__text--5 admin-muted-text">{layer.detail}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="avatar-template-editor__text--6 admin-muted-text note-card">
        <p><strong>Mắt:</strong> <code className="avatar-template-editor__block--6">x=224 / 288, y=210</code> · <strong>Mũi:</strong> <code className="avatar-template-editor__block--6">x=256, y=218–241</code> · <strong>Miệng:</strong> <code className="avatar-template-editor__block--6">y≈258–280</code>.</p>
        <p className="avatar-template-editor__text--7">Body rồng bỏ qua toàn bộ lớp phụ kiện. Mặc váy sẽ tự ẩn lớp quần.</p>
      </div>

      <Button variant="ghost" onClick={() => onSwitchTab?.('items')}>
        Mở Avatar Items
      </Button>
    </div>
  );
}
