import { TriangleAlert, Loader2, CheckCircle2, XCircle, MinusCircle } from 'lucide-react'

export function Card({ id, title, hint, icon: Icon, actions, children, className = '' }) {
  return (
    <section id={id} className={`components__section note-card ${className}`}>
      <div className="components__layout admin-flex-row">
        <h2 className="components__section-title admin-flex-row">
          {Icon && <Icon className="components__icon admin-muted-text" aria-hidden="true" />}
          {title}
        </h2>
        {actions && <div className="components__layout--2 admin-flex-row">{actions}</div>}
      </div>
      {hint && <p className="components__text admin-muted-text">{hint}</p>}
      {children}
    </section>
  )
}

/** Trạng thái có màu + biểu tượng: ok / warn / error / loading / idle. */
export function Pill({ state = 'idle', children }) {
  const map = {
    ok: { cls: "components__cls admin-bg-surface admin-accent-surface", Ico: CheckCircle2 },
    warn: { cls: "components__cls--2 admin-bg-surface admin-accent-surface", Ico: TriangleAlert },
    error: { cls: "components__cls--3 admin-border-ticket bg-ticket/12", Ico: XCircle },
    loading: { cls: "components__cls--4 admin-muted-text bg-ink/8", Ico: Loader2 },
    idle: { cls: "components__cls--4 admin-muted-text bg-ink/6", Ico: MinusCircle },
  }
  const s = map[state] || map.idle
  const Ico = s.Ico
  return (
    <span className={`components__text--2 ${s.cls} ${state === 'loading' ? "components__text--3" : ''}`}>
      <Ico className={`components__ico ${state === 'loading' ? "components__ico--2" : ''}`} aria-hidden="true" />
      {children}
    </span>
  )
}

export function Row({ k, v, mono = false }) {
  return (
    <div className="components__layout--3 admin-flex-row">
      <span className="components__text--4 admin-muted-text">{k}</span>
      <span className={`components__text--5 ${mono ? "components__text--6" : ''}`}>{v ?? '—'}</span>
    </div>
  )
}

/** Ô số liệu nhỏ (không dùng StatCard để tránh thêm StampToken trang trí). */
export function Metric({ value, label: l, hint }) {
  return (
    <div className="components__panel admin-bg-surface">
      <div className="components__text--7">{value}</div>
      <div className="components__text--8 admin-muted-text">{l}</div>
      {hint && <div className="components__text--9 admin-muted-text">{hint}</div>}
    </div>
  )
}
