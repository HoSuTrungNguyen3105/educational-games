import { Database, Loader2 } from 'lucide-react'
import { PrimaryButton, GhostButton } from '../../../../components/ui'
import { fmtTime, stateOf } from '../utils.js'
import { Card, Pill, Metric } from '../components.jsx'

export default function ScanSection({ gameScan }) {
  const { scan, scanning, scanError, runScan } = gameScan
  return (
    <Card id="sec-scan" className="scroll-mt-24" title="Kiểm tra dữ liệu game" icon={Database}
      hint="Quét 20 template mỗi lần: kiểm link HTML và thumbnail có truy cập được không. Chỉ đọc — không xóa file, không sửa dữ liệu."
      actions={
        <PrimaryButton onClick={() => runScan(1, true)} disabled={scanning} className="!px-4 !py-2 text-sm rounded-lg">
          {scanning ? <><Loader2 className="w-4 h-4 mr-1.5 animate-spin" />Đang quét…</> : 'Quét toàn bộ game'}
        </PrimaryButton>
      }>
      {scanError && <p className="text-sm text-ticket mb-3">{scanError}</p>}
      {!scan ? (
        <p className="text-sm text-[#8A7C63]">Chưa chạy lượt quét nào. Bấm "Quét toàn bộ game" để kiểm tra liên kết HTML/thumbnail trên Supabase.</p>
      ) : (
        <div className="space-y-3">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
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
              <div className="grid sm:grid-cols-2 gap-2">
                {groups.map((g) => (
                  <div key={g.key} className="rounded-lg border border-ink/10 bg-white/60 px-3 py-2.5">
                    <div className="text-sm text-ink font-medium">{g.title} ({g.items.length})</div>
                    {g.items.length === 0 ? (
                      <p className="text-[11px] text-[#8A7C63] mt-1.5 leading-snug">{g.empty}</p>
                    ) : (
                      <div className="flex flex-wrap gap-1.5 mt-2 max-h-32 overflow-y-auto pr-0.5">
                        {g.items.map((it) => (
                          <span key={it.id} title={it.name}
                            className="inline-flex max-w-full px-2 py-1 rounded-md border border-ink/12 bg-paper text-[11px] text-ink truncate">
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

          <div className="overflow-x-auto -mx-4 px-4">
            <table className="w-full text-sm border-collapse min-w-[620px]">
              <thead>
                <tr className="text-left text-[11px] font-mono text-[#8A7C63] border-b border-ink/10">
                  <th className="py-2 pr-3 font-normal">Tên game</th>
                  <th className="py-2 pr-3 font-normal">HTML</th>
                  <th className="py-2 pr-3 font-normal">Thumbnail</th>
                  <th className="py-2 font-normal">Nguyên nhân</th>
                </tr>
              </thead>
              <tbody>
                {(scan.items || []).map((it) => {
                  const bad = it.html.state !== 'ok'
                  const reason = it.html.reason || (it.thumb.state !== 'ok' && it.thumb.state !== 'none' ? it.thumb.reason : '')
                  return (
                    <tr key={it.id} className={`border-b border-ink/8 ${bad ? 'bg-ticket/5' : ''}`}>
                      <td className="py-2 pr-3 text-ink">{it.name}</td>
                      <td className="py-2 pr-3"><Pill state={stateOf(it.html.state === 'none' ? 'idle' : it.html.state)}>{it.html.label}</Pill></td>
                      <td className="py-2 pr-3"><Pill state={it.thumb.state === 'ok' ? 'ok' : it.thumb.state === 'none' ? 'idle' : stateOf(it.thumb.state)}>{it.thumb.label}</Pill></td>
                      <td className="py-2 text-[11px] text-[#8A7C63] max-w-[260px] truncate" title={reason}>{reason || '—'}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          {scan.totalPages > 1 && (
            <div className="flex items-center justify-between gap-3 text-xs">
              <span className="text-[#8A7C63]">Trang {scan.page}/{scan.totalPages}</span>
              <div className="flex gap-2">
                <GhostButton disabled={scan.page <= 1 || scanning} onClick={() => runScan(scan.page - 1)}
                  className="!px-3 !py-1.5 text-xs rounded-lg">Trước</GhostButton>
                <GhostButton disabled={scan.page >= scan.totalPages || scanning} onClick={() => runScan(scan.page + 1)}
                  className="!px-3 !py-1.5 text-xs rounded-lg">Sau</GhostButton>
              </div>
            </div>
          )}
          {scan.cached && <p className="text-[11px] text-[#B7A987]">Đang hiển thị kết quả của lượt quét trước (chống quét dồn).</p>}
        </div>
      )}
    </Card>
  )
}
