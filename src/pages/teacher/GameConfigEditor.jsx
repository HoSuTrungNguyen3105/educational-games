import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Check, Copy, Eye, EyeOff, Gamepad2, RefreshCw, RotateCcw, Save, TriangleAlert, X} from "lucide-react";
import { API_BASE, gameService, templateService } from "../../services/api.js";
import { ConfirmModal, EmptyState, IconDownload, IconPlay, IconUpload, Loader, ManagementHeader } from '../../components/ui';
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

const inputCls = "edu-w-full note-card edu-px-2-5 edu-py-1-5 edu-text-sm edu-border-ink-10 edu-focus-border-ticket edu-outline-none";

function SettingRow({ def, value, onChange }) {
  if (def.type === "toggle") {
    const on = value ?? def.default;
    return (
      <div className="edu-py-2-5 edu-border-t edu-border-ink-10 edu-first-border-t-0 edu-flex edu-items-center edu-justify-between edu-gap-3">
        <div>
          <span className="edu-font-display edu-text-sm edu-text-ink">{def.label}</span>
          {def.help && <p className="edu-text-11px edu-text-8a7c63">{def.help}</p>}
        </div>
        <input
          type="checkbox"
          className="edu-w-5 edu-h-5 edu-accent-1b998b edu-shrink-0"
          checked={!!on}
          aria-label={def.label}
          onChange={(e) => onChange(e.target.checked)}
        />
      </div>
    );
  }
  const num = typeof value === "number" ? value : def.default;
  return (
    <div className="edu-py-2-5 edu-border-t edu-border-ink-10 edu-first-border-t-0">
      <div className="edu-flex edu-items-baseline edu-justify-between edu-gap-3">
        <span className="edu-font-display edu-text-sm edu-text-ink">{def.label}</span>
        <span className="edu-font-mono edu-text-sm edu-font-bold edu-text-ticket">{formatSetting(def, num)}</span>
      </div>
      {def.help && <p className="edu-text-11px edu-text-8a7c63 edu-mb-1">{def.help}</p>}
      <input
        type="range"
        className="edu-w-full edu-accent-e4572e"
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
    <div className="note-card edu-p-3-5">
      <div className="edu-flex edu-items-start edu-justify-between edu-gap-2 edu-mb-2">
        <div>
          <h4 className="edu-font-display edu-text-sm edu-text-ink">{list.title}</h4>
          {list.help && <p className="edu-text-11px edu-text-8a7c63">{list.help}</p>}
        </div>
        <div className="edu-flex edu-items-center edu-gap-2 edu-shrink-0">
          <span className={`edu-text-11px edu-font-bold edu-px-2 edu-py-0-5 edu-rounded-full ${typeof list.min === "number" && entries.length < list.min ? "edu-bg-ticket-15 edu-text-ticket" : "edu-bg-teal-15 edu-text-teal"}`}>
            {entries.length} mục
          </span>
          {advanced.length > 0 && (
            <button
              type="button"
              onClick={() => setShowAdvanced((v) => !v)}
              className="edu-text-11px edu-font-bold edu-px-2 edu-py-0-5 edu-rounded-full edu-bg-ink-10 edu-text-ink-60"
            >
              {showAdvanced ? "− Ẩn nâng cao" : "+ Nâng cao"}
            </button>
          )}
        </div>
      </div>

      <div className="edu-flex edu-flex-col edu-gap-2">
        {entries.map(([id, item]) => (
          <div key={id} className="edu-border edu-border-ink-10 edu-rounded-xl edu-p-2-5 edu-bg-paper2">
            <div className="edu-flex edu-items-center edu-gap-1-5 edu-mb-2">
              <span className="edu-text-10px edu-font-mono edu-text-8a7c63 edu-shrink-0">{list.idLabel || "id"}</span>
              <input
                className={`${inputCls} edu-font-mono edu-text-xs`}
                defaultValue={id}
                aria-label={`${list.idLabel || "id"} ${id}`}
                onBlur={(e) => { if (e.target.value !== id) { if (!rename(id, e.target.value)) e.target.value = id; } }}
                onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }}
              />
              <button
                type="button"
                className="edu-w-8 edu-h-8 edu-shrink-0 edu-rounded-lg edu-bg-paper edu-text-ticket edu-font-bold edu-flex edu-items-center edu-justify-center"
                title="Xoá mục này"
                onClick={() => {
                  const out = { ...src };
                  delete out[id];
                  onChange(out);
                }}
              >
                <X className="edu-w-4 edu-h-4" />
              </button>
            </div>
            <div className="edu-grid edu-grid-cols-2 edu-sm-grid-cols-3 edu-gap-1-5">
              {[...core, ...(showAdvanced ? advanced : [])].map((f) => (
                <FieldInput key={f.key} field={f} value={item?.[f.key]} onChange={(v) => setField(id, f.key, v)} />
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="edu-flex edu-flex-wrap edu-items-center edu-gap-2 edu-mt-2-5">
        <input
          className={`${inputCls} edu-max-w-160px edu-font-mono edu-text-xs`}
          value={newId}
          onChange={(e) => setNewId(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") addRow(); }}
          placeholder={list.idHint || "id mới"}
          aria-label="id mới"
        />
        <button type="button" className="edu-text-xs edu-font-bold edu-px-3 edu-py-1-5 edu-rounded-lg edu-bg-ink edu-text-paper" onClick={addRow}>＋ Thêm</button>
        <button
          type="button"
          className="edu-text-xs edu-font-bold edu-px-3 edu-py-1-5 edu-rounded-lg edu-bg-paper edu-text-ink-70"
          onClick={() => onChange(clone(list.rows || {}))}
        >
          <RotateCcw className="edu-mr-1 edu-inline edu-h-3-5 edu-w-3-5" /> Về mẫu
        </button>
      </div>
    </div>
  );
}

function FieldInput({ field, value, onChange }) {
  const label = (
    <span className="edu-block edu-text-10px edu-font-mono edu-text-8a7c63 edu-mb-0-5">
      {field.label || field.key}
      {field.optional ? " ·" : ""}
    </span>
  );
  if (field.type === "toggle") {
    return (
      <label className="edu-flex edu-items-center edu-gap-2 edu-text-xs edu-text-ink-70 edu-pt-3">
        <input type="checkbox" className="edu-w-4 edu-h-4 edu-accent-1b998b" checked={!!value} onChange={(e) => onChange(e.target.checked)} />
        {field.label || field.key}
      </label>
    );
  }
  if (field.type === "select") {
    return (
      <label className="edu-block">
        {label}
        <select className={inputCls} value={value ?? ""} onChange={(e) => onChange(e.target.value)}>
          {(field.options || []).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      </label>
    );
  }
  if (field.type === "number") {
    return (
      <label className="edu-block">
        {label}
        <input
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
    <label className={`edu-block ${field.cls === "wide" ? "edu-col-span-2 edu-sm-col-span-3" : ""}`}>
      {label}
      <input className={inputCls} value={value ?? ""} onChange={(e) => onChange(e.target.value)} />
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
    <div className="note-card edu-p-3-5">
      <div className="edu-flex edu-items-start edu-justify-between edu-gap-2 edu-mb-2">
        <div>
          <h4 className="edu-font-display edu-text-sm edu-text-ink">{list.title}</h4>
          {list.help && <p className="edu-text-11px edu-text-8a7c63">{list.help}</p>}
        </div>
        <div className="edu-flex edu-gap-1-5 edu-shrink-0">
          <button
            type="button"
            className="edu-text-11px edu-font-bold edu-px-2 edu-py-1 edu-rounded-lg edu-bg-paper edu-text-ink-60"
            onClick={() => {
              const def = clone(list.rows);
              setSynced(def);
              setText(asText(def));
              setErr("");
              onChange(def);
            }}
          >
            <RotateCcw className="edu-mr-1 edu-inline edu-h-3-5 edu-w-3-5" /> Về mẫu
          </button>
          <button
            type="button"
            className="edu-text-11px edu-font-bold edu-px-2 edu-py-1 edu-rounded-lg edu-bg-ink-10 edu-text-ink-60"
            onClick={() => {
              try {
                const t = JSON.stringify(JSON.parse(text), null, 2);
                setText(t);
                setErr("");
              } catch { /* giữ nguyên */ }
            }}
          >
            Format
          </button>
        </div>
      </div>
      <textarea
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
        className="edu-w-full edu-h-64 edu-font-mono edu-text-11px note-card edu-p-2-5 edu-border-ink-10 edu-outline-none edu-resize-y"
      />
      {err ? (
        <p className="edu-text-xs edu-text-ticket edu-mt-1-cc2c9a">{err}</p>
      ) : (
        <p className="edu-text-xs edu-text-teal edu-mt-1-cc2c9a edu-inline-flex edu-items-center edu-gap-1"><Check className="edu-w-3-5 edu-h-3-5" /> JSON hợp lệ — {Array.isArray(value) ? `${value.length} mục` : "đã cập nhật"}</p>
      )}
    </div>
  );
}

function RowsBlock({ list, rows, defaults, min, onChange }) {
  const arr = Array.isArray(rows) ? rows : [];
  const short = typeof min === "number" && arr.length < min;

  return (
    <div>
      <div className="edu-flex edu-items-start edu-justify-between edu-gap-2 edu-mb-2">
        <div>
          <h4 className="edu-font-display edu-text-sm edu-text-ink">{list.title}</h4>
          {list.help && <p className="edu-text-11px edu-text-8a7c63">{list.help}</p>}
        </div>
        <span className={`edu-shrink-0 edu-text-11px edu-font-bold edu-px-2 edu-py-0-5 edu-rounded-full ${short ? "edu-bg-ticket-15 edu-text-ticket" : "edu-bg-teal-15 edu-text-teal"}`}>
          {arr.length} mục{short ? ` · cần ≥ ${min}` : ""}
        </span>
      </div>

      <div className="edu-flex edu-flex-col edu-gap-1-5">
        {arr.map((item, i) => (
          <div key={i} className="edu-flex edu-items-center edu-gap-1-5">
            {(list.fields || [{ key: null }]).map((f, fi) => {
              const value = list.itemType === "string" ? item : item?.[f.key];
              const cls = f.type === "color"
                ? "edu-w-11 edu-h-9 edu-p-0-5 edu-rounded-lg edu-border edu-border-ink-15 edu-bg-white edu-cursor-pointer edu-shrink-0"
                : `${inputCls} ${f.cls === "em" ? "edu-w-14 edu-text-center edu-text-lg edu-shrink-0" : ""} ${f.cls === "ltr" ? "edu-w-14 edu-text-center edu-font-bold edu-uppercase edu-shrink-0" : ""}`;
              return (
                <input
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
            <button
              type="button"
              className="edu-w-8 edu-h-8 edu-shrink-0 edu-rounded-lg edu-bg-paper edu-text-ink-50 edu-hover-text-ticket edu-flex edu-items-center edu-justify-center"
              title="Nhân bản dòng này"
              onClick={() => onChange([...arr.slice(0, i + 1), clone(item), ...arr.slice(i + 1)])}
            >
              <Copy className="edu-w-4 edu-h-4" />
            </button>
            <button
              type="button"
              className="edu-w-8 edu-h-8 edu-shrink-0 edu-rounded-lg edu-bg-ticket-10 edu-text-ticket edu-font-bold edu-flex edu-items-center edu-justify-center"
              title="Xoá dòng này"
              onClick={() => onChange(arr.filter((_, idx) => idx !== i))}
            >
              <X className="edu-w-4 edu-h-4" />
            </button>
          </div>
        ))}
      </div>

      <div className="edu-flex edu-flex-wrap edu-gap-2 edu-mt-2-5">
        <button
          type="button"
          className="edu-text-xs edu-font-bold edu-px-3 edu-py-1-5 edu-rounded-lg edu-bg-ink edu-text-paper edu-hover-bg-ink2"
          onClick={() => onChange([...arr, list.itemType === "string" ? (list.newItem ?? "") : clone(list.newItem || {})])}
        >
          ＋ Thêm
        </button>
        <button
          type="button"
          className="edu-text-xs edu-font-bold edu-px-3 edu-py-1-5 edu-rounded-lg edu-bg-paper edu-text-ink-70 edu-hover-text-ticket"
          onClick={() => onChange(clone(Array.isArray(defaults) ? defaults : []))}
        >
          <RotateCcw className="edu-mr-1 edu-inline edu-h-3-5 edu-w-3-5" /> Về mẫu
        </button>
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
      <div className="note-card edu-p-3-5">
        <div className="edu-mb-3">
          <h4 className="edu-font-display edu-text-sm edu-text-ink">{list.title}</h4>
          {list.help && <p className="edu-text-11px edu-text-8a7c63">{list.help}</p>}
        </div>
        <div className="edu-flex edu-flex-col edu-gap-3">
          {(list.groups || []).map((g) => (
            <details key={g.key} className="note-card edu-p-3" open={!!g.open}>
              <summary className="edu-cursor-pointer edu-font-display edu-text-sm edu-text-ink">{g.title}</summary>
              <div className="edu-mt-2-5">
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
    <div className="note-card edu-p-3-5">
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
    return <div className="edu-p-12 edu-flex edu-items-center edu-justify-center"><Loader label="Đang tải danh sách trò chơi..." /></div>;
  }

  if (status.error) {
    return (
      <div className="edu-p-6 edu-flex edu-flex-col edu-gap-3">
        <ManagementHeader title="Cấu hình game" subtitle="Dữ liệu riêng cho từng trò chơi" />
        <EmptyState
          icon={<TriangleAlert />}
          title={status.error}
          action={<button type="button" className="edu-text-sm edu-font-bold edu-text-ticket" onClick={() => loadGames(editorGameId)}>Thử lại</button>}
        />
      </div>
    );
  }

  return (
    <div className="edu-flex edu-flex-col edu-gap-3">
      <ManagementHeader title="Cấu hình game" subtitle={`Mỗi trò chơi có chuỗi JSON riêng (schema v${SCHEMA_VERSION}) — sửa game này không ảnh hưởng game khác.`} />

      <div className="note-card edu-p-3 edu-flex edu-flex-wrap edu-items-center edu-gap-2">
        <label className="edu-text-xs edu-font-bold edu-text-ink-60" htmlFor="cfg-game">Trò chơi</label>
        <select
          id="cfg-game"
          className={`${inputCls} edu-flex-1 edu-min-w-220px`}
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
        </select>

        {configBusy && <span className="edu-text-11px edu-font-mono edu-text-8a7c63">⏳ Đang tải cấu hình…</span>}

        <label className="edu-text-xs edu-font-bold edu-text-ink-60" htmlFor="cfg-key">Loại game</label>
        <select
          id="cfg-key"
          className={`${inputCls} edu-min-w-170px`}
          value={editor.key || ""}
          disabled={configBusy}
          onChange={(e) => assignKey(e.target.value)}
        >
          <option value="">— Chưa gán —</option>
          {defs.map((d) => <option key={d.key} value={d.key}>{d.icon} {d.name}</option>)}
        </select>

        <button
          type="button"
          disabled={!game || !editor.key || saving || !editor.dirty || configBusy}
          onClick={save}
          className="edu-inline-flex edu-items-center edu-gap-1-5 edu-text-sm edu-font-bold edu-px-3-5 edu-py-2 edu-rounded-xl edu-bg-teal edu-text-white edu-disabled-opacity-35"
        >
          <Save size={15} /> {saving ? "Đang lưu..." : "Lưu"}
        </button>
        <button
          type="button"
          disabled={!editor.key}
          onClick={resetValues}
          className="edu-inline-flex edu-items-center edu-gap-1-5 edu-text-sm edu-font-bold edu-px-3 edu-py-2 edu-rounded-xl edu-bg-paper edu-text-ink-70 edu-disabled-opacity-35"
        >
          <RotateCcw size={15} /> Mặc định
        </button>
        <button
          type="button"
          disabled={previewBusy}
          onClick={() => (previewHtml ? setPreviewHtml(null) : openPreview())}
          className="edu-inline-flex edu-items-center edu-gap-1-5 edu-text-sm edu-font-bold edu-px-3 edu-py-2 edu-rounded-xl edu-bg-ink edu-text-paper edu-disabled-opacity-35"
        >
          {previewHtml ? <EyeOff size={15} /> : <Eye size={15} />} {previewBusy ? "Đang tải..." : previewHtml ? "Ẩn xem thử" : "Xem thử"}
        </button>
        <button
          type="button"
          onClick={() => loadGames(editorGameId)}
          className="edu-w-9 edu-h-9 edu-rounded-xl edu-bg-paper edu-text-ink-70 edu-inline-flex edu-items-center edu-justify-center"
          title="Tải lại danh sách"
        >
          <RefreshCw size={15} />
        </button>
      </div>

      {!game && <EmptyState icon={<Gamepad2 />} title="Chưa có trò chơi nào" subtitle="Tạo trò chơi ở mục “Trò chơi” trước khi chỉnh cấu hình." />}

      {game && !def && (
        <div className="note-card edu-p-4 edu-text-sm edu-text-ink-70">
          Game này chưa gán loại cấu hình. Chọn “Loại game” ở thanh trên để tạo chuỗi JSON riêng cho game.
        </div>
      )}

      {game && def && (
        <div className="edu-grid edu-grid-cols-1 edu-xl-grid-cols-minmax-0-1fr-400px edu-gap-3 edu-items-start">
          <div className="edu-flex edu-flex-col edu-gap-3">
            <div className="edu-rounded-2xl edu-p-4 edu-text-white" style={{ background: "linear-gradient(135deg,#6C3BF5,#8B5CF6)" }}>
              <div className="edu-flex edu-items-center edu-gap-3">
                <span className="edu-text-4xl edu-leading-none">{def.icon}</span>
                <div>
                  <h2 className="edu-font-display edu-text-lg edu-leading-tight">{def.name}</h2>
                  <p className="edu-text-xs edu-opacity-90">{def.desc}</p>
                </div>
              </div>
              <div className="edu-mt-3 edu-flex edu-flex-wrap edu-gap-x-4 edu-gap-y-1 edu-text-11px edu-opacity-90 edu-font-mono">
                <span>game: {game.name}</span>
                <span>mã: {game.code || "—"}</span>
                <span>template: {game.templateId || "—"}</span>
                <span>{editor.dirty ? "có thay đổi chưa lưu" : "đã đồng bộ"}</span>
              </div>
            </div>

            {(def.settings || []).length > 0 && (
              <div className="note-card edu-p-3-5">
                <h3 className="edu-font-display edu-text-sm edu-text-ink edu-mb-1">Luật chơi</h3>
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
              <div className="note-card edu-p-3-5">
                <h3 className="edu-font-display edu-text-sm edu-text-ink edu-mb-2">Kiểm tra dữ liệu</h3>
                <ul className="edu-flex edu-flex-col edu-gap-1 edu-text-xs">
                  {issues.slice(0, 40).map((i, idx) => (
                    <li key={idx} className={`edu-inline-flex edu-items-start edu-gap-1 ${i.level === "error" ? "edu-text-ticket" : "edu-text-b8791a"}`}>
                      {i.level === "error" ? <X className="edu-w-3-5 edu-h-3-5 edu-shrink-0 edu-mt-0-5-f8e47d" /> : <span className="edu-font-bold">!</span>} {i.message}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <div className="edu-flex edu-flex-col edu-gap-3">
            {previewHtml && (
              <div className="note-card edu-overflow-hidden">
                <div className="edu-flex edu-items-center edu-justify-between edu-gap-2 edu-px-3 edu-py-2 edu-border-b edu-border-ink-10">
                  <span className="edu-font-display edu-text-sm edu-text-ink edu-inline-flex edu-items-center edu-gap-1-5">
                    <IconPlay size={14} /> Xem thử
                  </span>
                  <button type="button" onClick={postPreviewInit} className="edu-text-11px edu-font-bold edu-text-ink-60 edu-hover-text-ticket">
                    Khởi động lại
                  </button>
                </div>
                <iframe
                  ref={previewRef}
                  title="Xem thử game"
                  srcDoc={previewHtml}
                  sandbox="allow-scripts"
                  onLoad={postPreviewInit}
                  className="edu-w-full edu-h-460px edu-border-0 edu-bg-paper"
                />
              </div>
            )}

            <div className="note-card edu-p-3">
              <div className="edu-flex edu-items-center edu-justify-between edu-gap-2 edu-mb-2">
                <button
                  type="button"
                  className="edu-font-display edu-text-sm edu-text-ink edu-inline-flex edu-items-center edu-gap-1-5"
                  onClick={() => setShowJson((v) => !v)}
                >
                  {showJson ? <EyeOff size={14} /> : <Eye size={14} />} JSON của game
                </button>
                <div className="edu-flex edu-gap-1-5">
                  <button type="button" onClick={copyJson} className="edu-w-8 edu-h-8 edu-rounded-lg edu-bg-paper edu-text-ink-60 edu-inline-flex edu-items-center edu-justify-center" title="Sao chép">
                    <Copy size={14} />
                  </button>
                  <button type="button" onClick={downloadJson} className="edu-w-8 edu-h-8 edu-rounded-lg edu-bg-paper edu-text-ink-60 edu-inline-flex edu-items-center edu-justify-center" title="Tải file">
                    <IconDownload size={14} />
                  </button>
                  <button type="button" onClick={() => fileRef.current?.click()} className="edu-w-8 edu-h-8 edu-rounded-lg edu-bg-paper edu-text-ink-60 edu-inline-flex edu-items-center edu-justify-center" title="Nhập từ file">
                    <IconUpload size={14} />
                  </button>
                </div>
              </div>
              {showJson && (
                <textarea
                  readOnly
                  value={payload ? JSON.stringify(payload, null, 2) : ""}
                  className="edu-w-full edu-h-64 edu-font-mono edu-text-11px note-card edu-p-2-5 edu-border-ink-10 edu-outline-none edu-resize-y"
                />
              )}
            </div>

            <input
              ref={fileRef}
              type="file"
              accept=".json,.txt,.js"
              className="edu-hidden"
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