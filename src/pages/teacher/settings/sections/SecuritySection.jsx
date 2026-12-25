import { RefreshCw, ShieldCheck } from 'lucide-react'
import { GhostButton, ConfirmModal } from '../../../../components/ui'
import { fmtTime, deviceName } from '../utils.js'
import { Card, Row } from '../components.jsx'

export default function SecuritySection({ session }) {
  const { sessions, sessionsLoading, confirmLogoutAll, setConfirmLogoutAll, revoking, loadSessions, revokeOthers } = session
  return (
    <>
      <Card id="sec-security" className="scroll-mt-24" title="Bảo mật tài khoản" icon={ShieldCheck}
        hint="Phiên đăng nhập lấy từ bảng refresh token thật của hệ thống (cookie HttpOnly + hash trong DB), không phải danh sách tự đặt."
        actions={
          <>
            <GhostButton onClick={loadSessions} className="!px-3 !py-1.5 text-xs rounded-lg">
              <RefreshCw className={`w-3.5 h-3.5 mr-1 ${sessionsLoading ? 'animate-spin' : ''}`} />Làm mới
            </GhostButton>
            <button onClick={() => setConfirmLogoutAll(true)} disabled={revoking || !(sessions?.total > 1)}
              className="px-3 py-1.5 rounded-lg border border-red-200 text-red-600 text-xs font-display font-semibold hover:bg-red-50 disabled:opacity-40 transition">
              Đăng xuất thiết bị khác
            </button>
          </>
        }>
        {sessions?.error && <p className="text-sm text-ticket mb-2">{sessions.error}</p>}
        {!sessions && !sessionsLoading ? (
          <p className="text-sm text-[#8A7C63]">Chưa đọc được danh sách phiên.</p>
        ) : (
          <div className="space-y-2">
            <Row k="Số phiên đang hoạt động" v={sessions ? `${sessions.total}` : '—'} />
            {sessions?.current && (
              <div className="rounded-lg border border-teal/30 bg-teal/10 px-3 py-2 text-xs">
                <div className="font-semibold text-teal mb-0.5">Máy bạn đang dùng</div>
                <div className="text-ink">{deviceName(sessions.current.userAgent)}
                  {sessions.current.ip ? ` · IP ${sessions.current.ip}` : ''}</div>
                <div className="text-[#8A7C63]">Bắt đầu {fmtTime(sessions.current.createdAt)} · hết hạn {fmtTime(sessions.current.expiresAt)}</div>
              </div>
            )}
            {(sessions?.items || []).filter((s) => !s.current).length > 0 && (
              <ul className="divide-y divide-ink/10 border border-ink/10 rounded-lg overflow-hidden">
                {sessions.items.filter((s) => !s.current).map((s) => (
                  <li key={s.id} className="px-3 py-2 text-xs flex items-center justify-between gap-3 bg-white/70">
                    <span className="text-ink">{deviceName(s.userAgent)}{s.ip ? ` · IP ${s.ip}` : ''}</span>
                    <span className="text-[#8A7C63] shrink-0">từ {fmtTime(s.createdAt)}</span>
                  </li>
                ))}
              </ul>
            )}
            {sessions && sessions.total <= 1 && (
              <p className="text-[11px] text-[#B7A987]">Chỉ có một thiết bị đang đăng nhập bằng tài khoản này.</p>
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
