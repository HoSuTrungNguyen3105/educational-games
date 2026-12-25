import { TriangleAlert, Loader2, CheckCircle2, XCircle, MinusCircle } from 'lucide-react'

export function Card({ id, title, hint, icon: Icon, actions, children, className = '' }) {
  return (
    <section id={id} className={`note-card p-4 scroll-mt-24 ${className}`}>
      <div className="flex items-start justify-between gap-3 mb-1">
        <h2 className="font-display text-base text-ink flex items-center gap-2">
          {Icon && <Icon className="w-4 h-4 text-[#8A7C63]" aria-hidden="true" />}
          {title}
        </h2>
        {actions && <div className="flex flex-wrap gap-2 shrink-0">{actions}</div>}
      </div>
      {hint && <p className="text-[11px] text-[#8A7C63] mb-3 leading-snug">{hint}</p>}
      {children}
    </section>
  )
}

/** Trạng thái có màu + biểu tượng: ok / warn / error / loading / idle. */
export function Pill({ state = 'idle', children }) {
  const map = {
    ok: { cls: 'bg-teal/15 text-teal border-teal/30', Ico: CheckCircle2 },
    warn: { cls: 'bg-gold/20 text-[#8a6a10] border-gold/40', Ico: TriangleAlert },
    error: { cls: 'bg-ticket/12 text-ticket border-ticket/30', Ico: XCircle },
    loading: { cls: 'bg-ink/8 text-[#8A7C63] border-ink/15', Ico: Loader2 },
    idle: { cls: 'bg-ink/6 text-[#8A7C63] border-ink/15', Ico: MinusCircle },
  }
  const s = map[state] || map.idle
  const Ico = s.Ico
  return (
    <span className={`inline-flex items-center gap-1.5 text-[11px] px-2 py-1 rounded-md border ${s.cls} ${state === 'loading' ? 'animate-pulse' : ''}`}>
      <Ico className={`w-3.5 h-3.5 ${state === 'loading' ? 'animate-spin' : ''}`} aria-hidden="true" />
      {children}
    </span>
  )
}

export function Row({ k, v, mono = false }) {
  return (
    <div className="flex items-baseline justify-between gap-3 py-1.5">
      <span className="text-[#8A7C63]">{k}</span>
      <span className={`text-ink font-medium text-right break-all ${mono ? 'font-mono text-[13px]' : ''}`}>{v ?? '—'}</span>
    </div>
  )
}

/** Ô số liệu nhỏ (không dùng StatCard để tránh thêm StampToken trang trí). */
export function Metric({ value, label: l, hint }) {
  return (
    <div className="rounded-lg border border-ink/10 bg-white/60 px-3 py-2.5">
      <div className="font-display text-lg text-ink leading-none">{value}</div>
      <div className="text-[11px] text-[#8A7C63] mt-1 leading-tight">{l}</div>
      {hint && <div className="text-[10px] text-[#B7A987] mt-0.5">{hint}</div>}
    </div>
  )
}
