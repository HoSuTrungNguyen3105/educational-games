/* eslint-disable react-hooks/set-state-in-effect -- đồng bộ form khi đổi con/dữ liệu tải xong */
import { useEffect, useMemo, useState } from "react";
import { Ban, Check, Eye, MoonStar, RotateCcw, Undo2 } from "lucide-react";
import { parentApi } from "../../../services/parentApi.js";
import { setupService } from "../../../services/setupService.js";
import { btnPrimary, cardCls } from "./parentStyles.js";
import SectionState from "./SectionState.jsx";
import Time12Field from "./Time12Field.jsx";
import { useChildData } from "./useChildData.js";

const DEFAULTS = {
  curfewEnabled: false,
  curfewStart: "21:00",
  curfewEnd: "06:00",
  dailyLimitMinutes: 0,
  blockedSubjects: [],
};

function normalizeControls(data) {
  return {
    curfewEnabled: !!data?.curfewEnabled,
    curfewStart: data?.curfewStart || DEFAULTS.curfewStart,
    curfewEnd: data?.curfewEnd || DEFAULTS.curfewEnd,
    dailyLimitMinutes: data?.dailyLimitMinutes ?? 0,
    blockedSubjects: Array.isArray(data?.blockedSubjects) ? [...data.blockedSubjects] : [],
  };
}

function sameControls(a, b) {
  return JSON.stringify(normalizeControls(a)) === JSON.stringify(normalizeControls(b));
}

function minutesOf(hhmm) {
  const [h, m] = String(hhmm || "00:00").split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}

function inCurfewNow(form) {
  if (!form.curfewEnabled || form.curfewStart === form.curfewEnd) return false;
  const vn = new Date(Date.now() + 7 * 3600 * 1000);
  const now = vn.getUTCHours() * 60 + vn.getUTCMinutes();
  const start = minutesOf(form.curfewStart);
  const end = minutesOf(form.curfewEnd);
  return start < end ? now >= start && now < end : now >= start || now < end;
}

function validate(form) {
  if (!form) return "Chưa tải được giới hạn hiện tại.";
  if (form.dailyLimitMinutes === "" || form.dailyLimitMinutes === null || form.dailyLimitMinutes === undefined) {
    return "Hãy nhập số phút mỗi ngày, hoặc bấm “Không giới hạn”. Ô trống không tự thành không giới hạn.";
  }
  const minutes = Number(form.dailyLimitMinutes);
  if (!Number.isInteger(minutes) || minutes < 0 || minutes > 1440) {
    return "Giới hạn phút phải là số nguyên từ 0 đến 1.440 phút/ngày.";
  }
  if (form.curfewEnabled && form.curfewStart === form.curfewEnd) {
    return "Giờ bắt đầu và giờ kết thúc giới nghiêm không được trùng nhau.";
  }
  return "";
}

