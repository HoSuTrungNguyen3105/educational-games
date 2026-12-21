import { useCallback, useEffect, useMemo, useState } from 'react'
import { ArrowDown, ArrowUp, Plus, RotateCcw, Save, Trash2 } from 'lucide-react'
import { gameConfigStore } from '../../services/api.js'
import { setupService } from '../../services/setupService.js'
import {
  ManagementHeader, PrimaryButton, GhostButton, ConfirmModal, Loader,
} from '../../components/ui'
import {
  AGE_CURRICULUM_KEY, CURRICULUM_BY_GRADE, CURRICULUM_GRADES,
  normalizeCurriculum,
} from '../../config/ageCurriculum.js'
import { OFFLINE_GAME_MANIFEST } from '../../games/offline/games-src/manifest.js'

const clone = (v) => JSON.parse(JSON.stringify(v))
const inputCls = 'w-full rounded-xl border border-ink/10 bg-white px-3 py-2 text-sm text-ink outline-none focus:border-teal'

/**
 * Trang admin "Chương trình theo lớp": CRUD phần "Nên học gì ở Lớp…"
 * trong Cài đặt của bé. Dữ liệu lưu ở backend
 * (/api/game-configs/age-curriculum, validate phía server); môn học
 * chọn từ danh mục Môn học, game chọn từ danh mục game offline nên
 * hiển thị luôn đúng môn + bấm vào là chơi đúng game.
 */
