import { Fragment, useMemo, useEffect, useState, useCallback, useRef } from 'react'
import { Button, Input, Select, Loader, Modal } from "../../components/ui";
import { AlertTriangle, ArrowDown, ArrowUp, Check, ClipboardList, GraduationCap, Settings, SquarePen, Star, Timer, X } from 'lucide-react'
import { gameService, questionService, uid } from '../../services/api.js'
import { THEMES } from '../../lib/setupConstants.js'
import { useTemplates, useSubjects, useSubjectOptions, useCategories, useTemplateHtml } from '../../lib/hooks.js'
import { emptyQuestion } from '../../lib/utils.js'
import { rangeAll } from '../../lib/rangePagination.js'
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
    <div className="create-game-flow__block">
      <div className="create-game-flow__layout admin-flex-row">
        <h1 className="create-game-flow__title">{gameId ? "Chỉnh sửa trò chơi" : "Tạo trò chơi mới"}</h1>
        <Button onClick={onCancel} className="create-game-flow__button admin-muted-text">Hủy</Button>
      </div>

      <Stepper steps={steps} activeIdx={stepIdx} onJump={(i) => i < stepIdx && setStepIdx(i)} />

      <div className="create-game-flow__block--2 note-card">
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

      <div className="create-game-flow__layout admin-flex-row">
        <Button variant="ghost" onClick={() => setStepIdx(i => Math.max(0, i - 1))} disabled={stepIdx === 0}>← Quay lại</Button>
        <div className="create-game-flow__layout--2 admin-flex-row">
          {step.id === "preview" ? (
            <>
              <Button variant="ghost" onClick={() => persist("draft")} disabled={savingStatus !== null}>{savingStatus === "draft" ? "Đang lưu..." : "Lưu bản nháp"}</Button>
              <Button variant="primary" onClick={() => persist("published")} disabled={savingStatus !== null}>{savingStatus === "published" ? "Đang xuất bản..." : "Xuất bản"}</Button>
            </>
          ) : (
            <Button variant="primary" onClick={() => setStepIdx(i => Math.min(steps.length - 1, i + 1))} disabled={!canNext}>Tiếp tục →</Button>
          )}
        </div>
      </div>
    </div>
  );
}

