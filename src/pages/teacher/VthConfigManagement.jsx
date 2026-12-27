import { useCallback, useEffect, useMemo, useState } from 'react'
import { Button, Input, Select, ManagementHeader, ConfirmModal, Loader } from "../../components/ui";
import { Copy, Download, FolderOpen, Save, SlidersHorizontal, X } from 'lucide-react'
import { gameConfigStore } from '../../services/api.js'
import { useDirtySnapshot } from '../../lib/hooks.js'
import {
  VTH_CONFIG_KEY, defaultVth, resolveCfg, validateVth, canonLevel, vthOut,
  prettyJ, blankLevel, blankSpawn, levelStats, THEMES, KIND_LABEL,
} from '../../lib/vthConfig.js'
import { formatDateTimeVN, formatNumberVN } from "../../lib/formatVi.js";

/* Màu chấm theo thứ tự quái — giống bảng MCOL trong trang admin cũ. */
const MCOL = ['#ff758c', '#7ed957', '#ffb347', '#8e9bff', '#ffd43b', '#4cd6b3', '#f783ac', '#74c0fc'];
const clone = (v) => JSON.parse(JSON.stringify(v));
const stableJson = (v) => JSON.stringify(v, (_k, val) => (
  val && typeof val === 'object' && !Array.isArray(val)
    ? Object.fromEntries(Object.entries(val).sort(([a], [b]) => a.localeCompare(b)))
    : val
));

const label = "vth-config__label admin-muted-text"
const box = "vth-config__field admin-bg-surface"
const chipCls = (on) => `vth-config__chip admin-pill ${on ? "vth-config__chip--2 admin-ink-surface admin-bg-surface admin-accent-surface" : "vth-config__chip--3 admin-muted-text admin-bg-surface"}`
const num = (v, d = 0) => { const n = Number(v); return Number.isFinite(n) ? n : d }

/** Ô nhập có nhãn, dùng cho biểu chỉnh màn chơi (đảm bảo cùng một kiểu). */
function F({ label: t, children, hint }) {
  return (
    <label className="vth-config__label--2 admin-min-width-zero">
      <span className={label}>{t}</span>
      {children}
      {hint && <span className="vth-config__text admin-muted-text">{hint}</span>}
    </label>
  )
}

/** Biểu đồ thời điểm quái ra — vẽ bằng SVG để in được cả khi Thu nhỏ. */
function SpawnChart({ level, cfg, monsters }) {
  const c = resolveCfg(cfg)
  const pts = []
  let maxT = 30
  level.timeline.forEach((e) => e.spawn.forEach((s) => {
    for (let k = 0; k < (s.count || 1); k++) {
      const t = e.t + (s.delay || 0) + k * (s.gap || 0)
      pts.push({ t, m: s.monster, all: s.row === 'all' })
      maxT = Math.max(maxT, t)
    }
  }))
  maxT = Math.ceil((maxT + 5) / 10) * 10
  const used = [...new Set(pts.map((p) => p.m))]
  const lw = 92, rh = 28, W = 760
  const H = Math.max(used.length * rh + 34, 80)
  const sx = (t) => lw + (t / maxT) * (W - lw - 14)
  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} className="vth-config__icon" role="img" aria-label="Biểu đồ thời điểm quái xuất hiện">
        {Array.from({ length: maxT / 10 + 1 }, (_, i) => i * 10).map((t) => (
          <g key={`g${t}`}>
            <line x1={sx(t)} y1={8} x2={sx(t)} y2={H - 22} stroke="rgba(29,46,74,0.12)" />
            <text x={sx(t)} y={H - 6} fill="#8A7C63" fontSize={11} textAnchor="middle">{t}s</text>
          </g>
        ))}
        {level.timeline.filter((e) => e.flag).map((e, i) => (
          <g key={`f${i}`}>
            <line x1={sx(e.t)} y1={8} x2={sx(e.t)} y2={H - 22} stroke="#C4442E" strokeDasharray="4 3" />
            <text x={sx(e.t)} y={12} fontSize={12} textAnchor="middle">🚩</text>
          </g>
        ))}
        {used.map((m, i) => {
          const y = 22 + i * rh
          const col = MCOL[monsters.indexOf(m) % MCOL.length]
          const em = (c.monsters[m] || {}).icon || '?'
          return (
            <g key={m}>
              <text x={6} y={y + 5} fill="#1D2E4A" fontSize={13}>{em} {m}</text>
              {pts.filter((p) => p.m === m).map((p, k) => (
                <circle key={`${m}-${k}`} cx={sx(p.t)} cy={y} r={p.all ? 8 : 5.5} fill={col}
                  stroke={p.all ? '#fff' : 'none'} strokeWidth={1.5}>
                  <title>{`${m} · ${p.t.toFixed(1)}s${p.all ? ' · tất cả hàng' : ''}`}</title>
                </circle>
              ))}
            </g>
          )
        })}
      </svg>
      <p className="vth-config__text--2 admin-muted-text">
        Chấm to viền trắng = quái ra ở tất cả các hàng. Đường đỏ nét đứt = đợt có cờ.
      </p>
    </div>
  )
}

