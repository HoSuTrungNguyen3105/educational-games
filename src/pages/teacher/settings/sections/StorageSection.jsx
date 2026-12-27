import { HardDrive, RefreshCw } from 'lucide-react'
import { Button } from "../../../../components/ui";
import { fmtB } from '../utils.js'
import { Card, Pill, Row, Metric } from '../components.jsx'

export default function StorageSection({ system }) {
  const { storage, storageLoading, storageError, loadStorage } = system
  return (
    <Card id="sec-storage" className="storage-section__card" title="Lưu trữ game" icon={HardDrive}
      hint="Số liệu đếm trực tiếp từ MongoDB; dung lượng đọc từ metadata của Supabase Storage. Không có số liệu ước lượng."
      actions={
        <Button variant="ghost" onClick={loadStorage} className="storage-section__card--2">
          <RefreshCw className={`storage-section__card--3 ${storageLoading ? "storage-section__card--4" : ''}`} />Kiểm tra lại
        </Button>
      }>
      {storageError && <p className="storage-section__text">{storageError}</p>}
      {!storage && !storageLoading ? (
        <p className="storage-section__text--2 admin-muted-text">Chưa đọc được số liệu.</p>
      ) : (
        <>
          <div className="storage-section__grid">
            <Metric value={storage?.templates?.total ?? '—'} label="Mẫu game (template)" />
            <Metric value={storage?.templates?.withHtml ?? '—'} label="Có file HTML"
              hint={storage?.templates?.missingHtml ? `${storage.templates.missingHtml} thiếu HTML` : 'đủ'} />
            <Metric value={storage?.templates?.withThumbnail ?? '—'} label="Có thumbnail"
              hint={storage?.templates?.missingThumbnail ? `${storage.templates.missingThumbnail} chưa có ảnh` : 'đủ'} />
            <Metric value={storage?.storage?.size != null ? fmtB(storage.storage.size) : '—'} label="Dung lượng Supabase"
              hint={storage?.storage?.fileCount != null ? `${storage.storage.fileCount} file` : (storage?.storage?.error || '—')} />
          </div>
          <dl className="storage-section__text--3">
            <Row k="Trò chơi trong kho" v={storage?.games} />
            <Row k="Tài khoản" v={storage?.users} />
            <Row k="HTML lưu ở" v={storage ? `${storage.templates.htmlOn.supabase} Supabase · ${storage.templates.htmlOn.disk} đĩa · ${storage.templates.htmlOn.other} khác` : '—'} />
            <Row k="Nhà cung cấp lưu trữ" v={storage?.providerLabel} />
            <Row k="Trạng thái kết nối" v={
              <Pill state={storage?.connected ? 'ok' : 'error'}>{storage?.connected ? 'Đang kết nối' : 'Chưa cấu hình / lỗi'}</Pill>
            } />
          </dl>
          {storage?.storage?.error && storage?.storage?.size == null && (
            <p className="storage-section__text--4">{storage.storage.error}</p>
          )}
          {storage && storage.storage?.size == null && storage.storage?.source !== 'supabase' && storage.provider && storage.provider !== 'supabase' && (
            <p className="storage-section__text--5 admin-muted-text">
              Nhà cung cấp lưu trữ hiện tại là {storage.providerLabel || storage.provider} — ô “Dung lượng Supabase” chỉ đo Supabase Storage nên hiện “—”, trang không tự ước lượng.
            </p>
          )}
          {storage && storage.storage?.size == null && storage.storage?.source !== 'supabase' && (!storage.provider || storage.provider === 'supabase') && (
            <p className="storage-section__text--5 admin-muted-text">
              Dung lượng hiển thị "—" vì không lấy được số liệu thật từ Supabase — trang không tự ước lượng.
            </p>
          )}
        </>
      )}
    </Card>
  )
}