function Stepper({ steps, activeIdx, onJump }) {
  return (
    <div className="create-game-flow__layout--3 admin-flex-row">
      {steps.map((s, i) => (
        <Fragment key={s.id}>
          <Button onClick={() => onJump(i)}
            className={`create-game-flow__button--2 admin-flex-row admin-pill ${i === activeIdx ? "create-game-flow__button--3 admin-ink-surface admin-bg-surface admin-accent-surface" : i < activeIdx ? "create-game-flow__button--4 admin-bg-surface admin-accent-surface" : "create-game-flow__button--5 admin-muted-text admin-bg-surface admin-accent-surface"}`}>
            <span className="create-game-flow__text">{i + 1}</span>{s.label}
          </Button>
          {i < steps.length - 1 && <div className="create-game-flow__block--3 dash-rule"></div>}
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
const categoryLabel = (c) => CATEGORY_LABELS[c?.id] || c?.label || "Khác";

// Game có sẵn mới thêm (offline/coop) không nằm trong mẫu DB — để lối
// router thẳng từ trang Tạo để giáo viên mở chơi/kiểm tra ngay.
const READY_GAMES = [
  { name: "Mưa Phố Cổ", desc: "Truyện trinh thám phá án", route: "/offline/mua-pho-co" },
  { name: "Đảo Cá Đỏ", desc: "Câu cá · Kinh doanh", route: "/offline/dao-ca-do" },
  { name: "Trốn Tìm Cùng Nhau", desc: "Game coop trốn tìm 2 người", route: "/categories" },
  { name: "Tất cả game", desc: "Mở danh mục game học sinh đang thấy", route: "/categories" },
];

// Mẫu dùng được trong picker: có HTML thật (link/HTML thô/đường dẫn tĩnh)
// hoặc HTML đóng gói coop|learning/<slug>.html; file:// coi như thiếu.
export function templateHasUsableHtml(t) {
  if (typeof t?.hasHtml === "boolean") return t.hasHtml;
  const htmlUrl = String(t?.htmlUrl || "").trim();
  if (htmlUrl && !/^file:\/\//i.test(htmlUrl)) return true;
  return /^(coop|learning)\/[^/]+\.html$/i.test(String(t?.fileName || "").trim());
}

const foldTemplateName = (value) => String(value || "")
  .toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d")
  .replace(/[^a-z0-9]+/g, " ").trim();

/** Dedupe picker + ẩn mẫu thiếu HTML. Bản đại diện ưu tiên mẫu đang gắn
 *  với game đang sửa, rồi published + có HTML + thumbnail + nhiều game dùng.
 *  Mẫu hiện tại luôn giữ lại (kể cả thiếu HTML/trùng) để sửa game cũ không
 *  bị mất lựa chọn âm thầm. */
export function pickerTemplates(templates, currentTemplateId = null) {
  const groups = new Map();
  for (const t of templates || []) {
    const slug = String(t?.slug || "").trim().toLowerCase();
    const key = slug
      ? `slug:${slug}`
      : `name:${foldTemplateName(t?.name)}|${String(t?.category || "").toLowerCase()}|${String(t?.type || "").toLowerCase()}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(t);
  }
  const rank = (t) => (t._id === currentTemplateId ? 100 : 0)
    + (t.status === "published" ? 4 : t.status === "draft" ? 1 : 0)
    + (templateHasUsableHtml(t) ? 2 : 0)
    + (String(t.thumbnail || "").trim() && !/^file:\/\//i.test(String(t.thumbnail).trim()) ? 1 : 0);
  const picked = [];
  for (const group of groups.values()) {
    const representative = [...group].sort((a, b) =>
      rank(b) - rank(a)
      || (b.gamesCount || 0) - (a.gamesCount || 0)
      || String(b.updatedAt || "").localeCompare(String(a.updatedAt || "")))[0];
    if (templateHasUsableHtml(representative) || representative._id === currentTemplateId) {
      picked.push(representative);
    }
  }
  // Mẫu hiện tại có thể không phải đại diện nếu dữ liệu lạ — vẫn chèn lại.
  const current = (templates || []).find((t) => t._id === currentTemplateId);
  if (current && !picked.some((t) => t._id === current._id)) picked.unshift(current);
  return picked;
}

function StepTemplate({ form, setForm, templates, categories }) {
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");
  // Bỏ mẫu trùng + ẩn mẫu thiếu HTML khỏi danh sách chọn (mẫu đang gắn
  // với game đang sửa luôn giữ lại kèm ghi chú ở thẻ).
  const uniqueTemplates = useMemo(
    () => pickerTemplates(templates, form.templateId),
    [templates, form.templateId],
  );
  const q = query.trim().toLowerCase();
  const list = uniqueTemplates.filter(t =>
    (filter === "all" || t.category === filter) &&
    (!q || `${t.name} ${t.description || ""}`.toLowerCase().includes(q)));
  const orderedCategories = [...categories].sort((a, b) =>
    (a.id === "all" ? -1 : b.id === "all" ? 1 : 0));
  return (
    <div>
      <h2 className="create-game-flow__section-title">Chọn mẫu trò chơi</h2>
      <p className="create-game-flow__text--2 admin-muted-text">Mỗi mẫu mang một cách chơi khác nhau — chọn mẫu phù hợp với nội dung ôn tập của bạn.</p>
      <div className="create-game-flow__block--4">
        <p className="create-game-flow__text--3 admin-muted-text">Game có sẵn mới — mở chơi ngay</p>
        <div className="create-game-flow__grid">
          {READY_GAMES.map(g => (
            <Button key={g.name} type="button" onClick={() => navigate(g.route)}
              className="create-game-flow__button--6 admin-bg-surface admin-accent-surface">
              <span className="create-game-flow__text--4">{g.name}</span>
              <span className="create-game-flow__text--5 admin-muted-text">{g.desc} →</span>
            </Button>
          ))}
        </div>
      </div>
      <Input variant="plain" eventChange
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Tìm mẫu trò chơi theo tên…"
        className="create-game-flow__field note-card"
      />
      {uniqueTemplates.length === 0 ? (
        <div className="create-game-flow__text--6 admin-muted-text">Chưa có mẫu trò chơi dùng được (mẫu thiếu HTML đã được ẩn).</div>
      ) : (
        <>
      <div className="create-game-flow__layout--4 admin-flex-row">
        {orderedCategories.map(c => (
          <Button key={c.id} onClick={() => setFilter(c.id)}
            className={`create-game-flow__button--7 admin-pill ${filter === c.id ? "create-game-flow__button--8 admin-ink-surface admin-bg-surface admin-accent-surface" : "create-game-flow__button--9 admin-muted-text"}`}>
            {categoryLabel(c)}
          </Button>
        ))}
      </div>
      {list.length === 0 && (
        <div className="create-game-flow__text--6 admin-muted-text">Không có mẫu nào khớp — thử xoá từ khoá hoặc chọn nhóm khác.</div>
      )}
      <div className="create-game-flow__grid--2">
        {list.map(t => {
          const tplConfig = matchGameDef({ template: t });
          // Template chưa published (draft/inactive) KHÔNG chọn được để tạo
          // game mới — NGOẠI TRỪ template đang gắn với game đang sửa: vẫn cho
          // giữ nguyên kèm ghi chú, tránh phá game cũ khi sửa field khác.
          const isCurrent = form.templateId === t._id;
          const locked = t.status !== "published" && !isCurrent;
          const statusLabel = t.status === "inactive" ? "Đã tắt" : t.status === "draft" ? "Bản nháp" : null;
          return (
          <Button key={t._id} disabled={locked} onClick={() => { if (!locked) setForm(f => ({ ...f, templateId: t._id })); }}
            className={`create-game-flow__button--10 admin-outline-button admin-flex-row ${isCurrent ? "create-game-flow__button--11 admin-border-ticket admin-bg-surface admin-accent-surface" : "create-game-flow__button--12"}
              ${locked ? "create-game-flow__button--13" : ""}`}>
            <TemplateThumb thumbnail={t.thumbnail} name={t.name} ring={t.ring} size={48} />
            <div className="create-game-flow__block--5 admin-min-width-zero">
              <h3 className="create-game-flow__subsection-title">{t.name}</h3>
              <p className="create-game-flow__text--7 admin-muted-text">{t.description}</p>
              <div className="create-game-flow__layout--5 admin-flex-row">
                <span className="create-game-flow__text--8 admin-muted-text">{CATEGORY_LABELS[t.category] || "Khác"}</span>
                {statusLabel && (
                  <span className={`create-game-flow__text--9 ${t.status === "inactive" ? "create-game-flow__text--10 admin-muted-text admin-bg-surface admin-accent-surface" : "create-game-flow__text--11 admin-bg-surface admin-accent-surface"}`}>
                    {statusLabel}
                  </span>
                )}
                {tplConfig && (
                  <span className="create-game-flow__badge admin-bg-surface admin-accent-surface">
                    <Settings className="create-game-flow__settings" /> {tplConfig.icon} {tplConfig.name}
                  </span>
                )}
              </div>
              {isCurrent && (t.status !== "published" || !templateHasUsableHtml(t)) && (
                <p className="create-game-flow__text--12">Mẫu hiện tại{!templateHasUsableHtml(t) ? " (thiếu HTML)" : " (đã tắt/chưa xuất bản)"} — giữ nguyên cho game này</p>
              )}
            </div>
          </Button>
          );
        })}
      </div>
        </>
      )}
    </div>
  );
}

const inputCls = "create-game-flow__field--2 note-card";

function StepInfo({ form, setForm, subjectOptions, templates, configKey, onConfigKey, configDef, configIssues, configErrorCount, savedConfig, gameId }) {
  const currentTpl = templates.find(t => t._id === form.templateId);
  const selectableTemplates = useMemo(
    () => pickerTemplates(templates, form.templateId),
    [templates, form.templateId],
  );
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
      <h2 className="create-game-flow__section-title--2">Nhập thông tin trò chơi</h2>

      {selectableTemplates.length > 0 && (
        <div className="create-game-flow__block--6">
          <Field label="Mẫu trò chơi" hint="Đổi mẫu sẽ thay đổi cách chơi của trò chơi này">
            <Select variant="plain" eventChange
              className={inputCls}
              value={form.templateId || ""}
              onChange={e => setForm(f => ({ ...f, templateId: e.target.value || null }))}
            >
              <option value="">— Chọn mẫu —</option>
              {selectableTemplates.map(t => (
                <option key={t._id} value={t._id}>
                  {t.name} ({t.type === "play-to-win" ? "chơi để thắng" : "học qua chơi"})
                </option>
              ))}
            </Select>
          </Field>
          {currentTpl?.htmlUrl && (
            <p className="create-game-flow__text--13"><Check className="create-game-flow__check" /> Mẫu này có giao diện chơi riêng (v{currentTpl.version || 1})</p>
          )}
          {currentTpl?.playMode === "classroom" && (
            <p className="create-game-flow__text--14"><GraduationCap className="create-game-flow__graduation-cap" /> Chế độ lớp học — giáo viên điều khiển, học sinh lên chơi</p>
          )}
          <div className="create-game-flow__block--7">
            <Field
              label="Nguồn nội dung game"
              hint="Quiz dùng bộ câu hỏi trong DB. Game tự chơi (custom) nhận JSON cấu hình và tự sinh câu hỏi — không cần nhập câu hỏi."
            >
              <Select variant="plain" eventChange className={inputCls} value={gameMode} onChange={e => onForm?.("gameMode", e.target.value)}>
                <option value="quiz">Quiz — dùng câu hỏi trong DB</option>
                <option value="custom">Game tự chơi — nhận JSON cấu hình</option>
              </Select>
            </Field>
            {isCustomGame && (
              <p className="create-game-flow__text--15">
                <Check className="create-game-flow__check--2" />
                <span>Game sẽ nhận <code>config</code> trong <code>init</code> và tự sinh nội dung. Bước "Câu hỏi" sẽ bỏ qua.</span>
              </p>
            )}
          </div>
        </div>
      )}

      {templates.length > 0 && currentTpl?.htmlUrl && (
        <div className="create-game-flow__panel admin-bg-surface admin-accent-surface">
          <Field
            label="Loại cấu hình game"
            hint="Chỉ game có HTML riêng mới cần cấu hình. Mỗi loại có một chuỗi JSON riêng (luật chơi, danh sách emoji/từ vựng…) lưu riêng cho game này — game khác không bị ảnh hưởng."
          >
            <Select variant="plain" eventChange className={inputCls} value={configKey || ""} onChange={e => onConfigKey(e.target.value || null)}>
              <option value="">— Không dùng cấu hình riêng —</option>
              {defs.map(d => <option key={d.key} value={d.key}>{d.icon} {d.name}</option>)}
            </Select>
          </Field>

          {!configDef && (
            <p className="create-game-flow__text--16 admin-muted-text">
              Mẫu này chưa có cấu hình riêng — game sẽ chạy theo mặc định của mẫu.
            </p>
          )}

          {configDef && (
            <>
              <div className="create-game-flow__layout--6 admin-muted-text admin-flex-row">
                
                <span>{settingCount} luật chơi</span>
                <span>{listCount} danh sách</span>
                <span className={`create-game-flow__text--17 ${configErrorCount ? "create-game-flow__text--18" : "create-game-flow__text--19"}`}>
                  {configErrorCount
                    ? <><AlertTriangle className="create-game-flow__alert-triangle" /> {configErrorCount} mục chưa hợp lệ</>
                    : <><Check className="create-game-flow__check--3" /> dữ liệu mặc định hợp lệ</>}
                </span>
              </div>
              {savedKey === configKey && Object.keys(savedValues).length > 0 && (
                <p className="create-game-flow__text--20">
                  <Check className="create-game-flow__check" /> Giữ nguyên cấu hình đã lưu của game này ({configDef.name})
                </p>
              )}
              {configIssues.filter(i => i.level === "error").slice(0, 3).map((i, idx) => (
                <p key={idx} className="create-game-flow__text--21"><X className="create-game-flow__x" /> {i.message}</p>
              ))}
              <div className="create-game-flow__layout--7 admin-flex-row">
                {gameId ? (
                  <Button
                    onClick={() => navigate("/dashboard/game-config")}
                    className="create-game-flow__button--14 admin-ink-surface admin-bg-surface admin-accent-surface"
                  >
                    Mở trang cấu hình để chỉnh chi tiết →
                  </Button>
                ) : (
                  <span className="create-game-flow__text--22 admin-muted-text">Lưu game xong rồi bạn có thể chỉnh chi tiết ở trang “Cấu hình game”.</span>
                )}
              </div>
            </>
          )}
        </div>
      )}

      <div className="create-game-flow__grid--3">
        <Field label="Tên trò chơi">
          <Input variant="plain" eventChange className={inputCls} value={form.name} maxLength={80} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="Ví dụ: Ôn tập Toán lớp 3" />
        </Field>
        <Field label="Môn học">
          <Select variant="plain" eventChange
            className={inputCls}
            value={form.subjectId || subjectOptions.find(s => s.name === form.subject)?.id || (subjectOptions[0]?.id || "")}
            onChange={e => {
              const opt = subjectOptions.find(s => s.id === e.target.value);
              setForm(f => ({ ...f, subjectId: e.target.value || null, subject: opt ? opt.name : f.subject }));
            }}
          >
            {subjectOptions.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
          </Select>
        </Field>
        <Field label="Chủ đề" hint="Chủ đề cụ thể của bài ôn tập">
          <Input variant="plain" eventChange className={inputCls} value={form.topic} onChange={e => setForm(f => ({ ...f, topic: e.target.value }))} placeholder="Ví dụ: Phép cộng và phép trừ" />
        </Field>
        <Field label="Ngôn ngữ">
          <Select variant="plain" eventChange className={inputCls} value={form.language || "vi"} onChange={e => setForm(f => ({ ...f, language: e.target.value }))}>
            <option value="vi">Tiếng Việt</option>
            <option value="en">Tiếng Anh</option>
          </Select>
        </Field>
        <Field label="Trạng thái">
          <Select variant="plain" eventChange className={inputCls} value={form.status || "draft"} onChange={e => setForm(f => ({ ...f, status: e.target.value }))}>
            <option value="draft">Nháp</option>
            <option value="published">Xuất bản</option>
          </Select>
        </Field>
      </div>
      <Field label="Mô tả">
        <Input type="textarea" variant="plain" eventChange className={inputCls + " create-game-flow__textarea"} value={form.description} maxLength={200} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} placeholder="Mô tả ngắn gọn nội dung trò chơi..." />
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
      <div className="create-game-flow__layout--8 admin-flex-row">
        <h2 className="create-game-flow__section-title--3">Quản lý câu hỏi</h2>
        <span className="create-game-flow__text--23 admin-muted-text">{questions.length} câu hỏi</span>
      </div>
      <AiQuestionPanel
        form={form}
        showToast={showToast}
        onAdd={(qs) => {
          setQuestions((prev) => (prev.length === 1 && prev[0].content === "" ? qs : [...prev, ...qs]));
          setOpenIdx(questions.length === 1 && questions[0].content === "" ? 0 : questions.length);
        }}
      />
      <div className="create-game-flow__layout--9 admin-flex-row">
        <Button variant="ghost" onClick={addQuestion} className="create-game-flow__ghost-button admin-flex-grow">+ Thêm câu hỏi</Button>
        <Button variant="primary" onClick={() => setShowPicker(true)} className="create-game-flow__primary-button admin-flex-grow">Chọn từ câu hỏi có sẵn</Button>
        <Button variant="primary" onClick={() => setShowImportModal(true)} className="create-game-flow__primary-button admin-flex-grow">Import câu hỏi</Button>
      </div>
      <div className="create-game-flow__block--8">
        {questions.map((q, idx) => {
          const isInputMode = q.inputMode === "input";
          return (
          <div key={q.id} className="create-game-flow__panel--2">
            <Button onClick={() => setOpenIdx(openIdx === idx ? -1 : idx)} className="create-game-flow__button--15 admin-flex-row admin-bg-surface admin-accent-surface">
              <span className="create-game-flow__text--24 admin-flex-row admin-min-width-zero">
                <span className="create-game-flow__badge--2 admin-ink-surface admin-flex-row admin-bg-surface admin-accent-surface admin-pill">{idx + 1}</span>
                <span className="create-game-flow__text--25">{q.content || "Câu hỏi mới — nhấn để chỉnh sửa"}</span>
                {isInputMode && <span className="create-game-flow__badge--3 admin-bg-surface admin-accent-surface">INPUT</span>}
              </span>
              <span className="create-game-flow__text--26 admin-muted-text">{openIdx === idx ? "▲" : "▼"}</span>
            </Button>
            {openIdx === idx && (
              <div className="create-game-flow__panel--3">
                <div className="create-game-flow__layout--10 admin-flex-row">
                  <span className="create-game-flow__text--27">Loại câu hỏi:</span>
                  <div className="create-game-flow__layout--11 admin-flex-row">
                    <Button onClick={() => update(idx, { inputMode: "choice", correctAnswer: null })}
                      className={`create-game-flow__button--16 ${!isInputMode ? "create-game-flow__button--8 admin-ink-surface admin-bg-surface admin-accent-surface" : "create-game-flow__button--17 admin-muted-text"}`}>
                      <ClipboardList className="create-game-flow__clipboard-list" /> Trắc nghiệm
                    </Button>
                    <Button onClick={() => update(idx, { inputMode: "input", correctAnswer: "", options: [] })}
                      className={`create-game-flow__button--16 ${isInputMode ? "create-game-flow__button--18 admin-white-text admin-bg-surface admin-accent-surface" : "create-game-flow__button--17 admin-muted-text"}`}>
                      <SquarePen className="create-game-flow__square-pen" /> Nhập đáp án
                    </Button>
                  </div>
                </div>
                <Field label="Nội dung câu hỏi">
                  <Input type="textarea" variant="plain" eventChange className={inputCls} value={q.content} onChange={e => update(idx, { content: e.target.value })} placeholder="Nhập câu hỏi..." />
                </Field>

                {!isInputMode ? (
                  <div>
                    <span className="create-game-flow__text--28">Phương án trả lời (chọn ô tròn cho đáp án đúng)</span>
                    <div className="create-game-flow__block--9">
                      {q.options.map(o => (
                        <div key={o.id} className="create-game-flow__layout--12 admin-flex-row">
                          <Button onClick={() => update(idx, { correctAnswer: o.id })}
                            className={`create-game-flow__button--19 admin-outline-button admin-flex-row admin-pill ${q.correctAnswer === o.id ? "create-game-flow__button--20 admin-white-text admin-bg-surface admin-accent-surface" : "create-game-flow__button--21"}`}>
                            {q.correctAnswer === o.id && <Check className="create-game-flow__check" />}
                          </Button>
                          <Input variant="plain" eventChange className={inputCls} value={o.content} onChange={e => updateOption(idx, o.id, e.target.value)} placeholder="Nội dung đáp án" />
                          {q.options.length > 2 && <Button onClick={() => removeOption(idx, o.id)} title="Xóa đáp án" className="create-game-flow__button--22 admin-muted-text"><X className="create-game-flow__x--2" /></Button>}
                        </div>
                      ))}
                    </div>
                    {q.options.length < 4 && <Button onClick={() => addOption(idx)} className="create-game-flow__button--23">+ Thêm đáp án</Button>}
                  </div>
                ) : (
                  <Field label="Đáp án đúng (học sinh sẽ nhập nội dung này)">
                    <Input variant="plain" eventChange className={inputCls} value={q.correctAnswer || ""} onChange={e => update(idx, { correctAnswer: e.target.value })} placeholder="Ví dụ: 90, 3/4, x=5..." />
                  </Field>
                )}

                <div className="create-game-flow__grid--4">
                  <Field label="Thời gian trả lời (giây)">
                    <Input variant="plain" eventChange type="number" min={5} max={120} className={inputCls} value={q.timeLimit} onChange={e => update(idx, { timeLimit: Number(e.target.value) || 5 })} />
                  </Field>
                  <Field label="Điểm số">
                    <Input variant="plain" eventChange type="number" min={10} step={10} className={inputCls} value={q.points} onChange={e => update(idx, { points: Number(e.target.value) || 10 })} />
                  </Field>
                </div>
                <div className="create-game-flow__layout--13 admin-flex-row">
                  <div className="create-game-flow__layout--11 admin-flex-row">
                    <Button variant="icon" title="Di chuyển lên" onClick={() => move(idx, -1)}><ArrowUp /></Button>
                    <Button variant="icon" title="Di chuyển xuống" onClick={() => move(idx, 1)}><ArrowDown /></Button>
                  </div>
                  {questions.length > 1 && <Button onClick={() => removeQuestion(idx)} className="create-game-flow__button--24">Xóa câu hỏi</Button>}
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
      <div className="create-game-flow__block--10">
        <h2 className="create-game-flow__section-title--4">Chọn câu hỏi có sẵn</h2>

        <div className="create-game-flow__layout--14 admin-flex-row">
          <Input variant="plain" eventChange
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm nội dung câu hỏi..."
            className="create-game-flow__field--3 admin-flex-grow admin-bg-surface"
          />
          <Select variant="plain" eventChange
            value={filterGame}
            onChange={(e) => setFilterGame(e.target.value)}
            className="create-game-flow__select admin-bg-surface"
          >
            <option value="">-- Tất cả game --</option>
            {games?.map(g => (
              <option key={g._id} value={g._id}>{g.name}</option>
            ))}
          </Select>
        </div>

        <div className="create-game-flow__layout--15 admin-muted-text admin-flex-row">
          <label className="create-game-flow__label admin-flex-row">
            <Input variant="plain" eventChange
              type="checkbox"
              checked={filtered.length > 0 && selected.size === filtered.length}
              onChange={toggleAll}
              className="create-game-flow__field--4"
            />
            Chọn tất cả ({filtered.length})
          </label>
          <span>Đã chọn: {selected.size}</span>
        </div>

        {error && <p className="create-game-flow__text--29">{error}</p>}

        {!allQuestions ? (
          <Loader label="Đang tải câu hỏi..." />
        ) : filtered.length === 0 ? (
          <div className="create-game-flow__text--30 admin-muted-text">Không có câu hỏi nào phù hợp.</div>
        ) : (
          <div className="create-game-flow__block--11">
            {filtered.map(q => (
              <label
                key={q.id}
                className={`create-game-flow__label--2 admin-flex-row ${selected.has(q.id) ? "create-game-flow__label--3 admin-bg-surface admin-accent-surface" : "create-game-flow__label--4"}`}
              >
                <Input variant="plain" eventChange
                  type="checkbox"
                  checked={selected.has(q.id)}
                  onChange={() => toggle(q.id)}
                  className="create-game-flow__field--5"
                />
                <div className="create-game-flow__block--12 admin-flex-grow admin-min-width-zero">
                  <p className="create-game-flow__text--31">{q.content}</p>
                  <div className="create-game-flow__layout--16 admin-muted-text admin-flex-row">
                    <span className="create-game-flow__badge--4 admin-bg-surface admin-accent-surface">
                      {gameMap[q.gameId] || "—"}
                    </span>
                    <span>{q.options?.length || 0} đáp án</span>
                    <span className="create-game-flow__text--32"><Timer className="create-game-flow__timer" /> {q.timeLimit}s</span>
                    <span className="create-game-flow__text--32"><Star className="create-game-flow__star" /> {q.points}</span>
                  </div>
                </div>
              </label>
            ))}
          </div>
        )}

        <div className="create-game-flow__layout--17 admin-flex-row">
          <Button variant="ghost" onClick={onClose}>Hủy</Button>
          <Button variant="primary" onClick={handleConfirm} disabled={selected.size === 0}>
            Thêm {selected.size > 0 ? `(${selected.size})` : ""} câu hỏi
          </Button>
        </div>
      </div>
    </Modal>
  );
}

function StepCustomize({ form, setForm }) {
  return (
    <div>
      <h2 className="create-game-flow__section-title">Tùy chỉnh giao diện</h2>
      <p className="create-game-flow__text--33 admin-muted-text">Chọn tông màu vé sẽ hiển thị cho học sinh khi chơi.</p>
      <div className="create-game-flow__grid--5">
        {THEMES.map(t => (
          <Button key={t.id} onClick={() => setForm(f => ({ ...f, theme: t.id }))}
            className={`create-game-flow__button--25 admin-outline-button admin-flex-row ${form.theme === t.id ? "create-game-flow__button--26" : "create-game-flow__button--12"}`}>
            <div className="create-game-flow__panel--4 admin-pill stamp-token" style={{ "--ring": t.color, background: t.color + "22" }}></div>
            <span className="create-game-flow__text--34">{t.label}</span>
          </Button>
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
      <h2 className="create-game-flow__section-title--2">Xem trước</h2>
      <div className="create-game-flow__panel--5" style={{ background: `${themeColor}14` }}>
        <div className="create-game-flow__layout--18 admin-flex-row">
          <TemplateThumb thumbnail={tpl?.thumbnail} name={tpl?.name || form.name} ring={themeColor} size={56} />
          <div>
            <h3 className="create-game-flow__subsection-title--2">{form.name || "Tên trò chơi"}</h3>
            <p className="create-game-flow__text--35 admin-muted-text">{form.subject} · {form.topic || "Chủ đề"}</p>
          </div>
        </div>
        <p className="create-game-flow__text--2 admin-muted-text">{form.description || "Chưa có mô tả."}</p>
        <div className="create-game-flow__block--6">
          <span className={`create-game-flow__text--36 admin-pill ${form.status === "published" ? "create-game-flow__text--37 admin-bg-surface admin-accent-surface" : "create-game-flow__text--38 admin-muted-text admin-bg-surface admin-accent-surface"}`}>
            {form.status === "published" ? <span className="create-game-flow__text--17"><Check className="create-game-flow__check--3" /> Xuất bản</span> : "Nháp"}
          </span>
        </div>

        {hasHtml && (
          <div className="create-game-flow__block--6">
            <span className="create-game-flow__text--39 admin-muted-text">
              HTML Preview{configDef ? ` — đã nạp cấu hình “${configDef.name}”` : ""}
            </span>
            <div className="create-game-flow__panel--6 admin-outline-button" style={{ height: 420 }}>
              <iframe srcDoc={previewHtml} className="create-game-flow__panel--7" title="HTML Preview" sandbox="allow-scripts" />
            </div>
          </div>
        )}

        {!hasHtml && (
          <div className="create-game-flow__panel--8 admin-muted-text admin-bg-surface admin-accent-surface">
            Mẫu này chưa có HTML. Hãy cập nhật HTML trong trang quản lý mẫu trò chơi.
          </div>
        )}

        <div className="create-game-flow__block--6">
          <span className="create-game-flow__text--40 admin-muted-text">Cấu hình game</span>
          {configDef ? (
            <div className="create-game-flow__panel--9 admin-bg-surface admin-accent-surface">
              <div className="create-game-flow__layout--19 admin-flex-row">
                <span className="create-game-flow__text--41">{configDef.icon}</span>
                <span className="create-game-flow__text--4">{configDef.name}</span>
                <span className="create-game-flow__badge--5 admin-muted-text admin-bg-surface admin-accent-surface">{configDef.key}</span>
              </div>
              <p className="create-game-flow__text--42 admin-muted-text">
                Lưu riêng cho game này: {(configDef.settings || []).length} luật chơi, {(configDef.lists || []).length} danh sách dữ liệu.
              </p>
              <p className={`create-game-flow__text--43 ${configErrorCount ? "create-game-flow__text--18" : "create-game-flow__text--19"}`}>
                {configErrorCount
                  ? <><AlertTriangle className="create-game-flow__alert-triangle--2" /> Còn {configErrorCount} mục chưa hợp lệ — xem trang “Cấu hình game”</>
                  : <><Check className="create-game-flow__check" /> Dữ liệu hợp lệ</>}
              </p>
            </div>
          ) : (
            <div className="create-game-flow__panel--10 admin-muted-text admin-bg-surface admin-accent-surface">
              Game chạy theo mặc định nằm trong file HTML (không có chuỗi JSON riêng).
            </div>
          )}
        </div>

        {!isPlayToWin && questions.length > 0 && (
          <div>
            <span className="create-game-flow__text--40 admin-muted-text">Danh sách câu hỏi ({questions.length})</span>
            <div className="create-game-flow__block--9">
              {questions.map((q, idx) => (
                <div key={q.id || idx} className="create-game-flow__block--13 note-card">
                  <div className="create-game-flow__layout--20 admin-flex-row">
                    <span className="create-game-flow__badge--6 admin-ink-surface admin-flex-row admin-bg-surface admin-accent-surface admin-pill">{idx + 1}</span>
                    <span className="create-game-flow__text--44 admin-muted-text"><Timer className="create-game-flow__timer" /> {q.timeLimit}s · <Star className="create-game-flow__star" /> {q.points}</span>
                  </div>
                  <p className="create-game-flow__text--45">{q.content || "—"}</p>
                  <div className="create-game-flow__grid--6">
                    {q.options.map((o, i) => (
                      <div key={o.id} className="create-game-flow__panel--11" style={{ borderColor: o.id === q.correctAnswer ? "#1B998B" : "#E7D9BE", background: o.id === q.correctAnswer ? "#1B998B15" : "transparent" }}>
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
          <div className="create-game-flow__panel--10 admin-muted-text admin-bg-surface admin-accent-surface">
            Chưa có câu hỏi nào. Hãy quay lại bước "Câu hỏi" để thêm.
          </div>
        )}
      </div>
    </div>
  );
}
