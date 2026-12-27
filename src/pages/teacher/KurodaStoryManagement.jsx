import { useCallback, useEffect, useMemo, useState } from 'react'
import { Button, Input, ManagementHeader, ConfirmModal, Loader } from "../../components/ui";
import { Copy, Plus, Save, Trash2 } from 'lucide-react'
import { gameConfigStore } from '../../services/api.js'
import {
  KURODA_STORIES_KEY, DEFAULT_KURODA_STORIES,
  validateKurodaStories, blankKurodaStory,
} from '../../lib/kurodaStories.js'

const clone = (v) => JSON.parse(JSON.stringify(v))

/**
 * Trang admin "Cốt truyện Kuroda": sửa/thêm cốt truyện game Vụ Án Trang
 * Viên Kuroda dạng JSON, lưu vào kho cấu hình game
 * (/api/game-configs/kuroda-stories). Game nạp bản này khi có mạng và
 * cache lại để chơi offline; chưa lưu bản nào thì game dùng bản gốc.
 */
export default function KurodaStoryManagement({ showToast }) {
  const [stories, setStories] = useState(null)
  const [baseline, setBaseline] = useState('')
  const [fromStore, setFromStore] = useState(false)
  const [idx, setIdx] = useState(0)
  const [jsonDraft, setJsonDraft] = useState(null)
  const [jsonErr, setJsonErr] = useState('')
  const [saving, setSaving] = useState(false)
  const [askDelete, setAskDelete] = useState(false)

  const load = useCallback(async () => {
    try {
      const r = await gameConfigStore.get(KURODA_STORIES_KEY)
      const saved = r?.config?.values?.stories
      const ok = saved && validateKurodaStories(saved).length === 0
      const next = ok ? clone(saved) : clone(DEFAULT_KURODA_STORIES)
      setStories(next)
      setFromStore(!!ok)
      setBaseline(ok ? JSON.stringify(next) : '')
      setIdx(0)
      setJsonDraft(null)
      setJsonErr('')
    } catch (e) {
      setStories(clone(DEFAULT_KURODA_STORIES))
      setFromStore(false)
      setBaseline('')
      showToast?.(e.message || 'Không đọc được cốt truyện từ máy chủ', 'error')
    }
  }, [showToast])

  useEffect(() => { load() }, [load])

  const story = stories?.[idx]
  const errors = useMemo(
    () => (stories ? validateKurodaStories(stories) : []),
    [stories],
  )
  const dirty = !!stories && JSON.stringify(stories) !== baseline
  const jsonView = jsonDraft ?? (story ? JSON.stringify(story, null, 2) : '')

  const patchStory = (next) => {
    setStories((list) => list.map((s, i) => (i === idx ? next : s)))
  }

  const applyJson = () => {
    let v
    try { v = JSON.parse(jsonView) } catch (e) {
      setJsonErr('JSON sai cú pháp: ' + e.message)
      return
    }
    const next = stories.map((s, i) => (i === idx ? v : s))
    const errs = validateKurodaStories(next)
    if (errs.length) {
      setJsonErr(errs.slice(0, 6).join('\n'))
      return
    }
    setJsonErr('')
    setJsonDraft(null)
    setStories(next)
    showToast?.('Đã cập nhật cốt truyện từ JSON — nhớ bấm Lưu')
  }

  const addStory = () => {
    const next = [...stories, blankKurodaStory(stories)]
    setStories(next)
    setIdx(next.length - 1)
    setJsonDraft(null)
    setJsonErr('')
  }

  const duplicateStory = () => {
    const copy = clone(story)
    copy.id = `${copy.id}-ban-sao`
    copy.title = `${copy.title} (bản sao)`
    const next = [...stories, copy]
    setStories(next)
    setIdx(next.length - 1)
    setJsonDraft(null)
    setJsonErr('')
  }

  const deleteStory = () => {
    const next = stories.filter((_, i) => i !== idx)
    setStories(next)
    setIdx(Math.max(0, idx - 1))
    setJsonDraft(null)
    setJsonErr('')
    setAskDelete(false)
  }

  const save = async () => {
    if (errors.length) { showToast?.('Còn lỗi, chưa lưu được', 'error'); return }
    setSaving(true)
    try {
      await gameConfigStore.set(KURODA_STORIES_KEY, { stories })
      setBaseline(JSON.stringify(stories))
      setFromStore(true)
      showToast?.('Đã lưu cốt truyện. Game sẽ nạp bản mới khi mở lại.')
    } catch (e) {
      showToast?.(e.message || 'Không lưu được', 'error')
    } finally {
      setSaving(false)
    }
  }

  if (!stories) return <div className="kuroda-story__layout admin-flex-row"><Loader label="Đang tải cốt truyện..." /></div>

  return (
    <div className="kuroda-story__block">
      <ManagementHeader
        title="Cốt truyện Kuroda"
        subtitle="Sửa/thêm cốt truyện game Vụ Án Trang Viên Kuroda dạng JSON"
      >
        <Button variant="ghost" onClick={addStory}><Plus className="kuroda-story__plus" /> Thêm cốt truyện</Button>
      </ManagementHeader>

      <div className="kuroda-story__text admin-muted-text note-card">
        {fromStore
          ? 'Đang dùng bản cốt truyện đã lưu trên máy chủ.'
          : 'Chưa có bản lưu trên máy chủ — đang hiện bản gốc nhúng trong game. Bấm Lưu để đưa lên máy chủ.'}
        {' '}Game nạp bản mới khi mở lại (có mạng) và cache để chơi offline.
        Mỗi cốt truyện gồm: <code>id, title, intro, victim, alibiQuestion,
        suspects, weapons, rooms, evidences, timePhrases, evasivePhrases,
        deadendPhrases, flavorQA, prolog, diffs</code>.
      </div>

      <div className="kuroda-story__layout--2 admin-flex-row">
        {stories.map((s, i) => (
          <Button
            key={`${s.id}-${i}`}
            type="button"
            onClick={() => { setIdx(i); setJsonDraft(null); setJsonErr('') }}
            className={`kuroda-story__button admin-pill ${i === idx ? "kuroda-story__button--2 admin-ink-surface admin-bg-surface admin-accent-surface" : "kuroda-story__button--3 admin-muted-text admin-bg-surface"}`}
          >
            📖 {s.title || s.id}
          </Button>
        ))}
        <Button variant="ghost" onClick={duplicateStory}><Copy className="kuroda-story__copy" /> Nhân bản</Button>
        {stories.length > 1 && (
          <Button variant="ghost" onClick={() => setAskDelete(true)}>
            <Trash2 className="kuroda-story__trash2" /> Xoá cốt truyện này
          </Button>
        )}
      </div>

      {story && (
        <div className="kuroda-story__grid">
          <label className="kuroda-story__label">
            <span className="kuroda-story__text--2 admin-muted-text">Tiêu đề cốt truyện</span>
            <Input variant="plain" eventChange
              value={story.title || ''}
              onChange={(e) => { patchStory({ ...story, title: e.target.value }); setJsonDraft(null) }}
              className="kuroda-story__field admin-bg-surface"
            />
          </label>
          <label className="kuroda-story__label">
            <span className="kuroda-story__text--2 admin-muted-text">ID (không dấu, không trùng)</span>
            <Input variant="plain" eventChange
              value={story.id || ''}
              onChange={(e) => { patchStory({ ...story, id: e.target.value.trim() }); setJsonDraft(null) }}
              className="kuroda-story__field--2 admin-bg-surface"
            />
          </label>
        </div>
      )}

      <div>
        <span className="kuroda-story__text--2 admin-muted-text">
          JSON cốt truyện đang chọn (nghi phạm, hung khí, phòng, manh mối, dẫn truyện, độ khó…)
        </span>
        <Input type="textarea" variant="plain" eventChange
          value={jsonView}
          onChange={(e) => setJsonDraft(e.target.value)}
          spellCheck={false}
          className="kuroda-story__textarea admin-bg-surface"
        />
        {jsonErr && <pre className="kuroda-story__text--3">{jsonErr}</pre>}
        {errors.length > 0 && (
          <div className="kuroda-story__text--4">
            {errors.slice(0, 6).map((e) => <p key={e}>• {e}</p>)}
          </div>
        )}
      </div>

      <div className="kuroda-story__layout--2 admin-flex-row">
        <Button variant="ghost" onClick={applyJson} disabled={jsonDraft === null}>
          Cập nhật từ JSON
        </Button>
        <Button variant="primary" onClick={save} disabled={saving || !dirty || errors.length > 0}>
          <Save className="kuroda-story__save" /> {saving ? 'Đang lưu...' : 'Lưu cốt truyện'}
        </Button>
        {dirty && <span className="kuroda-story__text--5">Có thay đổi chưa lưu</span>}
      </div>

      <ConfirmModal
        open={askDelete}
        title="Xoá cốt truyện"
        message={`Xoá cốt truyện "${story?.title || story?.id}"? Bấm Lưu mới áp dụng lên máy chủ.`}
        confirmLabel="Xoá"
        onConfirm={deleteStory}
        onClose={() => setAskDelete(false)}
      />
    </div>
  )
}
