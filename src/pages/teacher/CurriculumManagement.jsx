/* eslint-disable react-hooks/set-state-in-effect */
import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  ArrowDown, ArrowUp, BookOpen, Gamepad2, GraduationCap, Layers, Plus,
  RotateCcw, Save, Sparkles, Target, Trash2,
} from 'lucide-react'
import { gameConfigStore } from '../../services/api.js'
import { setupService } from '../../services/setupService.js'
import { useDirtySnapshot } from '../../lib/hooks.js'
import {
  ManagementHeader, PrimaryButton, GhostButton, ConfirmModal, Input, Select, StatGrid, Loader,
} from '../../components/ui'
import {
  AGE_CURRICULUM_KEY, CURRICULUM_BY_GRADE, CURRICULUM_GRADES,
  normalizeCurriculum,
} from '../../config/ageCurriculum.js'
import { OFFLINE_GAME_MANIFEST } from '../../games/offline/games-src/manifest.js'

const clone = (v) => JSON.parse(JSON.stringify(v))
// Chương trình chỉ khối tiểu học lớp 1–5: dropdown game KHÔNG hiện game
// kinh dị/trinh thám người lớn (parentHidden / content horror / tag kinh
// dị trong manifest). Server cũng chặn các gameId này khi lưu.
const isHorrorGame = (g) => Boolean(g?.parentHidden)
  || g?.content === 'horror-detective'
  || /kinh dị/i.test(g?.tag || '')
const GAME_OPTIONS = OFFLINE_GAME_MANIFEST.filter((g) => !isHorrorGame(g)).map((g) => ({
  value: g.id,
  label: `${g.name} · ${g.tag}`,
}))

/**
 * Trang admin "Chương trình theo lớp": CRUD phần "Nên học gì ở Lớp…"
 * trong Cài đặt của bé. Dữ liệu lưu ở backend
 * (/api/game-configs/age-curriculum, validate phía server); môn học
 * chọn từ danh mục Môn học, game chọn từ danh mục game offline nên
 * hiển thị luôn đúng môn + bấm vào là chơi đúng game.
 */
