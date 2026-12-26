import { useCallback, useState } from 'react';
import { GhostButton, PrimaryButton } from '../../components/ui';
import { kidPresets, kidPreset, renderKid } from '../../lib/dressUpCatalog.js';

const DATA_FILE = 'src/games/_shared/lib/dressUpAvatarData.js';

function BodyCard({ preview, onCopy, copied }) {
  const svg = renderKid(preview.state);
  return (
    <div className="note-card edu-p-3 edu-flex edu-gap-3">
      <div className="edu-w-20 edu-shrink-0 edu-rounded-lg edu-bg-ink-0-04 edu-overflow-hidden">
        <svg viewBox="0 0 512 700" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg"
          dangerouslySetInnerHTML={{ __html: svg }} />
      </div>
      <div className="edu-flex-1 edu-min-w-0-179d12 edu-flex edu-flex-col edu-justify-between">
        <div>
          <div className="edu-font-semibold edu-text-sm edu-text-ink edu-truncate">{preview.name}</div>
          <div className="edu-text-10px edu-font-mono edu-text-ink-40 edu-mt-0-5-f8e47d">{preview.code}</div>
          <p className="edu-text-11px edu-text-ink-50 edu-mt-1-cc2c9a edu-leading-snug">{preview.note}</p>
          <div className="edu-flex edu-flex-wrap edu-gap-1 edu-mt-1-5">
            <span className="edu-px-1-5 edu-py-0-5 edu-rounded edu-text-9px edu-font-bold edu-bg-teal-15 edu-text-teal">
              {preview.badge}
            </span>
            {preview.selfClothed && (
              <span className="edu-px-1-5 edu-py-0-5 edu-rounded edu-text-9px edu-font-bold edu-bg-teal-10 edu-text-teal">
                Tự mặc đồ
              </span>
            )}
            {preview.overlays === false && (
              <span className="edu-px-1-5 edu-py-0-5 edu-rounded edu-text-9px edu-font-bold edu-bg-amber-100 edu-text-amber-600">
                {preview.slots.length ? `Chỉ nhận ${preview.slots.length} nhóm linh kiện` : 'Không nhận phụ kiện'}
              </span>
            )}
          </div>
        </div>
        <button onClick={() => onCopy(preview.copyValue)}
          className="edu-mt-2-2c9310 edu-self-start edu-text-11px edu-font-semibold edu-text-ticket edu-hover-underline">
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
    <div className="edu-space-y-4">
      <div className="note-card edu-p-3 edu-text-xs edu-text-ink-60">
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

      <div className="edu-grid edu-gap-3 edu-sm-grid-cols-2 edu-lg-grid-cols-3">
        {previews.map((preview) => (
          <BodyCard key={preview.name} preview={preview} onCopy={copy} copied={copied} />
        ))}
      </div>

      <div className="note-card edu-p-4">
        <h3 className="edu-font-display edu-text-sm edu-text-ink edu-mb-2">Vị trí các lớp trên body</h3>
        <ol className="edu-list-decimal edu-list-inside edu-space-y-1 edu-text-xs edu-text-ink-60">
          <li>Phụ kiện sau thân (áo choàng, túi) → thứ sau lưng bộ đồ (khăn, áo choàng) → Tóc sau → Thân (tay, cổ, đầu).</li>
          <li>Mặt: mắt ở <code className="edu-font-mono">x=224/288, y=210</code>, mũi ở <code className="edu-font-mono">x=256, y=218–241</code>, miệng ở <code className="edu-font-mono">y≈258–280</code>.</li>
          <li>Tóc trước → Áo/Váy → Quần → Giày → chi tiết bộ đồ (mũ, thắt lưng, phù hiệu, bốt) → Phụ kiện trước → Kính → Mũ.</li>
          <li>Mặc váy sẽ tự ẩn lớp quần; body rồng bỏ qua toàn bộ lớp phụ kiện.</li>
          <li>Kamen Rider và Superman dùng chung khung đầu/cổ/tay và đường may của bé trai nên áo, quần, giày, mũ, kính gắn vào là đúng chỗ; bộ đồ chỉ vẽ thêm lớp ngoài.</li>
        </ol>
      </div>

      <div className="note-card edu-p-4">
        <h3 className="edu-font-display edu-text-sm edu-text-ink edu-mb-2">Thêm hoặc sửa avatar</h3>
        <ol className="edu-list-decimal edu-list-inside edu-space-y-1 edu-text-xs edu-text-ink-60">
          <li>Mở <code className="edu-font-mono">{DATA_FILE}</code>.</li>
          <li>Thêm body vào <code className="edu-font-mono">BODIES</code> (kèm <code className="edu-font-mono">slug</code>, <code className="edu-font-mono">hint</code>, <code className="edu-font-mono">selfClothed</code> nếu thân tự mặc đồ), mặt vào <code className="edu-font-mono">FACES</code>, tóc vào <code className="edu-font-mono">HAIRS</code>.</li>
          <li>Thân có bộ đồ riêng thì thêm 3 móc <code className="edu-font-mono">body/back/top</code> vào <code className="edu-font-mono">HERO_SUITS</code> và "diện" chuẩn vào <code className="edu-font-mono">BODY_LOOKS</code>.</li>
          <li>Thêm áo/váy/quần/giày/kính/mũ/phụ kiện vào đúng registry tương ứng.</li>
          <li>Thêm tab vào <code className="edu-font-mono">KID_TABS</code> và cấu hình preview trong <code className="edu-font-mono">tabCfg</code>.</li>
          <li>Thêm mã body mới vào <code className="edu-font-mono">server/src/lib/outfitCatalog.js</code> — thiếu thì hồ sơ gửi lên bị trả về <code className="edu-font-mono">body_01</code>.</li>
          <li>Chạy <code className="edu-font-mono">npm run avatars:export-bodies</code> rồi build lại frontend; trang hồ sơ, 2 game dress-up và các trang admin dùng chung thay đổi.</li>
        </ol>
      </div>

      <div className="edu-flex edu-gap-2">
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
