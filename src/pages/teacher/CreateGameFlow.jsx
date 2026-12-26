import { Fragment, useMemo, useEffect, useState, useCallback, useRef } from 'react'
import { AlertTriangle, ArrowDown, ArrowUp, Check, ClipboardList, GraduationCap, Settings, SquarePen, Star, Timer, X } from 'lucide-react'
import { gameService, questionService, uid } from '../../services/api.js'
import { THEMES } from '../../lib/setupConstants.js'
import { useTemplates, useSubjects, useSubjectOptions, useCategories, useTemplateHtml } from '../../lib/hooks.js'
import { emptyQuestion } from '../../lib/utils.js'
import { rangeAll } from '../../lib/rangePagination.js'
import { PrimaryButton, GhostButton, IconButton, Loader, Modal } from '../../components/ui'
import Field, { TemplateThumb } from '../../components/fields.jsx'
import QuestionImportModal from './QuestionImportModal.jsx'
import AiQuestionPanel from '../../components/AiQuestionPanel.jsx'
import { navigate } from '../../lib/router.js'
import { injectGameConfig } from '../../games/_shared/injectGameConfig.js'
import {
  SCHEMA_VERSION,
  buildConfigPayload,
  defaultValuesFor,
  getGameDef,
  listGameDefs,
  matchGameDef,
  normalizeValues,
  readGameConfig,
  validateValues,
} from '../../games/_shared/gameConfigSchema.js'

const ALL_STEPS = [
  { id: "template", label: "Chọn mẫu" },
  { id: "info", label: "Nhập thông tin" },
  { id: "questions", label: "Câu hỏi" },
  { id: "customize", label: "Tùy chỉnh" },
  { id: "preview", label: "Xem trước" },
];

export default function CreateGameFlow({ gameId, onDone, onCancel, showToast }) {
  const [loading, setLoading] = useState(!!gameId);
  const [stepIdx, setStepIdx] = useState(0);
  const [refreshKey, setRefreshKey] = useState(0);
  const [form, setForm] = useState({ name: "", description: "", subject: "", subjectId: null, topic: "", templateId: null, theme: "gold", status: "draft", gameMode: "quiz" });
  const [questions, setQuestions] = useState([]);
  const [savingStatus, setSavingStatus] = useState(null);
  const [configKey, setConfigKey] = useState(null);
  const [loadedConfig, setLoadedConfig] = useState(null);
  const keyTouchedRef = useRef(false);
  const templates = useTemplates(refreshKey);
  const subjects = useSubjects(refreshKey);
  const subjectOptions = useSubjectOptions(refreshKey);
  const categories = useCategories(refreshKey);

  const selectedTemplate = useMemo(() => templates.find(t => t._id === form.templateId), [templates, form.templateId]);
  const isPlayToWin = selectedTemplate?.type === "play-to-win";
  const playMode = selectedTemplate?.playMode || "solo";
  // quiz = dùng câu hỏi trong DB · custom = game tự sinh từ JSON config
  const gameMode = form.gameMode === "custom" ? "custom" : "quiz";
  const isCustomGame = gameMode === "custom";

  // Cấu hình sẽ gửi lên API: giữ nguyên dữ liệu đã chỉnh nếu khoá không đổi,
  // còn đổi khoá (hoặc tạo game mới) thì lấy bộ mặc định của game đó.
  const configPayload = useMemo(() => {
    if (!configKey) return null;
    const saved = readGameConfig(loadedConfig);
    if (saved.key === configKey && Object.keys(saved.values || {}).length) {
      return { key: configKey, schemaVersion: saved.schemaVersion || SCHEMA_VERSION, values: normalizeValues(configKey, saved.values) };
    }
    return buildConfigPayload(configKey, defaultValuesFor(configKey));
  }, [configKey, loadedConfig]);

  const configDef = useMemo(() => getGameDef(configKey), [configKey]);
  const configIssues = useMemo(() => (configPayload ? validateValues(configKey, configPayload.values) : []), [configKey, configPayload]);
  const configErrorCount = configIssues.filter(i => i.level === "error").length;

  const pickConfigKey = useCallback((nextKey) => {
    keyTouchedRef.current = true;
    setConfigKey(nextKey || null);
  }, []);

  // Tự nhận diện loại cấu hình theo template (trừ khi giáo viên đã chọn tay)
  useEffect(() => {
    if (!selectedTemplate) return;
    const detected = matchGameDef({ template: selectedTemplate })?.key || null;
    if (!keyTouchedRef.current) setConfigKey(detected);
  }, [selectedTemplate]);

  const steps = useMemo(() => {
    // play-to-win và game custom đều không dùng bước "Câu hỏi"
    if (isPlayToWin || isCustomGame) return ALL_STEPS.filter(s => s.id !== "questions");
    return ALL_STEPS;
  }, [isPlayToWin, isCustomGame]);

  useEffect(() => {
    setRefreshKey(k => k + 1);
    if (!gameId) return;
    (async () => {
      const g = await gameService.get(gameId);
      if (g) {
        const tid = g.templateId ? (typeof g.templateId === "string" ? g.templateId : g.templateId?.$oid || g.templateId) : null;
        setForm({ name: g.name || g.title || "", description: g.description, subject: g.subject, subjectId: g.subjectId || null, topic: g.topic, templateId: tid, theme: g.theme || "gold", status: g.status || "draft", gameMode: g.gameMode || "quiz" });
        setLoadedConfig(g.config || null);
        const savedKey = readGameConfig(g.config).key;
        if (savedKey) { keyTouchedRef.current = true; setConfigKey(savedKey); }
        setStepIdx(1);
      }
      // Wizard sửa CẢ bộ câu hỏi của game → from/to "lấy tất cả".
      const res = await questionService.listByGame(gameId, rangeAll());
      const qs = res.items;
      setQuestions(qs.length ? qs : [emptyQuestion()]);
      setLoading(false);
    })();
  }, [gameId]);

  useEffect(() => { if (!gameId && questions.length === 0) setQuestions([emptyQuestion()]); }, []);

  useEffect(() => {
    if (isPlayToWin && stepIdx >= 2) setStepIdx(1);
  }, [isPlayToWin]);

  const step = steps[stepIdx];
  const canNext = useMemo(() => {
    if (step.id === "template") return !!form.templateId;
    if (step.id === "info") return form.name.trim().length > 2 && form.topic.trim().length > 1;
    if (step.id === "questions") return questions.length > 0 && questions.every(q => {
      if (!q.content.trim()) return false;
      if (q.inputMode === "input") return !!q.correctAnswer && String(q.correctAnswer).trim().length > 0;
      return q.correctAnswer && q.options.every(o => o.content.trim());
    });
    return true;
  }, [step, form, questions]);

  const persist = async (statusOverride) => {
    const status = statusOverride || form.status || "draft";
    setSavingStatus(status);
    let id = gameId;
    // Gửi cả subjectId lẫn subject (tên tương ứng) để tương thích ngược:
    // ưu tiên môn đang chọn theo id, rồi khớp theo tên; tên lạ không có
    // trong danh sách môn thì giữ nguyên tên và subjectId = null.
    const pickedSubject = subjectOptions.find(s => s.id === form.subjectId)
      || subjectOptions.find(s => s.name === form.subject)
      || null;
    const subjectName = pickedSubject ? pickedSubject.name : (form.subject || (subjects[0] || ""));
    const payload = {
      ...form,
      subject: subjectName,
      subjectId: pickedSubject ? pickedSubject.id : (subjectOptions.find(s => s.name === subjectName)?.id || null),
      status,
      type: isPlayToWin ? "play-to-win" : "play-to-learn",
      playMode,
      gameMode,
      questionsCount: gameMode === "custom" ? 0 : (isPlayToWin ? 0 : questions.length),
    };
    if (configPayload) payload.config = configPayload;
    if (id) await gameService.update(id, payload);
    else { const created = await gameService.create(payload); id = created._id?.toString() || created.id; }
    // Game custom tự sinh nội dung từ config → không lưu câu hỏi
    if (!isPlayToWin && gameMode !== "custom") await questionService.save(id, questions);
    setSavingStatus(null);
    showToast(status === "published" ? "Đã xuất bản trò chơi" : "Đã lưu bản nháp", "success");
    onDone();
  };

  if (loading) return <Loader label="Đang tải trò chơi..." />;

  return (
    <div className="edu-space-y-6">
      <div className="edu-flex edu-items-center edu-justify-between">
        <h1 className="edu-font-display edu-text-3xl edu-text-ink">{gameId ? "Chỉnh sửa trò chơi" : "Tạo trò chơi mới"}</h1>
        <button onClick={onCancel} className="edu-text-sm edu-text-8a7c63 edu-hover-text-ink">Hủy</button>
      </div>

      <Stepper steps={steps} activeIdx={stepIdx} onJump={(i) => i < stepIdx && setStepIdx(i)} />

      <div className="note-card edu-p-6 edu-md-p-8 edu-min-h-380px">
        {step.id === "template" && <StepTemplate form={form} setForm={setForm} templates={templates} categories={categories} configKey={configKey} />}
        {step.id === "info" && (
          <StepInfo
            form={form} setForm={setForm} subjectOptions={subjectOptions} templates={templates}
            configKey={configKey} onConfigKey={pickConfigKey}
            configDef={configDef} configIssues={configIssues} configErrorCount={configErrorCount}
            savedConfig={loadedConfig} gameId={gameId}
          />
        )}
        {step.id === "questions" && (
          <StepQuestions questions={questions} setQuestions={setQuestions} form={form} showToast={showToast} />
        )}
        {step.id === "customize" && <StepCustomize form={form} setForm={setForm} />}
        {step.id === "preview" && (
          <StepPreview
            form={form} questions={questions} templates={templates} isPlayToWin={isPlayToWin}
            configKey={configKey} configPayload={configPayload} configDef={configDef} configIssues={configIssues}
          />
        )}
      </div>

      <div className="edu-flex edu-items-center edu-justify-between">
        <GhostButton onClick={() => setStepIdx(i => Math.max(0, i - 1))} disabled={stepIdx === 0}>← Quay lại</GhostButton>
        <div className="edu-flex edu-gap-3">
          {step.id === "preview" ? (
            <>
              <GhostButton onClick={() => persist("draft")} disabled={savingStatus !== null}>{savingStatus === "draft" ? "Đang lưu..." : "Lưu bản nháp"}</GhostButton>
              <PrimaryButton onClick={() => persist("published")} disabled={savingStatus !== null}>{savingStatus === "published" ? "Đang xuất bản..." : "Xuất bản"}</PrimaryButton>
            </>
          ) : (
            <PrimaryButton onClick={() => setStepIdx(i => Math.min(steps.length - 1, i + 1))} disabled={!canNext}>Tiếp tục →</PrimaryButton>
          )}
        </div>
      </div>
    </div>
  );
}