// ── Giới hạn giờ chơi của con ─────────────────────────────────────────────
export default function ControlsSection({ child, showToast }) {
  const { data, loading, error, reload } = useChildData(child.id, parentApi.childControls);
  const [baseline, setBaseline] = useState(null);
  const [form, setForm] = useState(null);
  const [previous, setPrevious] = useState(null);
  const [savedBanner, setSavedBanner] = useState(false);
  const [busy, setBusy] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [subjects, setSubjects] = useState([]);
  const [subjectsState, setSubjectsState] = useState("loading");

  useEffect(() => {
    if (!data) return;
    const next = normalizeControls(data);
    setBaseline(next);
    setForm(next);
    setPrevious(null);
    setSavedBanner(false);
    setSaveError("");
  }, [data, child.id]);

  const loadSubjects = () => {
    setSubjectsState("loading");
    setupService.listSubjects()
      .then((list) => {
        const names = (Array.isArray(list) ? list : list?.items || list?.subjects || [])
          .map((x) => x?.name || x).filter(Boolean);
        setSubjects(names);
        setSubjectsState(names.length ? "ready" : "empty");
      })
      .catch(() => { setSubjects([]); setSubjectsState("error"); });
  };
  useEffect(loadSubjects, []);

  const dirty = !!form && !!baseline && !sameControls(form, baseline);
  const validationError = useMemo(() => validate(form), [form]);
  const blockedNow = form ? inCurfewNow(form) : false;

  async function saveControls(next, { undo = false } = {}) {
    const err = validate(next);
    if (err) { setSaveError(err); return false; }
    setBusy(true);
    setSaveError("");
    try {
      const before = baseline ? normalizeControls(baseline) : null;
      const savedRaw = await parentApi.setChildControls(child.id, {
        curfewEnabled: !!next.curfewEnabled,
        curfewStart: next.curfewStart,
        curfewEnd: next.curfewEnd,
        dailyLimitMinutes: Number(next.dailyLimitMinutes),
        blockedSubjects: next.blockedSubjects || [],
      });
      const saved = normalizeControls(savedRaw);
      setBaseline(saved);
      setForm(saved);
      setPrevious(undo ? null : before);
      setSavedBanner(true);
      showToast?.(undo ? `Đã hoàn tác giới hạn giờ chơi cho ${child.name}` : `Đã lưu giới hạn giờ chơi cho ${child.name}`, "success");
      return true;
    } catch (e) {
      setSaveError(e.message || "Lưu thất bại, vui lòng thử lại.");
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function submit(e) {
    e.preventDefault();
    if (!form || !dirty) return;
    await saveControls(form);
  }

  return (
    <SectionState loading={loading} error={error} onRetry={reload}>
      {form && (
        <form onSubmit={submit} className="edu-space-y-4 edu-max-w-2xl">
          <div>
            <h1 className="edu-text-xl edu-font-bold edu-text-1e293b">Giới hạn giờ chơi của {child.name}</h1>
            <p className="edu-text-sm edu-text-64748b edu-mt-0-5-f8e47d">
              Áp dụng cho game học tập và game offline. Bài tập cô giáo giao vẫn làm được bình thường,
              kể cả trong giờ giới nghiêm.
            </p>
          </div>

          {savedBanner && (
            <div className="edu-flex edu-flex-wrap edu-items-center edu-gap-3 edu-rounded-2xl edu-border edu-border-emerald-200 edu-bg-emerald-50 edu-px-4 edu-py-3 edu-text-sm edu-font-semibold edu-text-emerald-800">
              <Check className="edu-h-4 edu-w-4 edu-shrink-0" />
              <span className="edu-flex-1">Đã lưu giới hạn cho {child.name}.</span>
              {previous && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => saveControls(previous, { undo: true })}
                  className="edu-inline-flex edu-items-center edu-gap-1-5 edu-rounded-full edu-bg-white edu-px-3 edu-py-1-5 edu-text-xs edu-font-extrabold edu-text-emerald-700 edu-border edu-border-emerald-200 edu-disabled-opacity-50"
                >
                  <Undo2 className="edu-h-3-5 edu-w-3-5" /> Hoàn tác
                </button>
              )}
            </div>
          )}

          <div className={`${cardCls} edu-p-5`}>
            <div className="edu-flex edu-items-center edu-gap-3">
              <MoonStar className={`edu-w-5 edu-h-5 edu-shrink-0 ${form.curfewEnabled ? "edu-text-6366f1" : "edu-text-94a3b8"}`} />
              <div className="edu-flex-1 edu-min-w-0-179d12">
                <p className="edu-font-semibold edu-text-sm edu-text-1e293b">Giờ giới nghiêm</p>
                <p className="edu-text-xs edu-text-64748b">Trong khung giờ này con không vào được game.</p>
              </div>
              <span className={`edu-rounded-full edu-px-2-5 edu-py-1 edu-text-11px edu-font-extrabold ${form.curfewEnabled ? "edu-bg-indigo-100 edu-text-indigo-700" : "edu-bg-slate-100 edu-text-slate-500"}`}>
                {form.curfewEnabled ? "Đang bật" : "Đang tắt"}
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={!!form.curfewEnabled}
                aria-label="Bật giờ giới nghiêm"
                onClick={() => setForm({ ...form, curfewEnabled: !form.curfewEnabled })}
                className={`edu-relative edu-w-11 edu-h-6 edu-rounded-full edu-transition-colors edu-shrink-0 ${form.curfewEnabled ? "edu-bg-6366f1" : "edu-bg-slate-200"}`}
              >
                <span className={`edu-absolute edu-top-0-5 edu-w-5 edu-h-5 edu-rounded-full edu-bg-white edu-shadow edu-transition-all ${form.curfewEnabled ? "edu-left-22px" : "edu-left-0-5"}`} />
              </button>
            </div>
            <div className="edu-flex edu-flex-wrap edu-items-center edu-gap-2-5 edu-mt-4">
              <label className="edu-text-sm edu-text-64748b">Từ</label>
              <Time12Field label="Từ" value={form.curfewStart} disabled={!form.curfewEnabled} onChange={(v) => setForm({ ...form, curfewStart: v })} />
              <label className="edu-text-sm edu-text-64748b">đến</label>
              <Time12Field label="Đến" value={form.curfewEnd} disabled={!form.curfewEnabled} onChange={(v) => setForm({ ...form, curfewEnd: v })} />
              <span className="edu-text-xs edu-text-slate-400">(gạt switch Sáng/Chiều; qua nửa đêm được, vd 09:00 Chiều–06:00 Sáng)</span>
            </div>
            {form.curfewEnabled && form.curfewStart === form.curfewEnd && (
              <p className="edu-mt-3 edu-rounded-xl edu-border edu-border-red-200 edu-bg-red-50 edu-px-3 edu-py-2 edu-text-xs edu-font-semibold edu-text-red-600">
                Giờ bắt đầu và giờ kết thúc đang trùng nhau nên chưa lưu được.
              </p>
            )}
          </div>

          <div className={`${cardCls} edu-p-5`}>
            <p className="edu-font-semibold edu-text-sm edu-text-1e293b">Giới hạn phút chơi mỗi ngày</p>
            <p className="edu-text-xs edu-text-64748b edu-mt-0-5-f8e47d">
              Cộng thời gian các ván game trong ngày; đủ hạn mức con không vào được ván mới.
              Muốn bỏ giới hạn hãy bấm rõ nút “Không giới hạn”.
            </p>
            <div className="edu-flex edu-flex-wrap edu-items-center edu-gap-2-5 edu-mt-3">
              <input
                type="number"
                min="0"
                max="1440"
                step="1"
                value={form.dailyLimitMinutes}
                onChange={(e) => setForm({ ...form, dailyLimitMinutes: e.target.value })}
                className="edu-w-28 edu-px-3 edu-py-2 edu-rounded-xl edu-border edu-border-slate-200 edu-text-sm edu-font-semibold"
                aria-label="Số phút chơi mỗi ngày"
              />
              <span className="edu-text-sm edu-text-64748b">phút/ngày</span>
              {[0, 30, 60, 90, 120].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setForm({ ...form, dailyLimitMinutes: m })}
                  className={`edu-px-3 edu-py-1-5 edu-rounded-full edu-text-xs edu-font-bold edu-border ${Number(form.dailyLimitMinutes) === m && form.dailyLimitMinutes !== "" ? "edu-bg-3b82f6 edu-text-white edu-border-3b82f6" : "edu-bg-white edu-text-1e293b edu-border-slate-200"}`}
                >
                  {m === 0 ? "Không giới hạn" : `${m} phút`}
                </button>
              ))}
            </div>
          </div>

          <div className={`${cardCls} edu-p-5`}>
            <p className="edu-font-semibold edu-text-sm edu-text-1e293b edu-flex edu-items-center edu-gap-2">
              <Ban className="edu-w-4 edu-h-4 edu-text-red-500" /> Chặn game theo môn học
            </p>
            <p className="edu-text-xs edu-text-64748b edu-mt-0-5-f8e47d">
              Bấm vào môn để đổi trạng thái. Môn “Đang chặn” sẽ không hiện trong danh sách game của con;
              môn “Đang cho phép” vẫn chơi bình thường. Bài tập giáo viên giao vẫn làm được.
            </p>
            {subjectsState === "loading" ? (
              <p className="edu-text-sm edu-text-slate-400 edu-mt-3">Đang tải danh sách môn học…</p>
            ) : subjects.length === 0 && !(form.blockedSubjects || []).length ? (
              <div className="edu-mt-3 edu-flex edu-flex-wrap edu-items-center edu-gap-2">
                <p className="edu-text-sm edu-text-slate-400">Chưa tải được danh sách môn học.</p>
                <button type="button" onClick={loadSubjects} className="edu-rounded-full edu-border edu-border-slate-200 edu-bg-white edu-px-3 edu-py-1-5 edu-text-xs edu-font-extrabold edu-text-1e293b">Thử lại</button>
              </div>
            ) : (
              <div className="edu-flex edu-flex-wrap edu-gap-2 edu-mt-3">
                {[...new Set([...subjects, ...(form.blockedSubjects || [])])].map((name) => {
                  const blocked = (form.blockedSubjects || []).includes(name);
                  return (
                    <button
                      key={name}
                      type="button"
                      aria-pressed={blocked}
                      onClick={() => setForm({
                        ...form,
                        blockedSubjects: blocked
                          ? form.blockedSubjects.filter((x) => x !== name)
                          : [...(form.blockedSubjects || []), name],
                      })}
                      className={`edu-inline-flex edu-items-center edu-gap-1-5 edu-px-3-5 edu-py-1-5 edu-rounded-full edu-text-xs edu-font-bold edu-border edu-transition-colors ${blocked ? "edu-bg-red-600 edu-text-white edu-border-red-600" : "edu-bg-emerald-50 edu-text-emerald-700 edu-border-emerald-200 edu-hover-bg-emerald-100"}`}
                    >
                      {blocked ? <Ban className="edu-h-3-5 edu-w-3-5" /> : <Check className="edu-h-3-5 edu-w-3-5" />}
                      {blocked ? `Đang chặn: ${name}` : `Đang cho phép: ${name}`}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="edu-rounded-2xl edu-border edu-border-sky-200 edu-bg-sky-50 edu-p-4 edu-text-sm edu-text-sky-900">
            <p className="edu-flex edu-items-center edu-gap-2 edu-font-extrabold"><Eye className="edu-h-4 edu-w-4" /> Xem trước trước khi lưu</p>
            <ul className="edu-mt-2-2c9310 edu-list-disc edu-space-y-1 edu-pl-5 edu-text-13px edu-leading-relaxed">
              <li>
                {form.curfewEnabled
                  ? `Giới nghiêm ${form.curfewStart}–${form.curfewEnd}${form.curfewStart > form.curfewEnd ? " sáng hôm sau" : " cùng ngày"}; ngay lúc này con ${blockedNow ? "đang bị chặn vào game" : "chưa bị chặn bởi giờ giới nghiêm"}.`
                  : "Không bật giờ giới nghiêm."}
              </li>
              <li>
                {form.dailyLimitMinutes === ""
                  ? "Chưa nhập số phút/ngày."
                  : Number(form.dailyLimitMinutes) === 0
                    ? "Không giới hạn phút chơi mỗi ngày."
                    : `Tối đa ${Number(form.dailyLimitMinutes)} phút chơi game mỗi ngày.`}
              </li>
              <li>
                {(form.blockedSubjects || []).length
                  ? `Môn đang chặn: ${form.blockedSubjects.join(", ")}.`
                  : "Không chặn môn học nào."}
              </li>
              <li>Bài tập cô giáo giao vẫn làm được, kể cả khi game đang bị chặn.</li>
            </ul>
            {dirty && <p className="edu-mt-2-2c9310 edu-text-xs edu-font-extrabold edu-text-amber-700">Có thay đổi chưa lưu.</p>}
          </div>

          {(saveError || (dirty && validationError)) && (
            <p className="edu-px-3 edu-py-2 edu-rounded-xl edu-bg-red-50 edu-border edu-border-red-200 edu-text-red-600 edu-text-xs edu-font-semibold">
              {saveError || validationError}
            </p>
          )}
          <div className="edu-flex edu-flex-wrap edu-gap-2">
            <button type="submit" disabled={busy || !dirty || !!validationError} className={`${btnPrimary} edu-disabled-opacity-50`}>
              {busy ? "Đang lưu..." : dirty ? "Lưu giới hạn" : "Chưa có thay đổi"}
            </button>
            <button
              type="button"
              disabled={busy || !dirty}
              onClick={() => { setForm(baseline); setSaveError(""); }}
              className="edu-inline-flex edu-items-center edu-gap-1-5 edu-rounded-full edu-border edu-border-slate-200 edu-bg-white edu-px-4 edu-py-2-5 edu-text-sm edu-font-extrabold edu-text-1e293b edu-disabled-opacity-50"
            >
              <RotateCcw className="edu-h-4 edu-w-4" /> Đặt lại
            </button>
          </div>
        </form>
      )}
    </SectionState>
  );
}
