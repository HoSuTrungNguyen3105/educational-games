// pages/teacher/BranchingNovelPage.jsx — AI tạo tiểu thuyết phân nhánh.
// AI thật qua /api/branching-novels (Groq/Ollama phía server). Mọi nội dung
// sửa tay được; khi gọi AI, bản sửa mới nhất được gửi kèm làm ngữ cảnh.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ConfirmModal, Loader, Button, Input } from "../../components/ui";
import { useConfirm } from "../../hooks/useConfirm.js";
import { branchingNovelApi } from "../../services/branchingNovelApi.js";

const inputCls = "branching-novel__field admin-bg-surface";
const btnCls = "branching-novel__button admin-white-text admin-bg-surface admin-accent-surface";
const ghostCls = "branching-novel__ghost admin-bg-surface";
const uid = (p) => `${p}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
const LABELS = ["A", "B", "C", "D", "E", "F", "G", "H"];

function TreeNode({ story, node, depth, selectedId, onSelect }) {
  const choices = story.choices.filter((c) => c.nodeId === node.id);
  return (
    <div className={depth ? "branching-novel__panel" : ""}>
      <Button type="button" onClick={() => onSelect(node.id)}
        className={`branching-novel__button--2 ${selectedId === node.id ? "branching-novel__button--3 admin-bg-surface admin-accent-surface" : "branching-novel__button--4 admin-bg-surface"}`}>
        {depth === 0 ? "🌱 " : "🌿 "}{node.title || "Đoạn truyện"}
        {node.isEnding && <span className="branching-novel__badge admin-bg-surface admin-accent-surface admin-pill">KẾT THÚC</span>}
        <span className="branching-novel__text">{(node.content || "").slice(0, 90)}</span>
      </Button>
      {choices.map((c) => {
        const child = c.childNodeId ? story.nodes.find((n) => n.id === c.childNodeId) : null;
        return (
          <div key={c.id} className="branching-novel__panel--2">
            <Button type="button" onClick={() => onSelect(node.id)}
              className="branching-novel__button--5 admin-bg-surface admin-accent-surface">
              <b>{c.label || "•"}.</b> {c.text || "(lựa chọn chưa có nội dung)"}{child ? "" : " — chưa viết nhánh"}
            </Button>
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
    <div className="branching-novel__block">
      <div className="branching-novel__layout admin-flex-row">
        <div className="branching-novel__block--2 admin-flex-grow">
          <h2 className="branching-novel__section-title">🌿 Tiểu thuyết phân nhánh AI</h2>
          <p className="branching-novel__text--2">AI tạo cốt truyện, sinh lựa chọn A–D, viết tiếp từng nhánh — mọi nội dung sửa tay được và AI dùng bản đã sửa làm ngữ cảnh.</p>
        </div>
        <a className={ghostCls} href="#/dashboard/novel-reader">← Đọc truyện AI</a>
      </div>

      {error && (
        <div className="branching-novel__layout--2 admin-border-danger admin-flex-row admin-bg-surface admin-accent-surface">
          <span className="branching-novel__text--3 admin-flex-grow">{error}</span>
          {retryRef.current && <Button className={ghostCls} onClick={() => retryRef.current?.()}>Thử lại</Button>}
          <Button className={ghostCls} onClick={() => setError("")}>Đóng</Button>
        </div>
      )}

      <div className="branching-novel__grid">
        <div className="branching-novel__block--3">
          <section className="branching-novel__section admin-bg-surface">
            <h3 className="branching-novel__subsection-title">✨ Tạo cốt truyện bằng AI</h3>
            <Input type="textarea" variant="plain" eventChange className={inputCls} rows={4} maxLength={2000} value={prompt} onChange={(e) => setPrompt(e.target.value)}
              placeholder="Ý tưởng / bối cảnh: vd. Một học sinh lớp 5 nhặt được chiếc la bàn chỉ về ký ức đã quên của trường…" />
            <Input variant="plain" eventChange className={inputCls} maxLength={120} value={genre} onChange={(e) => setGenre(e.target.value)} placeholder="Thể loại (tuỳ chọn): phiêu lưu, kỳ ảo, trinh thám…" />
            <Button className={`${btnCls} branching-novel__button--6`} disabled={busy === "generate" || prompt.trim().length < 10} onClick={generate}>
              {busy === "generate" ? "AI đang sáng tạo cốt truyện…" : "Tạo cốt truyện"}
            </Button>
            {busy === "generate" && <Loader label="AI đang viết tiêu đề, nhân vật, bối cảnh và đoạn mở đầu…" />}
          </section>

          <section className="branching-novel__section--2 admin-bg-surface">
            <h3 className="branching-novel__subsection-title">📚 Truyện đã lưu ({list.length})</h3>
            {list.map((s) => (
              <Button key={s.id} type="button" onClick={() => open(s.id)}
                className={`branching-novel__button--7 ${story?.id === s.id ? "branching-novel__button--8 admin-bg-surface admin-accent-surface" : "branching-novel__button--9"}`}>
                <span className="branching-novel__text--4">{s.title}</span>
                <span className="branching-novel__text--5">{s.genre || "Chưa rõ thể loại"} · {s.nodeCount} đoạn · {s.choiceCount} lựa chọn · {s.endingCount} kết thúc</span>
              </Button>
            ))}
            {!list.length && <p className="branching-novel__text--6">Chưa có truyện nào. Nhập ý tưởng rồi bấm Tạo cốt truyện.</p>}
          </section>

          {story && (
            <section className="branching-novel__section--3 admin-bg-surface">
              <h3 className="branching-novel__subsection-title--2">🗺️ Sơ đồ phân nhánh</h3>
              <TreeNode story={story} node={story.nodes.find((n) => n.id === story.rootNodeId) || story.nodes[0]}
                depth={0} selectedId={node?.id} onSelect={setSelectedId} />
            </section>
          )}
        </div>

        <div className="branching-novel__block--4 admin-min-width-zero">
          {!story && (
            <div className="branching-novel__panel--3 admin-bg-surface">
              {busy === "load" ? <Loader label="Đang mở truyện…" /> : "Tạo cốt truyện mới bằng AI hoặc mở một truyện đã lưu để tiếp tục chỉnh sửa."}
            </div>
          )}
          {story && node && (
            <>
              <section className="branching-novel__section admin-bg-surface">
                <div className="branching-novel__layout--3 admin-flex-row">
                  <Button className={btnCls} disabled={busy === "save" || !dirty} onClick={save}>{busy === "save" ? "Đang lưu…" : dirty ? "💾 Lưu tiến trình" : "Đã lưu"}</Button>
                  <Button className={ghostCls} onClick={deleteStory}>Xoá truyện</Button>
                  {dirty && <span className="branching-novel__text--7">Có thay đổi chưa lưu — AI vẫn dùng bản mới nhất này làm ngữ cảnh.</span>}
                </div>
                <Input variant="plain" eventChange className={`${inputCls} branching-novel__field--2`} maxLength={200} value={story.title}
                  onChange={(e) => patch((s) => ({ ...s, title: e.target.value }))} placeholder="Tiêu đề truyện" />
                <div className="branching-novel__grid--2">
                  <Input variant="plain" eventChange className={inputCls} maxLength={120} value={story.genre || ""} placeholder="Thể loại"
                    onChange={(e) => patch((s) => ({ ...s, genre: e.target.value }))} />
                  <Input variant="plain" eventChange className={inputCls} maxLength={2000} value={story.setting || ""} placeholder="Bối cảnh"
                    onChange={(e) => patch((s) => ({ ...s, setting: e.target.value }))} />
                </div>
                <Input type="textarea" variant="plain" eventChange className={inputCls} rows={2} maxLength={2000} value={story.description || ""} placeholder="Mô tả cốt truyện"
                  onChange={(e) => patch((s) => ({ ...s, description: e.target.value }))} />
                <div className="branching-novel__block--5">
                  <div className="branching-novel__layout--4 admin-flex-row">
                    <h4 className="branching-novel__heading admin-flex-grow">Nhân vật</h4>
                    <Button className={ghostCls} onClick={() => patch((s) => { s.characters = [...(s.characters || []), { name: "", description: "" }]; return s; })}>+ Nhân vật</Button>
                  </div>
                  {(story.characters || []).map((c, i) => (
                    <div key={i} className="branching-novel__layout--5 admin-flex-row">
                      <Input variant="plain" eventChange className={`${inputCls} branching-novel__field--3`} value={c.name} placeholder="Tên"
                        onChange={(e) => patch((s) => { s.characters[i].name = e.target.value; return s; })} />
                      <Input variant="plain" eventChange className={inputCls} value={c.description} placeholder="Mô tả nhân vật"
                        onChange={(e) => patch((s) => { s.characters[i].description = e.target.value; return s; })} />
                      <Button className={ghostCls} aria-label="Xoá nhân vật"
                        onClick={() => patch((s) => { s.characters.splice(i, 1); return s; })}>✕</Button>
                    </div>
                  ))}
                </div>
              </section>

              <section className="branching-novel__section--4 admin-bg-surface">
                <div className="branching-novel__layout--6 admin-flex-row">
                  {path.map((n, i) => (
                    <span key={n.id}>{i > 0 && " → "}
                      <Button type="button" className="branching-novel__button--10" onClick={() => setSelectedId(n.id)}>{n.title}</Button>
                    </span>
                  ))}
                </div>
                <Input variant="plain" eventChange className={`${inputCls} branching-novel__field--4`} maxLength={200} value={node.title} placeholder="Tiêu đề đoạn/nhánh"
                  onChange={(e) => patch((s) => { s.nodes.find((n) => n.id === node.id).title = e.target.value; return s; })} />
                <Input type="textarea" variant="plain" eventChange className={`${inputCls} branching-novel__textarea`} rows={12} maxLength={12000} value={node.content}
                  placeholder="Nội dung đoạn truyện…"
                  onChange={(e) => patch((s) => { s.nodes.find((n) => n.id === node.id).content = e.target.value; return s; })} />
                <label className="branching-novel__label admin-flex-row">
                  <Input variant="plain" eventChange type="checkbox" checked={Boolean(node.isEnding)}
                    onChange={(e) => patch((s) => { s.nodes.find((n) => n.id === node.id).isEnding = e.target.checked; return s; })} />
                  Đây là kết thúc của nhánh này
                </label>
              </section>

              <section className="branching-novel__section--5 admin-bg-surface">
                <div className="branching-novel__layout--7 admin-flex-row">
                  <h3 className="branching-novel__subsection-title--3 admin-flex-grow">🔀 Lựa chọn từ đoạn này ({nodeChoices.length})</h3>
                  <Button className={btnCls} disabled={Boolean(busy)} onClick={() => genChoices(false)}>
                    {busy === "choices" ? "AI đang tạo lựa chọn…" : "+ Tạo lựa chọn"}
                  </Button>
                  {nodeChoices.some((c) => !c.childNodeId) && (
                    <Button className={ghostCls} disabled={Boolean(busy)} onClick={() => genChoices(true)}>Tạo lại bằng AI</Button>
                  )}
                  <Button className={ghostCls} onClick={addChoice}>+ Thêm tay</Button>
                </div>
                {busy === "choices" && <Loader label="AI đang phân tích ngữ cảnh và tạo các hướng phát triển…" />}
                {!nodeChoices.length && <p className="branching-novel__text--6">Chưa có lựa chọn. Bấm “+ Tạo lựa chọn” để AI đề xuất A–D, hoặc thêm tay.</p>}
                {nodeChoices.map((c) => (
                  <article key={c.id} className="branching-novel__card admin-bg-surface admin-accent-surface">
                    <div className="branching-novel__layout--5 admin-flex-row">
                      <Input variant="plain" eventChange className={`${inputCls} branching-novel__field--5`} maxLength={40} value={c.label} placeholder="A"
                        onChange={(e) => patch((s) => { s.choices.find((x) => x.id === c.id).label = e.target.value; return s; })} />
                      <Input variant="plain" eventChange className={inputCls} maxLength={500} value={c.text} placeholder="Nội dung lựa chọn người đọc bấm"
                        onChange={(e) => patch((s) => { s.choices.find((x) => x.id === c.id).text = e.target.value; return s; })} />
                    </div>
                    <Input type="textarea" variant="plain" eventChange className={inputCls} rows={2} maxLength={1000} value={c.direction || ""} placeholder="Hướng phát triển / hệ quả của lựa chọn này"
                      onChange={(e) => patch((s) => { s.choices.find((x) => x.id === c.id).direction = e.target.value; return s; })} />
                    <div className="branching-novel__layout--3 admin-flex-row">
                      <Button className={btnCls} disabled={Boolean(busy) || !c.text.trim()} onClick={() => expand(c)}>
                        {busy === `expand:${c.id}` ? "AI đang viết tiếp…" : c.childNodeId ? "Mở nhánh này →" : "Chọn & AI viết tiếp"}
                      </Button>
                      {!c.childNodeId && <Button className={ghostCls} onClick={() => addManualBranch(c)}>Viết nhánh tay</Button>}
                      <Button className={ghostCls} onClick={() => deleteChoice(c)}>Xoá lựa chọn</Button>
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
