import { RefreshCw, ShieldCheck } from 'lucide-react'
import { GhostButton, ConfirmModal } from '../../../../components/ui'
import { fmtTime, deviceName } from '../utils.js'
import { Card, Row } from '../components.jsx'

export default function SecuritySection({ session }) {
  const { sessions, sessionsLoading, confirmLogoutAll, setConfirmLogoutAll, revoking, loadSessions, revokeOthers } = session
  return (
    <>
      <Card id="sec-security" className="edu-scroll-mt-24" title="Bảo mật tài khoản" icon={ShieldCheck}
        hint="Phiên đăng nhập lấy từ bảng refresh token thật của hệ thống (cookie HttpOnly + hash trong DB), không phải danh sách tự đặt."
        actions={
          <>
            <GhostButton onClick={loadSessions} className="edu-imp-px-3 edu-imp-py-1-5 edu-text-xs edu-rounded-lg">
              <RefreshCw className={`edu-w-3-5 edu-h-3-5 edu-mr-1 ${sessionsLoading ? "edu-animate-spin" : ''}`} />Làm mới
            </GhostButton>
            <button onClick={() => setConfirmLogoutAll(true)} disabled={revoking || !(sessions?.total > 1)}
              className="edu-px-3 edu-py-1-5 edu-rounded-lg edu-border edu-border-red-200 edu-text-red-600 edu-text-xs edu-font-display edu-font-semibold edu-hover-bg-red-50 edu-disabled-opacity-40 edu-transition">
              Đăng xuất thiết bị khác
            </button>
          </>
        }>
        {sessions?.error && <p className="edu-text-sm edu-text-ticket edu-mb-2">{sessions.error}</p>}
        {!sessions && !sessionsLoading ? (
          <p className="edu-text-sm edu-text-8a7c63">Chưa đọc được danh sách phiên.</p>
        ) : (
          <div className="edu-space-y-2">
            <Row k="Số phiên đang hoạt động" v={sessions ? `${sessions.total}` : '—'} />
            {sessions?.current && (
              <div className="edu-rounded-lg edu-border edu-border-teal-30 edu-bg-teal-10 edu-px-3 edu-py-2 edu-text-xs">
                <div className="edu-font-semibold edu-text-teal edu-mb-0-5">Máy bạn đang dùng</div>
                <div className="edu-text-ink">{deviceName(sessions.current.userAgent)}
                  {sessions.current.ip ? ` · IP ${sessions.current.ip}` : ''}</div>
                <div className="edu-text-8a7c63">Bắt đầu {fmtTime(sessions.current.createdAt)} · hết hạn {fmtTime(sessions.current.expiresAt)}</div>
              </div>
            )}
            {(sessions?.items || []).filter((s) => !s.current).length > 0 && (
              <ul className="edu-divide-y edu-divide-ink-10 edu-border edu-border-ink-10 edu-rounded-lg edu-overflow-hidden">
                {sessions.items.filter((s) => !s.current).map((s) => (
                  <li key={s.id} className="edu-px-3 edu-py-2 edu-text-xs edu-flex edu-items-center edu-justify-between edu-gap-3 edu-bg-white-70">
                    <span className="edu-text-ink">{deviceName(s.userAgent)}{s.ip ? ` · IP ${s.ip}` : ''}</span>
                    <span className="edu-text-8a7c63 edu-shrink-0">từ {fmtTime(s.createdAt)}</span>
                  </li>
                ))}
              </ul>
            )}
            {sessions && sessions.total <= 1 && (
              <p className="edu-text-11px edu-text-b7a987">Chỉ có một thiết bị đang đăng nhập bằng tài khoản này.</p>
            )}
          </div>
        )}
      </Card>
      <ConfirmModal open={confirmLogoutAll} title="Đăng xuất mọi thiết bị khác?"
        message={`${sessions?.total ? sessions.total - 1 : 0} phiên còn lại sẽ bị thu hồi ngay. Máy bạn đang dùng vẫn giữ được phiên. thao tác này được ghi vào nhật ký.`}
        confirmLabel="Đăng xuất các máy khác" danger
        onConfirm={revokeOthers} onClose={() => setConfirmLogoutAll(false)} />
    </>
  )
}