export default function CurriculumManagement({ showToast }) {
  const [grades, setGrades] = useState(null)
  const snap = useDirtySnapshot()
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
      // Baseline = bản vừa nạp (kể cả mặc định) để mở trang không báo
      // chưa lưu giả; chưa có bản lưu thì fromServer=false lo phần nhắc.
      snap.markLoaded(next)
    } catch (e) {
      const fallback = clone(CURRICULUM_BY_GRADE)
      setGrades(fallback)
      setFromServer(false)
      snap.markLoaded(fallback)
      showToast?.(e.message || 'Không đọc được chương trình từ máy chủ', 'error')
    }
    try {
      const list = await setupService.listSubjects()
      const names = (Array.isArray(list) ? list : list?.subjects || [])
        .map((s) => (typeof s === 'string' ? s : s?.name)).filter(Boolean)
      setSubjects(names)
    } catch { /* vẫn gõ tay môn được */ }
  }, [showToast]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { load() }, [load])

  const entry = grades?.[grade]
  const dirty = snap.isDirty(grades)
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
      snap.markLoaded(grades)
      setFromServer(true)
      showToast?.('Đã lưu chương trình theo lớp — bé mở Cài đặt là thấy bản mới')
    } catch (e) {
      showToast?.(e.message || 'Lưu thất bại', 'error')
    } finally {
      setSaving(false)
    }
  }

  if (!grades || !entry) return <Loader label="Đang tải chương trình theo lớp..." />

  const totalTopics = entry.topics.length
  const subjectCount = new Set(
    entry.topics.map((t) => (t.sub || '').trim() || 'Chưa gắn môn'),
  ).size
  const uniqueGames = new Set(entry.topics.map((t) => t.gameId).filter(Boolean)).size

  return (
    <div className="edu-space-y-4">
      <ManagementHeader
        title="Chương trình theo lớp"
        subtitle="Phần “Nên học gì ở Lớp…” trong Cài đặt của bé — sửa trọng tâm, thêm/xoá chủ đề, chọn đúng môn và game."
      >
        <GhostButton onClick={() => setAskReset(true)} className="edu-imp-px-4 edu-imp-py-2 edu-imp-text-sm">
          <span className="edu-inline-flex edu-items-center edu-gap-1-5">
            <RotateCcw className="edu-w-4 edu-h-4" /> Về mặc định
          </span>
        </GhostButton>
        <PrimaryButton onClick={save} disabled={saving || (fromServer && !dirty)} className="edu-imp-px-4 edu-imp-py-2 edu-imp-text-sm">
          <span className="edu-inline-flex edu-items-center edu-gap-1-5">
            <Save className="edu-w-4 edu-h-4" /> {saving ? 'Đang lưu…' : dirty ? 'Lưu thay đổi' : fromServer ? 'Đã lưu' : 'Lưu bản mặc định'}
          </span>
        </PrimaryButton>
      </ManagementHeader>

      <section className="note-card edu-p-3 edu-sm-p-4">
        <div className="edu-flex edu-flex-wrap edu-items-center edu-gap-2">
          {CURRICULUM_GRADES.map((g) => {
            const active = grade === g
            const count = grades[g]?.topics?.length || 0
            return (
              <button
                key={g}
                type="button"
                onClick={() => setGrade(g)}
                aria-pressed={active}
                className={`edu-inline-flex edu-items-center edu-gap-1-5 edu-rounded-full edu-border edu-px-4 edu-py-2 edu-text-sm edu-font-semibold edu-transition ${
                  active
                    ? "edu-border-teal edu-bg-teal edu-text-white edu-shadow"
                    : "edu-border-ink-10 edu-bg-paper2 edu-text-ink-60 edu-hover-border-teal-50"
                }`}
              >
                Lớp {g}
                <span
                  className={`edu-rounded-full edu-px-1-5 edu-py-0-5 edu-text-10px edu-font-bold ${
                    active ? "edu-bg-white-20 edu-text-white" : "edu-bg-ink-5 edu-text-ink-50"
                  }`}
                >
                  {count}
                </span>
              </button>
            )
          })}
        </div>

        <div className="edu-mt-3 edu-flex edu-flex-wrap edu-items-center edu-gap-2 edu-text-xs">
          <span className="edu-inline-flex edu-items-center edu-gap-1-5 edu-text-8a7c63">
            <span className={`edu-h-1-5 edu-w-1-5 edu-rounded-full ${fromServer ? "edu-bg-emerald-500" : "edu-bg-amber-500"}`} />
            {fromServer ? 'Đang dùng bản đã lưu trên máy chủ' : 'Chưa lưu bản nào — đang hiện bản mặc định của backend'}
          </span>
          {dirty && (
            <span className="edu-rounded-full edu-border edu-border-amber-200 edu-bg-amber-50 edu-px-2-5 edu-py-1 edu-font-semibold edu-text-amber-700">
              Có thay đổi chưa lưu
            </span>
          )}
        </div>
      </section>

      <StatGrid
        stats={[
          { icon: <GraduationCap />, value: CURRICULUM_GRADES.length, label: 'Khối lớp' },
          { icon: <Layers />, value: totalTopics, label: `Chủ đề Lớp ${grade}` },
          { icon: <BookOpen />, value: subjectCount, label: 'Môn học trong lớp' },
          { icon: <Gamepad2 />, value: uniqueGames, label: 'Game gợi ý' },
        ]}
      />

      <section className="note-card edu-p-4 edu-sm-p-5">
        <div className="edu-flex edu-items-start edu-gap-3">
          <span className="edu-grid edu-h-9 edu-w-9 edu-shrink-0 edu-place-items-center edu-rounded-xl edu-bg-teal-10 edu-text-teal">
            <Target className="edu-h-4 edu-w-4" />
          </span>
          <div className="edu-min-w-0-179d12 edu-flex-1">
            <h3 className="edu-font-display edu-text-base edu-font-semibold edu-text-ink">Trọng tâm Lớp {grade}</h3>
            <p className="edu-mt-0-5-f8e47d edu-text-xs edu-text-8a7c63">
              Câu này hiển thị ở phần “Nên học gì ở Lớp {grade}” trong Cài đặt của bé.
            </p>
            <div className="edu-mt-3">
              <Input
                id="curriculum-focus"
                value={entry.focus}
                maxLength={300}
                onChange={(v) => patchEntry({ ...entry, focus: v })}
                placeholder="Vd: Cộng trừ trong 100, ghi nhớ có chủ đích..."
                aria-label={`Mô tả trọng tâm Lớp ${grade}`}
                full
              />
            </div>
          </div>
        </div>
      </section>

      <section className="note-card edu-p-4 edu-sm-p-5">
        <div className="edu-flex edu-flex-wrap edu-items-start edu-justify-between edu-gap-2">
          <div>
            <h3 className="edu-flex edu-items-center edu-gap-2 edu-font-display edu-text-base edu-font-semibold edu-text-ink">
              <Sparkles className="edu-h-4 edu-w-4 edu-text-teal" />
              Lộ trình chủ đề Lớp {grade}
            </h3>
            <p className="edu-mt-1-cc2c9a edu-text-xs edu-text-8a7c63">
              Sắp xếp thứ tự các bước học, chọn môn học và game gợi ý. Sửa xong bấm Lưu — máy chủ kiểm tra lại trước khi ghi.
            </p>
          </div>
          <span className="edu-rounded-full edu-bg-teal-10 edu-px-2-5 edu-py-1 edu-text-xs edu-font-semibold edu-text-teal">
            {totalTopics}/12 chủ đề
          </span>
        </div>

        <div className="edu-mt-4 edu-space-y-3">
          {entry.topics.map((t, i) => {
            const game = OFFLINE_GAME_MANIFEST.find((g) => g.id === t.gameId)
            const horror = isHorrorGame(game)
            // Chủ đề cũ đang gắn game kinh dị: vẫn hiện đúng giá trị hiện
            // tại kèm cảnh báo (không tự đổi dữ liệu), admin chọn game
            // khác rồi Lưu — server sẽ chặn nếu còn giữ game kinh dị.
            const gameOptions = !game
              ? [{ value: t.gameId, label: `${t.gameId} (không còn trong danh mục)` }, ...GAME_OPTIONS]
              : horror
                ? [{ value: t.gameId, label: `${game.name} · kinh dị — không phù hợp tiểu học, hãy đổi` }, ...GAME_OPTIONS]
                : GAME_OPTIONS

            return (
              <article key={i} className="edu-rounded-2xl edu-border edu-border-ink-10 edu-bg-paper edu-p-3 edu-sm-p-3-5">
                <div className="edu-flex edu-flex-wrap edu-items-start edu-gap-2">
                  <span className="edu-grid edu-h-7 edu-min-w-7 edu-shrink-0 edu-place-items-center edu-rounded-full edu-bg-teal-10 edu-px-2 edu-text-xs edu-font-bold edu-text-teal">
                    #{i + 1}
                  </span>
                  <div className="edu-min-w-0-179d12 edu-flex-1">
                    <p className="edu-truncate edu-text-sm edu-font-semibold edu-text-ink">{t.name || 'Chủ đề chưa đặt tên'}</p>
                    <p className={`edu-mt-0-5-f8e47d edu-flex edu-items-center edu-gap-1 edu-text-11px ${game ? "edu-text-8a7c63" : "edu-text-amber-700"}`}>
                      <Gamepad2 className="edu-h-3-5 edu-w-3-5 edu-shrink-0" />
                      <span className="edu-truncate" title={game ? `${game.name} · ${game.tag}` : 'Game không còn trong danh mục'}>
                        {game ? `${game.name} · ${game.tag}` : 'Game không còn trong danh mục'}
                      </span>
                    </p>
                  </div>
                  <div className="edu-flex edu-shrink-0 edu-gap-1-5">
                    <button
                      type="button"
                      onClick={() => moveTopic(i, -1)}
                      disabled={i === 0}
                      aria-label={`Đưa chủ đề ${i + 1} lên`}
                      title="Đưa lên"
                      className="edu-grid edu-h-8 edu-w-8 edu-place-items-center edu-rounded-xl edu-border edu-border-ink-10 edu-bg-paper2 edu-text-ink-60 edu-transition edu-hover-bg-ink-5 edu-hover-text-ink edu-disabled-cursor-not-allowed edu-disabled-opacity-30"
                    >
                      <ArrowUp className="edu-h-4 edu-w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveTopic(i, 1)}
                      disabled={i === entry.topics.length - 1}
                      aria-label={`Đưa chủ đề ${i + 1} xuống`}
                      title="Đưa xuống"
                      className="edu-grid edu-h-8 edu-w-8 edu-place-items-center edu-rounded-xl edu-border edu-border-ink-10 edu-bg-paper2 edu-text-ink-60 edu-transition edu-hover-bg-ink-5 edu-hover-text-ink edu-disabled-cursor-not-allowed edu-disabled-opacity-30"
                    >
                      <ArrowDown className="edu-h-4 edu-w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => patchEntry({ ...entry, topics: entry.topics.filter((_, j) => j !== i) })}
                      disabled={entry.topics.length <= 1}
                      aria-label={`Xoá chủ đề ${i + 1}`}
                      title="Xoá chủ đề"
                      className="edu-grid edu-h-8 edu-w-8 edu-place-items-center edu-rounded-xl edu-border edu-border-rose-200 edu-bg-paper2 edu-text-rose-500 edu-transition edu-hover-bg-rose-500-10 edu-disabled-cursor-not-allowed edu-disabled-opacity-30"
                    >
                      <Trash2 className="edu-h-4 edu-w-4" />
                    </button>
                  </div>
                </div>

                <div className="edu-mt-3 edu-grid edu-grid-cols-1 edu-gap-3 edu-sm-grid-cols-72px-minmax-0-1fr edu-lg-grid-cols-72px-minmax-0-1fr-180px-minmax-0-240px">
                  <Input
                    label="Biểu tượng"
                    value={t.icon}
                    maxLength={8}
                    onChange={(v) => patchTopic(i, { icon: v })}
                    aria-label={`Biểu tượng chủ đề ${i + 1}`}
                    className="edu-text-center edu-text-lg"
                    full
                  />
                  <Input
                    label="Tên chủ đề"
                    value={t.name}
                    maxLength={80}
                    onChange={(v) => patchTopic(i, { name: v })}
                    placeholder="Tên chủ đề"
                    full
                  />
                  <Input
                    label="Môn học"
                    value={t.sub}
                    maxLength={60}
                    onChange={(v) => patchTopic(i, { sub: v })}
                    placeholder="Môn học"
                    list="curriculum-subjects"
                    full
                  />
                  <Select
                    label="Game"
                    value={t.gameId}
                    onChange={(v) => patchTopic(i, { gameId: v })}
                    options={gameOptions}
                    full
                  />
                </div>
              </article>
            )
          })}
        </div>

        <datalist id="curriculum-subjects">
          {subjectOptions.map((s) => <option key={s} value={s} />)}
        </datalist>

        <button
          type="button"
          onClick={() => patchEntry({
            ...entry,
            topics: [...entry.topics, { icon: '⭐', name: '', sub: subjectOptions[0] || '', gameId: GAME_OPTIONS[0]?.value || '' }],
          })}
          disabled={entry.topics.length >= 12}
          className="edu-mt-3 edu-inline-flex edu-w-full edu-items-center edu-justify-center edu-gap-1-5 edu-rounded-xl edu-border edu-border-dashed edu-border-teal-50 edu-px-4 edu-py-2-5 edu-text-sm edu-font-semibold edu-text-teal edu-transition edu-hover-bg-teal-5 edu-disabled-cursor-not-allowed edu-disabled-opacity-40 edu-sm-w-auto"
        >
          <Plus className="edu-h-4 edu-w-4" />
          {entry.topics.length >= 12 ? 'Đã đủ 12 chủ đề tối đa' : `Thêm chủ đề cho Lớp ${grade}`}
        </button>
        <p className="edu-mt-2-2c9310 edu-text-11px edu-leading-relaxed edu-text-8a7c63">
          Môn học chọn từ danh mục Môn học (gõ để tìm, hoặc nhập môn mới). Game chọn từ danh mục game offline
          phù hợp tiểu học lớp 1–5 (game kinh dị đã được lọc khỏi danh sách).
        </p>
      </section>

      <ConfirmModal
        open={askReset}
        title="Về chương trình mặc định?"
        message="Toàn bộ lớp 1–5 quay về bản mặc định của backend. Bấm Lưu sau đó mới ghi lên máy chủ."
        confirmLabel="Về mặc định"
        danger={false}
        onClose={() => setAskReset(false)}
        onConfirm={() => { setGrades(clone(CURRICULUM_BY_GRADE)); setAskReset(false) }}
      />
    </div>
  )
}
