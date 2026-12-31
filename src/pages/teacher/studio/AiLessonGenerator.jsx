import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, FileText, FlaskConical, RotateCcw, Save, Sparkles } from "lucide-react";
import { navigate } from "../../../lib/router.js";
import { generateLesson } from "../../../services/aiApi.js";
import { lessonService } from "../../../services/lessonService.js";
import { setupService } from "../../../services/setupService.js";
import { isLessonAnswerCorrect } from "../../../components/studio/lessonAnswer.js";
import { LessonPageView } from "../../../components/studio/LessonPlayer.jsx";
import { ConfirmModal, Select, Button, Input } from "../../../components/ui";
import { useConfirm } from "../../../hooks/useConfirm.js";
import "../../../styles/pages/teacher/studio/studio.css";

// AiLessonGenerator — màn hình "✨ Tạo bài học với AI" tại
// /dashboard/ai-lesson-creator/generate (đặc tả AI_LESSON_CREATOR.md).
//
// Luồng: giáo viên chọn Môn học (danh mục subjects thật) + Lớp 1–5 + Độ
// dài, nhập prompt → POST /api/ai/generate-lesson → Backend trả BẢN NHÁP
// đã đúng schema `lessons` THẬT (chưa lưu DB). Bố cục khi có bản nháp:
//   • TRÁI (sticky ở màn hình rộng): trình sửa CẤU TRÚC của bản nháp
//     (tiêu đề/mô tả/mục tiêu, từng section gồm câu dẫn nhập, các trang
//     mô phỏng, trang tổng kết, từng câu quiz) — mọi sửa đổi ghi thẳng
//     vào draft.pages theo id phần tử nên preview cập nhật ngay, không
//     có logic layout thứ hai ở client.
//   • PHẢI: bản xem trước DỌC — MỌI trang của bản nháp xếp chồng trong
//     một cột cuộn, render bằng đúng LessonPageView của LessonPlayer
//     (không phân trang, không tab ẩn ở bất kỳ kích thước màn hình nào).
//     Bấm vào BẤT KỲ phần tử nào trong bản dọc → phần tử đó được chọn +
//     viền nhấn, và panel trái nhảy tới đúng ô sửa của nó (ánh xạ qua id).
// Lưu: lessonService.create (API lessons hiện hữu) với status draft do
// server gán → quay về danh sách, mở sửa tiếp bằng StudioEditor như bài
// thường. Không có endpoint lưu riêng cho luồng AI này.

const LENGTH_OPTIONS = [
  { id: "short", label: "Ngắn gọn", hint: "3 phần · 3 câu hỏi" },
  { id: "standard", label: "Tiêu chuẩn", hint: "4 phần · 5 câu hỏi" },
  { id: "deep", label: "Chuyên sâu", hint: "6 phần · 6 câu hỏi" },
];

const PROMPT_SUGGESTIONS = [
  "Soạn bài giảng về … kèm nhiều ví dụ thực tế gần gũi với học sinh.",
  "Soạn bài về … theo phong cách trò chơi hoá: mở đầu bằng một tình huống vui, mỗi phần có một thử thách nhỏ.",
  "Soạn bài ôn tập về …: nhắc lại kiến thức cốt lõi trước, rồi vận dụng từ dễ đến khó.",
  "Soạn bài về … dẫn dắt bằng một câu chuyện ngắn, lồng ghép kiến thức vào câu chuyện.",
];

const LETTERS = ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J"];
const TEXT_TYPES = new Set(["title", "text", "note"]);
// Màu chữ Backend gán cho phần tử câu dẫn nhập (hook) — khớp hằng số
// LESSON_HOOK_COLOR phía server (aiDirectService). Nhận diện hook bằng
// màu này để không nhầm với khối nội dung (cùng cỡ chữ, không có màu).
const HOOK_COLOR = "#B45309";

/**
 * Dựng bảng ánh xạ cấu trúc từ draft.pages: section nào gồm những phần tử
 * nào (theo đúng thứ tự Backend sinh ra: title → text(hook, có màu riêng)
 * → text(content) → text(example) → note(key_takeaway), decor emoji bỏ
 * qua), các trang mô phỏng, trang tổng kết, các câu quiz. Panel sửa và
 * cơ chế click-để-chọn đều đi qua bảng này (theo id phần tử).
 */
