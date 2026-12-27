/* eslint-disable react-hooks/set-state-in-effect */
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Button, Input, Select, ManagementHeader, ConfirmModal, StatGrid, Loader } from "../../components/ui";
import {
  ArrowDown, ArrowUp, BookOpen, Gamepad2, GraduationCap, Layers, Plus,
  RotateCcw, Save, Sparkles, Target, Trash2,
} from 'lucide-react'
import { gameConfigStore } from '../../services/api.js'
import { setupService } from '../../services/setupService.js'
import { lessonService } from '../../services/lessonService.js'
import { useDirtySnapshot } from '../../lib/hooks.js'
import {
  AGE_CURRICULUM_KEY, CURRICULUM_BY_GRADE, CURRICULUM_GRADES,
  normalizeCurriculum,
} from '../../config/ageCurriculum.js'
import { CURRICULUM_ICON_OPTIONS, curriculumIconUrl, resolveCurriculumIconKey } from '../../config/curriculumIcons.js'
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
  const [subjects, setSubjects] = useState([]) // [{ id, name }] — nối bằng subjectId
  const [lessons, setLessons] = useState([]) // bài đã xuất bản để gắn lessonId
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
      const rows = (Array.isArray(list) ? list : list?.subjects || [])
        .map((s) => (typeof s === 'string'
          ? { id: null, name: s }
          : { id: s?._id || s?.id || null, name: s?.name }))
        .filter((s) => s.name)
      setSubjects(rows)
    } catch { /* giữ môn cũ trong danh sách chọn */ }
    try {
      // Bài đã xuất bản mọi lớp (server chặn gắn bài nháp/sai lớp/sai môn
      // khi lưu); nạp đủ các trang 100 để dropdown không thiếu bài.
      const first = await lessonService.listPublished({ page: 1, perPage: 100 })
      const items = [...(first?.data || [])]
      const total = first?.pagination?.total ?? items.length
      for (let page = 2; items.length < total && page <= 20; page += 1) {
        const next = await lessonService.listPublished({ page, perPage: 100 })
        if (!next?.data?.length) break
        items.push(...next.data)
      }
      setLessons(items)
    } catch { /* chưa nạp được bài học thì vẫn sửa môn/game như cũ */ }
  }, [showToast]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { load() }, [load])

  const entry = grades?.[grade]
  const dirty = snap.isDirty(grades)
  const subjectById = useMemo(
    () => new Map(subjects.filter((s) => s.id).map((s) => [String(s.id), s])),
    [subjects],
  )
  const lessonById = useMemo(
    () => new Map(lessons.map((l) => [String(l.id), l])),
    [lessons],
  )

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
  const linkedLessons = entry.topics.filter((t) => t.lessonId).length

  return (
    <div className="curriculum__block">
      <ManagementHeader
        title="Chương trình theo lớp"
        subtitle="Phần “Nên học gì ở Lớp…” trong Cài đặt của bé — sửa trọng tâm, thêm/xoá chủ đề, chọn đúng môn và game."
      >
        <Button variant="ghost" onClick={() => setAskReset(true)} className="curriculum__ghost-button">
          <span className="curriculum__text">
            <RotateCcw className="curriculum__rotate-ccw" /> Về mặc định
          </span>
        </Button>
        <Button variant="primary" onClick={save} disabled={saving || (fromServer && !dirty)} className="curriculum__primary-button">
          <span className="curriculum__text">
            <Save className="curriculum__save" /> {saving ? 'Đang lưu…' : dirty ? 'Lưu thay đổi' : fromServer ? 'Đã lưu' : 'Lưu bản mặc định'}
          </span>
        </Button>
      </ManagementHeader>

      <section className="curriculum__section note-card">
        <div className="curriculum__layout admin-flex-row">
          {CURRICULUM_GRADES.map((g) => {
            const active = grade === g
            const count = grades[g]?.topics?.length || 0
            return (
              <Button
                key={g}
                type="button"
                onClick={() => setGrade(g)}
                aria-pressed={active}
                className={`curriculum__button admin-pill ${
                  active
                    ? "curriculum__button--2 admin-flat-shadow admin-white-text admin-bg-surface admin-accent-surface"
                    : "curriculum__button--3 admin-muted-text admin-panel-surface admin-bg-surface"
                }`}
              >
                Lớp {g}
                <span
                  className={`curriculum__text--2 admin-pill ${
                    active ? "curriculum__text--3 admin-white-text admin-bg-surface" : "curriculum__text--4 admin-muted-text admin-bg-surface admin-accent-surface"
                  }`}
                >
                  {count}
                </span>
              </Button>
            )
          })}
        </div>

        <div className="curriculum__layout--2 admin-flex-row">
          <span className="curriculum__text--5 admin-muted-text">
            <span className={`curriculum__text--6 admin-pill ${fromServer ? "curriculum__text--7 admin-bg-surface admin-accent-surface" : "curriculum__text--8 admin-bg-surface admin-accent-surface"}`} />
            {fromServer ? 'Đang dùng bản đã lưu trên máy chủ' : 'Chưa lưu bản nào — đang hiện bản mặc định của backend'}
          </span>
          {dirty && (
            <span className="curriculum__badge admin-bg-surface admin-accent-surface admin-pill">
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
          { icon: <BookOpen />, value: `${linkedLessons}/${totalTopics}`, label: 'Chủ đề đã gắn bài học' },
        ]}
      />

      <section className="curriculum__section--2 note-card">
        <div className="curriculum__layout--3 admin-flex-row">
          <span className="curriculum__badge--2 admin-bg-surface admin-accent-surface">
            <Target className="curriculum__target" />
          </span>
          <div className="curriculum__block--2 admin-flex-grow admin-min-width-zero">
            <h3 className="curriculum__subsection-title">Trọng tâm Lớp {grade}</h3>
            <p className="curriculum__text--9 admin-muted-text">
              Câu này hiển thị ở phần “Nên học gì ở Lớp {grade}” trong Cài đặt của bé.
            </p>
            <div className="curriculum__block--3">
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

      <section className="curriculum__section--2 note-card">
        <div className="curriculum__layout--4 admin-flex-row">
          <div>
            <h3 className="curriculum__subsection-title--2 admin-flex-row">
              <Sparkles className="curriculum__sparkles" />
              Lộ trình chủ đề Lớp {grade}
            </h3>
            <p className="curriculum__text--10 admin-muted-text">
              Sắp xếp thứ tự các bước học, chọn môn học và game gợi ý. Sửa xong bấm Lưu — máy chủ kiểm tra lại trước khi ghi.
            </p>
          </div>
          <span className="curriculum__badge--3 admin-bg-surface admin-accent-surface admin-pill">
            {totalTopics}/12 chủ đề
          </span>
        </div>

        <div className="curriculum__block--4">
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

            const linkedLesson = t.lessonId ? lessonById.get(String(t.lessonId)) : null
            const lessonOptions = [
              { value: '', label: 'Chưa gắn bài học' },
              ...(t.lessonId && !linkedLesson
                ? [{ value: t.lessonId, label: `${t.lessonTitle || t.lessonId} (không còn / chưa xuất bản — hãy đổi)` }]
                : []),
              ...lessons
                .filter((l) => Number(l.grade) === grade && (!t.subjectId || !l.subjectId || String(l.subjectId) === String(t.subjectId)))
                .map((l) => ({ value: l.id, label: l.title })),
            ]
            const subjectValue = t.subjectId && subjectById.has(String(t.subjectId))
              ? String(t.subjectId)
              : `legacy:${t.sub || ''}`
            const subjectOptions = [
              ...subjects.map((sub) => ({
                value: sub.id ? String(sub.id) : `legacy:${sub.name}`,
                label: sub.name,
              })),
              ...(subjects.some((sub) => (sub.id && String(sub.id) === String(t.subjectId)) || sub.name === t.sub)
                ? []
                : [{ value: subjectValue, label: `${t.sub || 'Chưa gắn môn'} (chưa có trong danh mục)` }]),
            ]

            return (
              <article key={i} className="curriculum__card admin-paper-surface admin-bg-surface">
                <div className="curriculum__layout--5 admin-flex-row">
                  <span className="curriculum__badge--4 admin-bg-surface admin-accent-surface admin-pill">
                    #{i + 1}
                  </span>
                  <div className="curriculum__block--2 admin-flex-grow admin-min-width-zero">
                    <p className="curriculum__text--11">{t.name || 'Chủ đề chưa đặt tên'}</p>
                    <p className={`curriculum__text--12 admin-flex-row ${game ? "curriculum__text--13 admin-muted-text" : "curriculum__text--14"}`}>
                      <Gamepad2 className="curriculum__gamepad2" />
                      <span className="curriculum__text--15" title={game ? `${game.name} · ${game.tag}` : 'Game không còn trong danh mục'}>
                        {game ? `${game.name} · ${game.tag}` : 'Game không còn trong danh mục'}
                      </span>
                    </p>
                    <p className={`curriculum__text--12 admin-flex-row ${linkedLesson ? "curriculum__text--13 admin-muted-text" : "curriculum__text--14"}`}>
                      <BookOpen className="curriculum__gamepad2" />
                      <span className="curriculum__text--15">
                        {linkedLesson
                          ? `Bài học: ${linkedLesson.title}`
                          : t.lessonId
                            ? 'Bài học đã gắn không còn / chưa xuất bản'
                            : 'Chưa gắn bài học'}
                        {t.sub ? ` · Môn ${t.sub}` : ''}
                      </span>
                    </p>
                  </div>
                  <div className="curriculum__layout--6 admin-flex-row">
                    <Button
                      type="button"
                      onClick={() => moveTopic(i, -1)}
                      disabled={i === 0}
                      aria-label={`Đưa chủ đề ${i + 1} lên`}
                      title="Đưa lên"
                      className="curriculum__button--4 admin-muted-text admin-panel-surface admin-bg-surface"
                    >
                      <ArrowUp className="curriculum__arrow-up" />
                    </Button>
                    <Button
                      type="button"
                      onClick={() => moveTopic(i, 1)}
                      disabled={i === entry.topics.length - 1}
                      aria-label={`Đưa chủ đề ${i + 1} xuống`}
                      title="Đưa xuống"
                      className="curriculum__button--4 admin-muted-text admin-panel-surface admin-bg-surface"
                    >
                      <ArrowDown className="curriculum__arrow-down" />
                    </Button>
                    <Button
                      type="button"
                      onClick={() => patchEntry({ ...entry, topics: entry.topics.filter((_, j) => j !== i) })}
                      disabled={entry.topics.length <= 1}
                      aria-label={`Xoá chủ đề ${i + 1}`}
                      title="Xoá chủ đề"
                      className="curriculum__button--5 admin-panel-surface admin-bg-surface"
                    >
                      <Trash2 className="curriculum__trash2" />
                    </Button>
                  </div>
                </div>

                <div className="curriculum__grid">
                  <div className="curriculum__icon-field">
                    <img
                      src={t.iconUrl || curriculumIconUrl(resolveCurriculumIconKey(t))}
                      alt=""
                      className="curriculum__icon-preview"
                      loading="lazy"
                    />
                    <Select
                      label="Biểu tượng"
                      value={resolveCurriculumIconKey(t)}
                      onChange={(v) => patchTopic(i, { iconKey: v, iconUrl: curriculumIconUrl(v) })}
                      options={CURRICULUM_ICON_OPTIONS}
                      aria-label={`Biểu tượng chủ đề ${i + 1}`}
                      full
                    />
                  </div>
                  <Input
                    label="Tên chủ đề"
                    value={t.name}
                    maxLength={80}
                    onChange={(v) => patchTopic(i, { name: v })}
                    placeholder="Tên chủ đề"
                    full
                  />
                  <Select
                    label="Môn học"
                    value={subjectValue}
                    onChange={(v) => {
                      const picked = subjectById.get(String(v))
                      const nextSubjectId = picked ? String(picked.id) : null
                      const lesson = t.lessonId ? lessonById.get(String(t.lessonId)) : null
                      patchTopic(i, {
                        subjectId: nextSubjectId,
                        sub: picked?.name || String(v).replace(/^legacy:/, ''),
                        // Đổi môn mà bài đã gắn thuộc môn khác → gỡ gắn bài,
                        // tránh lưu phải lỗi server chặn sai môn.
                        ...(lesson?.subjectId && nextSubjectId && String(lesson.subjectId) !== nextSubjectId
                          ? { lessonId: null, lessonTitle: null }
                          : {}),
                      })
                    }}
                    options={subjectOptions}
                    aria-label={`Môn học chủ đề ${i + 1}`}
                    full
                  />
                  <Select
                    label="Bài học đã xuất bản"
                    value={t.lessonId || ''}
                    onChange={(v) => {
                      const lesson = v ? lessonById.get(String(v)) : null
                      const lessonSubject = lesson?.subjectId ? subjectById.get(String(lesson.subjectId)) : null
                      patchTopic(i, {
                        lessonId: v || null,
                        lessonTitle: lesson?.title || null,
                        ...(lessonSubject
                          ? { subjectId: String(lessonSubject.id), sub: lessonSubject.name }
                          : {}),
                      })
                    }}
                    options={lessonOptions}
                    aria-label={`Bài học chủ đề ${i + 1}`}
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

        <Button
          type="button"
          onClick={() => patchEntry({
            ...entry,
            topics: [...entry.topics, { icon: '⭐', iconKey: 'default', iconUrl: curriculumIconUrl('default'), name: '', sub: subjects[0]?.name || '', subjectId: subjects[0]?.id ? String(subjects[0].id) : null, lessonId: null, lessonTitle: null, gameId: GAME_OPTIONS[0]?.value || '' }],
          })}
          disabled={entry.topics.length >= 12}
          className="curriculum__button--6"
        >
          <Plus className="curriculum__plus" />
          {entry.topics.length >= 12 ? 'Đã đủ 12 chủ đề tối đa' : `Thêm chủ đề cho Lớp ${grade}`}
        </Button>
        <p className="curriculum__text--16 admin-muted-text">
          Môn học nối bằng mã môn trong danh mục Môn học, bài học chỉ chọn bài
          đã xuất bản đúng lớp/môn, game chọn từ danh mục game offline phù hợp
          tiểu học lớp 1–5 (game kinh dị đã được lọc khỏi danh sách). Máy chủ
          kiểm tra cả ba liên kết khi lưu.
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
