import { HardDrive } from 'lucide-react'
import { GhostButton } from '../../../../components/ui'
import { fmtB } from '../utils.js'
import { Card } from '../components.jsx'

export default function LocalDataSection({ localData }) {
  const { local, readLocal, clearCache } = localData
  return (
    <Card id="sec-local" className="scroll-mt-24" title="Dữ liệu game trên máy này" icon={HardDrive}
      hint="Tiến độ chơi và cache game đã tải nằm trong trình duyệt. Xóa cache không ảnh hưởng tiến độ đã đồng bộ lên máy chủ.">
      {!local ? (
        <p className="text-sm text-[#8A7C63]">Đang đo dung lượng…</p>
      ) : (
        <div className="space-y-2 text-sm">
          <div className="flex items-baseline justify-between gap-3">
            <span className="text-[#8A7C63]">localStorage ({local.keys === null ? 'không đọc được' : `${local.keys} khóa`})</span>
            <span className="font-mono text-ink">{local.keys === null ? '—' : fmtB(local.bytes)} / ~5 MB</span>
          </div>
          {local.keys !== null && (
            <div className="h-1.5 rounded-full bg-ink/10 overflow-hidden">
              <div className="h-full bg-teal/60" style={{ width: `${Math.min(100, (local.bytes / 5242880) * 100).toFixed(1)}%` }} />
            </div>
          )}
          <div className="flex items-baseline justify-between gap-3 pt-1">
            <span className="text-[#8A7C63]">Cache game đã tải ({local.cache ? `${local.cache.count} bản` : '—'})</span>
            <span className="font-mono text-ink">{local.cache ? fmtB(local.cache.size) : '—'}</span>
          </div>
          <div className="flex flex-wrap gap-2 pt-2">
            <GhostButton onClick={readLocal} className="!px-4 !py-2 text-sm rounded-lg">Đo lại</GhostButton>
            <button onClick={clearCache} disabled={!local.cache?.count}
              className="px-4 py-2 rounded-lg border border-red-200 text-red-600 text-sm font-display font-semibold hover:bg-red-50 disabled:opacity-40 transition">
              Xóa bộ nhớ đệm game
            </button>
          </div>
        </div>
      )}
    </Card>
  )
}