function buildBindings(draft) {
  const sections = [];
  const quiz = [];
  const simulations = [];
  let summary = null;
  for (const page of draft?.pages || []) {
    const elements = page.elements || [];
    const simEl = elements.find((e) => e.type === "simulation");
    if (simEl) {
      simulations.push({ pageId: page.id, elId: simEl.id });
      continue;
    }
    const questionEls = elements.filter((e) => e.type === "question");
    if (questionEls.length > 0) {
      for (const el of questionEls) quiz.push({ pageId: page.id, elId: el.id });
      continue;
    }
    const textEls = elements.filter((e) => e.type === "text");
    // Trang tổng kết do Backend sinh có đúng 2 phần tử (tiêu đề + 1 khối chữ).
    if (page.title === "Tổng kết bài học" && elements.length === 2) {
      summary = { pageId: page.id, textElId: textEls[0]?.id || null };
      continue;
    }
    // Phần tử chữ đầu tiên mang màu hook → câu dẫn nhập; các khối còn lại
    // giữ thứ tự content → example như trước.
    let hookElId = null;
    let restTextEls = textEls;
    if (textEls.length > 0 && textEls[0].props?.color === HOOK_COLOR) {
      hookElId = textEls[0].id;
      restTextEls = textEls.slice(1);
    }
    sections.push({
      pageId: page.id,
      headingElId: elements.find((e) => e.type === "title")?.id || null,
      hookElId,
      contentElId: restTextEls[0]?.id || null,
      exampleElId: restTextEls[1]?.id || null,
      takeawayElId: elements.find((e) => e.type === "note")?.id || null,
    });
  }
  return { sections, summary, quiz, simulations };
}

function findElement(draft, elId) {
  for (const page of draft?.pages || []) {
    const el = (page.elements || []).find((e) => e.id === elId);
    if (el) return el;
  }
  return null;
}

/** Kiểm tra bản nháp trước khi lưu — mirror điều kiện xuất bản phía server
 *  để bài lưu vào không bao giờ ở trạng thái "không xuất bản nổi". */
function validateDraftForSave(draft) {
  if (!String(draft.title || "").trim()) return "Bài học chưa có tiêu đề.";
  if (!Array.isArray(draft.pages) || draft.pages.length === 0) return "Bài học chưa có trang nội dung nào.";
  for (const page of draft.pages) {
    for (const el of page.elements || []) {
      if (el.type === "simulation") {
        // Mirror validate phía server (lessonService): mô phỏng bắt buộc
        // có tiêu đề + 2–5 bước có nội dung, chặn sớm để khỏi lưu lỗi 400.
        const p = el.props || {};
        if (!String(p.title || "").trim()) return "Có mô phỏng đang trống tiêu đề — hãy đặt tiêu đề cho mô phỏng trước khi lưu.";
        const steps = (Array.isArray(p.steps) ? p.steps : []).filter((s) => String(s || "").trim());
        if (steps.length < 2 || steps.length > 5) return "Mỗi mô phỏng cần từ 2 đến 5 bước có nội dung — hãy kiểm tra lại các bước của mô phỏng.";
        continue;
      }
      if (el.type !== "question") continue;
      const p = el.props || {};
      if (!String(p.prompt || "").trim()) return "Có câu hỏi kiểm tra đang trống nội dung — hãy bổ sung nội dung câu hỏi trước khi lưu.";
      const options = (p.options || []).filter((o) => String(o.content || "").trim());
      if (options.length < 2) return "Có câu hỏi kiểm tra chưa đủ 2 phương án trả lời.";
      if (!options.some((o) => o.id === p.correctAnswer)) return "Có câu hỏi kiểm tra chưa chọn đáp án đúng.";
    }
  }
  return null;
}

/** Payload lưu: bỏ phần tử hook/example/ghi nhớ/tổng kết bị giáo viên xoá
 *  trắng (chúng là phần tuỳ chọn), giữ nguyên phần còn lại đúng như bản nháp. */
function buildSavePayload(draft, bindings) {
  const payload = JSON.parse(JSON.stringify(draft));
  const optionalIds = new Set();
  for (const s of bindings.sections) {
    if (s.hookElId) optionalIds.add(s.hookElId);
    if (s.exampleElId) optionalIds.add(s.exampleElId);
    if (s.takeawayElId) optionalIds.add(s.takeawayElId);
  }
  if (bindings.summary?.textElId) optionalIds.add(bindings.summary.textElId);
  payload.pages = (payload.pages || [])
    .map((page) => ({
      ...page,
      elements: (page.elements || []).filter(
        (el) => !(optionalIds.has(el.id) && TEXT_TYPES.has(el.type) && !String(el.props?.text || "").trim()),
      ),
    }))
    .filter((page) => (page.elements || []).length > 0);
  return {
    title: payload.title,
    subjectId: payload.subjectId || null,
    grade: payload.grade,
    description: payload.description || "",
    objectives: Array.isArray(payload.objectives)?payload.objectives:String(payload.objectives||"").split("\n").filter(Boolean), schemaVersion:2, assets:payload.assets||[],
    coverImage: payload.coverImage || "",
    pages: payload.pages,
  };
}

