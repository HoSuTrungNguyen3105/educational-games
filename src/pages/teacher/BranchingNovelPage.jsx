// pages/teacher/BranchingNovelPage.jsx — AI tạo tiểu thuyết phân nhánh.
// AI thật qua /api/branching-novels (Groq/Ollama phía server). Mọi nội dung
// sửa tay được; khi gọi AI, bản sửa mới nhất được gửi kèm làm ngữ cảnh.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ConfirmModal, Loader } from "../../components/ui";
import { useConfirm } from "../../hooks/useConfirm.js";
import { branchingNovelApi } from "../../services/branchingNovelApi.js";

const inputCls = "w-full rounded-xl border border-[#E2E8F0] bg-white px-3 py-2 text-sm outline-none focus:border-blue-400";
const btnCls = "rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50";
const ghostCls = "rounded-xl border border-[#E2E8F0] bg-white px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-50";
const uid = (p) => `${p}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
const LABELS = ["A", "B", "C", "D", "E", "F", "G", "H"];

function TreeNode({ story, node, depth, selectedId, onSelect }) {
  const choices = story.choices.filter((c) => c.nodeId === node.id);
  return (
    <div className={depth ? "ml-5 border-l-2 border-dashed border-blue-200 pl-3" : ""}>
      <button type="button" onClick={() => onSelect(node.id)}
        className={`my-1 w-full rounded-xl border px-3 py-2 text-left text-sm ${selectedId === node.id ? "border-blue-500 bg-blue-50 font-semibold text-blue-800" : "border-[#E8EDF3] bg-white text-slate-700 hover:bg-slate-50"}`}>
        {depth === 0 ? "🌱 " : "🌿 "}{node.title || "Đoạn truyện"}
        {node.isEnding && <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-700">KẾT THÚC</span>}
        <span className="block truncate text-xs font-normal text-slate-400">{(node.content || "").slice(0, 90)}</span>
      </button>
      {choices.map((c) => {
        const child = c.childNodeId ? story.nodes.find((n) => n.id === c.childNodeId) : null;
        return (
          <div key={c.id} className="ml-5 border-l-2 border-dashed border-violet-200 pl-3">
            <button type="button" onClick={() => onSelect(node.id)}
              className="my-0.5 w-full rounded-lg bg-violet-50 px-2.5 py-1.5 text-left text-xs text-violet-800 hover:bg-violet-100">
              <b>{c.label || "•"}.</b> {c.text || "(lựa chọn chưa có nội dung)"}{child ? "" : " — chưa viết nhánh"}
            </button>
            {child && <TreeNode story={story} node={child} depth={depth + 1} selectedId={selectedId} onSelect={onSelect} />}
          </div>
        );
      })}
    </div>
  );
}

export default function BranchingNovelPage({ showToast }) {
  const [list, setList] = useState([]);
  const [story, setStory] = useState(null);
  const [selectedId, setSelectedId] = useState(null);
  const [prompt, setPrompt] = useState("");
  const [genre, setGenre] = useState("");
  const [busy, setBusy] = useState(""); // generate|choices|expand:<id>|save|load
  const [error, setError] = useState("");
  const [dirty, setDirty] = useState(false);
  const retryRef = useRef(null);
  const { askConfirm, confirmProps } = useConfirm();

  const loadList = useCallback(async () => {
    try { setList(await branchingNovelApi.list()); } catch (e) { setError(e.message); }
  }, []);
  useEffect(() => { loadList(); }, [loadList]);

  const open = async (id, force = false) => {
    if (dirty && !force) {
      askConfirm({
        title: "Bỏ thay đổi chưa lưu?",
        message: "Có thay đổi chưa lưu. Mở truyện khác và bỏ thay đổi?",
        confirmLabel: "Mở truyện khác",
        onConfirm: () => open(id, true),
      });
      return;
    }
    setBusy("load"); setError("");
    try {
      const d = await branchingNovelApi.get(id);
      setStory(d); setSelectedId(d.rootNodeId); setDirty(false);
    } catch (e) { setError(e.message); } finally { setBusy(""); }
  };

  const runAi = async (key, fn, after) => {
    setBusy(key); setError("");
    try { const r = await fn(); after?.(r); }
    catch (e) { setError(e.message || "AI gặp lỗi. Hãy thử lại."); retryRef.current = () => runAi(key, fn, after); }
    finally { setBusy(""); }
  };

  const generate = () => runAi("generate",
    () => branchingNovelApi.generate({ prompt: prompt.trim(), genre: genre.trim() }),
    (d) => { setStory(d); setSelectedId(d.rootNodeId); setDirty(false); loadList(); showToast?.("AI đã tạo cốt truyện."); });

  const patch = (fn) => { setStory((s) => (s ? fn(structuredClone(s)) : s)); setDirty(true); };
  const node = useMemo(() => story?.nodes.find((n) => n.id === selectedId) || story?.nodes[0], [story, selectedId]);
  const nodeChoices = useMemo(() => (story && node ? story.choices.filter((c) => c.nodeId === node.id) : []), [story, node]);
  const path = useMemo(() => {
    if (!story || !node) return [];
    const byId = new Map(story.nodes.map((n) => [n.id, n])); const out = []; let cur = node;
    while (cur) { out.unshift(cur); cur = cur.parentId ? byId.get(cur.parentId) : null; }
    return out;
  }, [story, node]);

  const save = async () => {
    if (!story) return; setBusy("save"); setError("");
    try {
      const d = await branchingNovelApi.save(story.id, story);
      setStory(d); setDirty(false); loadList(); showToast?.("Đã lưu tiến trình.");
    } catch (e) { setError(e.message); } finally { setBusy(""); }
  };

  const genChoices = (replace) => runAi("choices",
    () => branchingNovelApi.generateChoices(story.id, node.id, { count: 4, replace, story }),
    (r) => { setStory(r.story); setDirty(false); loadList(); showToast?.(`AI đã tạo ${r.added.length} lựa chọn.`); });

  const expand = (choice) => {
    if (choice.childNodeId) { setSelectedId(choice.childNodeId); return; }
    runAi(`expand:${choice.id}`,
      () => branchingNovelApi.expandChoice(story.id, choice.id, { story }),
      (r) => { setStory(r.story); setSelectedId(r.nodeId); setDirty(false); loadList(); showToast?.("AI đã viết tiếp nhánh đã chọn."); });
  };

  const addChoice = () => patch((s) => {
    s.choices.push({ id: uid("choice"), nodeId: node.id, label: LABELS[nodeChoices.length] || "", text: "", direction: "", childNodeId: null });
    return s;
  });
  const addManualBranch = (choice) => patch((s) => {
    const child = { id: uid("node"), parentId: node.id, choiceId: choice.id, title: choice.text.slice(0, 80) || "Nhánh mới", content: "", isEnding: false };
    s.nodes.push(child);
    s.choices = s.choices.map((c) => (c.id === choice.id ? { ...c, childNodeId: child.id } : c));
    setTimeout(() => setSelectedId(child.id), 0);
    return s;
  });
  const deleteChoice = (choice, force = false) => {
    if (choice.childNodeId && !force) {
      askConfirm({
        title: "Xoá lựa chọn?",
        message: "Lựa chọn này đã có nhánh truyện. Xoá lựa chọn và toàn bộ nhánh con?",
        confirmLabel: "Xoá",
        onConfirm: () => deleteChoice(choice, true),
      });
      return;
    }
    patch((s) => {
      const drop = new Set(); const queue = choice.childNodeId ? [choice.childNodeId] : [];
      while (queue.length) {
        const id = queue.pop(); drop.add(id);
        s.choices.filter((c) => c.nodeId === id && c.childNodeId).forEach((c) => queue.push(c.childNodeId));
      }
      s.nodes = s.nodes.filter((n) => !drop.has(n.id));
      s.choices = s.choices.filter((c) => c.id !== choice.id && !drop.has(c.nodeId));
      return s;
    });
  };
  const deleteStory = async (force = false) => {
    if (!story) return;
    if (!force) {
      askConfirm({
        title: "Xoá truyện?",
        message: `Xoá hẳn truyện “${story.title}”? Không khôi phục được.`,
        confirmLabel: "Xoá hẳn",
        onConfirm: () => deleteStory(true),
      });
      return;
    }
    try { await branchingNovelApi.remove(story.id); setStory(null); setDirty(false); loadList(); showToast?.("Đã xoá truyện."); }
    catch (e) { setError(e.message); }
  };

  return (
    <div className="space-y-4 p-4 sm:p-6">
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex-1">
          <h2 className="text-xl font-bold text-slate-800">🌿 Tiểu thuyết phân nhánh AI</h2>
          <p className="text-sm text-slate-500">AI tạo cốt truyện, sinh lựa chọn A–D, viết tiếp từng nhánh — mọi nội dung sửa tay được và AI dùng bản đã sửa làm ngữ cảnh.</p>
        </div>
        <a className={ghostCls} href="#/dashboard/novel-reader">← Đọc truyện AI</a>
      </div>

      {error && (
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <span className="flex-1">{error}</span>
          {retryRef.current && <button className={ghostCls} onClick={() => retryRef.current?.()}>Thử lại</button>}
          <button className={ghostCls} onClick={() => setError("")}>Đóng</button>
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-[340px_1fr]">
        <div className="space-y-4">
          <section className="space-y-3 rounded-2xl border border-[#E8EDF3] bg-white p-4">
            <h3 className="font-bold text-slate-800">✨ Tạo cốt truyện bằng AI</h3>
            <textarea className={inputCls} rows={4} maxLength={2000} value={prompt} onChange={(e) => setPrompt(e.target.value)}
              placeholder="Ý tưởng / bối cảnh: vd. Một học sinh lớp 5 nhặt được chiếc la bàn chỉ về ký ức đã quên của trường…" />
            <input className={inputCls} maxLength={120} value={genre} onChange={(e) => setGenre(e.target.value)} placeholder="Thể loại (tuỳ chọn): phiêu lưu, kỳ ảo, trinh thám…" />
            <button className={`${btnCls} w-full`} disabled={busy === "generate" || prompt.trim().length < 10} onClick={generate}>
              {busy === "generate" ? "AI đang sáng tạo cốt truyện…" : "Tạo cốt truyện"}
            </button>
            {busy === "generate" && <Loader label="AI đang viết tiêu đề, nhân vật, bối cảnh và đoạn mở đầu…" />}
          </section>

          <section className="space-y-2 rounded-2xl border border-[#E8EDF3] bg-white p-4">
            <h3 className="font-bold text-slate-800">📚 Truyện đã lưu ({list.length})</h3>
            {list.map((s) => (
              <button key={s.id} type="button" onClick={() => open(s.id)}
                className={`w-full rounded-xl border px-3 py-2 text-left ${story?.id === s.id ? "border-blue-500 bg-blue-50" : "border-[#E8EDF3] hover:bg-slate-50"}`}>
                <span className="block truncate text-sm font-semibold text-slate-800">{s.title}</span>
                <span className="text-xs text-slate-400">{s.genre || "Chưa rõ thể loại"} · {s.nodeCount} đoạn · {s.choiceCount} lựa chọn · {s.endingCount} kết thúc</span>
              </button>
            ))}
            {!list.length && <p className="text-sm text-slate-400">Chưa có truyện nào. Nhập ý tưởng rồi bấm Tạo cốt truyện.</p>}
          </section>

          {story && (
            <section className="max-h-[70vh] overflow-auto rounded-2xl border border-[#E8EDF3] bg-white p-4">
              <h3 className="mb-2 font-bold text-slate-800">🗺️ Sơ đồ phân nhánh</h3>
              <TreeNode story={story} node={story.nodes.find((n) => n.id === story.rootNodeId) || story.nodes[0]}
                depth={0} selectedId={node?.id} onSelect={setSelectedId} />
            </section>
          )}
        </div>

        <div className="min-w-0 space-y-4">
          {!story && (
            <div className="rounded-2xl border border-dashed border-[#CBD5E1] bg-white p-10 text-center text-slate-500">
              {busy === "load" ? <Loader label="Đang mở truyện…" /> : "Tạo cốt truyện mới bằng AI hoặc mở một truyện đã lưu để tiếp tục chỉnh sửa."}
            </div>
          )}
          {story && node && (
            <>
              <section className="space-y-3 rounded-2xl border border-[#E8EDF3] bg-white p-4">
                <div className="flex flex-wrap gap-2">
                  <button className={btnCls} disabled={busy === "save" || !dirty} onClick={save}>{busy === "save" ? "Đang lưu…" : dirty ? "💾 Lưu tiến trình" : "Đã lưu"}</button>
                  <button className={ghostCls} onClick={deleteStory}>Xoá truyện</button>
                  {dirty && <span className="self-center text-xs font-medium text-amber-600">Có thay đổi chưa lưu — AI vẫn dùng bản mới nhất này làm ngữ cảnh.</span>}
                </div>
                <input className={`${inputCls} text-lg font-bold`} maxLength={200} value={story.title}
                  onChange={(e) => patch((s) => ({ ...s, title: e.target.value }))} placeholder="Tiêu đề truyện" />
                <div className="grid gap-3 sm:grid-cols-2">
                  <input className={inputCls} maxLength={120} value={story.genre || ""} placeholder="Thể loại"
                    onChange={(e) => patch((s) => ({ ...s, genre: e.target.value }))} />
                  <input className={inputCls} maxLength={2000} value={story.setting || ""} placeholder="Bối cảnh"
                    onChange={(e) => patch((s) => ({ ...s, setting: e.target.value }))} />
                </div>
                <textarea className={inputCls} rows={2} maxLength={2000} value={story.description || ""} placeholder="Mô tả cốt truyện"
                  onChange={(e) => patch((s) => ({ ...s, description: e.target.value }))} />
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <h4 className="flex-1 text-sm font-bold text-slate-700">Nhân vật</h4>
                    <button className={ghostCls} onClick={() => patch((s) => { s.characters = [...(s.characters || []), { name: "", description: "" }]; return s; })}>+ Nhân vật</button>
                  </div>
                  {(story.characters || []).map((c, i) => (
                    <div key={i} className="flex gap-2">
                      <input className={`${inputCls} max-w-[180px]`} value={c.name} placeholder="Tên"
                        onChange={(e) => patch((s) => { s.characters[i].name = e.target.value; return s; })} />
                      <input className={inputCls} value={c.description} placeholder="Mô tả nhân vật"
                        onChange={(e) => patch((s) => { s.characters[i].description = e.target.value; return s; })} />
                      <button className={ghostCls} aria-label="Xoá nhân vật"
                        onClick={() => patch((s) => { s.characters.splice(i, 1); return s; })}>✕</button>
                    </div>
                  ))}
                </div>
              </section>

              <section className="space-y-3 rounded-2xl border border-blue-100 bg-[#FFFBF2] p-4">
                <div className="flex flex-wrap items-center gap-1 text-xs text-slate-500">
                  {path.map((n, i) => (
                    <span key={n.id}>{i > 0 && " → "}
                      <button type="button" className="font-medium text-blue-700 hover:underline" onClick={() => setSelectedId(n.id)}>{n.title}</button>
                    </span>
                  ))}
                </div>
                <input className={`${inputCls} font-bold`} maxLength={200} value={node.title} placeholder="Tiêu đề đoạn/nhánh"
                  onChange={(e) => patch((s) => { s.nodes.find((n) => n.id === node.id).title = e.target.value; return s; })} />
                <textarea className={`${inputCls} font-serif text-[15px] leading-7`} rows={12} maxLength={12000} value={node.content}
                  placeholder="Nội dung đoạn truyện…"
                  onChange={(e) => patch((s) => { s.nodes.find((n) => n.id === node.id).content = e.target.value; return s; })} />
                <label className="flex items-center gap-2 text-sm text-slate-600">
                  <input type="checkbox" checked={Boolean(node.isEnding)}
                    onChange={(e) => patch((s) => { s.nodes.find((n) => n.id === node.id).isEnding = e.target.checked; return s; })} />
                  Đây là kết thúc của nhánh này
                </label>
              </section>

              <section className="space-y-3 rounded-2xl border border-violet-100 bg-white p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="flex-1 font-bold text-slate-800">🔀 Lựa chọn từ đoạn này ({nodeChoices.length})</h3>
                  <button className={btnCls} disabled={Boolean(busy)} onClick={() => genChoices(false)}>
                    {busy === "choices" ? "AI đang tạo lựa chọn…" : "+ Tạo lựa chọn"}
                  </button>
                  {nodeChoices.some((c) => !c.childNodeId) && (
                    <button className={ghostCls} disabled={Boolean(busy)} onClick={() => genChoices(true)}>Tạo lại bằng AI</button>
                  )}
                  <button className={ghostCls} onClick={addChoice}>+ Thêm tay</button>
                </div>
                {busy === "choices" && <Loader label="AI đang phân tích ngữ cảnh và tạo các hướng phát triển…" />}
                {!nodeChoices.length && <p className="text-sm text-slate-400">Chưa có lựa chọn. Bấm “+ Tạo lựa chọn” để AI đề xuất A–D, hoặc thêm tay.</p>}
                {nodeChoices.map((c) => (
                  <article key={c.id} className="space-y-2 rounded-2xl border border-violet-200 bg-violet-50/60 p-3">
                    <div className="flex gap-2">
                      <input className={`${inputCls} max-w-[64px] text-center font-bold`} maxLength={40} value={c.label} placeholder="A"
                        onChange={(e) => patch((s) => { s.choices.find((x) => x.id === c.id).label = e.target.value; return s; })} />
                      <input className={inputCls} maxLength={500} value={c.text} placeholder="Nội dung lựa chọn người đọc bấm"
                        onChange={(e) => patch((s) => { s.choices.find((x) => x.id === c.id).text = e.target.value; return s; })} />
                    </div>
                    <textarea className={inputCls} rows={2} maxLength={1000} value={c.direction || ""} placeholder="Hướng phát triển / hệ quả của lựa chọn này"
                      onChange={(e) => patch((s) => { s.choices.find((x) => x.id === c.id).direction = e.target.value; return s; })} />
                    <div className="flex flex-wrap gap-2">
                      <button className={btnCls} disabled={Boolean(busy) || !c.text.trim()} onClick={() => expand(c)}>
                        {busy === `expand:${c.id}` ? "AI đang viết tiếp…" : c.childNodeId ? "Mở nhánh này →" : "Chọn & AI viết tiếp"}
                      </button>
                      {!c.childNodeId && <button className={ghostCls} onClick={() => addManualBranch(c)}>Viết nhánh tay</button>}
                      <button className={ghostCls} onClick={() => deleteChoice(c)}>Xoá lựa chọn</button>
                    </div>
                    {busy === `expand:${c.id}` && <Loader label="AI đang viết đoạn tiếp theo cho nhánh đã chọn…" />}
                  </article>
                ))}
              </section>
            </>
          )}
        </div>
      </div>
      <ConfirmModal {...confirmProps} />
    </div>
  );
}