export default function CurriculumManagement({ showToast }) {
  const [grades, setGrades] = useState(null)
  const [baseline, setBaseline] = useState('')
  const [fromServer, setFromServer] = useState(false)
  const [grade, setGrade] = useState(2)
  const [subjects, setSubjects] = useState([])
  const [saving, setSaving] = useState(false)
  const [askReset, setAskReset] = useState(false)

  const load = useCallback(async () => {
    try {
      const r = await gameConfigStore.get(AGE_CURRICULUM_KEY)
      const next = normalizeCurriculum(r?.config?.values) || clone(CURRICULUM_BY_GRADE)
      setGrades(next)
      setFromServer(r?.source === 'store')
      setBaseline(r?.source === 'store' ? JSON.stringify(next) : '')
    } catch (e) {
      setGrades(clone(CURRICULUM_BY_GRADE))
      showToast?.(e.message || 'Không đọc được chương trình từ máy chủ', 'error')
    }
    try {
      const list = await setupService.listSubjects()
      const names = (Array.isArray(list) ? list : list?.subjects || [])
        .map((s) => (typeof s === 'string' ? s : s?.name)).filter(Boolean)
      setSubjects(names)
    } catch { /* vẫn gõ tay môn được */ }
  }, [showToast])

  useEffect(() => { load() }, [load])

  const entry = grades?.[grade]
  const dirty = !!grades && JSON.stringify(grades) !== baseline
  const subjectOptions = useMemo(() => {
    const set = new Set(subjects)
    Object.values(grades || {}).forEach((e) => e.topics.forEach((t) => t.sub && set.add(t.sub)))
    return [...set].sort((a, b) => a.localeCompare(b, 'vi'))
  }, [subjects, grades])

  const patchEntry = (next) => setGrades((g) => ({ ...g, [grade]: next }))
  const patchTopic = (i, patch) => patchEntry({
    ...entry,
    topics: entry.topics.map((t, j) => (j === i ? { ...t, ...patch } : t)),
  })
  const moveTopic = (i, dir) => {
    const topics = [...entry.topics]
    const j = i + dir
    if (j < 0 || j >= topics.length) return
    ;[topics[i], topics[j]] = [topics[j], topics[i]]
    patchEntry({ ...entry, topics })
  }

  const save = async () => {
    setSaving(true)
    try {
      await gameConfigStore.set(AGE_CURRICULUM_KEY, { grades })
      setBaseline(JSON.stringify(grades))
      setFromServer(true)
      showToast?.('Đã lưu chương trình theo lớp — bé mở Cài đặt là thấy bản mới')
    } catch (e) {
      showToast?.(e.message || 'Lưu thất bại', 'error')
    } finally {
      setSaving(false)
    }
  }

  if (!grades) return <Loader label="Đang tải chương trình theo lớp..." />

  return (
    <div>
      <ManagementHeader
        title="Chương trình theo lớp"
        subtitle="Phần “Nên học gì ở Lớp…” trong Cài đặt của bé — sửa trọng tâm, thêm/xoá chủ đề, chọn đúng môn và game."
      />
      <div className="mb-3 flex flex-wrap items-center gap-2">
        {CURRICULUM_GRADES.map((g) => (
          <button
            key={g}
            onClick={() => setGrade(g)}
            className={`rounded-full px-4 py-2 text-sm font-extrabold transition ${grade === g ? 'bg-teal text-white shadow' : 'bg-white text-ink/60 border border-ink/10 hover:border-teal/50'}`}
          >
            Lớp {g}
          </button>
        ))}
        <span className="text-xs text-ink/45">
          {fromServer ? 'Đang dùng bản đã lưu trên máy chủ' : 'Chưa lưu bản nào — đang hiện bản mặc định của backend'}
        </span>
        <span className="ml-auto flex gap-2">
          <GhostButton onClick={() => setAskReset(true)}>
            <RotateCcw className="w-4 h-4" /> Về mặc định
          </GhostButton>
          <PrimaryButton onClick={save} disabled={saving || !dirty}>
            <Save className="w-4 h-4" /> {saving ? 'Đang lưu…' : dirty ? 'Lưu thay đổi' : 'Đã lưu'}
          </PrimaryButton>
        </span>
      </div>

      <section className="note-card p-4">
        <label className="block text-xs font-extrabold uppercase tracking-wide text-ink/50">
          Trọng tâm Lớp {grade}
        </label>
        <input
          className={`${inputCls} mt-1.5`}
          value={entry.focus}
          maxLength={300}
          onChange={(e) => patchEntry({ ...entry, focus: e.target.value })}
          placeholder="Vd: Cộng trừ trong 100, ghi nhớ có chủ đích…"
        />

        <div className="mt-4 space-y-2">
          {entry.topics.map((t, i) => (
            <div key={i} className="grid items-center gap-2 rounded-2xl border border-ink/10 bg-white p-2.5 sm:grid-cols-[56px_1fr_170px_220px_auto]">
              <input
                className={`${inputCls} text-center text-lg`}
                value={t.icon}
                maxLength={8}
                aria-label="Biểu tượng"
                onChange={(e) => patchTopic(i, { icon: e.target.value })}
              />
              <input
                className={inputCls}
                value={t.name}
                maxLength={80}
                placeholder="Tên chủ đề"
                onChange={(e) => patchTopic(i, { name: e.target.value })}
              />
              <input
                className={inputCls}
                value={t.sub}
                maxLength={60}
                placeholder="Môn học"
                list="curriculum-subjects"
                onChange={(e) => patchTopic(i, { sub: e.target.value })}
              />
              <select
                className={inputCls}
                value={t.gameId}
                onChange={(e) => patchTopic(i, { gameId: e.target.value })}
              >
                {!OFFLINE_GAME_MANIFEST.some((g) => g.id === t.gameId) && (
                  <option value={t.gameId}>{t.gameId} (không còn trong danh mục)</option>
                )}
                {OFFLINE_GAME_MANIFEST.map((g) => (
                  <option key={g.id} value={g.id}>{g.name} · {g.tag}</option>
                ))}
              </select>
              <span className="flex gap-1">
                <button onClick={() => moveTopic(i, -1)} disabled={i === 0} aria-label="Đưa lên"
                  className="grid h-9 w-9 place-items-center rounded-xl border border-ink/10 text-ink/60 hover:text-ink disabled:opacity-30">
                  <ArrowUp className="w-4 h-4" />
                </button>
                <button onClick={() => moveTopic(i, 1)} disabled={i === entry.topics.length - 1} aria-label="Đưa xuống"
                  className="grid h-9 w-9 place-items-center rounded-xl border border-ink/10 text-ink/60 hover:text-ink disabled:opacity-30">
                  <ArrowDown className="w-4 h-4" />
                </button>
                <button
                  onClick={() => patchEntry({ ...entry, topics: entry.topics.filter((_, j) => j !== i) })}
                  disabled={entry.topics.length <= 1}
                  aria-label="Xoá chủ đề"
                  className="grid h-9 w-9 place-items-center rounded-xl border border-rose-200 text-rose-500 hover:bg-rose-50 disabled:opacity-30"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </span>
            </div>
          ))}
        </div>
        <datalist id="curriculum-subjects">
          {subjectOptions.map((s) => <option key={s} value={s} />)}
        </datalist>

        <button
          onClick={() => patchEntry({
            ...entry,
            topics: [...entry.topics, { icon: '⭐', name: '', sub: subjectOptions[0] || '', gameId: OFFLINE_GAME_MANIFEST[0]?.id || '' }],
          })}
          disabled={entry.topics.length >= 12}
          className="mt-3 inline-flex items-center gap-1.5 rounded-xl border border-dashed border-teal/50 px-4 py-2 text-sm font-bold text-teal hover:bg-teal/5 disabled:opacity-40"
        >
          <Plus className="w-4 h-4" /> Thêm chủ đề cho Lớp {grade}
        </button>
        <p className="mt-2 text-xs text-ink/45">
          Môn học chọn từ danh mục Môn học (gõ để tìm, hoặc nhập môn mới). Game chọn từ danh mục game offline.
          Sửa xong bấm Lưu — máy chủ kiểm tra lại trước khi ghi.
        </p>
      </section>

      <ConfirmModal
        open={askReset}
        title="Về chương trình mặc định?"
        message="Toàn bộ lớp 1–5 quay về bản mặc định của backend. Bấm Lưu sau đó mới ghi lên máy chủ."
        confirmLabel="Về mặc định"
        onClose={() => setAskReset(false)}
        onConfirm={() => { setGrades(clone(CURRICULUM_BY_GRADE)); setAskReset(false) }}
      />
    </div>
  )
}
