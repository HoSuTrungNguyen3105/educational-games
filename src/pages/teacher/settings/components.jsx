import { TriangleAlert, Loader2, CheckCircle2, XCircle, MinusCircle } from 'lucide-react'

export function Card({ id, title, hint, icon: Icon, actions, children, className = '' }) {
  return (
    <section id={id} className={`note-card edu-p-4 edu-scroll-mt-24 ${className}`}>
      <div className="edu-flex edu-items-start edu-justify-between edu-gap-3 edu-mb-1">
        <h2 className="edu-font-display edu-text-base edu-text-ink edu-flex edu-items-center edu-gap-2">
          {Icon && <Icon className="edu-w-4 edu-h-4 edu-text-8a7c63" aria-hidden="true" />}
          {title}
        </h2>
        {actions && <div className="edu-flex edu-flex-wrap edu-gap-2 edu-shrink-0">{actions}</div>}
      </div>
      {hint && <p className="edu-text-11px edu-text-8a7c63 edu-mb-3 edu-leading-snug">{hint}</p>}
      {children}
    </section>
  )
}

/** Trạng thái có màu + biểu tượng: ok / warn / error / loading / idle. */
export function Pill({ state = 'idle', children }) {
  const map = {
    ok: { cls: "edu-bg-teal-15 edu-text-teal edu-border-teal-30", Ico: CheckCircle2 },
    warn: { cls: "edu-bg-gold-20 edu-text-8a6a10 edu-border-gold-40", Ico: TriangleAlert },
    error: { cls: "bg-ticket/12 edu-text-ticket edu-border-ticket-30", Ico: XCircle },
    loading: { cls: "bg-ink/8 edu-text-8a7c63 edu-border-ink-15", Ico: Loader2 },
    idle: { cls: "bg-ink/6 edu-text-8a7c63 edu-border-ink-15", Ico: MinusCircle },
  }
  const s = map[state] || map.idle
  const Ico = s.Ico
  return (
    <span className={`edu-inline-flex edu-items-center edu-gap-1-5 edu-text-11px edu-px-2 edu-py-1 edu-rounded-md edu-border ${s.cls} ${state === 'loading' ? "edu-animate-pulse" : ''}`}>
      <Ico className={`edu-w-3-5 edu-h-3-5 ${state === 'loading' ? "edu-animate-spin" : ''}`} aria-hidden="true" />
      {children}
    </span>
  )
}

export function Row({ k, v, mono = false }) {
  return (
    <div className="edu-flex edu-items-baseline edu-justify-between edu-gap-3 edu-py-1-5">
      <span className="edu-text-8a7c63">{k}</span>
      <span className={`edu-text-ink edu-font-medium edu-text-right edu-break-all ${mono ? "edu-font-mono edu-text-13px" : ''}`}>{v ?? '—'}</span>
    </div>
  )
}

/** Ô số liệu nhỏ (không dùng StatCard để tránh thêm StampToken trang trí). */
export function Metric({ value, label: l, hint }) {
  return (
    <div className="edu-rounded-lg edu-border edu-border-ink-10 edu-bg-white-60 edu-px-3 edu-py-2-5">
      <div className="edu-font-display edu-text-lg edu-text-ink edu-leading-none">{value}</div>
      <div className="edu-text-11px edu-text-8a7c63 edu-mt-1-cc2c9a edu-leading-tight">{l}</div>
      {hint && <div className="edu-text-10px edu-text-b7a987 edu-mt-0-5-f8e47d">{hint}</div>}
    </div>
  )
}
