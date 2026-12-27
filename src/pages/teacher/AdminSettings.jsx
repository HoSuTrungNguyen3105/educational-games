import { useState } from 'react'
import { Button, Select, ManagementHeader } from "../../components/ui";
import { hasUserPermission } from '../../config/roles.js'
import { box, NAV } from './settings/constants.js'
import { useActivityLogs } from './settings/hooks/useActivityLogs.js'
import { useSessions } from './settings/hooks/useSessions.js'
import { usePasswordForm } from './settings/hooks/usePasswordForm.js'
import { useSystemStatus } from './settings/hooks/useSystemStatus.js'
import { useGameScan } from './settings/hooks/useGameScan.js'
import { useSystemConfig } from './settings/hooks/useSystemConfig.js'
import { useLocalData } from './settings/hooks/useLocalData.js'
import { useDataTools } from './settings/hooks/useDataTools.js'
import AccountSection from './settings/sections/AccountSection.jsx'
import AiSection from './settings/sections/AiSection.jsx'
import AnimeThemeSection from './settings/sections/AnimeThemeSection.jsx'
import AppearanceSection from './settings/sections/AppearanceSection.jsx'
import BannerSection from './settings/sections/BannerSection.jsx'
import DangerSection from './settings/sections/DangerSection.jsx'
import GeneralSection from './settings/sections/GeneralSection.jsx'
import LocalDataSection from './settings/sections/LocalDataSection.jsx'
import LogsSection from './settings/sections/LogsSection.jsx'
import NotificationsSection from './settings/sections/NotificationsSection.jsx'
import ScanSection from './settings/sections/ScanSection.jsx'
import SecuritySection from './settings/sections/SecuritySection.jsx'
import StorageSection from './settings/sections/StorageSection.jsx'
import SystemStatusSection from './settings/sections/SystemStatusSection.jsx'

/**
 * Trang Cài đặt của khu quản trị.
 *
 * Giữ nguyên các chức năng nền tảng của bản trước (đổi mật khẩu thật qua
 * /api/auth/change-password, thông tin tài khoản, đo LocalStorage + cache game)
 * và bổ sung các khu theo update_admin_page.md: tình trạng hệ thống, thống kê
 * lưu trữ, quét URL HTML/thumbnail, phiên đăng nhập, cấu hình chung, thông báo
 * và nhật ký thao tác.
 *
 * Mọi số liệu đều lấy từ API thật (/api/system/*) — không có số liệu mẫu. Khu
 * quản trị chỉ hiện với tài khoản có quyền settings.view / settings.edit; server
 * cũng kiểm tra lại quyền đó ở từng endpoint (middleware/permission.js).
 */
export default function AdminSettings({ user, showToast }) {
  const canView = hasUserPermission(user, 'settings.view')
  const canEdit = hasUserPermission(user, 'settings.edit')
  const canViewDemonKingBackgrounds = hasUserPermission(user, 'background_home_demon_king.view')
  const canAnimeTheme = user?.role === 'admin' && hasUserPermission(user, 'anime_theme.view')
  const isAdmin = user?.role === 'admin'

  // Mọi hook nằm ở đây để đổi nhánh không làm mất dữ liệu đang gõ / kết quả quét.
  const activity = useActivityLogs({ canView, showToast })
  const { reloadLogs } = activity
  const session = useSessions({ showToast, reloadLogs })
  const password = usePasswordForm({ showToast, onChanged: session.loadSessions })
  const system = useSystemStatus({ canView, showToast })
  const gameScan = useGameScan({ showToast })
  const config = useSystemConfig({ canView, canEdit, showToast, reloadLogs })
  const localData = useLocalData({ showToast })
  const tools = useDataTools({
    showToast, reloadLogs,
    onDeleted: () => { system.loadStatus(true); system.loadStorage() },
  })

  const allowed = (item) => !item.hidden
    && (item.need !== 'view' || canView)
    && (item.need !== 'anime' || (canView && canAnimeTheme))
  const nav = NAV.map((g) => ({ ...g, items: g.items.filter(allowed) })).filter((g) => g.items.length)

  const [picked, setPicked] = useState('account')
  const group = nav.find((g) => g.items.some((i) => i.id === picked)) || nav[0]
  const item = group.items.find((i) => i.id === picked) || group.items[0]

  const sections = {
    account: <AccountSection user={user} canView={canView} canEdit={canEdit} password={password} />,
    security: <SecuritySection session={session} />,
    status: <SystemStatusSection system={system} />,
    storage: <StorageSection system={system} />,
    scan: <ScanSection gameScan={gameScan} />,
    logs: <LogsSection activity={activity} />,
    general: <GeneralSection canEdit={canEdit} config={config} />,
    banner: <BannerSection canEdit={canEdit} canViewDemonKingBackgrounds={canViewDemonKingBackgrounds} showToast={showToast} config={config} />,
    notify: <NotificationsSection canEdit={canEdit} config={config} />,
    ai: <AiSection canEdit={canEdit} config={config} system={system} />,
    appearance: <AppearanceSection canEdit={canEdit} config={config} />,
    anime: <AnimeThemeSection canEdit={canEdit} config={config} showToast={showToast} />,
    local: <LocalDataSection localData={localData} />,
    danger: <DangerSection isAdmin={isAdmin} tools={tools} />,
  }

  return (
    <div className="admin-settings__block">
      <ManagementHeader
        title="Cài đặt"
        subtitle="Chọn một mục ở menu để xem và chỉnh."
      />

      <div className="admin-settings__grid">
        {/* Màn nhỏ: một ô chọn; màn lớn: cây menu bên trái */}
        <Select variant="plain" eventChange aria-label="Chọn mục cài đặt" value={item.id} onChange={(e) => setPicked(e.target.value)} className={`${box} admin-settings__select`}>
          {nav.map((g) => (
            <optgroup key={g.group} label={g.group}>
              {g.items.map((i) => <option key={i.id} value={i.id}>{i.label}</option>)}
            </optgroup>
          ))}
        </Select>

        <nav aria-label="Mục cài đặt" className="admin-settings__nav note-card">
          {nav.map((g) => (
            <div key={g.group}>
              <div className="admin-settings__text admin-muted-text">{g.group}</div>
              <ul className="admin-settings__list">
                {g.items.map((i) => (
                  <li key={i.id}>
                    <Button onClick={() => setPicked(i.id)} aria-current={item.id === i.id ? 'page' : undefined}
                      className={`admin-settings__button ${item.id === i.id ? "admin-settings__button--2 admin-bg-surface admin-accent-surface" : "admin-settings__button--3 admin-muted-text"}`}>
                      {i.label}
                    </Button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>

        <div className="admin-settings__block--2 admin-min-width-zero">
          <p className="admin-settings__text--2 admin-muted-text">{group.group} <span aria-hidden="true">›</span> <span className="admin-settings__text--3">{item.label}</span></p>
          {sections[item.id]}
        </div>
      </div>
    </div>
  )
}
