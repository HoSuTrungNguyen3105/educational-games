import { HardDrive } from 'lucide-react'
import { GhostButton } from '../../../../components/ui'
import { fmtB } from '../utils.js'
import { Card } from '../components.jsx'

export default function LocalDataSection({ localData }) {
  const { local, readLocal, clearCache } = localData
  return (
    <Card id="sec-local" className="edu-scroll-mt-24" title="Dữ liệu game trên máy này" icon={HardDrive}
      hint="Tiến độ chơi và cache game đã tải nằm trong trình duyệt. Xóa cache không ảnh hưởng tiến độ đã đồng bộ lên máy chủ.">
      {!local ? (
        <p className="edu-text-sm edu-text-8a7c63">Đang đo dung lượng…</p>
      ) : (
        <div className="edu-space-y-2 edu-text-sm">
          <div className="edu-flex edu-items-baseline edu-justify-between edu-gap-3">
            <span className="edu-text-8a7c63">localStorage ({local.keys === null ? 'không đọc được' : `${local.keys} khóa`})</span>
            <span className="edu-font-mono edu-text-ink">{local.keys === null ? '—' : fmtB(local.bytes)} / ~5 MB</span>
          </div>
          {local.keys !== null && (
            <div className="edu-h-1-5 edu-rounded-full edu-bg-ink-10 edu-overflow-hidden">
              <div className="edu-h-full edu-bg-teal-60" style={{ width: `${Math.min(100, (local.bytes / 5242880) * 100).toFixed(1)}%` }} />
            </div>
          )}
          <div className="edu-flex edu-items-baseline edu-justify-between edu-gap-3 edu-pt-1">
            <span className="edu-text-8a7c63">Cache game đã tải ({local.cache ? `${local.cache.count} bản` : '—'})</span>
            <span className="edu-font-mono edu-text-ink">{local.cache ? fmtB(local.cache.size) : '—'}</span>
          </div>
          <div className="edu-flex edu-flex-wrap edu-gap-2 edu-pt-2">
            <GhostButton onClick={readLocal} className="edu-imp-px-4 edu-imp-py-2 edu-text-sm edu-rounded-lg">Đo lại</GhostButton>
            <button onClick={clearCache} disabled={!local.cache?.count}
              className="edu-px-4 edu-py-2 edu-rounded-lg edu-border edu-border-red-200 edu-text-red-600 edu-text-sm edu-font-display edu-font-semibold edu-hover-bg-red-50 edu-disabled-opacity-40 edu-transition">
              Xóa bộ nhớ đệm game
            </button>
          </div>
        </div>
      )}
    </Card>
  )
}
