import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Check, Copy, Eye, EyeOff, Gamepad2, RefreshCw, RotateCcw, Save, TriangleAlert, X} from "lucide-react";
import { API_BASE, gameService, templateService } from "../../services/api.js";
import { Button, Input, Select, ConfirmModal, EmptyState, IconDownload, IconPlay, IconUpload, Loader, ManagementHeader } from "../../components/ui";
import { useConfirm } from "../../hooks/useConfirm.js";
import {
  SCHEMA_VERSION,
  buildConfigPayload,
  defaultValuesFor,
  getGameDef,
  listGameDefs,
  normalizeValues,
  readGameConfig,
  suggestGameKey,
  validateValues,
} from "../../games/_shared/gameConfigSchema.js";
import { injectGameConfig } from "../../games/_shared/injectGameConfig.js";
import { loadTemplateHtml } from "../../lib/hooks.js";

const EMPTY_EDITOR = { gameId: null, key: null, values: {}, dirty: false };

const draftKey = (id) => `eg_draft_cfg_${id}`;

function readDraft(id) {
  try {
    const raw = localStorage.getItem(draftKey(id));
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeDraft(id, data) {
  try { localStorage.setItem(draftKey(id), JSON.stringify(data)); } catch { /* ignore */ }
}

function clearDraft(id) {
  try { localStorage.removeItem(draftKey(id)); } catch { /* ignore */ }
}

// Luồng 2 bước: /api/games đã trả sẵn `config.key`; từ key này gọi tiếp
// /game-configs/:key?gameId=… để lấy đúng values cần hiển thị.
async function loadEditorForGame(game) {
  if (!game) return EMPTY_EDITOR;
  const draft = readDraft(game._id);
  const fromDraft = draft && getGameDef(draft.key) ? draft : null;
  const key = fromDraft ? draft.key : (suggestGameKey({ game }) || game.config?.key || null);
  if (!key) return { gameId: game._id, key: null, values: {}, dirty: false };

  let values = defaultValuesFor(key);
  try {
    const res = await gameService.getConfigByKey(key, game._id);
    if (res?.config?.values) values = normalizeValues(key, res.config.values);
  } catch { /* API lỗi → dùng bộ mặc định của game */ }

  if (fromDraft && fromDraft.values) {
    values = normalizeValues(key, fromDraft.values);
    return { gameId: game._id, key, values, dirty: true };
  }
  return { gameId: game._id, key, values, dirty: false };
}

const clone = (v) => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));

function formatSetting(def, value) {
  if (typeof value === "number") {
    if (def.format === "multiply") return `×${value.toFixed(1)}`;
    if (def.format === "seconds") return `${value}s`;
  }
  return String(value ?? "");
}

const inputCls = "game-config-editor__field note-card";

function SettingRow({ def, value, onChange }) {
  if (def.type === "toggle") {
    const on = value ?? def.default;
    return (
      <div className="game-config-editor__layout admin-flex-row">
        <div>
          <span className="game-config-editor__text">{def.label}</span>
          {def.help && <p className="game-config-editor__text--2 admin-muted-text">{def.help}</p>}
        </div>
        <Input variant="plain" eventChange
          type="checkbox"
          className="game-config-editor__field--2"
          checked={!!on}
          aria-label={def.label}
          onChange={(e) => onChange(e.target.checked)}
        />
      </div>
    );
  }
  const num = typeof value === "number" ? value : def.default;
  return (
    <div className="game-config-editor__panel">
      <div className="game-config-editor__layout--2 admin-flex-row">
        <span className="game-config-editor__text">{def.label}</span>
        <span className="game-config-editor__text--3">{formatSetting(def, num)}</span>
      </div>
      {def.help && <p className="game-config-editor__text--4 admin-muted-text">{def.help}</p>}
      <Input variant="plain" eventChange
        type="range"
        className="game-config-editor__field--3"
        min={def.min}
        max={def.max}
        step={def.step || 1}
        value={num}
        aria-label={def.label}
        onChange={(e) => onChange(parseFloat(e.target.value))}
      />
    </div>
  );
}

const ID_OK = /^[a-zA-Z0-9_-]{1,24}$/;

