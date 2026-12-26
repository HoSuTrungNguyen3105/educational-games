import { Database, Loader2 } from 'lucide-react'
import { PrimaryButton, GhostButton } from '../../../../components/ui'
import { fmtTime, stateOf } from '../utils.js'
import { Card, Pill, Metric } from '../components.jsx'

export default function ScanSection({ gameScan }) {
  const { scan, scanning, scanError, runScan } = gameScan
  return (
    <Card id="sec-scan" className="scan-section__card" title="Kiểm tra dữ liệu game" icon={Database}
      hint="Quét 20 template mỗi lần: kiểm link HTML và thumbnail có truy cập được không. Chỉ đọc — không xóa file, không sửa dữ liệu."
      actions={
        <PrimaryButton onClick={() => runScan(1, true)} disabled={scanning} className="scan-section__card--2">
          {scanning ? <><Loader2 className="scan-section__card--3" />Đang quét…</> : 'Quét toàn bộ game'}
        </PrimaryButton>
      }>
      {scanError && <p className="scan-section__text">{scanError}</p>}
      {!scan ? (
        <p className="scan-section__text--2 admin-muted-text">Chưa chạy lượt quét nào. Bấm "Quét toàn bộ game" để kiểm tra liên kết HTML/thumbnail trên Supabase.</p>
      ) : (
        <div className="scan-section__block">
          <div className="scan-section__grid">
            <Metric value={`${scan.checked}/${scan.total}`} label="Đã kiểm tra (trang này)" hint={fmtTime(scan.scannedAt)} />
            <Metric value={scan.summary?.ok ?? 0} label="HTML OK" />
            <Metric value={(scan.summary?.missing ?? 0) + (scan.summary?.not_found ?? 0) + (scan.summary?.http_error ?? 0) + (scan.summary?.unreachable ?? 0)} label="HTML có lỗi" />
            <Metric value={scan.summary?.noThumb ?? 0} label="Chưa có thumbnail" />
          </div>

          {/* Hai danh sách dưới đây suy từ `scan.items` của TRANG quét hiện
              tại (runScan nạp 20 template/trang) — không phải toàn bộ
              template trong hệ thống. Đổi trang quét thì danh sách đổi theo. */}
          {(() => {
            const missingThumb = (scan.items || []).filter((it) => it.thumb?.state === 'none')
            const missingHtml = (scan.items || []).filter((it) => it.html?.state === 'missing')
            const groups = [
              { key: 'thumb', title: 'Template thiếu thumbnail', items: missingThumb, empty: 'Không có template nào thiếu thumbnail ở trang này.' },
              { key: 'html', title: 'Template thiếu file HTML', items: missingHtml, empty: 'Không có template nào thiếu file HTML ở trang này.' },
            ]
            return (
              <div className="scan-section__grid--2">
                {groups.map((g) => (
                  <div key={g.key} className="scan-section__panel admin-bg-surface">
                    <div className="scan-section__text--3">{g.title} ({g.items.length})</div>
                    {g.items.length === 0 ? (
                      <p className="scan-section__text--4 admin-muted-text">{g.empty}</p>
                    ) : (
                      <div className="scan-section__layout admin-flex-row">
                        {g.items.map((it) => (
                          <span key={it.id} title={it.name}
                            className="scan-section__badge admin-paper-surface admin-bg-surface">
                            {it.name}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )
          })()}

          <div className="scan-section__block--2">
            <table className="scan-section__table">
              <thead>
                <tr className="scan-section__table-row admin-muted-text">
                  <th className="scan-section__header-cell">Tên game</th>
                  <th className="scan-section__header-cell">HTML</th>
                  <th className="scan-section__header-cell">Thumbnail</th>
                  <th className="scan-section__header-cell--2">Nguyên nhân</th>
                </tr>
              </thead>
              <tbody>
                {(scan.items || []).map((it) => {
                  const bad = it.html.state !== 'ok'
                  const reason = it.html.reason || (it.thumb.state !== 'ok' && it.thumb.state !== 'none' ? it.thumb.reason : '')
                  return (
                    <tr key={it.id} className={`scan-section__table-row--2 ${bad ? "scan-section__table-row--3 admin-bg-surface admin-accent-surface" : ''}`}>
                      <td className="scan-section__cell">{it.name}</td>
                      <td className="scan-section__cell--2"><Pill state={stateOf(it.html.state === 'none' ? 'idle' : it.html.state)}>{it.html.label}</Pill></td>
                      <td className="scan-section__cell--2"><Pill state={it.thumb.state === 'ok' ? 'ok' : it.thumb.state === 'none' ? 'idle' : stateOf(it.thumb.state)}>{it.thumb.label}</Pill></td>
                      <td className="scan-section__cell--3 admin-muted-text" title={reason}>{reason || '—'}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          {scan.totalPages > 1 && (
            <div className="scan-section__layout--2 admin-flex-row">
              <span className="scan-section__text--5 admin-muted-text">Trang {scan.page}/{scan.totalPages}</span>
              <div className="scan-section__layout--3 admin-flex-row">
                <GhostButton disabled={scan.page <= 1 || scanning} onClick={() => runScan(scan.page - 1)}
                  className="scan-section__ghost-button">Trước</GhostButton>
                <GhostButton disabled={scan.page >= scan.totalPages || scanning} onClick={() => runScan(scan.page + 1)}
                  className="scan-section__ghost-button">Sau</GhostButton>
              </div>
            </div>
          )}
          {scan.cached && <p className="scan-section__text--6 admin-muted-text">Đang hiển thị kết quả của lượt quét trước (chống quét dồn).</p>}
        </div>
      )}
    </Card>
  )
}
