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
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-3xl text-ink">{gameId ? "Chỉnh sửa trò chơi" : "Tạo trò chơi mới"}</h1>
        <button onClick={onCancel} className="text-sm text-[#8A7C63] hover:text-ink">Hủy</button>
      </div>

      <Stepper steps={steps} activeIdx={stepIdx} onJump={(i) => i < stepIdx && setStepIdx(i)} />

      <div className="note-card p-6 md:p-8 min-h-[380px]">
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

      <div className="flex items-center justify-between">
        <GhostButton onClick={() => setStepIdx(i => Math.max(0, i - 1))} disabled={stepIdx === 0}>← Quay lại</GhostButton>
        <div className="flex gap-3">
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
    <div className="flex items-center gap-1 sm:gap-2 overflow-x-auto pb-1">
      {steps.map((s, i) => (
        <Fragment key={s.id}>
          <button onClick={() => onJump(i)}
            className={`flex items-center gap-2 px-3 py-2 rounded-full text-xs sm:text-sm whitespace-nowrap font-body transition
              ${i === activeIdx ? "bg-ink text-paper font-semibold" : i < activeIdx ? "bg-teal/15 text-teal" : "bg-ink/5 text-[#8A7C63]"}`}>
            <span className="font-mono">{i + 1}</span>{s.label}
          </button>
          {i < steps.length - 1 && <div className="w-4 sm:w-8 h-px dash-rule flex-shrink-0"></div>}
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
      <h2 className="font-display text-xl text-ink mb-1">Chọn mẫu trò chơi</h2>
      <p className="text-sm text-[#8A7C63] mb-4">Mỗi mẫu mang một cách chơi khác nhau — chọn mẫu phù hợp với nội dung ôn tập của bạn.</p>
      <div className="mb-5">
        <p className="text-xs font-bold text-[#8A7C63] uppercase tracking-wide mb-2">Game có sẵn mới — mở chơi ngay</p>
        <div className="grid sm:grid-cols-2 gap-3">
          {READY_GAMES.map(g => (
            <button key={g.name} type="button" onClick={() => navigate(g.route)}
              className="text-left px-4 py-3 rounded-2xl border border-teal/30 bg-teal/5 hover:border-teal/60 transition">
              <span className="font-display text-sm text-ink">{g.name}</span>
              <span className="block text-xs text-[#8A7C63] mt-0.5">{g.desc} →</span>
            </button>
          ))}
        </div>
      </div>
      <input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Tìm mẫu trò chơi theo tên…"
        className="w-full note-card px-4 py-2.5 text-sm border-ink/10 focus:border-ticket mb-4"
      />
      {templates.length === 0 ? (
        <div className="py-10 text-center text-sm text-[#8A7C63]">Đang tải mẫu trò chơi...</div>
      ) : (
        <>
      <div className="flex flex-wrap gap-2 mb-6">
        {orderedCategories.map(c => (
          <button key={c.id} onClick={() => setFilter(c.id)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-body border transition ${filter === c.id ? "bg-ink text-paper border-ink" : "border-ink/15 text-ink/70 hover:border-ink/35"}`}>
            {categoryLabel(c)}
          </button>
        ))}
      </div>
      {list.length === 0 && (
        <div className="py-10 text-center text-sm text-[#8A7C63]">Không có mẫu nào khớp — thử xoá từ khoá hoặc chọn nhóm khác.</div>
      )}
      <div className="grid sm:grid-cols-2 gap-4">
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
            className={`text-left p-5 rounded-2xl border-2 transition flex gap-4 items-start
              ${isCurrent ? "border-ticket bg-ticket/5" : "border-ink/10 hover:border-ink/25"}
              ${locked ? "opacity-50 cursor-not-allowed hover:border-ink/10" : ""}`}>
            <TemplateThumb thumbnail={t.thumbnail} name={t.name} ring={t.ring} size={48} />
            <div className="min-w-0">
              <h3 className="font-display text-base text-ink">{t.name}</h3>
              <p className="text-sm text-[#8A7C63] mt-1">{t.description}</p>
              <div className="flex flex-wrap items-center gap-2 mt-2">
                <span className="inline-block text-[10px] font-semibold text-[#B7A987]">{CATEGORY_LABELS[t.category] || t.category}</span>
                {statusLabel && (
                  <span className={`inline-flex items-center text-[10px] font-mono px-1.5 py-0.5 rounded ${t.status === "inactive" ? "bg-ink/10 text-ink/50" : "bg-gold/15 text-[#8a6a10]"}`}>
                    {statusLabel}
                  </span>
                )}
                {tplConfig && (
                  <span className="inline-flex items-center gap-1 text-[10px] font-mono px-1.5 py-0.5 rounded bg-teal/10 text-teal">
                    <Settings className="w-3 h-3" /> {tplConfig.icon} {tplConfig.name}
                  </span>
                )}
              </div>
              {isCurrent && t.status !== "published" && (
                <p className="text-[11px] text-[#8a6a10] mt-1.5">Mẫu hiện tại (đã tắt/chưa xuất bản) — giữ nguyên cho game này</p>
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

const inputCls = "w-full note-card px-4 py-2.5 text-sm border-ink/10 focus:border-ticket";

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
      <h2 className="font-display text-xl text-ink mb-6">Nhập thông tin trò chơi</h2>

      {templates.length > 0 && (
        <div className="mb-6">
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
            <p className="text-xs text-teal mt-1.5 inline-flex items-center gap-1"><Check className="w-3.5 h-3.5" /> Mẫu này có giao diện chơi riêng (v{currentTpl.version || 1})</p>
          )}
          {currentTpl?.playMode === "classroom" && (
            <p className="text-xs text-ticket mt-1.5 font-semibold inline-flex items-center gap-1"><GraduationCap className="w-3.5 h-3.5" /> Chế độ lớp học — giáo viên điều khiển, học sinh lên chơi</p>
          )}
          <div className="mt-4">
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
              <p className="text-xs text-teal mt-1.5 inline-flex items-start gap-1">
                <Check className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                <span>Game sẽ nhận <code>config</code> trong <code>init</code> và tự sinh nội dung. Bước "Câu hỏi" sẽ bỏ qua.</span>
              </p>
            )}
          </div>
        </div>
      )}

      {templates.length > 0 && currentTpl?.htmlUrl && (
        <div className="mb-6 p-4 rounded-2xl bg-ink/[0.03] border border-ink/10">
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
            <p className="text-xs text-[#8A7C63] -mt-2">
              Mẫu này chưa có cấu hình riêng — game sẽ chạy theo mặc định của mẫu.
            </p>
          )}

          {configDef && (
            <>
              <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-[#8A7C63]">
                
                <span>{settingCount} luật chơi</span>
                <span>{listCount} danh sách</span>
                <span className={`inline-flex items-center gap-1 ${configErrorCount ? "text-ticket" : "text-teal"}`}>
                  {configErrorCount
                    ? <><AlertTriangle className="w-3 h-3" /> {configErrorCount} mục chưa hợp lệ</>
                    : <><Check className="w-3 h-3" /> dữ liệu mặc định hợp lệ</>}
                </span>
              </div>
              {savedKey === configKey && Object.keys(savedValues).length > 0 && (
                <p className="text-xs text-teal mt-2 inline-flex items-center gap-1">
                  <Check className="w-3.5 h-3.5" /> Giữ nguyên cấu hình đã lưu của game này ({configDef.name})
                </p>
              )}
              {configIssues.filter(i => i.level === "error").slice(0, 3).map((i, idx) => (
                <p key={idx} className="text-xs text-ticket mt-1 inline-flex items-start gap-1"><X className="w-3.5 h-3.5 shrink-0 mt-0.5" /> {i.message}</p>
              ))}
              <div className="flex flex-wrap gap-2 mt-3">
                {gameId ? (
                  <button
                    onClick={() => navigate("/dashboard/game-config")}
                    className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-ink text-paper hover:bg-ink2"
                  >
                    Mở trang cấu hình để chỉnh chi tiết →
                  </button>
                ) : (
                  <span className="text-xs text-[#B7A987]">Lưu game xong rồi bạn có thể chỉnh chi tiết ở trang “Cấu hình game”.</span>
                )}
              </div>
            </>
          )}
        </div>
      )}

      <div className="grid sm:grid-cols-2 gap-x-6">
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
        <textarea className={inputCls + " min-h-[90px]"} value={form.description} maxLength={200} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} placeholder="Mô tả ngắn gọn nội dung trò chơi..." />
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
      <div className="flex items-center justify-between mb-6">
        <h2 className="font-display text-xl text-ink">Quản lý câu hỏi</h2>
        <span className="text-xs font-mono text-[#8A7C63]">{questions.length} câu hỏi</span>
      </div>
      <AiQuestionPanel
        form={form}
        showToast={showToast}
        onAdd={(qs) => {
          setQuestions((prev) => (prev.length === 1 && prev[0].content === "" ? qs : [...prev, ...qs]));
          setOpenIdx(questions.length === 1 && questions[0].content === "" ? 0 : questions.length);
        }}
      />
      <div className="flex gap-3 mb-4">
        <GhostButton onClick={addQuestion} className="flex-1">+ Thêm câu hỏi</GhostButton>
        <PrimaryButton onClick={() => setShowPicker(true)} className="flex-1">Chọn từ câu hỏi có sẵn</PrimaryButton>
        <PrimaryButton onClick={() => setShowImportModal(true)} className="flex-1">Import câu hỏi</PrimaryButton>
      </div>
      <div className="space-y-3">
        {questions.map((q, idx) => {
          const isInputMode = q.inputMode === "input";
          return (
          <div key={q.id} className="border border-ink/10 rounded-2xl overflow-hidden">
            <button onClick={() => setOpenIdx(openIdx === idx ? -1 : idx)} className="w-full flex items-center justify-between px-4 py-3 bg-ink/[0.03] text-left">
              <span className="flex items-center gap-3 min-w-0">
                <span className="w-7 h-7 rounded-full bg-ink text-paper text-xs flex items-center justify-center font-mono flex-shrink-0">{idx + 1}</span>
                <span className="font-body text-sm text-ink truncate">{q.content || "Câu hỏi mới — nhấn để chỉnh sửa"}</span>
                {isInputMode && <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-teal/15 text-teal flex-shrink-0">INPUT</span>}
              </span>
              <span className="text-[#8A7C63] text-xs flex-shrink-0 ml-2">{openIdx === idx ? "▲" : "▼"}</span>
            </button>
            {openIdx === idx && (
              <div className="p-4 sm:p-5 border-t border-ink/10 space-y-4">
                <div className="flex items-center gap-3">
                  <span className="text-sm font-semibold text-ink">Loại câu hỏi:</span>
                  <div className="flex gap-2">
                    <button onClick={() => update(idx, { inputMode: "choice", correctAnswer: null })}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition border ${!isInputMode ? "bg-ink text-paper border-ink" : "border-ink/15 text-ink/60 hover:border-ink/35"}`}>
                      <ClipboardList className="w-3.5 h-3.5" /> Trắc nghiệm
                    </button>
                    <button onClick={() => update(idx, { inputMode: "input", correctAnswer: "", options: [] })}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition border ${isInputMode ? "bg-teal text-white border-teal" : "border-ink/15 text-ink/60 hover:border-ink/35"}`}>
                      <SquarePen className="w-3.5 h-3.5" /> Nhập đáp án
                    </button>
                  </div>
                </div>
                <Field label="Nội dung câu hỏi">
                  <textarea className={inputCls} value={q.content} onChange={e => update(idx, { content: e.target.value })} placeholder="Nhập câu hỏi..." />
                </Field>

                {!isInputMode ? (
                  <div>
                    <span className="block text-sm font-semibold text-ink mb-2">Phương án trả lời (chọn ô tròn cho đáp án đúng)</span>
                    <div className="space-y-2">
                      {q.options.map(o => (
                        <div key={o.id} className="flex items-center gap-2">
                          <button onClick={() => update(idx, { correctAnswer: o.id })}
                            className={`w-6 h-6 rounded-full border-2 flex-shrink-0 flex items-center justify-center transition ${q.correctAnswer === o.id ? "bg-teal border-teal text-white" : "border-ink/25"}`}>
                            {q.correctAnswer === o.id && <Check className="w-3.5 h-3.5" />}
                          </button>
                          <input className={inputCls} value={o.content} onChange={e => updateOption(idx, o.id, e.target.value)} placeholder="Nội dung đáp án" />
                          {q.options.length > 2 && <button onClick={() => removeOption(idx, o.id)} title="Xóa đáp án" className="text-[#B7A987] hover:text-ticket px-1"><X className="w-4 h-4" /></button>}
                        </div>
                      ))}
                    </div>
                    {q.options.length < 4 && <button onClick={() => addOption(idx)} className="text-sm text-ticket font-semibold mt-2 hover:underline">+ Thêm đáp án</button>}
                  </div>
                ) : (
                  <Field label="Đáp án đúng (học sinh sẽ nhập nội dung này)">
                    <input className={inputCls} value={q.correctAnswer || ""} onChange={e => update(idx, { correctAnswer: e.target.value })} placeholder="Ví dụ: 90, 3/4, x=5..." />
                  </Field>
                )}

                <div className="grid grid-cols-2 gap-4">
                  <Field label="Thời gian trả lời (giây)">
                    <input type="number" min={5} max={120} className={inputCls} value={q.timeLimit} onChange={e => update(idx, { timeLimit: Number(e.target.value) || 5 })} />
                  </Field>
                  <Field label="Điểm số">
                    <input type="number" min={10} step={10} className={inputCls} value={q.points} onChange={e => update(idx, { points: Number(e.target.value) || 10 })} />
                  </Field>
                </div>
                <div className="flex items-center justify-between pt-1">
                  <div className="flex gap-2">
                    <IconButton title="Di chuyển lên" onClick={() => move(idx, -1)}><ArrowUp /></IconButton>
                    <IconButton title="Di chuyển xuống" onClick={() => move(idx, 1)}><ArrowDown /></IconButton>
                  </div>
                  {questions.length > 1 && <button onClick={() => removeQuestion(idx)} className="text-sm text-ticket font-semibold hover:underline">Xóa câu hỏi</button>}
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
      <div className="p-5 sm:p-6 space-y-4">
        <h2 className="font-display text-lg text-ink">Chọn câu hỏi có sẵn</h2>

        <div className="flex flex-wrap gap-3">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm nội dung câu hỏi..."
            className="flex-1 min-w-[180px] px-3 py-2 rounded-lg border border-ink/10 bg-white text-sm"
          />
          <select
            value={filterGame}
            onChange={(e) => setFilterGame(e.target.value)}
            className="px-3 py-2 rounded-lg border border-ink/10 bg-white text-sm"
          >
            <option value="">-- Tất cả game --</option>
            {games?.map(g => (
              <option key={g._id} value={g._id}>{g.name}</option>
            ))}
          </select>
        </div>

        <div className="flex items-center justify-between text-xs text-[#8A7C63]">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={filtered.length > 0 && selected.size === filtered.length}
              onChange={toggleAll}
              className="accent-teal"
            />
            Chọn tất cả ({filtered.length})
          </label>
          <span>Đã chọn: {selected.size}</span>
        </div>

        {error && <p className="text-ticket text-sm">{error}</p>}

        {!allQuestions ? (
          <Loader label="Đang tải câu hỏi..." />
        ) : filtered.length === 0 ? (
          <div className="py-8 text-center text-sm text-[#8A7C63]">Không có câu hỏi nào phù hợp.</div>
        ) : (
          <div className="max-h-[50vh] overflow-y-auto space-y-2 pr-1">
            {filtered.map(q => (
              <label
                key={q.id}
                className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition
                  ${selected.has(q.id) ? "border-teal bg-teal/5" : "border-ink/10 hover:border-ink/20"}`}
              >
                <input
                  type="checkbox"
                  checked={selected.has(q.id)}
                  onChange={() => toggle(q.id)}
                  className="mt-0.5 accent-teal shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-ink line-clamp-2">{q.content}</p>
                  <div className="flex items-center gap-2 mt-1 text-[10px] text-[#8A7C63]">
                    <span className="inline-block px-1.5 py-0.5 rounded bg-teal/10 text-teal font-medium max-w-[100px] truncate">
                      {gameMap[q.gameId] || "—"}
                    </span>
                    <span>{q.options?.length || 0} đáp án</span>
                    <span className="inline-flex items-center gap-0.5"><Timer className="w-3 h-3" /> {q.timeLimit}s</span>
                    <span className="inline-flex items-center gap-0.5"><Star className="w-3 h-3" /> {q.points}</span>
                  </div>
                </div>
              </label>
            ))}
          </div>
        )}

        <div className="flex items-center justify-end gap-2 pt-3 border-t border-ink/5">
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
      <h2 className="font-display text-xl text-ink mb-1">Tùy chỉnh giao diện</h2>
      <p className="text-sm text-[#8A7C63] mb-6">Chọn tông màu vé sẽ hiển thị cho học sinh khi chơi.</p>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {THEMES.map(t => (
          <button key={t.id} onClick={() => setForm(f => ({ ...f, theme: t.id }))}
            className={`p-4 rounded-2xl border-2 flex flex-col items-center gap-3 transition ${form.theme === t.id ? "border-ink" : "border-ink/10 hover:border-ink/25"}`}>
            <div className="w-12 h-12 rounded-full stamp-token" style={{ "--ring": t.color, background: t.color + "22" }}></div>
            <span className="text-sm font-body">{t.label}</span>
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
      <h2 className="font-display text-xl text-ink mb-6">Xem trước</h2>
      <div className="rounded-3xl p-6 sm:p-8" style={{ background: `${themeColor}14` }}>
        <div className="flex items-center gap-4 mb-6">
          <TemplateThumb thumbnail={tpl?.thumbnail} name={tpl?.name || form.name} ring={themeColor} size={56} />
          <div>
            <h3 className="font-display text-2xl text-ink">{form.name || "Tên trò chơi"}</h3>
            <p className="text-sm text-[#8A7C63]">{form.subject} · {form.topic || "Chủ đề"}</p>
          </div>
        </div>
        <p className="text-sm text-[#8A7C63] mb-4">{form.description || "Chưa có mô tả."}</p>
        <div className="mb-6">
          <span className={`inline-block px-3 py-1 rounded-full text-xs font-mono ${form.status === "published" ? "bg-teal/15 text-teal" : "bg-ink/10 text-ink/60"}`}>
            {form.status === "published" ? <span className="inline-flex items-center gap-1"><Check className="w-3 h-3" /> Xuất bản</span> : "Nháp"}
          </span>
        </div>

        {hasHtml && (
          <div className="mb-6">
            <span className="text-xs font-mono text-[#8A7C63] uppercase mb-2 block">
              HTML Preview{configDef ? ` — đã nạp cấu hình “${configDef.name}”` : ""}
            </span>
            <div className="rounded-2xl overflow-hidden border-2 border-ink/10" style={{ height: 420 }}>
              <iframe srcDoc={previewHtml} className="w-full h-full border-0" title="HTML Preview" sandbox="allow-scripts" />
            </div>
          </div>
        )}

        {!hasHtml && (
          <div className="mb-6 p-4 rounded-2xl bg-ink/5 text-sm text-[#8A7C63]">
            Mẫu này chưa có HTML. Hãy cập nhật HTML trong trang quản lý mẫu trò chơi.
          </div>
        )}

        <div className="mb-6">
          <span className="text-xs font-mono text-[#8A7C63] uppercase mb-3 block">Cấu hình game</span>
          {configDef ? (
            <div className="p-4 rounded-2xl border border-ink/10 bg-ink/[0.03]">
              <div className="flex items-center gap-2 mb-2">
                <span className="text-xl leading-none">{configDef.icon}</span>
                <span className="font-display text-sm text-ink">{configDef.name}</span>
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-ink/10 text-ink/60">{configDef.key}</span>
              </div>
              <p className="text-xs text-[#8A7C63]">
                Lưu riêng cho game này: {(configDef.settings || []).length} luật chơi, {(configDef.lists || []).length} danh sách dữ liệu.
              </p>
              <p className={`text-xs mt-1 inline-flex items-center gap-1 ${configErrorCount ? "text-ticket" : "text-teal"}`}>
                {configErrorCount
                  ? <><AlertTriangle className="w-3.5 h-3.5" /> Còn {configErrorCount} mục chưa hợp lệ — xem trang “Cấu hình game”</>
                  : <><Check className="w-3.5 h-3.5" /> Dữ liệu hợp lệ</>}
              </p>
            </div>
          ) : (
            <div className="p-4 rounded-2xl bg-ink/5 text-sm text-[#8A7C63]">
              Game chạy theo mặc định nằm trong file HTML (không có chuỗi JSON riêng).
            </div>
          )}
        </div>

        {!isPlayToWin && questions.length > 0 && (
          <div>
            <span className="text-xs font-mono text-[#8A7C63] uppercase mb-3 block">Danh sách câu hỏi ({questions.length})</span>
            <div className="space-y-2">
              {questions.map((q, idx) => (
                <div key={q.id || idx} className="note-card p-4">
                  <div className="flex justify-between items-start mb-2">
                    <span className="w-6 h-6 rounded-full bg-ink text-paper text-xs flex items-center justify-center font-mono flex-shrink-0">{idx + 1}</span>
                    <span className="inline-flex items-center gap-0.5 text-xs font-mono text-[#8A7C63]"><Timer className="w-3 h-3" /> {q.timeLimit}s · <Star className="w-3 h-3" /> {q.points}</span>
                  </div>
                  <p className="font-body text-sm text-ink mb-2">{q.content || "—"}</p>
                  <div className="grid grid-cols-2 gap-2">
                    {q.options.map((o, i) => (
                      <div key={o.id} className="text-xs px-3 py-1.5 rounded-lg border" style={{ borderColor: o.id === q.correctAnswer ? "#1B998B" : "#E7D9BE", background: o.id === q.correctAnswer ? "#1B998B15" : "transparent" }}>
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
          <div className="p-4 rounded-2xl bg-ink/5 text-sm text-[#8A7C63]">
            Chưa có câu hỏi nào. Hãy quay lại bước "Câu hỏi" để thêm.
          </div>
        )}
      </div>
    </div>
  );
}