function Stepper({ steps, activeIdx, onJump }) {
  return (
    <div className="edu-flex edu-items-center edu-gap-1 edu-sm-gap-2 edu-overflow-x-auto edu-pb-1">
      {steps.map((s, i) => (
        <Fragment key={s.id}>
          <button onClick={() => onJump(i)}
            className={`edu-flex edu-items-center edu-gap-2 edu-px-3 edu-py-2 edu-rounded-full edu-text-xs edu-sm-text-sm edu-whitespace-nowrap edu-font-body edu-transition
              ${i === activeIdx ? "edu-bg-ink edu-text-paper edu-font-semibold" : i < activeIdx ? "edu-bg-teal-15 edu-text-teal" : "edu-bg-ink-5 edu-text-8a7c63"}`}>
            <span className="edu-font-mono">{i + 1}</span>{s.label}
          </button>
          {i < steps.length - 1 && <div className="edu-w-4 edu-sm-w-8 edu-h-px dash-rule edu-flex-shrink-0"></div>}
        </Fragment>
      ))}
    </div>
  );
}

const CATEGORY_LABELS = {
  all: "Tất cả", adventure: "Phiêu lưu", history: "Lịch sử", science: "Khoa học",
  quiz: "Trắc nghiệm", language: "Ngôn ngữ", logic: "Tư duy", memory: "Trí nhớ",
  reflex: "Phản xạ", team: "Theo nhóm", festival: "Lễ hội", math: "Toán học",
  english: "Tiếng Anh", vietnamese: "Tiếng Việt", geography: "Địa lí",
  music: "Âm nhạc", art: "Mĩ thuật", life: "Kĩ năng sống",
  strategy: "Chiến thuật", puzzle: "Ghép hình", coding: "Lập trình",
  arcade: "Trò chơi điện tử", group: "Theo nhóm", seasonal: "Lễ hội",
};
const categoryLabel = (c) => CATEGORY_LABELS[c?.id] || c?.label || c?.id || "";

// Game có sẵn mới thêm (offline/coop) không nằm trong mẫu DB — để lối
// router thẳng từ trang Tạo để giáo viên mở chơi/kiểm tra ngay.
const READY_GAMES = [
  { name: "Mưa Phố Cổ", desc: "Truyện trinh thám phá án", route: "/offline/mua-pho-co" },
  { name: "Đảo Cá Đỏ", desc: "Câu cá · Kinh doanh", route: "/offline/dao-ca-do" },
  { name: "Trốn Tìm Cùng Nhau", desc: "Game coop trốn tìm 2 người", route: "/categories" },
  { name: "Tất cả game", desc: "Mở danh mục game học sinh đang thấy", route: "/categories" },
];