/**
 * Bản xem trước DỌC: render MỌI trang của bản nháp xếp chồng trong một
 * cột — mỗi trang là đúng LessonPageView mà LessonPlayer dùng (nền
 * trang, phần tử, câu hỏi bấm trả lời thử được, mô phỏng bấm từng bước
 * được), kèm dải tiêu đề "Trang N · tên trang". Không phân trang, không
 * tab: trang nào cũng có mặt trong DOM ngay khi bản nháp hiện ra, ở mọi
 * kích thước màn hình. Trạng thái trả lời thử giữ nội bộ ở đây (remount
 * theo key draftVersion khi tạo bài mới nên tự sạch).
 */
export function VerticalPreview({ draft, selectedElId, onElementClick }) {
  const [answers, setAnswers] = useState({});
  const onAnswerChange = (elId, next) => setAnswers((prev) => ({ ...prev, [elId]: next }));
  const pages = draft?.pages || [];
  if (pages.length === 0) {
    return <p className="studio-ai-lesson-generator__text admin-muted-text">Bản nháp chưa có trang nào.</p>;
  }
  return (
    <div className="studio-ai-lesson-generator__block">
      {pages.map((page, i) => {
        const hasSim = (page.elements || []).some((e) => e.type === "simulation");
        return (
          <div key={page.id} className="studio-ai-lesson-generator__panel admin-flat-shadow admin-bg-surface">
            <div className="studio-ai-lesson-generator__layout admin-flex-row">
              <span className="studio-ai-lesson-generator__badge admin-ink-surface admin-bg-surface admin-accent-surface admin-pill">Trang {i + 1}</span>
              <span className="studio-ai-lesson-generator__text--2 admin-flex-grow admin-min-width-zero">{page.title || `Trang ${i + 1}`}</span>
              {hasSim && (
                <span className="studio-ai-lesson-generator__text--3 admin-white-text admin-pill"
                  style={{ background: "linear-gradient(90deg,#0E7490,#1B998B)" }}>
                  <FlaskConical className="studio-ai-lesson-generator__flask-conical" /> Có mô phỏng
                </span>
              )}
            </div>
            <LessonPageView
              page={page}
              answers={answers}
              onAnswerChange={onAnswerChange}
              checkAnswer={(el, value) => isLessonAnswerCorrect(el, value)}
              onElementClick={onElementClick}
              highlightId={selectedElId}
            />
          </div>
        );
      })}
    </div>
  );
}

