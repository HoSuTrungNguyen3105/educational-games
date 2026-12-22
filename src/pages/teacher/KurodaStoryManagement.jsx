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

  if (!stories) return <div className="p-12 flex items-center justify-center"><Loader label="Đang tải cốt truyện..." /></div>

  return (
    <div className="space-y-4">
      <ManagementHeader
        title="Cốt truyện Kuroda"
        subtitle="Sửa/thêm cốt truyện game Vụ Án Trang Viên Kuroda dạng JSON"
      >
        <GhostButton onClick={addStory}><Plus className="w-4 h-4" /> Thêm cốt truyện</GhostButton>
      </ManagementHeader>

      <div className="note-card p-3 text-sm text-ink/70">
        {fromStore
          ? 'Đang dùng bản cốt truyện đã lưu trên máy chủ.'
          : 'Chưa có bản lưu trên máy chủ — đang hiện bản gốc nhúng trong game. Bấm Lưu để đưa lên máy chủ.'}
        {' '}Game nạp bản mới khi mở lại (có mạng) và cache để chơi offline.
        Mỗi cốt truyện gồm: <code>id, title, intro, victim, alibiQuestion,
        suspects, weapons, rooms, evidences, timePhrases, evasivePhrases,
        deadendPhrases, flavorQA, prolog, diffs</code>.
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {stories.map((s, i) => (
          <button
            key={`${s.id}-${i}`}
            type="button"
            onClick={() => { setIdx(i); setJsonDraft(null); setJsonErr('') }}
            className={`px-3 py-1.5 rounded-full border text-sm transition ${i === idx ? 'bg-ink text-paper border-ink' : 'bg-white text-ink/70 border-ink/15 hover:border-ink/35'}`}
          >
            📖 {s.title || s.id}
          </button>
        ))}
        <GhostButton onClick={duplicateStory}><Copy className="w-4 h-4" /> Nhân bản</GhostButton>
        {stories.length > 1 && (
          <GhostButton onClick={() => setAskDelete(true)}>
            <Trash2 className="w-4 h-4" /> Xoá cốt truyện này
          </GhostButton>
        )}
      </div>

      {story && (
        <div className="grid sm:grid-cols-2 gap-3">
          <label className="block">
            <span className="text-[11px] font-mono text-[#8A7C63] block mb-1">Tiêu đề cốt truyện</span>
            <input
              value={story.title || ''}
              onChange={(e) => { patchStory({ ...story, title: e.target.value }); setJsonDraft(null) }}
              className="w-full rounded-lg border border-ink/15 px-2.5 py-1.5 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-gold/40"
            />
          </label>
          <label className="block">
            <span className="text-[11px] font-mono text-[#8A7C63] block mb-1">ID (không dấu, không trùng)</span>
            <input
              value={story.id || ''}
              onChange={(e) => { patchStory({ ...story, id: e.target.value.trim() }); setJsonDraft(null) }}
              className="w-full rounded-lg border border-ink/15 px-2.5 py-1.5 bg-white text-sm font-mono focus:outline-none focus:ring-2 focus:ring-gold/40"
            />
          </label>
        </div>
      )}

      <div>
        <span className="text-[11px] font-mono text-[#8A7C63] block mb-1">
          JSON cốt truyện đang chọn (nghi phạm, hung khí, phòng, manh mối, dẫn truyện, độ khó…)
        </span>
        <textarea
          value={jsonView}
          onChange={(e) => setJsonDraft(e.target.value)}
          spellCheck={false}
          className="w-full h-[480px] rounded-lg border border-ink/15 px-3 py-2 bg-white text-xs font-mono leading-relaxed focus:outline-none focus:ring-2 focus:ring-gold/40"
        />
        {jsonErr && <pre className="mt-2 text-sm text-red-600 whitespace-pre-wrap">{jsonErr}</pre>}
        {errors.length > 0 && (
          <div className="mt-2 text-sm text-red-600">
            {errors.slice(0, 6).map((e) => <p key={e}>• {e}</p>)}
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <GhostButton onClick={applyJson} disabled={jsonDraft === null}>
          Cập nhật từ JSON
        </GhostButton>
        <PrimaryButton onClick={save} disabled={saving || !dirty || errors.length > 0}>
          <Save className="w-4 h-4" /> {saving ? 'Đang lưu...' : 'Lưu cốt truyện'}
        </PrimaryButton>
        {dirty && <span className="text-sm text-amber-700">Có thay đổi chưa lưu</span>}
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
