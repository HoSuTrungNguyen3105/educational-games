import { useCallback, useState } from 'react';
import { GhostButton, PrimaryButton } from '../../components/ui';
import { kidPresets, kidPreset, renderKid } from '../../lib/dressUpCatalog.js';

const DATA_FILE = 'src/games/_shared/lib/dressUpAvatarData.js';

function BodyCard({ preview, onCopy, copied }) {
  const svg = renderKid(preview.state);
  return (
    <div className="body-custom-import__layout admin-flex-row note-card">
      <div className="body-custom-import__panel admin-bg-surface admin-accent-surface">
        <svg viewBox="0 0 512 700" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg"
          dangerouslySetInnerHTML={{ __html: svg }} />
      </div>
      <div className="body-custom-import__layout--2 admin-flex-row admin-flex-grow admin-min-width-zero">
        <div>
          <div className="body-custom-import__text">{preview.name}</div>
          <div className="body-custom-import__text--2 admin-muted-text">{preview.code}</div>
          <p className="body-custom-import__text--3 admin-muted-text">{preview.note}</p>
          <div className="body-custom-import__layout--3 admin-flex-row">
            <span className="body-custom-import__badge admin-bg-surface admin-accent-surface">
              {preview.badge}
            </span>
            {preview.selfClothed && (
              <span className="body-custom-import__badge--2 admin-bg-surface admin-accent-surface">
                Tự mặc đồ
              </span>
            )}
            {preview.overlays === false && (
              <span className="body-custom-import__badge--3 admin-bg-surface admin-accent-surface">
                {preview.slots.length ? `Chỉ nhận ${preview.slots.length} nhóm linh kiện` : 'Không nhận phụ kiện'}
              </span>
            )}
          </div>
        </div>
        <button onClick={() => onCopy(preview.copyValue)}
          className="body-custom-import__button">
          {copied === preview.copyValue ? 'Đã copy' : 'Copy mã'}
        </button>
      </div>
    </div>
  );
}

/* Panel tab "Thân Avatar" của trang gộp AvatarManagement — trước đây là trang
 * riêng /dashboard/body-custom. onSwitchTab do trang gộp truyền xuống. */
