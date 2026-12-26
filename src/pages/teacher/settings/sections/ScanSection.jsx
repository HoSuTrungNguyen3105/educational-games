import { Database, Loader2 } from 'lucide-react'
import { PrimaryButton, GhostButton } from '../../../../components/ui'
import { fmtTime, stateOf } from '../utils.js'
import { Card, Pill, Metric } from '../components.jsx'

export default function ScanSection({ gameScan }) {
  const { scan, scanning, scanError, runScan } = gameScan
  return (
    <Card id="sec-scan" className="edu-scroll-mt-24" title="Kiểm tra dữ liệu game" icon={Database}
      hint="Quét 20 template mỗi lần: kiểm link HTML và thumbnail có truy cập được không. Chỉ đọc — không xóa file, không sửa dữ liệu."
      actions={
        <PrimaryButton onClick={() => runScan(1, true)} disabled={scanning} className="edu-imp-px-4 edu-imp-py-2 edu-text-sm edu-rounded-lg">
          {scanning ? <><Loader2 className="edu-w-4 edu-h-4 edu-mr-1-5 edu-animate-spin" />Đang quét…</> : 'Quét toàn bộ game'}
        </PrimaryButton>
      }>
      {scanError && <p className="edu-text-sm edu-text-ticket edu-mb-3">{scanError}</p>}
      {!scan ? (
        <p className="edu-text-sm edu-text-8a7c63">Chưa chạy lượt quét nào. Bấm "Quét toàn bộ game" để kiểm tra liên kết HTML/thumbnail trên Supabase.</p>
      ) : (
        <div className="edu-space-y-3">
          <div className="edu-grid edu-grid-cols-2 edu-sm-grid-cols-4 edu-gap-2">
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
              <div className="edu-grid edu-sm-grid-cols-2 edu-gap-2">
                {groups.map((g) => (
                  <div key={g.key} className="edu-rounded-lg edu-border edu-border-ink-10 edu-bg-white-60 edu-px-3 edu-py-2-5">
                    <div className="edu-text-sm edu-text-ink edu-font-medium">{g.title} ({g.items.length})</div>
                    {g.items.length === 0 ? (
                      <p className="edu-text-11px edu-text-8a7c63 edu-mt-1-5 edu-leading-snug">{g.empty}</p>
                    ) : (
                      <div className="edu-flex edu-flex-wrap edu-gap-1-5 edu-mt-2-2c9310 edu-max-h-32 edu-overflow-y-auto edu-pr-0-5">
                        {g.items.map((it) => (
                          <span key={it.id} title={it.name}
                            className="edu-inline-flex edu-max-w-full edu-px-2 edu-py-1 edu-rounded-md edu-border edu-border-ink-12 edu-bg-paper edu-text-11px edu-text-ink edu-truncate">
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

          <div className="edu-overflow-x-auto edu-mx-4 edu-px-4">
            <table className="edu-w-full edu-text-sm edu-border-collapse edu-min-w-620px">
              <thead>
                <tr className="edu-text-left edu-text-11px edu-font-mono edu-text-8a7c63 edu-border-b edu-border-ink-10">
                  <th className="edu-py-2 edu-pr-3 edu-font-normal">Tên game</th>
                  <th className="edu-py-2 edu-pr-3 edu-font-normal">HTML</th>
                  <th className="edu-py-2 edu-pr-3 edu-font-normal">Thumbnail</th>
                  <th className="edu-py-2 edu-font-normal">Nguyên nhân</th>
                </tr>
              </thead>
              <tbody>
                {(scan.items || []).map((it) => {
                  const bad = it.html.state !== 'ok'
                  const reason = it.html.reason || (it.thumb.state !== 'ok' && it.thumb.state !== 'none' ? it.thumb.reason : '')
                  return (
                    <tr key={it.id} className={`edu-border-b edu-border-ink-8 ${bad ? "edu-bg-ticket-5" : ''}`}>
                      <td className="edu-py-2 edu-pr-3 edu-text-ink">{it.name}</td>
                      <td className="edu-py-2 edu-pr-3"><Pill state={stateOf(it.html.state === 'none' ? 'idle' : it.html.state)}>{it.html.label}</Pill></td>
                      <td className="edu-py-2 edu-pr-3"><Pill state={it.thumb.state === 'ok' ? 'ok' : it.thumb.state === 'none' ? 'idle' : stateOf(it.thumb.state)}>{it.thumb.label}</Pill></td>
                      <td className="edu-py-2 edu-text-11px edu-text-8a7c63 edu-max-w-260px edu-truncate" title={reason}>{reason || '—'}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          {scan.totalPages > 1 && (
            <div className="edu-flex edu-items-center edu-justify-between edu-gap-3 edu-text-xs">
              <span className="edu-text-8a7c63">Trang {scan.page}/{scan.totalPages}</span>
              <div className="edu-flex edu-gap-2">
                <GhostButton disabled={scan.page <= 1 || scanning} onClick={() => runScan(scan.page - 1)}
                  className="edu-imp-px-3 edu-imp-py-1-5 edu-text-xs edu-rounded-lg">Trước</GhostButton>
                <GhostButton disabled={scan.page >= scan.totalPages || scanning} onClick={() => runScan(scan.page + 1)}
                  className="edu-imp-px-3 edu-imp-py-1-5 edu-text-xs edu-rounded-lg">Sau</GhostButton>
              </div>
            </div>
          )}
          {scan.cached && <p className="edu-text-11px edu-text-b7a987">Đang hiển thị kết quả của lượt quét trước (chống quét dồn).</p>}
        </div>
      )}
    </Card>
  )
}