export default function VthConfigManagement({ showToast }) {
  const [cfg, setCfg] = useState(null)
  // Baseline = bản vừa nạp theo dạng xuất vthOut (kể cả mặc định) để mở
  // trang không báo chưa lưu giả; fromStore cho biết máy chủ đã có bản lưu.
  const snap = useDirtySnapshot((v) => JSON.stringify(vthOut(v)))
  const baseline = snap.baseline
  const [updatedAt, setUpdatedAt] = useState(null)
  const [fromStore, setFromStore] = useState(false) // đã có bản lưu chưa
  const [tab, setTab] = useState('visual')
  const [lvl, setLvl] = useState(0)
  const [jsonDraft, setJsonDraft] = useState(null)  // bản gõ tay ở tab JSON (null = theo cấu hình)
  const [jsonErr, setJsonErr] = useState('')
  const [saving, setSaving] = useState(false)
  const [askDelLvl, setAskDelLvl] = useState(false)
  const [askReset, setAskReset] = useState(false)

  const load = useCallback(async () => {
    try {
      const r = await gameConfigStore.get(VTH_CONFIG_KEY)
      const values = r?.config?.values
      const ok = values && !validateVth(values).length
      const next = ok ? { ...values, levels: (values.levels || []).map(canonLevel) } : defaultVth()
      setCfg(next)
      setFromStore(!!ok)
      snap.markLoaded(next)
      setUpdatedAt(ok ? (r.config.updatedAt || null) : null)
      setJsonDraft(null)
      setLvl((i) => Math.min(i, next.levels.length - 1))
    } catch (e) {
      const fallback = defaultVth()
      setCfg(fallback); setFromStore(false); snap.markLoaded(fallback); setJsonDraft(null)
      showToast?.(e.message || 'Không đọc được cấu hình từ máy chủ', 'error')
    }
  }, [showToast]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { load() }, [load])

  const outJson = useMemo(() => (cfg ? prettyJ(vthOut(cfg)) : ''), [cfg])
  /* Tab JSON hiện bản đang sửa; nếu gõ tay thì dùng bản gõ (jsonDraft) cho tới
     khi "Cập nhật từ JSON" hoặc chỉnh ở tab Trực quan (draft bị xóa). */
  const jsonView = jsonDraft ?? outJson

  const errors = useMemo(() => (cfg ? validateVth(vthOut(cfg)) : []), [cfg])
  const dirty = snap.isDirty(cfg) || (jsonDraft != null && jsonDraft !== outJson)
  const c = useMemo(() => (cfg ? resolveCfg(cfg) : null), [cfg])
  const monsters = useMemo(() => (c ? Object.keys(c.monsters) : []), [c])
  const L = cfg?.levels?.[lvl]
  const stat = L && c ? levelStats(L, c) : null

  /* ── biến đổi cấu hình ── */
  const patchLevels = (fn) => { setJsonDraft(null); setCfg((v) => { const levels = [...v.levels]; fn(levels); return { ...v, levels } }) }
  const patchLevel = (fn) => patchLevels((levels) => { const n = clone(levels[lvl]); fn(n); levels[lvl] = n })
  const setField = (k, v) => patchLevel((n) => { n[k] = v })
  const setSky = (k, v) => patchLevel((n) => { n.skySun = { ...(n.skySun || {}), [k]: num(v) } })
  const togglePlant = (p) => patchLevel((n) => {
    const s = new Set(n.plants || [])
    s.has(p) ? s.delete(p) : s.add(p)
    n.plants = Object.keys(c.plants).filter((x) => s.has(x))
  })
  const patchEvents = (fn) => patchLevel((n) => { const tl = [...n.timeline]; fn(tl); n.timeline = tl })
  const setEvent = (i, k, v) => patchEvents((tl) => {
    const e = { ...tl[i] }
    if (k === 't') { e.t = Math.max(0, num(v)); } else if (k === 'flag') { if (v) e.flag = true; else delete e.flag } else { if (v) e.banner = v; else delete e.banner }
    tl[i] = e
    if (k === 't') tl.sort((a, b) => a.t - b.t)
  })
  const setSpawn = (i, j, k, v) => patchEvents((tl) => {
    const e = { ...tl[i] }, sp = [...e.spawn], s = { ...sp[j] }
    if (k === 'monster') s.monster = v
    else if (k === 'row') s.row = /^\d+$/.test(v) ? Number(v) : v
    else if (k === 'count') s.count = Math.max(1, Math.round(num(v, 1)))
    else s[k] = Math.max(0, num(v))
    sp[j] = s; e.spawn = sp; tl[i] = e
  })
  const addEvent = () => patchLevel((n) => {
    const lastT = n.timeline.length ? n.timeline[n.timeline.length - 1].t : 10
    n.timeline = [...n.timeline, { t: lastT + 15, spawn: [blankSpawn(cfg)] }].sort((a, b) => a.t - b.t)
  })
  const addSpawn = (i) => patchEvents((tl) => { tl[i] = { ...tl[i], spawn: [...tl[i].spawn, blankSpawn(cfg)] } })

  /* ── lưu / hoàn tác ── */
  const save = async () => {
    if (errors.length) { showToast?.('Còn lỗi, chưa lưu được', 'error'); return }
    if (saving) return
    setSaving(true)
    try {
      const out = vthOut(cfg)
      const r = await gameConfigStore.set(VTH_CONFIG_KEY, out)
      // Đọc lại từ máy chủ đối chiếu: chỉ báo "đã lưu" khi bản trên
      // server đúng bản vừa gửi (server validate + chuẩn hoá trước khi ghi).
      const back = await gameConfigStore.get(VTH_CONFIG_KEY)
      const stored = back?.config?.values
      if (!stored || validateVth(stored).length
        || stableJson(vthOut({ ...stored, levels: (stored.levels || []).map(canonLevel) })) !== stableJson(out)) {
        throw new Error('Máy chủ chưa ghi đúng cấu hình vừa gửi — tải lại trang để xem bản đang lưu')
      }
      snap.markLoaded(cfg)
      setUpdatedAt(back?.config?.updatedAt || r?.config?.updatedAt || null)
      setFromStore(true)
      showToast?.('Đã lưu cấu hình lên máy chủ. Game sẽ nạp bản mới khi mở lại.')
    } catch (e) { showToast?.(e.message || 'Không lưu được', 'error') } finally { setSaving(false) }
  }
  const revert = () => {
    setJsonDraft(null)
    if (!fromStore) { const d = defaultVth(); setCfg(d); snap.markLoaded(d); setLvl(0); showToast?.('Chưa có bản lưu, đã nạp cấu hình mặc định'); return }
    const saved = JSON.parse(baseline)
    setCfg({ ...saved, levels: (saved.levels || []).map(canonLevel) })
    setLvl((i) => Math.min(i, (saved.levels || []).length - 1))
    showToast?.('Đã bỏ thay đổi')
  }
  const useDefault = () => { setJsonDraft(null); setCfg(defaultVth()); setLvl(0); setAskReset(false) }

  const applyJson = () => {
    let v
    try { v = JSON.parse(jsonView) } catch (e) { setJsonErr('JSON sai cú pháp: ' + e.message); return }
    const er = validateVth(v)
    if (er.length) { setJsonErr(er.slice(0, 6).join('\n') + (er.length > 6 ? `\n… và ${er.length - 6} lỗi nữa` : '')); return }
    setJsonErr('')
    setJsonDraft(null)
    setCfg({ ...v, levels: (v.levels || []).map(canonLevel) })
    setLvl((i) => Math.min(i, Math.max(0, (v.levels || []).length - 1)))
    setTab('visual')
    showToast?.('Đã cập nhật từ JSON')
  }
  const copyJson = async () => {
    try { await navigator.clipboard.writeText(jsonView); showToast?.('Đã sao chép JSON') }
    catch { showToast?.('Trình duyệt chặn sao chép, hãy chọn và copy thủ công', 'error') }
  }
  const downloadJson = () => {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([jsonView], { type: 'application/json' }))
    a.download = 'vuon-thu-ho.json'
    document.body.appendChild(a); a.click(); a.remove()
    URL.revokeObjectURL(a.href)
  }
  const pickJson = () => {
    const i = document.createElement('input')
    i.type = 'file'; i.accept = '.json,application/json'
    i.onchange = () => {
      const f = i.files?.[0]; if (!f) return
      const r = new FileReader()
      r.onload = () => { setJsonDraft(String(r.result)); setJsonErr(''); setTab('json'); showToast?.('Đã nạp file. Bấm "Cập nhật từ JSON".') }
      r.readAsText(f)
    }
    i.click()
  }

  if (!cfg || !c) {
    return (
      <div>
        <ManagementHeader title="Cấu hình Vườn Thủ Hộ" subtitle="Quái, cây, nắng và thứ tự ra quái của từng màn" />
        <div className="vth-config__layout admin-flex-row"><Loader label="Đang đọc cấu hình..." /></div>
      </div>
    )
  }

  const topActions = (
    <div className="vth-config__layout--2 admin-flex-row">
      <Button variant="ghost" onClick={revert} className="vth-config__ghost-button" disabled={!dirty}>Hoàn tác</Button>
      <Button variant="ghost" onClick={() => setAskReset(true)} className="vth-config__ghost-button">Mặc định</Button>
      <Button variant="primary" onClick={save} disabled={saving || !!errors.length || (!dirty && fromStore)} className="vth-config__primary-button">
        {saving ? 'Đang lưu...' : <span className="vth-config__text--3"><Save className="vth-config__save" /> Lưu vào game</span>}
      </Button>
    </div>
  )

  return (
    <div className="vth-config__block">
      <div className="vth-config__layout--3 admin-flex-row">
        <ManagementHeader
          title="Cấu hình Vườn Thủ Hộ"
          subtitle="Chỉnh thứ tự quái ra, cây khả dụng và nắng của từng màn. Lưu xong, game đọc cấu hình mới ngay khi mở."
        />
        {topActions}
      </div>

      {dirty && <p className="vth-config__text--4 admin-bg-surface admin-accent-surface note-card">Có thay đổi chưa lưu vào game.</p>}
      {!fromStore && !dirty && (
        <p className="vth-config__text--5 admin-muted-text note-card">Máy chủ chưa có bản lưu nào — đây là cấu hình mặc định nhúng trong game. Bấm “Lưu vào game” để mọi thiết bị dùng chung.</p>
      )}
      {updatedAt && <p className="vth-config__text--6 admin-muted-text">Bản đang lưu: {formatDateTimeVN(updatedAt)}</p>}
      {!!errors.length && (
        <div className="vth-config__panel admin-border-danger admin-bg-surface admin-accent-surface note-card">
          <b>{errors.length} lỗi — chưa lưu được:</b>
          <ul className="vth-config__list">{errors.slice(0, 6).map((e, i) => <li key={i}>{e}</li>)}
            {errors.length > 6 && <li>… và {errors.length - 6} lỗi nữa</li>}
          </ul>
        </div>
      )}

      <div className="vth-config__layout--4 admin-flex-row">
        <Button onClick={() => setTab('visual')} className={chipCls(tab === 'visual')}><span className="vth-config__text--3"><SlidersHorizontal className="vth-config__sliders-horizontal" /> Trực quan</span></Button>
        <Button onClick={() => setTab('json')} className={chipCls(tab === 'json')}>{'{ } JSON'}</Button>
      </div>

      {tab === 'json' ? (
        <div className="vth-config__block--2">
          <Input type="textarea" variant="plain" eventChange
            value={jsonView}
            onChange={(e) => { setJsonDraft(e.target.value); setJsonErr('') }}
            spellCheck={false}
            className="vth-config__textarea admin-bg-surface"
          />
          <div className="vth-config__layout--2 admin-flex-row">
            <Button variant="primary" onClick={applyJson} className="vth-config__primary-button">Cập nhật từ JSON</Button>
            <Button variant="ghost" onClick={copyJson} className="vth-config__ghost-button"><span className="vth-config__text--3"><Copy className="vth-config__copy" /> Sao chép</span></Button>
            <Button variant="ghost" onClick={downloadJson} className="vth-config__ghost-button"><span className="vth-config__text--3"><Download className="vth-config__download" /> Tải xuống</span></Button>
            <Button variant="ghost" onClick={pickJson} className="vth-config__ghost-button"><span className="vth-config__text--3"><FolderOpen className="vth-config__folder-open" /> Nạp file</span></Button>
          </div>
          {jsonErr && <pre className="vth-config__panel--2 admin-border-danger admin-bg-surface admin-accent-surface note-card">{jsonErr}</pre>}
        </div>
      ) : (
        <>
          <div className="vth-config__layout--5 admin-flex-row">
            {cfg.levels.map((l, i) => (
              <Button key={i} onClick={() => setLvl(i)} className={chipCls(i === lvl)}>Màn {i + 1}</Button>
            ))}
            <Button onClick={() => { patchLevels((ls) => ls.push(blankLevel())); setLvl(cfg.levels.length) }}
              className={chipCls(false)}>+ Thêm</Button>
          </div>

          {!L ? (
            <div className="vth-config__text--7 admin-muted-text note-card">Chưa có màn nào. Bấm “+ Thêm” để tạo màn đầu tiên.</div>
          ) : (
            <>
              <div className="vth-config__block--3 note-card">
                <div className="vth-config__layout--6 admin-flex-row">
                  <h3 className="vth-config__subsection-title">Màn {lvl + 1}</h3>
                  <div className="vth-config__layout--7 admin-flex-row">
                    <Button onClick={() => { patchLevels((ls) => { const n = clone(ls[lvl]); n.name = (n.name || 'Màn') + ' (bản sao)'; ls.splice(lvl + 1, 0, n) }); setLvl(lvl + 1) }}
                      className="vth-config__button">Nhân bản</Button>
                    <Button onClick={() => setAskDelLvl(true)} disabled={cfg.levels.length < 2}
                      className="vth-config__button--2 admin-border-danger">Xóa màn</Button>
                  </div>
                </div>

                <div className="vth-config__grid">
                  <F label="Tên màn"><Input variant="plain" eventChange className={box} value={L.name || ''} onChange={(e) => setField('name', e.target.value)} /></F>
                  <F label="Bối cảnh">
                    <Select variant="plain" eventChange className={box} value={L.theme || 'day'} onChange={(e) => setField('theme', e.target.value)}>
                      {Object.keys(THEMES).map((k) => <option key={k} value={k}>{THEMES[k]}</option>)}
                    </Select>
                  </F>
                  <F label="Số hàng cỏ (3–6)">
                    <Input variant="plain" eventChange type="number" min={3} max={6} className={box} value={L.rows ?? 5}
                      onChange={(e) => setField('rows', Math.min(6, Math.max(3, Math.round(num(e.target.value, 5)))))} />
                  </F>
                  <F label="Nắng ban đầu"><Input variant="plain" eventChange type="number" min={0} className={box} value={L.startSun ?? 150} onChange={(e) => setField('startSun', Math.round(num(e.target.value, 150)))} /></F>
                  <F label="Nắng rơi: lần đầu (s)"><Input variant="plain" eventChange type="number" min={0} className={box} value={L.skySun?.first ?? 6} onChange={(e) => setSky('first', e.target.value)} /></F>
                  <F label="Nắng rơi: mỗi (s)" hint="0 = không có nắng rơi"><Input variant="plain" eventChange type="number" min={0} className={box} value={L.skySun?.every ?? 9} onChange={(e) => setSky('every', e.target.value)} /></F>
                  <F label="Nắng mỗi lần"><Input variant="plain" eventChange type="number" min={1} className={box} value={L.skySun?.amount ?? 25} onChange={(e) => setSky('amount', e.target.value)} /></F>
                </div>

                <div>
                  <p className={label}>Cây được dùng trong màn này</p>
                  <div className="vth-config__layout--5 admin-flex-row">
                    {Object.entries(c.plants).map(([p, info]) => {
                      const on = (L.plants || []).includes(p)
                      return (
                        <Button key={p} onClick={() => togglePlant(p)}
                          className={`vth-config__button--3 admin-pill ${on ? "vth-config__button--4 admin-bg-surface admin-accent-surface" : "vth-config__button--5 admin-muted-text admin-bg-surface"}`}>
                          {info.icon} {info.name}
                        </Button>
                      )
                    })}
                  </div>
                </div>
              </div>

              <div className="vth-config__grid--2">
                {[
                  { v: stat.cnt, l: 'Tổng số quái' },
                  { v: formatNumberVN(stat.hp), l: 'Tổng máu quái' },
                  { v: `${Math.round(stat.last)}s`, l: 'Quái cuối ra lúc' },
                  { v: stat.boss ? 'Có' : 'Không', l: 'Có boss' },
                ].map((s) => (
                  <div key={s.l} className="vth-config__block--4 note-card">
                    <p className="vth-config__text--8">{s.v}</p>
                    <p className="vth-config__text--9 admin-muted-text">{s.l}</p>
                  </div>
                ))}
              </div>

              <div className="vth-config__block--5 note-card">
                <h3 className="vth-config__subsection-title--2">Biểu đồ thứ tự quái ra</h3>
                <SpawnChart level={L} cfg={cfg} monsters={monsters} />
              </div>

              <div className="vth-config__layout--8 admin-flex-row">
                <h3 className="vth-config__subsection-title">Danh sách sự kiện ({L.timeline.length})</h3>
                <Button onClick={addEvent} className="vth-config__button--6 admin-ink-surface admin-bg-surface admin-accent-surface">+ Thêm sự kiện</Button>
              </div>

              <div className="vth-config__block--6">
                {L.timeline.map((e, i) => (
                  <div key={i} className="vth-config__block--7 note-card">
                    <div className="vth-config__grid--3">
                      <F label="Giây"><Input variant="plain" eventChange type="number" min={0} step={0.5} className={box} value={e.t} onChange={(ev) => setEvent(i, 't', ev.target.value)} /></F>
                      <F label="Thông báo giữa màn hình (tuỳ chọn)">
                        <Input variant="plain" eventChange className={box} value={e.banner || ''} placeholder="Ví dụ: Đợt quái lớn!" onChange={(ev) => setEvent(i, 'banner', ev.target.value)} />
                      </F>
                      <label className="vth-config__label--3 admin-flex-row">
                        <Input variant="plain" eventChange type="checkbox" checked={!!e.flag} onChange={(ev) => setEvent(i, 'flag', ev.target.checked)} className="vth-config__field--2" /> Cờ
                      </label>
                      <Button onClick={() => patchEvents((tl) => tl.splice(i, 1))}
                        className="vth-config__button--7 admin-border-danger">Xóa</Button>
                    </div>

                    {e.spawn.map((s, j) => (
                      <div key={j} className="vth-config__grid--4">
                        <F label="Quái">
                          <Select variant="plain" eventChange className={box} value={s.monster} onChange={(ev) => setSpawn(i, j, 'monster', ev.target.value)}>
                            {monsters.map((m) => <option key={m} value={m}>{c.monsters[m].icon} {c.monsters[m].name} ({m})</option>)}
                          </Select>
                        </F>
                        <F label="Hàng">
                          <Select variant="plain" eventChange className={box} value={String(s.row)} onChange={(ev) => setSpawn(i, j, 'row', ev.target.value)}>
                            <option value="random">Ngẫu nhiên</option>
                            <option value="all">Tất cả hàng</option>
                            {Array.from({ length: L.rows || 5 }, (_, r) => <option key={r} value={String(r + 1)}>Hàng {r + 1}</option>)}
                          </Select>
                        </F>
                        <F label="Số con"><Input variant="plain" eventChange type="number" min={1} className={box} value={s.count} onChange={(ev) => setSpawn(i, j, 'count', ev.target.value)} /></F>
                        <F label="Cách nhau (s)"><Input variant="plain" eventChange type="number" min={0} step={0.5} className={box} value={s.gap} onChange={(ev) => setSpawn(i, j, 'gap', ev.target.value)} /></F>
                        <F label="Chờ thêm (s)"><Input variant="plain" eventChange type="number" min={0} step={0.5} className={box} value={s.delay} onChange={(ev) => setSpawn(i, j, 'delay', ev.target.value)} /></F>
                        <Button variant="icon" title="Xóa dòng quái" className="vth-config__icon-button"
                          onClick={() => patchEvents((tl) => { const ev2 = { ...tl[i] }; ev2.spawn = ev2.spawn.filter((_, k) => k !== j); tl[i] = ev2 })}>
                          {e.spawn.length < 2 ? <span className="vth-config__text--10">·</span> : <X className="vth-config__x" />}
                        </Button>
                      </div>
                    ))}
                    <Button onClick={() => addSpawn(i)} className="vth-config__button--8">+ Thêm loại quái vào đợt này</Button>
                  </div>
                ))}
              </div>

              <div className="vth-config__block--5 note-card">
                <h3 className="vth-config__subsection-title--3">Quái và cây hiện có</h3>
                <p className="vth-config__text--11 admin-muted-text">Muốn đổi số liệu hay thêm id mới, sửa trong tab <b>JSON</b>. Icon do game tự tra theo id.</p>
                <div className="vth-config__grid--5">
                  <div className="vth-config__block--8">
                    <p className={label}>Quái</p>
                    {monsters.map((m) => {
                      const x = c.monsters[m]
                      return <p key={m} className="vth-config__text--12 admin-muted-text admin-flex-row">{x.icon} <b>{x.name}</b> <span className="vth-config__text--13 admin-muted-text">{m}</span> · máu {x.hp} · tốc độ {x.speed} · dmg {x.dps}</p>
                    })}
                  </div>
                  <div className="vth-config__block--8">
                    <p className={label}>Cây</p>
                    {Object.entries(c.plants).map(([p, x]) => (
                      <p key={p} className="vth-config__text--12 admin-muted-text admin-flex-row">{x.icon} <b>{x.name}</b> <span className="vth-config__text--13 admin-muted-text">{p}</span> · {KIND_LABEL[x.kind] || x.kind} · giá {x.cost} · máu {x.hp}</p>
                    ))}
                  </div>
                </div>
              </div>
            </>
          )}
        </>
      )}

      <ConfirmModal open={askReset} title="Dùng cấu hình mặc định?"
        message="Nạp lại bản mặc định nhúng trong game. Chưa lưu vào máy chủ cho tới khi bấm “Lưu vào game”."
        confirmLabel="Dùng mặc định" danger={false} onConfirm={useDefault} onClose={() => setAskReset(false)} />
      <ConfirmModal open={askDelLvl} title={`Xóa màn ${lvl + 1}?`} message="Màn chơi và toàn bộ sự kiện của nó sẽ bị xóa khỏi bản đang sửa."
        onConfirm={() => { patchLevels((ls) => ls.splice(lvl, 1)); setLvl((i) => Math.max(0, i - 1)); setAskDelLvl(false) }}
        onClose={() => setAskDelLvl(false)} />
    </div>
  )
}
