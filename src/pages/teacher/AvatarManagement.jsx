import { useCallback, useEffect, useState } from 'react';
import { ManagementHeader } from '../../components/ui';
import { LayoutTemplate, PersonStanding, Shirt, Sparkles } from 'lucide-react';
import AvatarItemManagement from './AvatarItemManagement.jsx';
import AvatarTemplateEditor from './AvatarTemplateEditor.jsx';
import BodyCustomImport from './BodyCustomImport.jsx';
import SpriteCharacterStudio from './SpriteCharacterStudio.jsx';

/* Trang Avatar gộp: 3 trang cũ (Avatar Items / Avatar Template / Thân Avatar)
 * cùng một luồng nghiệp vụ DressUp, chỉ khác góc nhìn, nên nay là 3 tab của
 * một trang duy nhất ở route chuẩn /dashboard/avatar-items.
 * Tab đồng bộ qua ?tab= trên hash: bấm tab thì URL cập nhật, tải lại trang
 * hay share link vẫn mở đúng tab. Route cũ (/dashboard/avatar-template,
 * /dashboard/body-custom) được TeacherApp chuyển hướng về đây kèm ?tab=. */

const TABS = [
  { key: 'items', label: 'Vật phẩm', icon: Shirt },
  { key: 'template', label: 'Mẫu Avatar', icon: LayoutTemplate },
  { key: 'body', label: 'Thân Avatar', icon: PersonStanding },
  { key: 'studio', label: 'Mô phỏng & kiểm tra', icon: Sparkles },
];
const TAB_KEYS = TABS.map((t) => t.key);

/* Router tự chế bỏ qua query khi match route nên trang tự đọc ?tab= từ hash. */
function tabFromHash() {
  const query = (window.location.hash || '').split('?')[1] || '';
  const tab = new URLSearchParams(query).get('tab');
  return TAB_KEYS.includes(tab) ? tab : null;
}

export default function AvatarManagement({ showToast, defaultTab = 'items' }) {
  const [tab, setTab] = useState(() => tabFromHash() || defaultTab);

  /* Hash đổi từ bên ngoài (chuyển hướng route cũ, back/forward, bấm menu về
   * route chuẩn không kèm ?tab=) thì tab đi theo URL. */
  useEffect(() => {
    const sync = () => {
      const fromUrl = tabFromHash();
      if (fromUrl) setTab(fromUrl);
      else if ((window.location.hash || '').startsWith('#/dashboard/avatar-items')) setTab('items');
    };
    window.addEventListener('hashchange', sync);
    return () => window.removeEventListener('hashchange', sync);
  }, []);

  const switchTab = useCallback((key) => {
    setTab(key);
    /* replaceState: cập nhật ?tab= trên URL mà không bắn hashchange (tránh
     * useRoute cuộn lên đầu trang) và không thêm mục history cho mỗi lần đổi tab. */
    window.history.replaceState(null, '', `#/dashboard/avatar-items?tab=${key}`);
  }, []);

  return (
    <div className="edu-space-y-4">
      <ManagementHeader
        title="Avatar"
        subtitle="Vật phẩm, mẫu, thân DressUp và sân khấu mô phỏng/kiểm tra nhân vật 2D (sprite forge)"
      />

      <div className="edu-flex edu-gap-1 edu-p-1 edu-rounded-2xl edu-bg-ink-5 edu-w-fit edu-max-w-full edu-overflow-x-auto" role="tablist" aria-label="Nhóm quản lí Avatar">
        {TABS.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={tab === key}
            onClick={() => switchTab(key)}
            className={`edu-flex-none edu-flex edu-items-center edu-gap-2 edu-rounded-xl edu-px-4 edu-py-2 edu-text-sm edu-font-semibold edu-transition ${
              tab === key ? "edu-bg-pink edu-text-white edu-shadow" : "edu-text-ink-60 edu-hover-bg-ink-10"
            }`}
          >
            <Icon className="edu-w-4 edu-h-4" />
            {label}
          </button>
        ))}
      </div>

      {tab === 'items' && <AvatarItemManagement showToast={showToast} onSwitchTab={switchTab} />}
      {tab === 'template' && <AvatarTemplateEditor onSwitchTab={switchTab} />}
      {tab === 'body' && <BodyCustomImport showToast={showToast} onSwitchTab={switchTab} />}
      {tab === 'studio' && <SpriteCharacterStudio showToast={showToast} />}
    </div>
  );
}
