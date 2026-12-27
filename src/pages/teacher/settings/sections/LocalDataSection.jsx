import { HardDrive } from 'lucide-react'
import { Button } from "../../../../components/ui";
import { fmtB } from '../utils.js'
import { Card } from '../components.jsx'

export default function LocalDataSection({ localData }) {
  const { local, readLocal, clearCache } = localData
  return (
    <Card id="sec-local" className="local-data-section__card" title="Dữ liệu game trên máy này" icon={HardDrive}
      hint="Tiến độ chơi và cache game đã tải nằm trong trình duyệt. Xóa cache không ảnh hưởng tiến độ đã đồng bộ lên máy chủ.">
      {!local ? (
        <p className="local-data-section__text admin-muted-text">Đang đo dung lượng…</p>
      ) : (
        <div className="local-data-section__text--2">
          <div className="local-data-section__layout admin-flex-row">
            <span className="local-data-section__text--3 admin-muted-text">localStorage ({local.keys === null ? 'không đọc được' : `${local.keys} khóa`})</span>
            <span className="local-data-section__text--4">{local.keys === null ? '—' : fmtB(local.bytes)} / ~5 MB</span>
          </div>
          {local.keys !== null && (
            <div className="local-data-section__panel admin-bg-surface admin-accent-surface admin-pill">
              <div className="local-data-section__panel--2 admin-bg-surface admin-accent-surface" style={{ width: `${Math.min(100, (local.bytes / 5242880) * 100).toFixed(1)}%` }} />
            </div>
          )}
          <div className="local-data-section__layout--2 admin-flex-row">
            <span className="local-data-section__text--3 admin-muted-text">Cache game đã tải ({local.cache ? `${local.cache.count} bản` : '—'})</span>
            <span className="local-data-section__text--4">{local.cache ? fmtB(local.cache.size) : '—'}</span>
          </div>
          <div className="local-data-section__layout--3 admin-flex-row">
            <Button variant="ghost" onClick={readLocal} className="local-data-section__ghost-button">Đo lại</Button>
            <Button onClick={clearCache} disabled={!local.cache?.count}
              className="local-data-section__button admin-border-danger">
              Xóa bộ nhớ đệm game
            </Button>
          </div>
        </div>
      )}
    </Card>
  )
}