export default function AiLessonGenerator({ showToast }) {
  const { askConfirm, confirmProps } = useConfirm();
  const [subjects, setSubjects] = useState([]);
  const [form, setForm] = useState({ subject: "", grade: 3, length: "standard", prompt: "" });
  const [draft, setDraft] = useState(null);
  const [meta, setMeta] = useState(null);
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [dirty, setDirty] = useState(false);
  const [draftVersion, setDraftVersion] = useState(0);
  const [focusElId, setFocusElId] = useState(null);
  const [selectedElId, setSelectedElId] = useState(null);
  const fieldRefs = useRef(new Map());
  const cardRefs = useRef(new Map());
  const focusTimer = useRef(null);

  useEffect(() => {
    let alive = true;
    setupService.listSubjects()
      .then((list) => {
        if (!alive) return;
        const opts = (Array.isArray(list) ? list : [])
          .map((s) => ({ id: s?._id ?? s?.id ?? s?.name, name: s?.name || s?.label || s?.id }))
          .filter((s) => s.id && s.name);
        setSubjects(opts);
        if (opts.length > 0) {
          setForm((f) => (f.subject ? f : { ...f, subject: opts[0].name }));
        }
      })
      .catch(() => { /* danh mục lỗi → giáo viên tự nhập môn ở ô text */ });
    return () => { alive = false; };
  }, []);

  const bindings = useMemo(() => buildBindings(draft), [draft]);

  const refFor = (elId) => (node) => {
    if (!elId) return;
    if (node) fieldRefs.current.set(elId, node);
    else fieldRefs.current.delete(elId);
  };

  const refForCard = (elId) => (node) => {
    if (!elId) return;
    if (node) cardRefs.current.set(elId, node);
    else cardRefs.current.delete(elId);
  };

  /** Bấm vào phần tử chữ trong preview → focus + cuộn tới ô sửa của nó. */
  const focusFieldForElement = (el) => {
    if (!el || !TEXT_TYPES.has(el.type)) return;
    const node = fieldRefs.current.get(el.id);
    if (!node) return;
    node.scrollIntoView({ behavior: "smooth", block: "center" });
    node.focus({ preventScroll: true });
    setFocusElId(el.id);
    if (focusTimer.current) clearTimeout(focusTimer.current);
    focusTimer.current = setTimeout(() => setFocusElId(null), 1800);
  };

  /**
   * Bấm vào BẤT KỲ phần tử nào trong bản xem trước dọc → chọn phần tử đó
   * (viền nhấn trong bản dọc + khoanh thẻ sửa tương ứng ở panel trái):
   * phần tử chữ thì focus thẳng vào ô nhập như trước; câu hỏi/mô phỏng
   * thì cuộn tới thẻ sửa của chúng.
   */
  const handlePreviewElementClick = (el) => {
    if (!el) return;
    setSelectedElId(el.id);
    if (TEXT_TYPES.has(el.type)) {
      focusFieldForElement(el);
      return;
    }
    const card = cardRefs.current.get(el.id);
    if (card) card.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  const patchDraft = (mutate) => {
    setDraft((current) => {
      if (!current) return current;
      const next = JSON.parse(JSON.stringify(current));
      mutate(next);
      return next;
    });
    setDirty(true);
  };

  const setMetaField = (field, value) => patchDraft((d) => { d[field] = value; });
  const setElementText = (elId, text) => patchDraft((d) => {
    const el = findElement(d, elId);
    if (el) el.props = { ...(el.props || {}), text };
  });
  const setQuestionProps = (elId, patch) => patchDraft((d) => {
    const el = findElement(d, elId);
    if (el) el.props = { ...(el.props || {}), ...patch };
  });
  // Cùng cơ chế patch props cho phần tử mô phỏng.
  const setSimulationProps = setQuestionProps;
  const setOptionContent = (elId, optId, content) => patchDraft((d) => {
    const el = findElement(d, elId);
    if (el) {
      el.props = {
        ...(el.props || {}),
        options: (el.props?.options || []).map((o) => (o.id === optId ? { ...o, content } : o)),
      };
    }
  });

  const doGenerate = async () => {
    if (generating) return;
    if (!form.subject) { setError("Hãy chọn môn học cho bài học."); return; }
    if (!form.prompt.trim()) { setError("Hãy nhập yêu cầu soạn bài cho AI."); return; }
    setError("");
    setGenerating(true);
    try {
      const { lesson, meta: m } = await generateLesson({
        prompt: form.prompt, subject: form.subject, gradeLevel: form.grade, length: form.length,
      });
      // Bản nháp AI trả kèm `subject` dạng TÊN (đầu vào soạn bài) — đổi
      // ngay sang subjectId theo danh mục môn, bài học chỉ lưu id.
      const picked = subjects.find((s) => s.name === (lesson.subject || form.subject));
      const { subject: _dropSubject, ...restLesson } = lesson;
      setDraft({ ...restLesson, subjectId: picked?.id || null });
      setMeta(m);
      setDirty(false);
      setSelectedElId(null);
      setDraftVersion((v) => v + 1);
      showToast?.("AI đã soạn xong bản nháp — hãy xem lại nội dung trước khi lưu.", "success");
    } catch (e) {
      setError(e?.message || "Không tạo được bài học. Hãy thử lại.");
    } finally {
      setGenerating(false);
    }
  };

  const handleRegenerate = () => {
    if (dirty) {
      askConfirm({
        title: "Tạo lại bài học?",
        message: "AI sẽ soạn lại từ đầu theo yêu cầu ban đầu — các chỉnh sửa bạn vừa làm trên bản nháp sẽ mất. Tiếp tục?",
        confirmLabel: "Tạo lại",
        danger: true,
        onConfirm: doGenerate,
      });
      return;
    }
    doGenerate();
  };

  const handleBackToForm = () => {
    const reset = () => { setDraft(null); setMeta(null); setError(""); setDirty(false); setSelectedElId(null); };
    if (dirty) {
      askConfirm({
        title: "Bỏ bản nháp hiện tại?",
        message: "Bản nháp chưa lưu và các chỉnh sửa sẽ mất. Quay lại form soạn yêu cầu mới?",
        confirmLabel: "Bỏ bản nháp",
        danger: true,
        onConfirm: reset,
      });
      return;
    }
    reset();
  };

  const handleSave = async () => {
    if (!draft || saving) return;
    const problem = validateDraftForSave(draft);
    if (problem) {
      setError(problem);
      showToast?.(problem, "error");
      return;
    }
    setError("");
    setSaving(true);
    try {
      await lessonService.create(buildSavePayload(draft, bindings));
      showToast?.("Đã lưu bài học vào danh sách — mở bài để soạn tiếp hoặc xuất bản.", "success");
      navigate("/dashboard/ai-lesson-creator");
    } catch (e) {
      setError(e?.message || "Không lưu được bài học. Hãy thử lại.");
    } finally {
      setSaving(false);
    }
  };

  const fieldWrapClass = (elId) =>
    `studio-ai-lesson-generator__field-wrap ${focusElId === elId ? "studio-ai-lesson-generator__field-wrap--2 admin-bg-surface" : ""}`;

  return (
    <div>
      <div className="studio-ai-lesson-generator__layout--2 admin-flex-row">
        <Button variant="ghost" onClick={() => navigate("/dashboard/ai-lesson-creator")} className="studio-ai-lesson-generator__ghost-button">
          <ArrowLeft className="studio-ai-lesson-generator__arrow-left" /> Danh sách bài học
        </Button>
        <div className="studio-ai-lesson-generator__block--2 admin-flex-grow admin-min-width-zero">
          <h1 className="studio-ai-lesson-generator__title admin-flex-row">
            <Sparkles className="studio-ai-lesson-generator__sparkles" /> Tạo bài học với AI
          </h1>
          <p className="studio-ai-lesson-generator__text--4 admin-muted-text">
            AI soạn bản nháp hoàn chỉnh kèm mô phỏng tương tác — bản xem trước hiện toàn bộ các trang xếp dọc như học sinh sẽ học, bấm vào phần tử bất kỳ trong bản xem trước để sửa, rồi lưu vào danh sách bài học.
          </p>
        </div>
        {draft && (
          <div className="studio-ai-lesson-generator__layout--3 admin-flex-row">
            <Button variant="ghost" onClick={handleRegenerate} disabled={generating} className="studio-ai-lesson-generator__ghost-button">
              <RotateCcw className="studio-ai-lesson-generator__rotate-ccw" /> Tạo lại
            </Button>
            <Button variant="primary" onClick={handleSave} disabled={saving || generating} className="studio-ai-lesson-generator__primary-button">
              <Save className="studio-ai-lesson-generator__save" /> {saving ? "Đang lưu…" : "Lưu vào danh sách bài học"}
            </Button>
          </div>
        )}
      </div>

      {error && (
        <div className="studio-ai-lesson-generator__panel--2 admin-bg-surface">
          {error}
        </div>
      )}

      <div className="studio-ai-lesson-generator__grid">
        {/* ── Panel trái: form nhập / trình sửa cấu trúc (sticky ở màn hình rộng) ── */}
        <section className="studio-ai-lesson-generator__section note-card">
          {!draft ? (
            <div>
              <span className="studio-field-label">Môn học</span>
              {subjects.length > 0 ? (
                <Select
                  value={form.subject}
                  onChange={(v) => setForm((f) => ({ ...f, subject: v }))}
                  options={subjects.map((s) => ({ value: s.name, label: s.name }))}
                />
              ) : (
                <Input variant="plain" eventChange className="studio-field" value={form.subject}
                  onChange={(e) => setForm((f) => ({ ...f, subject: e.target.value }))}
                  placeholder="VD: Toán" />
              )}

              <span className="studio-field-label">Cấp học</span>
              <Select
                value={String(form.grade)}
                onChange={(v) => setForm((f) => ({ ...f, grade: Number(v) || 3 }))}
                options={[1, 2, 3, 4, 5].map((g) => ({ value: String(g), label: `Lớp ${g}` }))}
              />

              <span className="studio-field-label">Độ dài bài học</span>
              <div className="studio-ai-lesson-generator__grid--2">
                {LENGTH_OPTIONS.map((opt) => (
                  <Button key={opt.id} type="button"
                    onClick={() => setForm((f) => ({ ...f, length: opt.id }))}
                    className={`studio-ai-lesson-generator__button ${
                      form.length === opt.id
                        ? "studio-ai-lesson-generator__button--2 admin-bg-surface"
                        : "studio-ai-lesson-generator__button--3 admin-panel-surface admin-bg-surface"
                    }`}>
                    <span className="studio-ai-lesson-generator__text--5">{opt.label}</span>
                    <span className="studio-ai-lesson-generator__text--6 admin-muted-text">{opt.hint}</span>
                  </Button>
                ))}
              </div>

              <span className="studio-field-label">Bạn muốn AI soạn bài gì?</span>
              <Input type="textarea" variant="plain" eventChange className="studio-field" rows={6} value={form.prompt}
                onChange={(e) => setForm((f) => ({ ...f, prompt: e.target.value }))}
                placeholder="VD: Soạn bài về phép nhân với số có một chữ số, nhiều ví dụ gần gũi, câu hỏi kiểm tra ở mức vừa…" />
              <div className="studio-ai-lesson-generator__layout--4 admin-flex-row">
                {PROMPT_SUGGESTIONS.map((s) => (
                  <Button key={s} type="button"
                    onClick={() => setForm((f) => ({ ...f, prompt: s }))}
                    className="studio-ai-lesson-generator__button--4 admin-muted-text admin-panel-surface admin-bg-surface admin-pill">
                    {s}
                  </Button>
                ))}
              </div>

              <Button variant="primary" onClick={doGenerate} disabled={generating}
                className="studio-ai-lesson-generator__primary-button--2">
                <Sparkles className="studio-ai-lesson-generator__sparkles--2" /> {generating ? "AI đang soạn bài…" : "✨ Tạo bài học với AI"}
              </Button>
              <p className="studio-ai-lesson-generator__text--7 admin-muted-text">
                Bài AI soạn chỉ là bản nháp — bạn xem trước, chỉnh sửa rồi mới lưu. Nội dung chưa kiểm chứng, hãy đọc lại trước khi xuất bản cho học sinh.
              </p>
            </div>
          ) : (
            <div>
              <div className="studio-ai-lesson-generator__layout--5 admin-flex-row">
                <h2 className="studio-ai-lesson-generator__section-title admin-flex-grow">Chỉnh sửa bản nháp</h2>
                <Button variant="ghost" onClick={handleBackToForm} className="studio-ai-lesson-generator__ghost-button">
                  <FileText className="studio-ai-lesson-generator__file-text" /> Soạn yêu cầu mới
                </Button>
              </div>
              <p className="studio-ai-lesson-generator__text--8 admin-muted-text">
                Mẹo: bấm vào bất kỳ phần tử nào trong bản xem trước bên phải để nhảy tới đúng chỗ sửa của phần tử đó.
              </p>

              <span className="studio-field-label">Tiêu đề bài học</span>
              <Input variant="plain" eventChange className="studio-field" value={draft.title}
                onChange={(e) => setMetaField("title", e.target.value)} maxLength={200} />

              <div className="studio-ai-lesson-generator__grid--3">
                <div>
                  <span className="studio-field-label">Môn học</span>
                  <Select variant="plain" eventChange className="studio-field" value={draft.subjectId || ""}
                    onChange={(e) => setMetaField("subjectId", e.target.value || null)}>
                    <option value="">— Chưa phân môn —</option>
                    {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </Select>
                </div>
                <div>
                  <span className="studio-field-label">Lớp</span>
                  <Select variant="plain" eventChange className="studio-field" value={draft.grade ?? ""}
                    onChange={(e) => setMetaField("grade", e.target.value === "" ? null : Number(e.target.value))}>
                    <option value="">Chưa phân lớp</option>
                    {[1, 2, 3, 4, 5].map((g) => <option key={g} value={g}>Lớp {g}</option>)}
                  </Select>
                </div>
              </div>

              <span className="studio-field-label">Mô tả</span>
              <Input variant="plain" eventChange className="studio-field" value={draft.description || ""}
                onChange={(e) => setMetaField("description", e.target.value)} maxLength={2000} />

              <span className="studio-field-label">Mục tiêu học tập (mỗi mục tiêu một dòng)</span>
              <Input type="textarea" variant="plain" eventChange className="studio-field" rows={3} value={(draft.objectives||[]).join("\n")}
                onChange={(e) => setMetaField("objectives", e.target.value.split("\n").map(x=>x.trim()).filter(Boolean))} />

              {bindings.sections.map((s, i) => {
                const headingEl = s.headingElId ? findElement(draft, s.headingElId) : null;
                const hookEl = s.hookElId ? findElement(draft, s.hookElId) : null;
                const contentEl = s.contentElId ? findElement(draft, s.contentElId) : null;
                const exampleEl = s.exampleElId ? findElement(draft, s.exampleElId) : null;
                const takeawayEl = s.takeawayElId ? findElement(draft, s.takeawayElId) : null;
                return (
                  <div key={s.pageId} className="studio-ai-lesson-generator__panel--3 admin-bg-surface">
                    <p className="studio-ai-lesson-generator__text--9">Phần {i + 1}</p>
                    {headingEl && (
                      <div className={fieldWrapClass(s.headingElId)}>
                        <span className="studio-field-label">Tiêu đề phần</span>
                        <Input variant="plain" eventChange className="studio-field" ref={refFor(s.headingElId)} value={headingEl.props?.text || ""}
                          onChange={(e) => setElementText(s.headingElId, e.target.value)} maxLength={200} />
                      </div>
                    )}
                    {hookEl && (
                      <div className={fieldWrapClass(s.hookElId)}>
                        <span className="studio-field-label">Câu dẫn nhập (xoá trắng nếu không cần)</span>
                        <Input type="textarea" variant="plain" eventChange className="studio-field" ref={refFor(s.hookElId)} rows={2} value={hookEl.props?.text || ""}
                          onChange={(e) => setElementText(s.hookElId, e.target.value)} />
                      </div>
                    )}
                    {contentEl && (
                      <div className={fieldWrapClass(s.contentElId)}>
                        <span className="studio-field-label">Nội dung</span>
                        <Input type="textarea" variant="plain" eventChange className="studio-field" ref={refFor(s.contentElId)} rows={6} value={contentEl.props?.text || ""}
                          onChange={(e) => setElementText(s.contentElId, e.target.value)} />
                      </div>
                    )}
                    {exampleEl && (
                      <div className={fieldWrapClass(s.exampleElId)}>
                        <span className="studio-field-label">Ví dụ minh hoạ (xoá trắng nếu không cần)</span>
                        <Input type="textarea" variant="plain" eventChange className="studio-field" ref={refFor(s.exampleElId)} rows={3} value={exampleEl.props?.text || ""}
                          onChange={(e) => setElementText(s.exampleElId, e.target.value)} />
                      </div>
                    )}
                    {takeawayEl && (
                      <div className={fieldWrapClass(s.takeawayElId)}>
                        <span className="studio-field-label">Điểm cần ghi nhớ (xoá trắng nếu không cần)</span>
                        <Input type="textarea" variant="plain" eventChange className="studio-field" ref={refFor(s.takeawayElId)} rows={2} value={takeawayEl.props?.text || ""}
                          onChange={(e) => setElementText(s.takeawayElId, e.target.value)} />
                      </div>
                    )}
                  </div>
                );
              })}

              {bindings.simulations.map((sim, i) => {
                const el = findElement(draft, sim.elId);
                if (!el) return null;
                const p = el.props || {};
                return (
                  <div key={sim.elId} ref={refForCard(sim.elId)}
                    className={`studio-ai-lesson-generator__panel--4 admin-bg-surface ${
                      selectedElId === sim.elId ? "studio-ai-lesson-generator__panel--5" : "studio-ai-lesson-generator__panel--6"
                    }`}>
                    <p className="studio-ai-lesson-generator__text--10 admin-flex-row">
                      <FlaskConical className="studio-ai-lesson-generator__flask-conical--2" /> Mô phỏng {bindings.simulations.length > 1 ? i + 1 : ""}
                      <span className="studio-ai-lesson-generator__text--11 admin-muted-text">— nằm ở trang riêng ngay sau phần của nó, bấm từng bước ngay trong bản xem trước</span>
                    </p>
                    <span className="studio-field-label">Tiêu đề mô phỏng</span>
                    <Input variant="plain" eventChange className="studio-field" value={p.title || ""}
                      onChange={(e) => setSimulationProps(sim.elId, { title: e.target.value })} maxLength={120} />
                    <span className="studio-field-label">Giới thiệu (có thể để trống)</span>
                    <Input variant="plain" eventChange className="studio-field" value={p.intro || ""}
                      onChange={(e) => setSimulationProps(sim.elId, { intro: e.target.value })} maxLength={300} />
                    <span className="studio-field-label">Các bước mô phỏng (mỗi dòng một bước, từ 2 đến 5 bước)</span>
                    <Input type="textarea" variant="plain" eventChange className="studio-field" rows={5}
                      value={(Array.isArray(p.steps) ? p.steps : []).join("\n")}
                      onChange={(e) => setSimulationProps(sim.elId, { steps: e.target.value.split("\n") })} />
                    {p.visual && (
                      <p className="studio-ai-lesson-generator__text--12 admin-muted-text">
                        Hình minh hoạ: {p.visual.kind === "fraction"
                          ? `thanh phân số ${p.visual.numerator}/${p.visual.denominator}`
                          : p.visual.kind === "numberline"
                            ? `trục số từ ${p.visual.from} đến ${p.visual.to}, đích ${p.visual.highlight}`
                            : `${p.visual.groups} nhóm × ${p.visual.perGroup} vật`}
                        {" "}(AI tạo sẵn theo nội dung bài — sửa số liệu trong Studio sau khi lưu nếu cần).
                      </p>
                    )}
                  </div>
                );
              })}

              {bindings.summary?.textElId && (() => {
                const summaryEl = findElement(draft, bindings.summary.textElId);
                return summaryEl ? (
                  <div className={`studio-ai-lesson-generator__panel--3 admin-bg-surface ${fieldWrapClass(bindings.summary.textElId)}`}>
                    <span className="studio-field-label">Tổng kết bài học (trang cuối phần nội dung)</span>
                    <Input type="textarea" variant="plain" eventChange className="studio-field" ref={refFor(bindings.summary.textElId)} rows={4}
                      value={summaryEl.props?.text || ""}
                      onChange={(e) => setElementText(bindings.summary.textElId, e.target.value)} />
                  </div>
                ) : null;
              })()}

              {bindings.quiz.length > 0 && (
                <div className="studio-ai-lesson-generator__block--3">
                  <p className="studio-ai-lesson-generator__text--9">
                    Câu hỏi kiểm tra ({bindings.quiz.length} câu)
                  </p>
                  {bindings.quiz.map((q, qi) => {
                    const el = findElement(draft, q.elId);
                    if (!el) return null;
                    const p = el.props || {};
                    return (
                      <div key={q.elId} ref={refForCard(q.elId)}
                        className={`studio-ai-lesson-generator__panel--7 admin-bg-surface ${
                          selectedElId === q.elId ? "studio-ai-lesson-generator__panel--8" : "studio-ai-lesson-generator__panel--6"
                        }`}>
                        <span className="studio-field-label">Câu {qi + 1}</span>
                        <Input type="textarea" variant="plain" eventChange className="studio-field" rows={2} value={p.prompt || ""}
                          onChange={(e) => setQuestionProps(q.elId, { prompt: e.target.value })} />
                        <div className="studio-ai-lesson-generator__block--4">
                          {(p.options || []).map((opt, oi) => (
                            <label key={opt.id} className="studio-ai-lesson-generator__label admin-flex-row">
                              <Input variant="plain" eventChange type="radio" name={`correct-${q.elId}`} checked={p.correctAnswer === opt.id}
                                onChange={() => setQuestionProps(q.elId, { correctAnswer: opt.id })}
                                className="studio-ai-lesson-generator__field" />
                              <span className="studio-ai-lesson-generator__text--13 admin-muted-text">{LETTERS[oi]}</span>
                              <Input variant="plain" eventChange className="studio-ai-lesson-generator__field--2 admin-flex-grow studio-field" value={opt.content}
                                onChange={(e) => setOptionContent(q.elId, opt.id, e.target.value)} maxLength={500} />
                            </label>
                          ))}
                        </div>
                        <span className="studio-field-label">Giải thích đáp án</span>
                        <Input variant="plain" eventChange className="studio-field" value={p.explanation || ""}
                          onChange={(e) => setQuestionProps(q.elId, { explanation: e.target.value })} maxLength={1000} />
                      </div>
                    );
                  })}
                  <p className="studio-ai-lesson-generator__text--14 admin-muted-text">Chọn nút tròn bên trái phương án để đặt đáp án đúng.</p>
                </div>
              )}
            </div>
          )}
        </section>

        {/* ── Panel phải: bản xem trước DỌC — mọi trang hiện cùng lúc ── */}
        <section>
          {meta?.warnings?.length > 0 && draft && (
            <div className="studio-ai-lesson-generator__panel--9 admin-muted-text admin-bg-surface admin-accent-surface">
              <ul className="studio-ai-lesson-generator__list">
                {meta.warnings.map((w) => <li key={w}>{w}</li>)}
              </ul>
            </div>
          )}
          {generating ? (
            <div className="studio-ai-lesson-generator__panel--10 admin-flat-shadow admin-bg-surface" aria-label="AI đang soạn bài">
              <div className="studio-ai-lesson-generator__panel--11 admin-bg-surface admin-accent-surface" />
              <div className="studio-ai-lesson-generator__block--5">
                <div className="studio-ai-lesson-generator__panel--12 admin-bg-surface admin-accent-surface" />
                <div className="studio-ai-lesson-generator__panel--13 admin-bg-surface admin-accent-surface" />
                <div className="studio-ai-lesson-generator__panel--14 admin-bg-surface admin-accent-surface" />
                <div className="studio-ai-lesson-generator__panel--15 admin-bg-surface admin-accent-surface" />
              </div>
              <div className="studio-ai-lesson-generator__panel--16 admin-bg-surface admin-accent-surface" />
              <div className="studio-ai-lesson-generator__block--6">
                <div className="studio-ai-lesson-generator__panel--17 admin-bg-surface admin-accent-surface" />
                <div className="studio-ai-lesson-generator__panel--18 admin-bg-surface admin-accent-surface" />
              </div>
              <p className="studio-ai-lesson-generator__text--15 admin-muted-text">AI đang soạn bài, thường mất vài chục giây…</p>
            </div>
          ) : draft ? (
            <>
              <VerticalPreview
                key={draftVersion}
                draft={draft}
                selectedElId={selectedElId}
                onElementClick={handlePreviewElementClick}
              />
              {meta && (
                <p className="studio-ai-lesson-generator__text--16 admin-muted-text">
                  Bản nháp: {meta.sections ?? bindings.sections.length} phần nội dung
                  {(meta.simulations ?? bindings.simulations.length) > 0
                    ? ` · ${meta.simulations ?? bindings.simulations.length} mô phỏng tương tác`
                    : ""}
                  {" "}· {meta.generatedQuestions ?? bindings.quiz.length} câu kiểm tra
                  {meta.droppedQuestions > 0 ? ` · ${meta.droppedQuestions} câu bị AI trả sai định dạng đã được loại` : ""}
                  {meta.droppedSimulations > 0 ? ` · ${meta.droppedSimulations} mô phỏng bị AI trả sai cấu trúc đã được loại` : ""}.
                  Toàn bộ {draft.pages?.length || 0} trang đang hiện ở trên — cuộn xuống để xem hết, bấm vào phần tử bất kỳ để sửa nhanh.
                </p>
              )}
            </>
          ) : (
            <div className="studio-ai-lesson-generator__layout--6 admin-flat-shadow admin-flex-row admin-bg-surface">
              <Sparkles className="studio-ai-lesson-generator__sparkles--3" />
              <p className="studio-ai-lesson-generator__text--17">Bản xem trước sẽ hiện ở đây</p>
              <p className="studio-ai-lesson-generator__text--18 admin-muted-text">
                Chọn môn học, lớp và mô tả bài bạn muốn soạn ở panel bên trái, rồi bấm
                “✨ Tạo bài học với AI”. Bản nháp hiện ra đầy đủ mọi trang xếp dọc, đúng như học sinh sẽ học.
              </p>
            </div>
          )}
        </section>
      </div>

      <ConfirmModal {...confirmProps} />
    </div>
  );
}