function StepTemplate({ form, setForm, templates, categories }) {
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");
  // Bỏ mẫu trùng (cùng slug hoặc cùng tên + nhóm) khỏi danh sách chọn —
  // dữ liệu seed cũ từng sinh bản trùng hiện hai thẻ giống hệt nhau.
  const uniqueTemplates = useMemo(() => {
    const seen = new Set();
    return templates.filter((t) => {
      const key = (t.slug || `${t.name}|${t.category}`).toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [templates]);
  const q = query.trim().toLowerCase();
  const list = uniqueTemplates.filter(t =>
    (filter === "all" || t.category === filter) &&
    (!q || `${t.name} ${t.description || ""}`.toLowerCase().includes(q)));
  const orderedCategories = [...categories].sort((a, b) =>
    (a.id === "all" ? -1 : b.id === "all" ? 1 : 0));
  return (
    <div>
      <h2 className="edu-font-display edu-text-xl edu-text-ink edu-mb-1">Chọn mẫu trò chơi</h2>
      <p className="edu-text-sm edu-text-8a7c63 edu-mb-4">Mỗi mẫu mang một cách chơi khác nhau — chọn mẫu phù hợp với nội dung ôn tập của bạn.</p>
      <div className="edu-mb-5">
        <p className="edu-text-xs edu-font-bold edu-text-8a7c63 edu-uppercase edu-tracking-wide edu-mb-2">Game có sẵn mới — mở chơi ngay</p>
        <div className="edu-grid edu-sm-grid-cols-2 edu-gap-3">
          {READY_GAMES.map(g => (
            <button key={g.name} type="button" onClick={() => navigate(g.route)}
              className="edu-text-left edu-px-4 edu-py-3 edu-rounded-2xl edu-border edu-border-teal-30 edu-bg-teal-5 edu-hover-border-teal-60 edu-transition">
              <span className="edu-font-display edu-text-sm edu-text-ink">{g.name}</span>
              <span className="edu-block edu-text-xs edu-text-8a7c63 edu-mt-0-5-f8e47d">{g.desc} →</span>
            </button>
          ))}
        </div>
      </div>
      <input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Tìm mẫu trò chơi theo tên…"
        className="edu-w-full note-card edu-px-4 edu-py-2-5 edu-text-sm edu-border-ink-10 edu-focus-border-ticket edu-mb-4"
      />
      {templates.length === 0 ? (
        <div className="edu-py-10 edu-text-center edu-text-sm edu-text-8a7c63">Đang tải mẫu trò chơi...</div>
      ) : (
        <>
      <div className="edu-flex edu-flex-wrap edu-gap-2 edu-mb-6">
        {orderedCategories.map(c => (
          <button key={c.id} onClick={() => setFilter(c.id)}
            className={`edu-px-3-5 edu-py-1-5 edu-rounded-full edu-text-xs edu-font-body edu-border edu-transition ${filter === c.id ? "edu-bg-ink edu-text-paper edu-border-ink" : "edu-border-ink-15 edu-text-ink-70 edu-hover-border-ink-35"}`}>
            {categoryLabel(c)}
          </button>
        ))}
      </div>
      {list.length === 0 && (
        <div className="edu-py-10 edu-text-center edu-text-sm edu-text-8a7c63">Không có mẫu nào khớp — thử xoá từ khoá hoặc chọn nhóm khác.</div>
      )}
      <div className="edu-grid edu-sm-grid-cols-2 edu-gap-4">
        {list.map(t => {
          const tplConfig = matchGameDef({ template: t });
          // Template chưa published (draft/inactive) KHÔNG chọn được để tạo
          // game mới — NGOẠI TRỪ template đang gắn với game đang sửa: vẫn cho
          // giữ nguyên kèm ghi chú, tránh phá game cũ khi sửa field khác.
          const isCurrent = form.templateId === t._id;
          const locked = t.status !== "published" && !isCurrent;
          const statusLabel = t.status === "inactive" ? "Đã tắt" : t.status === "draft" ? "Bản nháp" : null;
          return (
          <button key={t._id} disabled={locked} onClick={() => { if (!locked) setForm(f => ({ ...f, templateId: t._id })); }}
            className={`edu-text-left edu-p-5 edu-rounded-2xl edu-border-2 edu-transition edu-flex edu-gap-4 edu-items-start
              ${isCurrent ? "edu-border-ticket edu-bg-ticket-5" : "edu-border-ink-10 edu-hover-border-ink-25"}
              ${locked ? "edu-opacity-50 edu-cursor-not-allowed edu-hover-border-ink-10" : ""}`}>
            <TemplateThumb thumbnail={t.thumbnail} name={t.name} ring={t.ring} size={48} />
            <div className="edu-min-w-0-179d12">
              <h3 className="edu-font-display edu-text-base edu-text-ink">{t.name}</h3>
              <p className="edu-text-sm edu-text-8a7c63 edu-mt-1-cc2c9a">{t.description}</p>
              <div className="edu-flex edu-flex-wrap edu-items-center edu-gap-2 edu-mt-2-2c9310">
                <span className="edu-inline-block edu-text-10px edu-font-semibold edu-text-b7a987">{CATEGORY_LABELS[t.category] || t.category}</span>
                {statusLabel && (
                  <span className={`edu-inline-flex edu-items-center edu-text-10px edu-font-mono edu-px-1-5 edu-py-0-5 edu-rounded ${t.status === "inactive" ? "edu-bg-ink-10 edu-text-ink-50" : "edu-bg-gold-15 edu-text-8a6a10"}`}>
                    {statusLabel}
                  </span>
                )}
                {tplConfig && (
                  <span className="edu-inline-flex edu-items-center edu-gap-1 edu-text-10px edu-font-mono edu-px-1-5 edu-py-0-5 edu-rounded edu-bg-teal-10 edu-text-teal">
                    <Settings className="edu-w-3 edu-h-3" /> {tplConfig.icon} {tplConfig.name}
                  </span>
                )}
              </div>
              {isCurrent && t.status !== "published" && (
                <p className="edu-text-11px edu-text-8a6a10 edu-mt-1-5">Mẫu hiện tại (đã tắt/chưa xuất bản) — giữ nguyên cho game này</p>
              )}
            </div>
          </button>
          );
        })}
      </div>
        </>
      )}
    </div>
  );
}

const inputCls = "edu-w-full note-card edu-px-4 edu-py-2-5 edu-text-sm edu-border-ink-10 edu-focus-border-ticket";

function StepInfo({ form, setForm, subjectOptions, templates, configKey, onConfigKey, configDef, configIssues, configErrorCount, savedConfig, gameId }) {
  const currentTpl = templates.find(t => t._id === form.templateId);
  const defs = listGameDefs();
  const savedKey = readGameConfig(savedConfig).key;
  const savedValues = readGameConfig(savedConfig).values || {};
  const listCount = (configDef?.lists || []).length;
  const settingCount = (configDef?.settings || []).length;
  const gameMode = form.gameMode === "custom" ? "custom" : "quiz";
  const isCustomGame = gameMode === "custom";
  const onForm = (key, val) => setForm(f => ({ ...f, [key]: val }));
  return (
    <div>
      <h2 className="edu-font-display edu-text-xl edu-text-ink edu-mb-6">Nhập thông tin trò chơi</h2>

      {templates.length > 0 && (
        <div className="edu-mb-6">
          <Field label="Mẫu trò chơi" hint="Đổi mẫu sẽ thay đổi cách chơi của trò chơi này">
            <select
              className={inputCls}
              value={form.templateId || ""}
              onChange={e => setForm(f => ({ ...f, templateId: e.target.value || null }))}
            >
              <option value="">— Chọn mẫu —</option>
              {templates.map(t => (
                <option key={t._id} value={t._id}>
                  {t.name} ({t.type === "play-to-win" ? "chơi để thắng" : "học qua chơi"})
                </option>
              ))}
            </select>
          </Field>
          {currentTpl?.htmlUrl && (
            <p className="edu-text-xs edu-text-teal edu-mt-1-5 edu-inline-flex edu-items-center edu-gap-1"><Check className="edu-w-3-5 edu-h-3-5" /> Mẫu này có giao diện chơi riêng (v{currentTpl.version || 1})</p>
          )}
          {currentTpl?.playMode === "classroom" && (
            <p className="edu-text-xs edu-text-ticket edu-mt-1-5 edu-font-semibold edu-inline-flex edu-items-center edu-gap-1"><GraduationCap className="edu-w-3-5 edu-h-3-5" /> Chế độ lớp học — giáo viên điều khiển, học sinh lên chơi</p>
          )}
          <div className="edu-mt-4">
            <Field
              label="Nguồn nội dung game"
              hint="Quiz dùng bộ câu hỏi trong DB. Game tự chơi (custom) nhận JSON cấu hình và tự sinh câu hỏi — không cần nhập câu hỏi."
            >
              <select className={inputCls} value={gameMode} onChange={e => onForm?.("gameMode", e.target.value)}>
                <option value="quiz">Quiz — dùng câu hỏi trong DB</option>
                <option value="custom">Game tự chơi — nhận JSON cấu hình</option>
              </select>
            </Field>
            {isCustomGame && (
              <p className="edu-text-xs edu-text-teal edu-mt-1-5 edu-inline-flex edu-items-start edu-gap-1">
                <Check className="edu-w-3-5 edu-h-3-5 edu-shrink-0 edu-mt-0-5-f8e47d" />
                <span>Game sẽ nhận <code>config</code> trong <code>init</code> và tự sinh nội dung. Bước "Câu hỏi" sẽ bỏ qua.</span>
              </p>
            )}
          </div>
        </div>
      )}

      {templates.length > 0 && currentTpl?.htmlUrl && (
        <div className="edu-mb-6 edu-p-4 edu-rounded-2xl edu-bg-ink-0-03 edu-border edu-border-ink-10">
          <Field
            label="Loại cấu hình game"
            hint="Chỉ game có HTML riêng mới cần cấu hình. Mỗi loại có một chuỗi JSON riêng (luật chơi, danh sách emoji/từ vựng…) lưu riêng cho game này — game khác không bị ảnh hưởng."
          >
            <select className={inputCls} value={configKey || ""} onChange={e => onConfigKey(e.target.value || null)}>
              <option value="">— Không dùng cấu hình riêng —</option>
              {defs.map(d => <option key={d.key} value={d.key}>{d.icon} {d.name}</option>)}
            </select>
          </Field>

          {!configDef && (
            <p className="edu-text-xs edu-text-8a7c63 edu-mt-2">
              Mẫu này chưa có cấu hình riêng — game sẽ chạy theo mặc định của mẫu.
            </p>
          )}

          {configDef && (
            <>
              <div className="edu-flex edu-flex-wrap edu-items-center edu-gap-2 edu-text-xs edu-font-mono edu-text-8a7c63">
                
                <span>{settingCount} luật chơi</span>
                <span>{listCount} danh sách</span>
                <span className={`edu-inline-flex edu-items-center edu-gap-1 ${configErrorCount ? "edu-text-ticket" : "edu-text-teal"}`}>
                  {configErrorCount
                    ? <><AlertTriangle className="edu-w-3 edu-h-3" /> {configErrorCount} mục chưa hợp lệ</>
                    : <><Check className="edu-w-3 edu-h-3" /> dữ liệu mặc định hợp lệ</>}
                </span>
              </div>
              {savedKey === configKey && Object.keys(savedValues).length > 0 && (
                <p className="edu-text-xs edu-text-teal edu-mt-2-2c9310 edu-inline-flex edu-items-center edu-gap-1">
                  <Check className="edu-w-3-5 edu-h-3-5" /> Giữ nguyên cấu hình đã lưu của game này ({configDef.name})
                </p>
              )}
              {configIssues.filter(i => i.level === "error").slice(0, 3).map((i, idx) => (
                <p key={idx} className="edu-text-xs edu-text-ticket edu-mt-1-cc2c9a edu-inline-flex edu-items-start edu-gap-1"><X className="edu-w-3-5 edu-h-3-5 edu-shrink-0 edu-mt-0-5-f8e47d" /> {i.message}</p>
              ))}
              <div className="edu-flex edu-flex-wrap edu-gap-2 edu-mt-3">
                {gameId ? (
                  <button
                    onClick={() => navigate("/dashboard/game-config")}
                    className="edu-text-xs edu-font-semibold edu-px-3 edu-py-1-5 edu-rounded-lg edu-bg-ink edu-text-paper edu-hover-bg-ink2"
                  >
                    Mở trang cấu hình để chỉnh chi tiết →
                  </button>
                ) : (
                  <span className="edu-text-xs edu-text-b7a987">Lưu game xong rồi bạn có thể chỉnh chi tiết ở trang “Cấu hình game”.</span>
                )}
              </div>
            </>
          )}
        </div>
      )}

      <div className="edu-grid edu-sm-grid-cols-2 edu-gap-x-6">
        <Field label="Tên trò chơi">
          <input className={inputCls} value={form.name} maxLength={80} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="Ví dụ: Ôn tập Toán lớp 3" />
        </Field>
        <Field label="Môn học">
          <select
            className={inputCls}
            value={form.subjectId || subjectOptions.find(s => s.name === form.subject)?.id || (subjectOptions[0]?.id || "")}
            onChange={e => {
              const opt = subjectOptions.find(s => s.id === e.target.value);
              setForm(f => ({ ...f, subjectId: e.target.value || null, subject: opt ? opt.name : f.subject }));
            }}
          >
            {subjectOptions.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </Field>
        <Field label="Chủ đề" hint="Chủ đề cụ thể của bài ôn tập">
          <input className={inputCls} value={form.topic} onChange={e => setForm(f => ({ ...f, topic: e.target.value }))} placeholder="Ví dụ: Phép cộng và phép trừ" />
        </Field>
        <Field label="Ngôn ngữ">
          <select className={inputCls} value={form.language || "vi"} onChange={e => setForm(f => ({ ...f, language: e.target.value }))}>
            <option value="vi">Tiếng Việt</option>
            <option value="en">Tiếng Anh</option>
          </select>
        </Field>
        <Field label="Trạng thái">
          <select className={inputCls} value={form.status || "draft"} onChange={e => setForm(f => ({ ...f, status: e.target.value }))}>
            <option value="draft">Nháp</option>
            <option value="published">Xuất bản</option>
          </select>
        </Field>
      </div>
      <Field label="Mô tả">
        <textarea className={inputCls + " edu-min-h-90px"} value={form.description} maxLength={200} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} placeholder="Mô tả ngắn gọn nội dung trò chơi..." />
      </Field>
    </div>
  );
}

function StepQuestions({ questions, setQuestions, form, showToast }) {
  const [openIdx, setOpenIdx] = useState(0);
  const [showImportModal, setShowImportModal] = useState(false);
  const [showPicker, setShowPicker] = useState(false);
  const update = (idx, patch) => setQuestions(qs => qs.map((q, i) => i === idx ? { ...q, ...patch } : q));
  const updateOption = (idx, optId, content) => setQuestions(qs => qs.map((q, i) => i !== idx ? q : { ...q, options: q.options.map(o => o.id === optId ? { ...o, content } : o) }));
  const addOption = (idx) => setQuestions(qs => qs.map((q, i) => i !== idx ? q : (q.options.length >= 4 ? q : { ...q, options: [...q.options, { id: uid("answer"), content: "" }] })));
  const removeOption = (idx, optId) => setQuestions(qs => qs.map((q, i) => {
    if (i !== idx || q.options.length <= 2) return q;
    const opts = q.options.filter(o => o.id !== optId);
    return { ...q, options: opts, correctAnswer: q.correctAnswer === optId ? null : q.correctAnswer };
  }));
  const addQuestion = () => { setQuestions(qs => [...qs, emptyQuestion()]); setOpenIdx(questions.length); };
  const removeQuestion = (idx) => { setQuestions(qs => qs.filter((_, i) => i !== idx)); setOpenIdx(0); };
  const move = (idx, dir) => setQuestions(qs => {
    const next = [...qs]; const target = idx + dir;
    if (target < 0 || target >= next.length) return qs;
    [next[idx], next[target]] = [next[target], next[idx]];
    return next;
  });

  const handlePickQuestions = (picked) => {
    const mapped = picked.map(q => {
      const newOptions = (q.options || []).map(o => ({ id: uid("answer"), content: o.content || "" }));
      let correctAnswer = null;
      if (q.correctAnswer) {
        const oldIdx = q.options.findIndex(o => o.id === q.correctAnswer);
        if (oldIdx !== -1 && newOptions[oldIdx]) correctAnswer = newOptions[oldIdx].id;
      }
      return {
        id: uid("question"),
        content: q.content || "",
        inputMode: q.inputMode || "choice",
        options: newOptions,
        correctAnswer,
        timeLimit: q.timeLimit || 15,
        points: q.points || 100,
      };
    });
    if (questions.length === 1 && questions[0].content === "") {
      setQuestions(mapped);
    } else {
      setQuestions(prev => [...prev, ...mapped]);
    }
    setOpenIdx(questions.length === 1 && questions[0].content === "" ? 0 : questions.length);
    setShowPicker(false);
  };

  return (
    <div>
      <div className="edu-flex edu-items-center edu-justify-between edu-mb-6">
        <h2 className="edu-font-display edu-text-xl edu-text-ink">Quản lý câu hỏi</h2>
        <span className="edu-text-xs edu-font-mono edu-text-8a7c63">{questions.length} câu hỏi</span>
      </div>
      <AiQuestionPanel
        form={form}
        showToast={showToast}
        onAdd={(qs) => {
          setQuestions((prev) => (prev.length === 1 && prev[0].content === "" ? qs : [...prev, ...qs]));
          setOpenIdx(questions.length === 1 && questions[0].content === "" ? 0 : questions.length);
        }}
      />
      <div className="edu-flex edu-gap-3 edu-mb-4">
        <GhostButton onClick={addQuestion} className="edu-flex-1">+ Thêm câu hỏi</GhostButton>
        <PrimaryButton onClick={() => setShowPicker(true)} className="edu-flex-1">Chọn từ câu hỏi có sẵn</PrimaryButton>
        <PrimaryButton onClick={() => setShowImportModal(true)} className="edu-flex-1">Import câu hỏi</PrimaryButton>
      </div>
      <div className="edu-space-y-3">
        {questions.map((q, idx) => {
          const isInputMode = q.inputMode === "input";
          return (
          <div key={q.id} className="edu-border edu-border-ink-10 edu-rounded-2xl edu-overflow-hidden">
            <button onClick={() => setOpenIdx(openIdx === idx ? -1 : idx)} className="edu-w-full edu-flex edu-items-center edu-justify-between edu-px-4 edu-py-3 edu-bg-ink-0-03 edu-text-left">
              <span className="edu-flex edu-items-center edu-gap-3 edu-min-w-0-179d12">
                <span className="edu-w-7 edu-h-7 edu-rounded-full edu-bg-ink edu-text-paper edu-text-xs edu-flex edu-items-center edu-justify-center edu-font-mono edu-flex-shrink-0">{idx + 1}</span>
                <span className="edu-font-body edu-text-sm edu-text-ink edu-truncate">{q.content || "Câu hỏi mới — nhấn để chỉnh sửa"}</span>
                {isInputMode && <span className="edu-text-10px edu-font-mono edu-px-1-5 edu-py-0-5 edu-rounded edu-bg-teal-15 edu-text-teal edu-flex-shrink-0">INPUT</span>}
              </span>
              <span className="edu-text-8a7c63 edu-text-xs edu-flex-shrink-0 edu-ml-2">{openIdx === idx ? "▲" : "▼"}</span>
            </button>
            {openIdx === idx && (
              <div className="edu-p-4 edu-sm-p-5 edu-border-t edu-border-ink-10 edu-space-y-4">
                <div className="edu-flex edu-items-center edu-gap-3">
                  <span className="edu-text-sm edu-font-semibold edu-text-ink">Loại câu hỏi:</span>
                  <div className="edu-flex edu-gap-2">
                    <button onClick={() => update(idx, { inputMode: "choice", correctAnswer: null })}
                      className={`edu-inline-flex edu-items-center edu-gap-1-5 edu-px-3 edu-py-1-5 edu-rounded-lg edu-text-xs edu-font-semibold edu-transition edu-border ${!isInputMode ? "edu-bg-ink edu-text-paper edu-border-ink" : "edu-border-ink-15 edu-text-ink-60 edu-hover-border-ink-35"}`}>
                      <ClipboardList className="edu-w-3-5 edu-h-3-5" /> Trắc nghiệm
                    </button>
                    <button onClick={() => update(idx, { inputMode: "input", correctAnswer: "", options: [] })}
                      className={`edu-inline-flex edu-items-center edu-gap-1-5 edu-px-3 edu-py-1-5 edu-rounded-lg edu-text-xs edu-font-semibold edu-transition edu-border ${isInputMode ? "edu-bg-teal edu-text-white edu-border-teal" : "edu-border-ink-15 edu-text-ink-60 edu-hover-border-ink-35"}`}>
                      <SquarePen className="edu-w-3-5 edu-h-3-5" /> Nhập đáp án
                    </button>
                  </div>
                </div>
                <Field label="Nội dung câu hỏi">
                  <textarea className={inputCls} value={q.content} onChange={e => update(idx, { content: e.target.value })} placeholder="Nhập câu hỏi..." />
                </Field>

                {!isInputMode ? (
                  <div>
                    <span className="edu-block edu-text-sm edu-font-semibold edu-text-ink edu-mb-2">Phương án trả lời (chọn ô tròn cho đáp án đúng)</span>
                    <div className="edu-space-y-2">
                      {q.options.map(o => (
                        <div key={o.id} className="edu-flex edu-items-center edu-gap-2">
                          <button onClick={() => update(idx, { correctAnswer: o.id })}
                            className={`edu-w-6 edu-h-6 edu-rounded-full edu-border-2 edu-flex-shrink-0 edu-flex edu-items-center edu-justify-center edu-transition ${q.correctAnswer === o.id ? "edu-bg-teal edu-border-teal edu-text-white" : "edu-border-ink-25"}`}>
                            {q.correctAnswer === o.id && <Check className="edu-w-3-5 edu-h-3-5" />}
                          </button>
                          <input className={inputCls} value={o.content} onChange={e => updateOption(idx, o.id, e.target.value)} placeholder="Nội dung đáp án" />
                          {q.options.length > 2 && <button onClick={() => removeOption(idx, o.id)} title="Xóa đáp án" className="edu-text-b7a987 edu-hover-text-ticket edu-px-1"><X className="edu-w-4 edu-h-4" /></button>}
                        </div>
                      ))}
                    </div>
                    {q.options.length < 4 && <button onClick={() => addOption(idx)} className="edu-text-sm edu-text-ticket edu-font-semibold edu-mt-2-2c9310 edu-hover-underline">+ Thêm đáp án</button>}
                  </div>
                ) : (
                  <Field label="Đáp án đúng (học sinh sẽ nhập nội dung này)">
                    <input className={inputCls} value={q.correctAnswer || ""} onChange={e => update(idx, { correctAnswer: e.target.value })} placeholder="Ví dụ: 90, 3/4, x=5..." />
                  </Field>
                )}

                <div className="edu-grid edu-grid-cols-2 edu-gap-4">
                  <Field label="Thời gian trả lời (giây)">
                    <input type="number" min={5} max={120} className={inputCls} value={q.timeLimit} onChange={e => update(idx, { timeLimit: Number(e.target.value) || 5 })} />
                  </Field>
                  <Field label="Điểm số">
                    <input type="number" min={10} step={10} className={inputCls} value={q.points} onChange={e => update(idx, { points: Number(e.target.value) || 10 })} />
                  </Field>
                </div>
                <div className="edu-flex edu-items-center edu-justify-between edu-pt-1">
                  <div className="edu-flex edu-gap-2">
                    <IconButton title="Di chuyển lên" onClick={() => move(idx, -1)}><ArrowUp /></IconButton>
                    <IconButton title="Di chuyển xuống" onClick={() => move(idx, 1)}><ArrowDown /></IconButton>
                  </div>
                  {questions.length > 1 && <button onClick={() => removeQuestion(idx)} className="edu-text-sm edu-text-ticket edu-font-semibold edu-hover-underline">Xóa câu hỏi</button>}
                </div>
              </div>
            )}
          </div>
          );
        })}
      </div>
      {showImportModal && (
        <QuestionImportModal 
          onClose={() => setShowImportModal(false)} 
          onImport={(imported) => {
            const mapped = imported.filter(q => q.status === 'valid').map(q => {
              const opts = q.answers.map(a => ({ id: uid("answer"), content: a.content, _key: a.key }));
              const correctOpt = opts.find(o => o._key === q.correctAnswer);
              return {
                id: uid("question"),
                content: q.question,
                inputMode: "choice",
                options: opts.map(({ id, content }) => ({ id, content })),
                correctAnswer: correctOpt ? correctOpt.id : null,
                timeLimit: q.time || 20,
                points: q.score || 100
              };
            });
            if (questions.length === 1 && questions[0].content === "") {
              setQuestions(mapped);
            } else {
              setQuestions(prev => [...prev, ...mapped]);
            }
          }} 
        />
      )}
      {showPicker && (
        <QuestionPickerModal
          onClose={() => setShowPicker(false)}
          onPick={handlePickQuestions}
        />
      )}
    </div>
  );
}

function QuestionPickerModal({ onClose, onPick }) {
  const [allQuestions, setAllQuestions] = useState(null);
  const [games, setGames] = useState(null);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState("");
  const [filterGame, setFilterGame] = useState("");
  const [selected, setSelected] = useState(new Set());

  useEffect(() => {
    (async () => {
      try {
        const allGames = await gameService.list();
        setGames(allGames);
        // Load questions per game to have gameId context
        const allQ = [];
        for (const g of allGames) {
          try {
            const res = await questionService.listByGame(g._id, rangeAll());
            const qs = res.items;
            if (Array.isArray(qs)) {
              qs.forEach(q => { q.gameId = g._id; });
              allQ.push(...qs);
            }
          } catch { /* skip */ }
        }
        setAllQuestions(allQ);
      } catch (e) { setError(e.message); }
    })();
  }, []);

  const gameMap = useMemo(() => {
    if (!games) return {};
    const m = {};
    for (const g of games) m[g._id] = g.name;
    return m;
  }, [games]);

  const filtered = useMemo(() => {
    if (!allQuestions) return [];
    let list = allQuestions;
    if (filterGame) list = list.filter(q => q.gameId === filterGame);
    if (search.trim()) {
      const s = search.toLowerCase();
      list = list.filter(q =>
        q.content?.toLowerCase().includes(s) ||
        q.options?.some(o => o.content?.toLowerCase().includes(s))
      );
    }
    return list;
  }, [allQuestions, search, filterGame]);

  const toggle = (id) => {
    setSelected(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };
  const toggleAll = () => {
    if (selected.size === filtered.length) setSelected(new Set());
    else setSelected(new Set(filtered.map(q => q.id)));
  };

  const handleConfirm = () => {
    const picked = allQuestions.filter(q => selected.has(q.id));
    onPick(picked);
  };

  return (
    <Modal wide open onClose={onClose}>
      <div className="edu-p-5 edu-sm-p-6 edu-space-y-4">
        <h2 className="edu-font-display edu-text-lg edu-text-ink">Chọn câu hỏi có sẵn</h2>

        <div className="edu-flex edu-flex-wrap edu-gap-3">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm nội dung câu hỏi..."
            className="edu-flex-1 edu-min-w-180px edu-px-3 edu-py-2 edu-rounded-lg edu-border edu-border-ink-10 edu-bg-white edu-text-sm"
          />
          <select
            value={filterGame}
            onChange={(e) => setFilterGame(e.target.value)}
            className="edu-px-3 edu-py-2 edu-rounded-lg edu-border edu-border-ink-10 edu-bg-white edu-text-sm"
          >
            <option value="">-- Tất cả game --</option>
            {games?.map(g => (
              <option key={g._id} value={g._id}>{g.name}</option>
            ))}
          </select>
        </div>

        <div className="edu-flex edu-items-center edu-justify-between edu-text-xs edu-text-8a7c63">
          <label className="edu-flex edu-items-center edu-gap-2 edu-cursor-pointer">
            <input
              type="checkbox"
              checked={filtered.length > 0 && selected.size === filtered.length}
              onChange={toggleAll}
              className="edu-accent-teal"
            />
            Chọn tất cả ({filtered.length})
          </label>
          <span>Đã chọn: {selected.size}</span>
        </div>

        {error && <p className="edu-text-ticket edu-text-sm">{error}</p>}

        {!allQuestions ? (
          <Loader label="Đang tải câu hỏi..." />
        ) : filtered.length === 0 ? (
          <div className="edu-py-8 edu-text-center edu-text-sm edu-text-8a7c63">Không có câu hỏi nào phù hợp.</div>
        ) : (
          <div className="edu-max-h-50vh edu-overflow-y-auto edu-space-y-2 edu-pr-1">
            {filtered.map(q => (
              <label
                key={q.id}
                className={`edu-flex edu-items-start edu-gap-3 edu-p-3 edu-rounded-xl edu-border edu-cursor-pointer edu-transition
                  ${selected.has(q.id) ? "edu-border-teal edu-bg-teal-5" : "edu-border-ink-10 edu-hover-border-ink-20"}`}
              >
                <input
                  type="checkbox"
                  checked={selected.has(q.id)}
                  onChange={() => toggle(q.id)}
                  className="edu-mt-0-5-f8e47d edu-accent-teal edu-shrink-0"
                />
                <div className="edu-flex-1 edu-min-w-0-179d12">
                  <p className="edu-text-sm edu-text-ink edu-line-clamp-2">{q.content}</p>
                  <div className="edu-flex edu-items-center edu-gap-2 edu-mt-1-cc2c9a edu-text-10px edu-text-8a7c63">
                    <span className="edu-inline-block edu-px-1-5 edu-py-0-5 edu-rounded edu-bg-teal-10 edu-text-teal edu-font-medium edu-max-w-100px edu-truncate">
                      {gameMap[q.gameId] || "—"}
                    </span>
                    <span>{q.options?.length || 0} đáp án</span>
                    <span className="edu-inline-flex edu-items-center edu-gap-0-5"><Timer className="edu-w-3 edu-h-3" /> {q.timeLimit}s</span>
                    <span className="edu-inline-flex edu-items-center edu-gap-0-5"><Star className="edu-w-3 edu-h-3" /> {q.points}</span>
                  </div>
                </div>
              </label>
            ))}
          </div>
        )}

        <div className="edu-flex edu-items-center edu-justify-end edu-gap-2 edu-pt-3 edu-border-t edu-border-ink-5">
          <GhostButton onClick={onClose}>Hủy</GhostButton>
          <PrimaryButton onClick={handleConfirm} disabled={selected.size === 0}>
            Thêm {selected.size > 0 ? `(${selected.size})` : ""} câu hỏi
          </PrimaryButton>
        </div>
      </div>
    </Modal>
  );
}

function StepCustomize({ form, setForm }) {
  return (
    <div>
      <h2 className="edu-font-display edu-text-xl edu-text-ink edu-mb-1">Tùy chỉnh giao diện</h2>
      <p className="edu-text-sm edu-text-8a7c63 edu-mb-6">Chọn tông màu vé sẽ hiển thị cho học sinh khi chơi.</p>
      <div className="edu-grid edu-grid-cols-2 edu-sm-grid-cols-4 edu-gap-4">
        {THEMES.map(t => (
          <button key={t.id} onClick={() => setForm(f => ({ ...f, theme: t.id }))}
            className={`edu-p-4 edu-rounded-2xl edu-border-2 edu-flex edu-flex-col edu-items-center edu-gap-3 edu-transition ${form.theme === t.id ? "edu-border-ink" : "edu-border-ink-10 edu-hover-border-ink-25"}`}>
            <div className="edu-w-12 edu-h-12 edu-rounded-full stamp-token" style={{ "--ring": t.color, background: t.color + "22" }}></div>
            <span className="edu-text-sm edu-font-body">{t.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

function StepPreview({ form, questions, templates, isPlayToWin, configKey, configPayload, configDef, configIssues }) {
  const tpl = templates.find(t => t._id === form.templateId);
  const themeColor = (THEMES.find(t => t.id === form.theme) || THEMES[0]).color;
  // htmlUrl là link file HTML trên Supabase (hoặc HTML thô nếu chưa migration)
  const { html: rawHtml, loading: htmlLoading } = useTemplateHtml(tpl);
  const hasHtml = rawHtml.trim() !== "";
  const previewHtml = useMemo(() => {
    if (!hasHtml || !configKey || !configPayload) return rawHtml;
    return injectGameConfig(rawHtml, { key: configKey, config: configPayload });
  }, [rawHtml, hasHtml, configKey, configPayload]);
  const configErrorCount = configIssues.filter(i => i.level === "error").length;

  return (
    <div>
      <h2 className="edu-font-display edu-text-xl edu-text-ink edu-mb-6">Xem trước</h2>
      <div className="edu-rounded-3xl edu-p-6 edu-sm-p-8" style={{ background: `${themeColor}14` }}>
        <div className="edu-flex edu-items-center edu-gap-4 edu-mb-6">
          <TemplateThumb thumbnail={tpl?.thumbnail} name={tpl?.name || form.name} ring={themeColor} size={56} />
          <div>
            <h3 className="edu-font-display edu-text-2xl edu-text-ink">{form.name || "Tên trò chơi"}</h3>
            <p className="edu-text-sm edu-text-8a7c63">{form.subject} · {form.topic || "Chủ đề"}</p>
          </div>
        </div>
        <p className="edu-text-sm edu-text-8a7c63 edu-mb-4">{form.description || "Chưa có mô tả."}</p>
        <div className="edu-mb-6">
          <span className={`edu-inline-block edu-px-3 edu-py-1 edu-rounded-full edu-text-xs edu-font-mono ${form.status === "published" ? "edu-bg-teal-15 edu-text-teal" : "edu-bg-ink-10 edu-text-ink-60"}`}>
            {form.status === "published" ? <span className="edu-inline-flex edu-items-center edu-gap-1"><Check className="edu-w-3 edu-h-3" /> Xuất bản</span> : "Nháp"}
          </span>
        </div>

        {hasHtml && (
          <div className="edu-mb-6">
            <span className="edu-text-xs edu-font-mono edu-text-8a7c63 edu-uppercase edu-mb-2 edu-block">
              HTML Preview{configDef ? ` — đã nạp cấu hình “${configDef.name}”` : ""}
            </span>
            <div className="edu-rounded-2xl edu-overflow-hidden edu-border-2 edu-border-ink-10" style={{ height: 420 }}>
              <iframe srcDoc={previewHtml} className="edu-w-full edu-h-full edu-border-0" title="HTML Preview" sandbox="allow-scripts" />
            </div>
          </div>
        )}

        {!hasHtml && (
          <div className="edu-mb-6 edu-p-4 edu-rounded-2xl edu-bg-ink-5 edu-text-sm edu-text-8a7c63">
            Mẫu này chưa có HTML. Hãy cập nhật HTML trong trang quản lý mẫu trò chơi.
          </div>
        )}

        <div className="edu-mb-6">
          <span className="edu-text-xs edu-font-mono edu-text-8a7c63 edu-uppercase edu-mb-3 edu-block">Cấu hình game</span>
          {configDef ? (
            <div className="edu-p-4 edu-rounded-2xl edu-border edu-border-ink-10 edu-bg-ink-0-03">
              <div className="edu-flex edu-items-center edu-gap-2 edu-mb-2">
                <span className="edu-text-xl edu-leading-none">{configDef.icon}</span>
                <span className="edu-font-display edu-text-sm edu-text-ink">{configDef.name}</span>
                <span className="edu-text-10px edu-font-mono edu-px-1-5 edu-py-0-5 edu-rounded edu-bg-ink-10 edu-text-ink-60">{configDef.key}</span>
              </div>
              <p className="edu-text-xs edu-text-8a7c63">
                Lưu riêng cho game này: {(configDef.settings || []).length} luật chơi, {(configDef.lists || []).length} danh sách dữ liệu.
              </p>
              <p className={`edu-text-xs edu-mt-1-cc2c9a edu-inline-flex edu-items-center edu-gap-1 ${configErrorCount ? "edu-text-ticket" : "edu-text-teal"}`}>
                {configErrorCount
                  ? <><AlertTriangle className="edu-w-3-5 edu-h-3-5" /> Còn {configErrorCount} mục chưa hợp lệ — xem trang “Cấu hình game”</>
                  : <><Check className="edu-w-3-5 edu-h-3-5" /> Dữ liệu hợp lệ</>}
              </p>
            </div>
          ) : (
            <div className="edu-p-4 edu-rounded-2xl edu-bg-ink-5 edu-text-sm edu-text-8a7c63">
              Game chạy theo mặc định nằm trong file HTML (không có chuỗi JSON riêng).
            </div>
          )}
        </div>

        {!isPlayToWin && questions.length > 0 && (
          <div>
            <span className="edu-text-xs edu-font-mono edu-text-8a7c63 edu-uppercase edu-mb-3 edu-block">Danh sách câu hỏi ({questions.length})</span>
            <div className="edu-space-y-2">
              {questions.map((q, idx) => (
                <div key={q.id || idx} className="note-card edu-p-4">
                  <div className="edu-flex edu-justify-between edu-items-start edu-mb-2">
                    <span className="edu-w-6 edu-h-6 edu-rounded-full edu-bg-ink edu-text-paper edu-text-xs edu-flex edu-items-center edu-justify-center edu-font-mono edu-flex-shrink-0">{idx + 1}</span>
                    <span className="edu-inline-flex edu-items-center edu-gap-0-5 edu-text-xs edu-font-mono edu-text-8a7c63"><Timer className="edu-w-3 edu-h-3" /> {q.timeLimit}s · <Star className="edu-w-3 edu-h-3" /> {q.points}</span>
                  </div>
                  <p className="edu-font-body edu-text-sm edu-text-ink edu-mb-2">{q.content || "—"}</p>
                  <div className="edu-grid edu-grid-cols-2 edu-gap-2">
                    {q.options.map((o, i) => (
                      <div key={o.id} className="edu-text-xs edu-px-3 edu-py-1-5 edu-rounded-lg edu-border" style={{ borderColor: o.id === q.correctAnswer ? "#1B998B" : "#E7D9BE", background: o.id === q.correctAnswer ? "#1B998B15" : "transparent" }}>
                        {String.fromCharCode(65 + i)}. {o.content || "—"}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {!isPlayToWin && questions.length === 0 && (
          <div className="edu-p-4 edu-rounded-2xl edu-bg-ink-5 edu-text-sm edu-text-8a7c63">
            Chưa có câu hỏi nào. Hãy quay lại bước "Câu hỏi" để thêm.
          </div>
        )}
      </div>
    </div>
  );
}
