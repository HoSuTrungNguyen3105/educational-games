// pages/teacher/BranchingNovelPage.jsx — AI tạo tiểu thuyết phân nhánh.
// AI thật qua /api/branching-novels (Groq/Ollama phía server). Mọi nội dung
// sửa tay được; khi gọi AI, bản sửa mới nhất được gửi kèm làm ngữ cảnh.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ConfirmModal, Loader } from "../../components/ui";
import { useConfirm } from "../../hooks/useConfirm.js";
import { branchingNovelApi } from "../../services/branchingNovelApi.js";

const inputCls = "edu-w-full edu-rounded-xl edu-border edu-border-e2e8f0 edu-bg-white edu-px-3 edu-py-2 edu-text-sm edu-outline-none edu-focus-border-blue-400";
const btnCls = "edu-rounded-xl edu-bg-blue-600 edu-px-4 edu-py-2 edu-text-sm edu-font-semibold edu-text-white edu-hover-bg-blue-700 edu-disabled-opacity-50";
const ghostCls = "edu-rounded-xl edu-border edu-border-e2e8f0 edu-bg-white edu-px-3 edu-py-2 edu-text-sm edu-font-medium edu-text-slate-600 edu-hover-bg-slate-50 edu-disabled-opacity-50";
const uid = (p) => `${p}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
const LABELS = ["A", "B", "C", "D", "E", "F", "G", "H"];

function TreeNode({ story, node, depth, selectedId, onSelect }) {
  const choices = story.choices.filter((c) => c.nodeId === node.id);
  return (
    <div className={depth ? "edu-ml-5 edu-border-l-2 edu-border-dashed edu-border-blue-200 edu-pl-3" : ""}>
      <button type="button" onClick={() => onSelect(node.id)}
        className={`edu-my-1 edu-w-full edu-rounded-xl edu-border edu-px-3 edu-py-2 edu-text-left edu-text-sm ${selectedId === node.id ? "edu-border-blue-500 edu-bg-blue-50 edu-font-semibold edu-text-blue-800" : "edu-border-e8edf3 edu-bg-white edu-text-slate-700 edu-hover-bg-slate-50"}`}>
        {depth === 0 ? "🌱 " : "🌿 "}{node.title || "Đoạn truyện"}
        {node.isEnding && <span className="edu-ml-2 edu-rounded-full edu-bg-amber-100 edu-px-2 edu-py-0-5 edu-text-11px edu-font-semibold edu-text-amber-700">KẾT THÚC</span>}
        <span className="edu-block edu-truncate edu-text-xs edu-font-normal edu-text-slate-400">{(node.content || "").slice(0, 90)}</span>
      </button>
      {choices.map((c) => {
        const child = c.childNodeId ? story.nodes.find((n) => n.id === c.childNodeId) : null;
        return (
          <div key={c.id} className="edu-ml-5 edu-border-l-2 edu-border-dashed edu-border-violet-200 edu-pl-3">
            <button type="button" onClick={() => onSelect(node.id)}
              className="edu-my-0-5 edu-w-full edu-rounded-lg edu-bg-violet-50 edu-px-2-5 edu-py-1-5 edu-text-left edu-text-xs edu-text-violet-800 edu-hover-bg-violet-100">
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
    <div className="edu-space-y-4 edu-p-4 edu-sm-p-6">
      <div className="edu-flex edu-flex-wrap edu-items-center edu-gap-3">
        <div className="edu-flex-1">
          <h2 className="edu-text-xl edu-font-bold edu-text-slate-800">🌿 Tiểu thuyết phân nhánh AI</h2>
          <p className="edu-text-sm edu-text-slate-500">AI tạo cốt truyện, sinh lựa chọn A–D, viết tiếp từng nhánh — mọi nội dung sửa tay được và AI dùng bản đã sửa làm ngữ cảnh.</p>
        </div>
        <a className={ghostCls} href="#/dashboard/novel-reader">← Đọc truyện AI</a>
      </div>

      {error && (
        <div className="edu-flex edu-flex-wrap edu-items-center edu-gap-3 edu-rounded-2xl edu-border edu-border-red-200 edu-bg-red-50 edu-px-4 edu-py-3 edu-text-sm edu-text-red-700">
          <span className="edu-flex-1">{error}</span>
          {retryRef.current && <button className={ghostCls} onClick={() => retryRef.current?.()}>Thử lại</button>}
          <button className={ghostCls} onClick={() => setError("")}>Đóng</button>
        </div>
      )}

      <div className="edu-grid edu-gap-4 edu-lg-grid-cols-340px-1fr">
        <div className="edu-space-y-4">
          <section className="edu-space-y-3 edu-rounded-2xl edu-border edu-border-e8edf3 edu-bg-white edu-p-4">
            <h3 className="edu-font-bold edu-text-slate-800">✨ Tạo cốt truyện bằng AI</h3>
            <textarea className={inputCls} rows={4} maxLength={2000} value={prompt} onChange={(e) => setPrompt(e.target.value)}
              placeholder="Ý tưởng / bối cảnh: vd. Một học sinh lớp 5 nhặt được chiếc la bàn chỉ về ký ức đã quên của trường…" />
            <input className={inputCls} maxLength={120} value={genre} onChange={(e) => setGenre(e.target.value)} placeholder="Thể loại (tuỳ chọn): phiêu lưu, kỳ ảo, trinh thám…" />
            <button className={`${btnCls} edu-w-full`} disabled={busy === "generate" || prompt.trim().length < 10} onClick={generate}>
              {busy === "generate" ? "AI đang sáng tạo cốt truyện…" : "Tạo cốt truyện"}
            </button>
            {busy === "generate" && <Loader label="AI đang viết tiêu đề, nhân vật, bối cảnh và đoạn mở đầu…" />}
          </section>

          <section className="edu-space-y-2 edu-rounded-2xl edu-border edu-border-e8edf3 edu-bg-white edu-p-4">
            <h3 className="edu-font-bold edu-text-slate-800">📚 Truyện đã lưu ({list.length})</h3>
            {list.map((s) => (
              <button key={s.id} type="button" onClick={() => open(s.id)}
                className={`edu-w-full edu-rounded-xl edu-border edu-px-3 edu-py-2 edu-text-left ${story?.id === s.id ? "edu-border-blue-500 edu-bg-blue-50" : "edu-border-e8edf3 edu-hover-bg-slate-50"}`}>
                <span className="edu-block edu-truncate edu-text-sm edu-font-semibold edu-text-slate-800">{s.title}</span>
                <span className="edu-text-xs edu-text-slate-400">{s.genre || "Chưa rõ thể loại"} · {s.nodeCount} đoạn · {s.choiceCount} lựa chọn · {s.endingCount} kết thúc</span>
              </button>
            ))}
            {!list.length && <p className="edu-text-sm edu-text-slate-400">Chưa có truyện nào. Nhập ý tưởng rồi bấm Tạo cốt truyện.</p>}
          </section>

          {story && (
            <section className="edu-max-h-70vh edu-overflow-auto edu-rounded-2xl edu-border edu-border-e8edf3 edu-bg-white edu-p-4">
              <h3 className="edu-mb-2 edu-font-bold edu-text-slate-800">🗺️ Sơ đồ phân nhánh</h3>
              <TreeNode story={story} node={story.nodes.find((n) => n.id === story.rootNodeId) || story.nodes[0]}
                depth={0} selectedId={node?.id} onSelect={setSelectedId} />
            </section>
          )}
        </div>

        <div className="edu-min-w-0-179d12 edu-space-y-4">
          {!story && (
            <div className="edu-rounded-2xl edu-border edu-border-dashed edu-border-cbd5e1 edu-bg-white edu-p-10 edu-text-center edu-text-slate-500">
              {busy === "load" ? <Loader label="Đang mở truyện…" /> : "Tạo cốt truyện mới bằng AI hoặc mở một truyện đã lưu để tiếp tục chỉnh sửa."}
            </div>
          )}
          {story && node && (
            <>
              <section className="edu-space-y-3 edu-rounded-2xl edu-border edu-border-e8edf3 edu-bg-white edu-p-4">
                <div className="edu-flex edu-flex-wrap edu-gap-2">
                  <button className={btnCls} disabled={busy === "save" || !dirty} onClick={save}>{busy === "save" ? "Đang lưu…" : dirty ? "💾 Lưu tiến trình" : "Đã lưu"}</button>
                  <button className={ghostCls} onClick={deleteStory}>Xoá truyện</button>
                  {dirty && <span className="edu-self-center edu-text-xs edu-font-medium edu-text-amber-600">Có thay đổi chưa lưu — AI vẫn dùng bản mới nhất này làm ngữ cảnh.</span>}
                </div>
                <input className={`${inputCls} edu-text-lg edu-font-bold`} maxLength={200} value={story.title}
                  onChange={(e) => patch((s) => ({ ...s, title: e.target.value }))} placeholder="Tiêu đề truyện" />
                <div className="edu-grid edu-gap-3 edu-sm-grid-cols-2">
                  <input className={inputCls} maxLength={120} value={story.genre || ""} placeholder="Thể loại"
                    onChange={(e) => patch((s) => ({ ...s, genre: e.target.value }))} />
                  <input className={inputCls} maxLength={2000} value={story.setting || ""} placeholder="Bối cảnh"
                    onChange={(e) => patch((s) => ({ ...s, setting: e.target.value }))} />
                </div>
                <textarea className={inputCls} rows={2} maxLength={2000} value={story.description || ""} placeholder="Mô tả cốt truyện"
                  onChange={(e) => patch((s) => ({ ...s, description: e.target.value }))} />
                <div className="edu-space-y-2">
                  <div className="edu-flex edu-items-center edu-gap-2">
                    <h4 className="edu-flex-1 edu-text-sm edu-font-bold edu-text-slate-700">Nhân vật</h4>
                    <button className={ghostCls} onClick={() => patch((s) => { s.characters = [...(s.characters || []), { name: "", description: "" }]; return s; })}>+ Nhân vật</button>
                  </div>
                  {(story.characters || []).map((c, i) => (
                    <div key={i} className="edu-flex edu-gap-2">
                      <input className={`${inputCls} edu-max-w-180px`} value={c.name} placeholder="Tên"
                        onChange={(e) => patch((s) => { s.characters[i].name = e.target.value; return s; })} />
                      <input className={inputCls} value={c.description} placeholder="Mô tả nhân vật"
                        onChange={(e) => patch((s) => { s.characters[i].description = e.target.value; return s; })} />
                      <button className={ghostCls} aria-label="Xoá nhân vật"
                        onClick={() => patch((s) => { s.characters.splice(i, 1); return s; })}>✕</button>
                    </div>
                  ))}
                </div>
              </section>

              <section className="edu-space-y-3 edu-rounded-2xl edu-border edu-border-blue-100 edu-bg-fffbf2 edu-p-4">
                <div className="edu-flex edu-flex-wrap edu-items-center edu-gap-1 edu-text-xs edu-text-slate-500">
                  {path.map((n, i) => (
                    <span key={n.id}>{i > 0 && " → "}
                      <button type="button" className="edu-font-medium edu-text-blue-700 edu-hover-underline" onClick={() => setSelectedId(n.id)}>{n.title}</button>
                    </span>
                  ))}
                </div>
                <input className={`${inputCls} edu-font-bold`} maxLength={200} value={node.title} placeholder="Tiêu đề đoạn/nhánh"
                  onChange={(e) => patch((s) => { s.nodes.find((n) => n.id === node.id).title = e.target.value; return s; })} />
                <textarea className={`${inputCls} edu-font-serif edu-text-15px edu-leading-7`} rows={12} maxLength={12000} value={node.content}
                  placeholder="Nội dung đoạn truyện…"
                  onChange={(e) => patch((s) => { s.nodes.find((n) => n.id === node.id).content = e.target.value; return s; })} />
                <label className="edu-flex edu-items-center edu-gap-2 edu-text-sm edu-text-slate-600">
                  <input type="checkbox" checked={Boolean(node.isEnding)}
                    onChange={(e) => patch((s) => { s.nodes.find((n) => n.id === node.id).isEnding = e.target.checked; return s; })} />
                  Đây là kết thúc của nhánh này
                </label>
              </section>

              <section className="edu-space-y-3 edu-rounded-2xl edu-border edu-border-violet-100 edu-bg-white edu-p-4">
                <div className="edu-flex edu-flex-wrap edu-items-center edu-gap-2">
                  <h3 className="edu-flex-1 edu-font-bold edu-text-slate-800">🔀 Lựa chọn từ đoạn này ({nodeChoices.length})</h3>
                  <button className={btnCls} disabled={Boolean(busy)} onClick={() => genChoices(false)}>
                    {busy === "choices" ? "AI đang tạo lựa chọn…" : "+ Tạo lựa chọn"}
                  </button>
                  {nodeChoices.some((c) => !c.childNodeId) && (
                    <button className={ghostCls} disabled={Boolean(busy)} onClick={() => genChoices(true)}>Tạo lại bằng AI</button>
                  )}
                  <button className={ghostCls} onClick={addChoice}>+ Thêm tay</button>
                </div>
                {busy === "choices" && <Loader label="AI đang phân tích ngữ cảnh và tạo các hướng phát triển…" />}
                {!nodeChoices.length && <p className="edu-text-sm edu-text-slate-400">Chưa có lựa chọn. Bấm “+ Tạo lựa chọn” để AI đề xuất A–D, hoặc thêm tay.</p>}
                {nodeChoices.map((c) => (
                  <article key={c.id} className="edu-space-y-2 edu-rounded-2xl edu-border edu-border-violet-200 edu-bg-violet-50-60 edu-p-3">
                    <div className="edu-flex edu-gap-2">
                      <input className={`${inputCls} edu-max-w-64px edu-text-center edu-font-bold`} maxLength={40} value={c.label} placeholder="A"
                        onChange={(e) => patch((s) => { s.choices.find((x) => x.id === c.id).label = e.target.value; return s; })} />
                      <input className={inputCls} maxLength={500} value={c.text} placeholder="Nội dung lựa chọn người đọc bấm"
                        onChange={(e) => patch((s) => { s.choices.find((x) => x.id === c.id).text = e.target.value; return s; })} />
                    </div>
                    <textarea className={inputCls} rows={2} maxLength={1000} value={c.direction || ""} placeholder="Hướng phát triển / hệ quả của lựa chọn này"
                      onChange={(e) => patch((s) => { s.choices.find((x) => x.id === c.id).direction = e.target.value; return s; })} />
                    <div className="edu-flex edu-flex-wrap edu-gap-2">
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
