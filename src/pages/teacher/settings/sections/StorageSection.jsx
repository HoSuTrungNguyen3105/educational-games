import { HardDrive, RefreshCw } from 'lucide-react'
import { GhostButton } from '../../../../components/ui'
import { fmtB } from '../utils.js'
import { Card, Pill, Row, Metric } from '../components.jsx'

export default function StorageSection({ system }) {
  const { storage, storageLoading, storageError, loadStorage } = system
  return (
    <Card id="sec-storage" className="scroll-mt-24" title="Lưu trữ game" icon={HardDrive}
      hint="Số liệu đếm trực tiếp từ MongoDB; dung lượng đọc từ metadata của Supabase Storage. Không có số liệu ước lượng."
      actions={
        <GhostButton onClick={loadStorage} className="!px-3 !py-1.5 text-xs rounded-lg">
          <RefreshCw className={`w-3.5 h-3.5 mr-1 ${storageLoading ? 'animate-spin' : ''}`} />Kiểm tra lại
        </GhostButton>
      }>
      {storageError && <p className="text-sm text-ticket mb-3">{storageError}</p>}
      {!storage && !storageLoading ? (
        <p className="text-sm text-[#8A7C63]">Chưa đọc được số liệu.</p>
      ) : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <Metric value={storage?.templates?.total ?? '—'} label="Mẫu game (template)" />
            <Metric value={storage?.templates?.withHtml ?? '—'} label="Có file HTML"
              hint={storage?.templates?.missingHtml ? `${storage.templates.missingHtml} thiếu HTML` : 'đủ'} />
            <Metric value={storage?.templates?.withThumbnail ?? '—'} label="Có thumbnail"
              hint={storage?.templates?.missingThumbnail ? `${storage.templates.missingThumbnail} chưa có ảnh` : 'đủ'} />
            <Metric value={storage?.storage?.size != null ? fmtB(storage.storage.size) : '—'} label="Dung lượng Supabase"
              hint={storage?.storage?.fileCount != null ? `${storage.storage.fileCount} file` : (storage?.storage?.error || '—')} />
          </div>
          <dl className="text-sm divide-y divide-ink/10 mt-3">
            <Row k="Trò chơi trong kho" v={storage?.games} />
            <Row k="Tài khoản" v={storage?.users} />
            <Row k="HTML lưu ở" v={storage ? `${storage.templates.htmlOn.supabase} Supabase · ${storage.templates.htmlOn.disk} đĩa · ${storage.templates.htmlOn.other} khác` : '—'} />
            <Row k="Nhà cung cấp lưu trữ" v={storage?.providerLabel} />
            <Row k="Trạng thái kết nối" v={
              <Pill state={storage?.connected ? 'ok' : 'error'}>{storage?.connected ? 'Đang kết nối' : 'Chưa cấu hình / lỗi'}</Pill>
            } />
          </dl>
          {storage?.storage?.error && storage?.storage?.size == null && (
            <p className="text-[11px] text-ticket mt-2">{storage.storage.error}</p>
          )}
          {storage && storage.storage?.size == null && storage.storage?.source !== 'supabase' && storage.provider && storage.provider !== 'supabase' && (
            <p className="text-[11px] text-[#B7A987] mt-2">
              Nhà cung cấp lưu trữ hiện tại là {storage.providerLabel || storage.provider} — ô “Dung lượng Supabase” chỉ đo Supabase Storage nên hiện “—”, trang không tự ước lượng.
            </p>
          )}
          {storage && storage.storage?.size == null && storage.storage?.source !== 'supabase' && (!storage.provider || storage.provider === 'supabase') && (
            <p className="text-[11px] text-[#B7A987] mt-2">
              Dung lượng hiển thị "—" vì không lấy được số liệu thật từ Supabase — trang không tự ước lượng.
            </p>
          )}
        </>
      )}
    </Card>
  )
}
