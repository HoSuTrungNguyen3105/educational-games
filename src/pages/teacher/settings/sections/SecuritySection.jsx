import { RefreshCw, ShieldCheck } from 'lucide-react'
import { Button, ConfirmModal } from "../../../../components/ui";
import { fmtTime, deviceName } from '../utils.js'
import { Card, Row } from '../components.jsx'

export default function SecuritySection({ session }) {
  const { sessions, sessionsLoading, confirmLogoutAll, setConfirmLogoutAll, revoking, loadSessions, revokeOthers } = session
  return (
    <>
      <Card id="sec-security" className="security-section__card" title="Bảo mật tài khoản" icon={ShieldCheck}
        hint="Phiên đăng nhập lấy từ bảng refresh token thật của hệ thống (cookie HttpOnly + hash trong DB), không phải danh sách tự đặt."
        actions={
          <>
            <Button variant="ghost" onClick={loadSessions} className="security-section__card--2">
              <RefreshCw className={`security-section__card--3 ${sessionsLoading ? "security-section__card--4" : ''}`} />Làm mới
            </Button>
            <Button onClick={() => setConfirmLogoutAll(true)} disabled={revoking || !(sessions?.total > 1)}
              className="security-section__card--5 admin-border-danger">
              Đăng xuất thiết bị khác
            </Button>
          </>
        }>
        {sessions?.error && <p className="security-section__text">{sessions.error}</p>}
        {!sessions && !sessionsLoading ? (
          <p className="security-section__text--2 admin-muted-text">Chưa đọc được danh sách phiên.</p>
        ) : (
          <div className="security-section__block">
            <Row k="Số phiên đang hoạt động" v={sessions ? `${sessions.total}` : '—'} />
            {sessions?.current && (
              <div className="security-section__panel admin-bg-surface admin-accent-surface">
                <div className="security-section__text--3">Máy bạn đang dùng</div>
                <div className="security-section__text--4">{deviceName(sessions.current.userAgent)}
                  {sessions.current.ip ? ` · IP ${sessions.current.ip}` : ''}</div>
                <div className="security-section__text--5 admin-muted-text">Bắt đầu {fmtTime(sessions.current.createdAt)} · hết hạn {fmtTime(sessions.current.expiresAt)}</div>
              </div>
            )}
            {(sessions?.items || []).filter((s) => !s.current).length > 0 && (
              <ul className="security-section__list">
                {sessions.items.filter((s) => !s.current).map((s) => (
                  <li key={s.id} className="security-section__list-item admin-flex-row admin-bg-surface">
                    <span className="security-section__text--4">{deviceName(s.userAgent)}{s.ip ? ` · IP ${s.ip}` : ''}</span>
                    <span className="security-section__text--6 admin-muted-text">từ {fmtTime(s.createdAt)}</span>
                  </li>
                ))}
              </ul>
            )}
            {sessions && sessions.total <= 1 && (
              <p className="security-section__text--7 admin-muted-text">Chỉ có một thiết bị đang đăng nhập bằng tài khoản này.</p>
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