export default function BodyCustomImport({ showToast, onSwitchTab }) {
  const [copied, setCopied] = useState(null);
  /* Danh sách thân lấy thẳng từ data (BODIES.slug/hint) → thêm body mới trong
   * dressUpAvatarData.js là trang này có thẻ mới ngay, không phải sửa UI. */
  const previews = kidPresets().map((preset) => ({
    name: preset.label,
    code: preset.code,
    note: preset.hint,
    badge: `Mẫu ${preset.label.toLowerCase()}`,
    state: kidPreset(preset.kind),
    copyValue: preset.code,
    overlays: preset.overlays,
    selfClothed: preset.selfClothed,
    slots: preset.slots,
  }));

  const copy = useCallback(async (value) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(value);
      showToast(`Đã copy "${value}"`, 'success');
      setTimeout(() => setCopied(null), 1500);
    } catch {
      showToast('Trình duyệt chặn copy - hãy copy tay', 'error');
    }
  }, [showToast]);

  return (
    <div className="body-custom-import__block">
      <div className="body-custom-import__text--4 admin-muted-text note-card">
        Chỉ tham khảo — dữ liệu nằm trong file mã nguồn (dressUpAvatarData.js), muốn thay đổi phải sửa file rồi build lại.
      </div>

      {/* <div className="note-card p-4 text-xs text-ink/70 leading-relaxed">
        <p>
          Avatar dùng chung dữ liệu với modal <strong>Tùy chỉnh Avatar</strong> ở trang hồ sơ:
          thân, mặt, tóc, màu tóc, da, áo, váy, quần, giày, kính, mũ và phụ kiện đều là các lớp riêng.
          Mắt, mũi, miệng nằm trong lớp <strong>Mặt</strong> tại <code className="font-mono text-[11px] bg-ink/5 px-1 rounded">FACES</code>.
        </p>
        <p className="mt-2">
          Dữ liệu nằm trong mã frontend: <code className="font-mono text-[11px] bg-ink/5 px-1 rounded">{DATA_FILE}</code>.
          Không lưu trong database và không cần gọi server.
        </p>
      </div> */}

      <div className="body-custom-import__grid">
        {previews.map((preview) => (
          <BodyCard key={preview.name} preview={preview} onCopy={copy} copied={copied} />
        ))}
      </div>

      <div className="body-custom-import__block--2 note-card">
        <h3 className="body-custom-import__subsection-title">Vị trí các lớp trên body</h3>
        <ol className="body-custom-import__list admin-muted-text">
          <li>Phụ kiện sau thân (áo choàng, túi) → thứ sau lưng bộ đồ (khăn, áo choàng) → Tóc sau → Thân (tay, cổ, đầu).</li>
          <li>Mặt: mắt ở <code className="body-custom-import__block--3">x=224/288, y=210</code>, mũi ở <code className="body-custom-import__block--3">x=256, y=218–241</code>, miệng ở <code className="body-custom-import__block--3">y≈258–280</code>.</li>
          <li>Tóc trước → Áo/Váy → Quần → Giày → chi tiết bộ đồ (mũ, thắt lưng, phù hiệu, bốt) → Phụ kiện trước → Kính → Mũ.</li>
          <li>Mặc váy sẽ tự ẩn lớp quần; body rồng bỏ qua toàn bộ lớp phụ kiện.</li>
          <li>Kamen Rider và Superman dùng chung khung đầu/cổ/tay và đường may của bé trai nên áo, quần, giày, mũ, kính gắn vào là đúng chỗ; bộ đồ chỉ vẽ thêm lớp ngoài.</li>
        </ol>
      </div>

      <div className="body-custom-import__block--2 note-card">
        <h3 className="body-custom-import__subsection-title">Thêm hoặc sửa avatar</h3>
        <ol className="body-custom-import__list admin-muted-text">
          <li>Mở <code className="body-custom-import__block--3">{DATA_FILE}</code>.</li>
          <li>Thêm body vào <code className="body-custom-import__block--3">BODIES</code> (kèm <code className="body-custom-import__block--3">slug</code>, <code className="body-custom-import__block--3">hint</code>, <code className="body-custom-import__block--3">selfClothed</code> nếu thân tự mặc đồ), mặt vào <code className="body-custom-import__block--3">FACES</code>, tóc vào <code className="body-custom-import__block--3">HAIRS</code>.</li>
          <li>Thân có bộ đồ riêng thì thêm 3 móc <code className="body-custom-import__block--3">body/back/top</code> vào <code className="body-custom-import__block--3">HERO_SUITS</code> và "diện" chuẩn vào <code className="body-custom-import__block--3">BODY_LOOKS</code>.</li>
          <li>Thêm áo/váy/quần/giày/kính/mũ/phụ kiện vào đúng registry tương ứng.</li>
          <li>Thêm tab vào <code className="body-custom-import__block--3">KID_TABS</code> và cấu hình preview trong <code className="body-custom-import__block--3">tabCfg</code>.</li>
          <li>Thêm mã body mới vào <code className="body-custom-import__block--3">server/src/lib/outfitCatalog.js</code> — thiếu thì hồ sơ gửi lên bị trả về <code className="body-custom-import__block--3">body_01</code>.</li>
          <li>Chạy <code className="body-custom-import__block--3">npm run avatars:export-bodies</code> rồi build lại frontend; trang hồ sơ, 2 game dress-up và các trang admin dùng chung thay đổi.</li>
        </ol>
      </div>

      <div className="body-custom-import__layout--4 admin-flex-row">
        <GhostButton onClick={() => onSwitchTab?.('items')}>
          Xem Avatar Items
        </GhostButton>
        <PrimaryButton onClick={() => copy(DATA_FILE)}>
          Copy đường dẫn file
        </PrimaryButton>
      </div>
    </div>
  );
}
