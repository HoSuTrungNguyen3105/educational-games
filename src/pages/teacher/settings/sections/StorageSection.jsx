import { HardDrive, RefreshCw } from 'lucide-react'
import { GhostButton } from '../../../../components/ui'
import { fmtB } from '../utils.js'
import { Card, Pill, Row, Metric } from '../components.jsx'

export default function StorageSection({ system }) {
  const { storage, storageLoading, storageError, loadStorage } = system
  return (
    <Card id="sec-storage" className="edu-scroll-mt-24" title="Lưu trữ game" icon={HardDrive}
      hint="Số liệu đếm trực tiếp từ MongoDB; dung lượng đọc từ metadata của Supabase Storage. Không có số liệu ước lượng."
      actions={
        <GhostButton onClick={loadStorage} className="edu-imp-px-3 edu-imp-py-1-5 edu-text-xs edu-rounded-lg">
          <RefreshCw className={`edu-w-3-5 edu-h-3-5 edu-mr-1 ${storageLoading ? "edu-animate-spin" : ''}`} />Kiểm tra lại
        </GhostButton>
      }>
      {storageError && <p className="edu-text-sm edu-text-ticket edu-mb-3">{storageError}</p>}
      {!storage && !storageLoading ? (
        <p className="edu-text-sm edu-text-8a7c63">Chưa đọc được số liệu.</p>
      ) : (
        <>
          <div className="edu-grid edu-grid-cols-2 edu-sm-grid-cols-4 edu-gap-2">
            <Metric value={storage?.templates?.total ?? '—'} label="Mẫu game (template)" />
            <Metric value={storage?.templates?.withHtml ?? '—'} label="Có file HTML"
              hint={storage?.templates?.missingHtml ? `${storage.templates.missingHtml} thiếu HTML` : 'đủ'} />
            <Metric value={storage?.templates?.withThumbnail ?? '—'} label="Có thumbnail"
              hint={storage?.templates?.missingThumbnail ? `${storage.templates.missingThumbnail} chưa có ảnh` : 'đủ'} />
            <Metric value={storage?.storage?.size != null ? fmtB(storage.storage.size) : '—'} label="Dung lượng Supabase"
              hint={storage?.storage?.fileCount != null ? `${storage.storage.fileCount} file` : (storage?.storage?.error || '—')} />
          </div>
          <dl className="edu-text-sm edu-divide-y edu-divide-ink-10 edu-mt-3">
            <Row k="Trò chơi trong kho" v={storage?.games} />
            <Row k="Tài khoản" v={storage?.users} />
            <Row k="HTML lưu ở" v={storage ? `${storage.templates.htmlOn.supabase} Supabase · ${storage.templates.htmlOn.disk} đĩa · ${storage.templates.htmlOn.other} khác` : '—'} />
            <Row k="Nhà cung cấp lưu trữ" v={storage?.providerLabel} />
            <Row k="Trạng thái kết nối" v={
              <Pill state={storage?.connected ? 'ok' : 'error'}>{storage?.connected ? 'Đang kết nối' : 'Chưa cấu hình / lỗi'}</Pill>
            } />
          </dl>
          {storage?.storage?.error && storage?.storage?.size == null && (
            <p className="edu-text-11px edu-text-ticket edu-mt-2-2c9310">{storage.storage.error}</p>
          )}
          {storage && storage.storage?.size == null && storage.storage?.source !== 'supabase' && storage.provider && storage.provider !== 'supabase' && (
            <p className="edu-text-11px edu-text-b7a987 edu-mt-2-2c9310">
              Nhà cung cấp lưu trữ hiện tại là {storage.providerLabel || storage.provider} — ô “Dung lượng Supabase” chỉ đo Supabase Storage nên hiện “—”, trang không tự ước lượng.
            </p>
          )}
          {storage && storage.storage?.size == null && storage.storage?.source !== 'supabase' && (!storage.provider || storage.provider === 'supabase') && (
            <p className="edu-text-11px edu-text-b7a987 edu-mt-2-2c9310">
              Dung lượng hiển thị "—" vì không lấy được số liệu thật từ Supabase — trang không tự ước lượng.
            </p>
          )}
        </>
      )}
    </Card>
  )
}