function EntitiesEditor({ list, table, onChange }) {
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [newId, setNewId] = useState("");
  const src = table && typeof table === "object" && !Array.isArray(table) ? table : {};
  const entries = Object.entries(src);
  const core = (list.fields || []).filter((f) => !f.advanced);
  const advanced = (list.fields || []).filter((f) => f.advanced);

  const setField = (id, fkey, val) => onChange({ ...src, [id]: { ...(src[id] || {}), [fkey]: val } });
  const rename = (oldId, nextId) => {
    const id = String(nextId).trim();
    if (!ID_OK.test(id) || src[id] !== undefined) return false;
    const out = {};
    Object.entries(src).forEach(([k, v]) => { out[k === oldId ? id : k] = v; });
    onChange(out);
    return true;
  };
  const addRow = () => {
    const id = newId.trim().toLowerCase().replace(/\s+/g, "_");
    if (!ID_OK.test(id) || src[id] !== undefined) { setNewId(""); return; }
    onChange({ ...src, [id]: {} });
    setNewId("");
  };

  return (
    <div className="game-config-editor__block note-card">
      <div className="game-config-editor__layout--3 admin-flex-row">
        <div>
          <h4 className="game-config-editor__heading">{list.title}</h4>
          {list.help && <p className="game-config-editor__text--2 admin-muted-text">{list.help}</p>}
        </div>
        <div className="game-config-editor__layout--4 admin-flex-row">
          <span className={`game-config-editor__text--5 admin-pill ${typeof list.min === "number" && entries.length < list.min ? "game-config-editor__text--6 admin-bg-surface admin-accent-surface" : "game-config-editor__text--7 admin-bg-surface admin-accent-surface"}`}>
            {entries.length} mục
          </span>
          {advanced.length > 0 && (
            <Button
              type="button"
              onClick={() => setShowAdvanced((v) => !v)}
              className="game-config-editor__button admin-muted-text admin-bg-surface admin-accent-surface admin-pill"
            >
              {showAdvanced ? "− Ẩn nâng cao" : "+ Nâng cao"}
            </Button>
          )}
        </div>
      </div>

      <div className="game-config-editor__layout--5 admin-flex-row">
        {entries.map(([id, item]) => (
          <div key={id} className="game-config-editor__panel--2 admin-panel-surface admin-bg-surface">
            <div className="game-config-editor__layout--6 admin-flex-row">
              <span className="game-config-editor__text--8 admin-muted-text">{list.idLabel || "id"}</span>
              <Input variant="plain" eventChange
                className={`${inputCls} game-config-editor__field--4`}
                defaultValue={id}
                aria-label={`${list.idLabel || "id"} ${id}`}
                onBlur={(e) => { if (e.target.value !== id) { if (!rename(id, e.target.value)) e.target.value = id; } }}
                onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }}
              />
              <Button
                type="button"
                className="game-config-editor__button--2 admin-paper-surface admin-flex-row admin-bg-surface"
                title="Xoá mục này"
                onClick={() => {
                  const out = { ...src };
                  delete out[id];
                  onChange(out);
                }}
              >
                <X className="game-config-editor__x" />
              </Button>
            </div>
            <div className="game-config-editor__grid">
              {[...core, ...(showAdvanced ? advanced : [])].map((f) => (
                <FieldInput key={f.key} field={f} value={item?.[f.key]} onChange={(v) => setField(id, f.key, v)} />
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="game-config-editor__layout--7 admin-flex-row">
        <Input variant="plain" eventChange
          className={`${inputCls} game-config-editor__field--5`}
          value={newId}
          onChange={(e) => setNewId(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") addRow(); }}
          placeholder={list.idHint || "id mới"}
          aria-label="id mới"
        />
        <Button type="button" className="game-config-editor__button--3 admin-ink-surface admin-bg-surface admin-accent-surface" onClick={addRow}>＋ Thêm</Button>
        <Button
          type="button"
          className="game-config-editor__button--4 admin-muted-text admin-paper-surface admin-bg-surface"
          onClick={() => onChange(clone(list.rows || {}))}
        >
          <RotateCcw className="game-config-editor__rotate-ccw" /> Về mẫu
        </Button>
      </div>
    </div>
  );
}

function FieldInput({ field, value, onChange }) {
  const label = (
    <span className="game-config-editor__text--9 admin-muted-text">
      {field.label || field.key}
      {field.optional ? " ·" : ""}
    </span>
  );
  if (field.type === "toggle") {
    return (
      <label className="game-config-editor__label admin-muted-text admin-flex-row">
        <Input variant="plain" eventChange type="checkbox" className="game-config-editor__field--6" checked={!!value} onChange={(e) => onChange(e.target.checked)} />
        {field.label || field.key}
      </label>
    );
  }
  if (field.type === "select") {
    return (
      <label className="game-config-editor__label--2">
        {label}
        <Select variant="plain" eventChange className={inputCls} value={value ?? ""} onChange={(e) => onChange(e.target.value)}>
          {(field.options || []).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </Select>
      </label>
    );
  }
  if (field.type === "number") {
    return (
      <label className="game-config-editor__label--2">
        {label}
        <Input variant="plain" eventChange
          type="number"
          className={inputCls}
          value={value === "" || value === undefined ? "" : value}
          step={field.step || 1}
          min={field.min}
          onChange={(e) => {
            const v = e.target.value;
            onChange(v === "" ? "" : parseFloat(v));
          }}
        />
      </label>
    );
  }
  return (
    <label className={`game-config-editor__label--2 ${field.cls === "wide" ? "game-config-editor__label--3" : ""}`}>
      {label}
      <Input variant="plain" eventChange className={inputCls} value={value ?? ""} onChange={(e) => onChange(e.target.value)} />
    </label>
  );
}

function JsonEditor({ list, value, onChange }) {
  const asText = (v) => JSON.stringify(v ?? list.rows ?? [], null, 2);
  const [text, setText] = useState(() => asText(value));
  const [err, setErr] = useState("");
  const [synced, setSynced] = useState(value);

  // Giữ đồng bộ khi giá trị bị đổi từ bên ngoài (đổi game, bấm "Về mẫu")
  if (value !== synced) {
    setSynced(value);
    setText(asText(value));
    setErr("");
  }

  const commit = (parsed) => {
    setSynced(parsed);
    onChange(parsed);
  };

  return (
    <div className="game-config-editor__block note-card">
      <div className="game-config-editor__layout--3 admin-flex-row">
        <div>
          <h4 className="game-config-editor__heading">{list.title}</h4>
          {list.help && <p className="game-config-editor__text--2 admin-muted-text">{list.help}</p>}
        </div>
        <div className="game-config-editor__layout--8 admin-flex-row">
          <Button
            type="button"
            className="game-config-editor__button--5 admin-muted-text admin-paper-surface admin-bg-surface"
            onClick={() => {
              const def = clone(list.rows);
              setSynced(def);
              setText(asText(def));
              setErr("");
              onChange(def);
            }}
          >
            <RotateCcw className="game-config-editor__rotate-ccw" /> Về mẫu
          </Button>
          <Button
            type="button"
            className="game-config-editor__button--6 admin-muted-text admin-bg-surface admin-accent-surface"
            onClick={() => {
              try {
                const t = JSON.stringify(JSON.parse(text), null, 2);
                setText(t);
                setErr("");
              } catch { /* giữ nguyên */ }
            }}
          >
            Format
          </Button>
        </div>
      </div>
      <Input type="textarea" variant="plain" eventChange
        value={text}
        onChange={(e) => {
          const t = e.target.value;
          setText(t);
          try {
            const parsed = JSON.parse(t);
            setErr("");
            commit(parsed);
          } catch (e2) {
            setErr("JSON chưa hợp lệ: " + e2.message);
          }
        }}
        spellCheck={false}
        className="game-config-editor__textarea note-card"
      />
      {err ? (
        <p className="game-config-editor__text--10">{err}</p>
      ) : (
        <p className="game-config-editor__text--11"><Check className="game-config-editor__check" /> JSON hợp lệ — {Array.isArray(value) ? `${value.length} mục` : "đã cập nhật"}</p>
      )}
    </div>
  );
}

function RowsBlock({ list, rows, defaults, min, onChange }) {
  const arr = Array.isArray(rows) ? rows : [];
  const short = typeof min === "number" && arr.length < min;

  return (
    <div>
      <div className="game-config-editor__layout--3 admin-flex-row">
        <div>
          <h4 className="game-config-editor__heading">{list.title}</h4>
          {list.help && <p className="game-config-editor__text--2 admin-muted-text">{list.help}</p>}
        </div>
        <span className={`game-config-editor__text--12 admin-pill ${short ? "game-config-editor__text--6 admin-bg-surface admin-accent-surface" : "game-config-editor__text--7 admin-bg-surface admin-accent-surface"}`}>
          {arr.length} mục{short ? ` · cần ≥ ${min}` : ""}
        </span>
      </div>

      <div className="game-config-editor__layout--9 admin-flex-row">
        {arr.map((item, i) => (
          <div key={i} className="game-config-editor__layout--10 admin-flex-row">
            {(list.fields || [{ key: null }]).map((f, fi) => {
              const value = list.itemType === "string" ? item : item?.[f.key];
              const cls = f.type === "color"
                ? "game-config-editor__cls admin-bg-surface"
                : `${inputCls} ${f.cls === "em" ? "game-config-editor__cls--2" : ""} ${f.cls === "ltr" ? "game-config-editor__cls--3" : ""}`;
              return (
                <Input variant="plain" eventChange
                  key={f.key || fi}
                  className={cls}
                  type={f.type || "text"}
                  value={value ?? ""}
                  placeholder={f.placeholder || ""}
                  aria-label={f.placeholder || f.key || "giá trị"}
                  onChange={(e) => {
                    const next = arr.slice();
                    if (list.itemType === "string") next[i] = e.target.value;
                    else next[i] = { ...next[i], [f.key]: e.target.value };
                    onChange(next);
                  }}
                />
              );
            })}
            <Button
              type="button"
              className="game-config-editor__button--7 admin-muted-text admin-paper-surface admin-flex-row admin-bg-surface"
              title="Nhân bản dòng này"
              onClick={() => onChange([...arr.slice(0, i + 1), clone(item), ...arr.slice(i + 1)])}
            >
              <Copy className="game-config-editor__copy" />
            </Button>
            <Button
              type="button"
              className="game-config-editor__button--8 admin-flex-row admin-bg-surface admin-accent-surface"
              title="Xoá dòng này"
              onClick={() => onChange(arr.filter((_, idx) => idx !== i))}
            >
              <X className="game-config-editor__x" />
            </Button>
          </div>
        ))}
      </div>

      <div className="game-config-editor__layout--11 admin-flex-row">
        <Button
          type="button"
          className="game-config-editor__button--9 admin-ink-surface admin-bg-surface admin-accent-surface"
          onClick={() => onChange([...arr, list.itemType === "string" ? (list.newItem ?? "") : clone(list.newItem || {})])}
        >
          ＋ Thêm
        </Button>
        <Button
          type="button"
          className="game-config-editor__button--10 admin-muted-text admin-paper-surface admin-bg-surface"
          onClick={() => onChange(clone(Array.isArray(defaults) ? defaults : []))}
        >
          <RotateCcw className="game-config-editor__rotate-ccw" /> Về mẫu
        </Button>
      </div>
    </div>
  );
}

function ListEditor({ list, value, onChange }) {
  if (list.kind === "entities") {
    return <EntitiesEditor list={list} table={value} onChange={onChange} />;
  }

  if (list.kind === "json") {
    return <JsonEditor list={list} value={value} onChange={onChange} />;
  }

  if (list.kind === "grouped") {
    const grouped = value && typeof value === "object" && !Array.isArray(value) ? value : {};
    return (
      <div className="game-config-editor__block note-card">
        <div className="game-config-editor__block--2">
          <h4 className="game-config-editor__heading">{list.title}</h4>
          {list.help && <p className="game-config-editor__text--2 admin-muted-text">{list.help}</p>}
        </div>
        <div className="game-config-editor__layout--12 admin-flex-row">
          {(list.groups || []).map((g) => (
            <details key={g.key} className="game-config-editor__block--3 note-card" open={!!g.open}>
              <summary className="game-config-editor__text--13">{g.title}</summary>
              <div className="game-config-editor__block--4">
                <RowsBlock
                  list={list}
                  rows={grouped[g.key]}
                  defaults={list.rows?.[g.key] || []}
                  min={g.min ?? list.min}
                  onChange={(rows) => onChange({ ...grouped, [g.key]: rows })}
                />
              </div>
            </details>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="game-config-editor__block note-card">
      <RowsBlock
        list={list}
        rows={value}
        defaults={list.rows || []}
        min={list.min}
        onChange={onChange}
      />
    </div>
  );
}

export default function GameConfigEditor({ showToast }) {
  const [games, setGames] = useState([]);
  const [status, setStatus] = useState({ loading: true, error: null });
  const [editor, setEditor] = useState(EMPTY_EDITOR);
  const [saving, setSaving] = useState(false);
  const [showJson, setShowJson] = useState(false);
  const [previewHtml, setPreviewHtml] = useState(null);
  const [previewBusy, setPreviewBusy] = useState(false);
  const [configBusy, setConfigBusy] = useState(false);
  const previewRef = useRef(null);
  const fileRef = useRef(null);
  const { askConfirm, confirmProps } = useConfirm();

  const defs = useMemo(() => listGameDefs(), []);
  const def = getGameDef(editor.key);
  const { gameId: editorGameId, key: editorKey, values: editorValues } = editor;
  const game = useMemo(() => games.find((g) => g._id === editor.gameId) || null, [games, editor.gameId]);
  const issues = useMemo(() => (editor.key ? validateValues(editor.key, editor.values) : []), [editor.key, editor.values]);
  const errorCount = issues.filter((i) => i.level === "error").length;
  const payload = useMemo(() => (editor.key ? buildConfigPayload(editor.key, editor.values) : null), [editor.key, editor.values]);

  const loadGames = useCallback(async (keepId) => {
    try {
      const list = await gameService.list({});
      const items = Array.isArray(list) ? list : [];
      setGames(items);
      const wanted = keepId && items.some((g) => g._id === keepId) ? keepId : (items[0]?._id || null);
      if (wanted) setConfigBusy(true);
      const next = await loadEditorForGame(items.find((g) => g._id === wanted) || null);
      setEditor(next);
      setStatus((prev) => ({ ...prev, error: null }));
    } catch (e) {
      setStatus((prev) => ({ ...prev, error: e.message || "Không tải được danh sách trò chơi" }));
    } finally {
      setStatus((prev) => ({ ...prev, loading: false }));
      setConfigBusy(false);
    }
  }, []);

  useEffect(() => { loadGames(); }, [loadGames]);

  useEffect(() => {
    if (!editorGameId || !editorKey) return;
    const t = setTimeout(() => writeDraft(editorGameId, { key: editorKey, values: editorValues, at: Date.now() }), 400);
    return () => clearTimeout(t);
  }, [editorGameId, editorKey, editorValues]);

  const changeValue = useCallback((fieldKey, v) => {
    setEditor((prev) => ({ ...prev, values: { ...prev.values, [fieldKey]: v }, dirty: true }));
  }, []);

  // Đổi loại cấu hình → lấy values của key đó từ API (nếu game này đã có), không có thì dùng mặc định
  const assignKey = useCallback(async (nextKey) => {
    if (!nextKey) { setEditor((prev) => ({ ...prev, key: null, values: {}, dirty: false })); return; }
    setConfigBusy(true);
    try {
      const next = await loadEditorForGame({ ...(game || {}), config: { key: nextKey } });
      setEditor((prev) => ({ ...prev, key: nextKey, values: next.values, dirty: true }));
    } finally {
      setConfigBusy(false);
    }
  }, [game]);

  const resetValues = useCallback(() => {
    if (!editor.key) return;
    askConfirm({
      title: "Đặt lại cấu hình",
      message: `Đặt toàn bộ cấu hình "${def?.name || editor.key}" về mặc định?`,
      confirmLabel: "Đặt lại",
      danger: false,
      onConfirm: () => setEditor((prev) => ({ ...prev, values: defaultValuesFor(prev.key), dirty: true })),
    });
  }, [editor.key, def, askConfirm]);

  const save = useCallback(async () => {
    if (!game || !editor.key) return;
    if (errorCount) {
      showToast(`Còn ${errorCount} mục chưa hợp lệ — xem mục “Kiểm tra dữ liệu”`, "error");
      return;
    }
    setSaving(true);
    try {
      await gameService.setConfig(game._id, buildConfigPayload(editor.key, editor.values));
      clearDraft(game._id);
      setEditor((prev) => ({ ...prev, dirty: false }));
      showToast("Đã lưu cấu hình lên máy chủ", "success");
      loadGames(game._id);
    } catch (e) {
      showToast(e.message || "Lỗi lưu cấu hình", "error");
    } finally {
      setSaving(false);
    }
  }, [game, editor.key, editor.values, errorCount, showToast, loadGames]);

  const copyJson = useCallback(async () => {
    if (!payload) return;
    try {
      await navigator.clipboard.writeText(JSON.stringify(payload, null, 2));
      showToast("Đã sao chép JSON cấu hình", "success");
    } catch {
      showToast("Không sao chép được — hãy xem và tải file JSON", "error");
    }
  }, [payload, showToast]);

  const downloadJson = useCallback(() => {
    if (!payload || !game) return;
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `config-${editor.key}-${game.code || game._id}.json`;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 500);
  }, [payload, game, editor.key]);

  const importJson = useCallback((text) => {
    try {
      const saved = readGameConfig(JSON.parse(text));
      const nextKey = saved.key || editor.key;
      if (!nextKey || !getGameDef(nextKey)) {
        showToast("File chưa có khoá game hợp lệ", "error");
        return;
      }
      setEditor((prev) => ({ ...prev, key: nextKey, values: normalizeValues(nextKey, saved.values), dirty: true }));
      showToast("Đã nhập cấu hình — nhớ bấm Lưu", "success");
    } catch {
      showToast("File JSON không hợp lệ", "error");
    }
  }, [editor.key, showToast]);

  const openPreview = useCallback(async () => {
    if (!editor.key) return;
    setPreviewBusy(true);
    try {
      let html = "";
      if (game?.templateId) {
        try {
          const tpl = await templateService.get(game.templateId);
          // htmlUrl là link file HTML trên Supabase (hoặc HTML thô nếu chưa migration)
          html = await loadTemplateHtml(tpl, `${game.templateId}:preview`);
        } catch { /* ignore */ }
      }
      if (!html && def?.file) {
        try {
          const res = await fetch(`${import.meta.env.BASE_URL}${def.file}`);
          if (res.ok) html = await res.text();
        } catch { /* ignore */ }
      }
      if (!html) {
        showToast("Không tìm thấy mã nguồn game để xem thử", "error");
        return;
      }
      setPreviewHtml(injectGameConfig(html, { key: editor.key, config: { key: editor.key, values: editor.values } }));
    } finally {
      setPreviewBusy(false);
    }
  }, [game, def, editor.key, editor.values, showToast]);

  const postPreviewInit = useCallback(() => {
    const win = previewRef.current?.contentWindow;
    if (!win) return;
    win.postMessage({
      type: "init",
      data: {
        gameId: editor.gameId,
        playerName: "Giáo viên",
        players: ["Giáo viên"],
        questions: [],
        apiBase: API_BASE,
        playMode: "solo",
        gameKey: editor.key,
        gameConfig: payload,
      },
    }, "*");
  }, [editor.gameId, editor.key, payload]);

  useEffect(() => {
    const onMessage = (e) => {
      if (e.source !== previewRef.current?.contentWindow) return;
      const type = e.data?.type;
      if (type === "ready" || type === "bridge-ready") postPreviewInit();
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [postPreviewInit]);

  if (status.loading) {
    return <div className="game-config-editor__layout--13 admin-flex-row"><Loader label="Đang tải danh sách trò chơi..." /></div>;
  }

  if (status.error) {
    return (
      <div className="game-config-editor__layout--14 admin-flex-row">
        <ManagementHeader title="Cấu hình game" subtitle="Dữ liệu riêng cho từng trò chơi" />
        <EmptyState
          icon={<TriangleAlert />}
          title={status.error}
          action={<Button type="button" className="game-config-editor__empty-state" onClick={() => loadGames(editorGameId)}>Thử lại</Button>}
        />
      </div>
    );
  }

  return (
    <div className="game-config-editor__layout--12 admin-flex-row">
      <ManagementHeader title="Cấu hình game" subtitle={`Mỗi trò chơi có chuỗi JSON riêng (schema v${SCHEMA_VERSION}) — sửa game này không ảnh hưởng game khác.`} />

      <div className="game-config-editor__layout--15 admin-flex-row note-card">
        <label className="game-config-editor__label--4 admin-muted-text" htmlFor="cfg-game">Trò chơi</label>
        <Select variant="plain" eventChange
          id="cfg-game"
          className={`${inputCls} game-config-editor__select admin-flex-grow`}
          value={editor.gameId || ""}
          onChange={(e) => {
            const g = games.find((x) => x._id === e.target.value);
            if (!g) return;
            setPreviewHtml(null);
            setConfigBusy(true);
            loadEditorForGame(g).then(setEditor).finally(() => setConfigBusy(false));
          }}
        >
          {games.length === 0 && <option value="">Chưa có trò chơi nào</option>}
          {games.map((g) => (
            <option key={g._id} value={g._id}>
              {g.name}{g.code ? ` (${g.code})` : ""}{g.config?.key ? " · đã có cấu hình" : ""}
            </option>
          ))}
        </Select>

        {configBusy && <span className="game-config-editor__text--14 admin-muted-text">⏳ Đang tải cấu hình…</span>}

        <label className="game-config-editor__label--4 admin-muted-text" htmlFor="cfg-key">Loại game</label>
        <Select variant="plain" eventChange
          id="cfg-key"
          className={`${inputCls} game-config-editor__select--2`}
          value={editor.key || ""}
          disabled={configBusy}
          onChange={(e) => assignKey(e.target.value)}
        >
          <option value="">— Chưa gán —</option>
          {defs.map((d) => <option key={d.key} value={d.key}>{d.icon} {d.name}</option>)}
        </Select>

        <Button
          type="button"
          disabled={!game || !editor.key || saving || !editor.dirty || configBusy}
          onClick={save}
          className="game-config-editor__button--11 admin-white-text admin-bg-surface admin-accent-surface"
        >
          <Save size={15} /> {saving ? "Đang lưu..." : "Lưu"}
        </Button>
        <Button
          type="button"
          disabled={!editor.key}
          onClick={resetValues}
          className="game-config-editor__button--12 admin-muted-text admin-paper-surface admin-bg-surface"
        >
          <RotateCcw size={15} /> Mặc định
        </Button>
        <Button
          type="button"
          disabled={previewBusy}
          onClick={() => (previewHtml ? setPreviewHtml(null) : openPreview())}
          className="game-config-editor__button--13 admin-ink-surface admin-bg-surface admin-accent-surface"
        >
          {previewHtml ? <EyeOff size={15} /> : <Eye size={15} />} {previewBusy ? "Đang tải..." : previewHtml ? "Ẩn xem thử" : "Xem thử"}
        </Button>
        <Button
          type="button"
          onClick={() => loadGames(editorGameId)}
          className="game-config-editor__button--14 admin-muted-text admin-paper-surface admin-bg-surface"
          title="Tải lại danh sách"
        >
          <RefreshCw size={15} />
        </Button>
      </div>

      {!game && <EmptyState icon={<Gamepad2 />} title="Chưa có trò chơi nào" subtitle="Tạo trò chơi ở mục “Trò chơi” trước khi chỉnh cấu hình." />}

      {game && !def && (
        <div className="game-config-editor__text--15 admin-muted-text note-card">
          Game này chưa gán loại cấu hình. Chọn “Loại game” ở thanh trên để tạo chuỗi JSON riêng cho game.
        </div>
      )}

      {game && def && (
        <div className="game-config-editor__grid--2">
          <div className="game-config-editor__layout--12 admin-flex-row">
            <div className="game-config-editor__panel--3 admin-white-text" style={{ background: "linear-gradient(135deg,#6C3BF5,#8B5CF6)" }}>
              <div className="game-config-editor__layout--16 admin-flex-row">
                <span className="game-config-editor__text--16">{def.icon}</span>
                <div>
                  <h2 className="game-config-editor__section-title">{def.name}</h2>
                  <p className="game-config-editor__text--17">{def.desc}</p>
                </div>
              </div>
              <div className="game-config-editor__layout--17 admin-flex-row">
                <span>game: {game.name}</span>
                <span>mã: {game.code || "—"}</span>
                <span>template: {game.templateId || "—"}</span>
                <span>{editor.dirty ? "có thay đổi chưa lưu" : "đã đồng bộ"}</span>
              </div>
            </div>

            {(def.settings || []).length > 0 && (
              <div className="game-config-editor__block note-card">
                <h3 className="game-config-editor__subsection-title">Luật chơi</h3>
                {(def.settings || []).map((s) => (
                  <SettingRow key={s.key} def={s} value={editor.values[s.key]} onChange={(v) => changeValue(s.key, v)} />
                ))}
              </div>
            )}

            {(def.lists || []).map((list) => (
              <ListEditor
                key={list.key}
                list={list}
                value={editor.values[list.key]}
                onChange={(v) => changeValue(list.key, v)}
              />
            ))}

            {issues.length > 0 && (
              <div className="game-config-editor__block note-card">
                <h3 className="game-config-editor__subsection-title--2">Kiểm tra dữ liệu</h3>
                <ul className="game-config-editor__list admin-flex-row">
                  {issues.slice(0, 40).map((i, idx) => (
                    <li key={idx} className={`game-config-editor__list-item ${i.level === "error" ? "game-config-editor__list-item--2" : "game-config-editor__list-item--3"}`}>
                      {i.level === "error" ? <X className="game-config-editor__x--2" /> : <span className="game-config-editor__text--18">!</span>} {i.message}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <div className="game-config-editor__layout--12 admin-flex-row">
            {previewHtml && (
              <div className="game-config-editor__block--5 note-card">
                <div className="game-config-editor__layout--18 admin-flex-row">
                  <span className="game-config-editor__text--19">
                    <IconPlay size={14} /> Xem thử
                  </span>
                  <Button type="button" onClick={postPreviewInit} className="game-config-editor__button--15 admin-muted-text">
                    Khởi động lại
                  </Button>
                </div>
                <iframe
                  ref={previewRef}
                  title="Xem thử game"
                  srcDoc={previewHtml}
                  sandbox="allow-scripts"
                  onLoad={postPreviewInit}
                  className="game-config-editor__panel--4 admin-paper-surface admin-bg-surface"
                />
              </div>
            )}

            <div className="game-config-editor__block--3 note-card">
              <div className="game-config-editor__layout--19 admin-flex-row">
                <Button
                  type="button"
                  className="game-config-editor__button--16"
                  onClick={() => setShowJson((v) => !v)}
                >
                  {showJson ? <EyeOff size={14} /> : <Eye size={14} />} JSON của game
                </Button>
                <div className="game-config-editor__layout--20 admin-flex-row">
                  <Button type="button" onClick={copyJson} className="game-config-editor__button--17 admin-muted-text admin-paper-surface admin-bg-surface" title="Sao chép">
                    <Copy size={14} />
                  </Button>
                  <Button type="button" onClick={downloadJson} className="game-config-editor__button--17 admin-muted-text admin-paper-surface admin-bg-surface" title="Tải file">
                    <IconDownload size={14} />
                  </Button>
                  <Button type="button" onClick={() => fileRef.current?.click()} className="game-config-editor__button--17 admin-muted-text admin-paper-surface admin-bg-surface" title="Nhập từ file">
                    <IconUpload size={14} />
                  </Button>
                </div>
              </div>
              {showJson && (
                <Input type="textarea" variant="plain" eventChange
                  readOnly
                  value={payload ? JSON.stringify(payload, null, 2) : ""}
                  className="game-config-editor__textarea note-card"
                />
              )}
            </div>

            <Input variant="plain" eventChange
              ref={fileRef}
              type="file"
              accept=".json,.txt,.js"
              className="game-config-editor__field--7"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                const reader = new FileReader();
                reader.onload = () => importJson(String(reader.result || ""));
                reader.readAsText(f);
                e.target.value = "";
              }}
            />
          </div>
        </div>
      )}

      <ConfirmModal {...confirmProps} />
    </div>
  );
}