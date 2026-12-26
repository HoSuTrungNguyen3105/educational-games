import { useCallback, useEffect, useMemo, useState } from 'react'
import { Copy, Plus, Save, Trash2 } from 'lucide-react'
import { gameConfigStore } from '../../services/api.js'
import {
  ManagementHeader, PrimaryButton, GhostButton, ConfirmModal, Loader,
} from '../../components/ui'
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

  if (!stories) return <div className="edu-p-12 edu-flex edu-items-center edu-justify-center"><Loader label="Đang tải cốt truyện..." /></div>

  return (
    <div className="edu-space-y-4">
      <ManagementHeader
        title="Cốt truyện Kuroda"
        subtitle="Sửa/thêm cốt truyện game Vụ Án Trang Viên Kuroda dạng JSON"
      >
        <GhostButton onClick={addStory}><Plus className="edu-w-4 edu-h-4" /> Thêm cốt truyện</GhostButton>
      </ManagementHeader>

      <div className="note-card edu-p-3 edu-text-sm edu-text-ink-70">
        {fromStore
          ? 'Đang dùng bản cốt truyện đã lưu trên máy chủ.'
          : 'Chưa có bản lưu trên máy chủ — đang hiện bản gốc nhúng trong game. Bấm Lưu để đưa lên máy chủ.'}
        {' '}Game nạp bản mới khi mở lại (có mạng) và cache để chơi offline.
        Mỗi cốt truyện gồm: <code>id, title, intro, victim, alibiQuestion,
        suspects, weapons, rooms, evidences, timePhrases, evasivePhrases,
        deadendPhrases, flavorQA, prolog, diffs</code>.
      </div>

      <div className="edu-flex edu-flex-wrap edu-items-center edu-gap-2">
        {stories.map((s, i) => (
          <button
            key={`${s.id}-${i}`}
            type="button"
            onClick={() => { setIdx(i); setJsonDraft(null); setJsonErr('') }}
            className={`edu-px-3 edu-py-1-5 edu-rounded-full edu-border edu-text-sm edu-transition ${i === idx ? "edu-bg-ink edu-text-paper edu-border-ink" : "edu-bg-white edu-text-ink-70 edu-border-ink-15 edu-hover-border-ink-35"}`}
          >
            📖 {s.title || s.id}
          </button>
        ))}
        <GhostButton onClick={duplicateStory}><Copy className="edu-w-4 edu-h-4" /> Nhân bản</GhostButton>
        {stories.length > 1 && (
          <GhostButton onClick={() => setAskDelete(true)}>
            <Trash2 className="edu-w-4 edu-h-4" /> Xoá cốt truyện này
          </GhostButton>
        )}
      </div>

      {story && (
        <div className="edu-grid edu-sm-grid-cols-2 edu-gap-3">
          <label className="edu-block">
            <span className="edu-text-11px edu-font-mono edu-text-8a7c63 edu-block edu-mb-1">Tiêu đề cốt truyện</span>
            <input
              value={story.title || ''}
              onChange={(e) => { patchStory({ ...story, title: e.target.value }); setJsonDraft(null) }}
              className="edu-w-full edu-rounded-lg edu-border edu-border-ink-15 edu-px-2-5 edu-py-1-5 edu-bg-white edu-text-sm edu-focus-outline-none edu-focus-ring-2 edu-focus-ring-gold-40"
            />
          </label>
          <label className="edu-block">
            <span className="edu-text-11px edu-font-mono edu-text-8a7c63 edu-block edu-mb-1">ID (không dấu, không trùng)</span>
            <input
              value={story.id || ''}
              onChange={(e) => { patchStory({ ...story, id: e.target.value.trim() }); setJsonDraft(null) }}
              className="edu-w-full edu-rounded-lg edu-border edu-border-ink-15 edu-px-2-5 edu-py-1-5 edu-bg-white edu-text-sm edu-font-mono edu-focus-outline-none edu-focus-ring-2 edu-focus-ring-gold-40"
            />
          </label>
        </div>
      )}

      <div>
        <span className="edu-text-11px edu-font-mono edu-text-8a7c63 edu-block edu-mb-1">
          JSON cốt truyện đang chọn (nghi phạm, hung khí, phòng, manh mối, dẫn truyện, độ khó…)
        </span>
        <textarea
          value={jsonView}
          onChange={(e) => setJsonDraft(e.target.value)}
          spellCheck={false}
          className="edu-w-full edu-h-480px edu-rounded-lg edu-border edu-border-ink-15 edu-px-3 edu-py-2 edu-bg-white edu-text-xs edu-font-mono edu-leading-relaxed edu-focus-outline-none edu-focus-ring-2 edu-focus-ring-gold-40"
        />
        {jsonErr && <pre className="edu-mt-2-2c9310 edu-text-sm edu-text-red-600 edu-whitespace-pre-wrap">{jsonErr}</pre>}
        {errors.length > 0 && (
          <div className="edu-mt-2-2c9310 edu-text-sm edu-text-red-600">
            {errors.slice(0, 6).map((e) => <p key={e}>• {e}</p>)}
          </div>
        )}
      </div>

      <div className="edu-flex edu-flex-wrap edu-items-center edu-gap-2">
        <GhostButton onClick={applyJson} disabled={jsonDraft === null}>
          Cập nhật từ JSON
        </GhostButton>
        <PrimaryButton onClick={save} disabled={saving || !dirty || errors.length > 0}>
          <Save className="edu-w-4 edu-h-4" /> {saving ? 'Đang lưu...' : 'Lưu cốt truyện'}
        </PrimaryButton>
        {dirty && <span className="edu-text-sm edu-text-amber-700">Có thay đổi chưa lưu</span>}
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
