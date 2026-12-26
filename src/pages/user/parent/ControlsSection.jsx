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
        <form onSubmit={submit} className="space-y-4 max-w-2xl">
          <div>
            <h1 className="text-xl font-bold text-[#1E293B]">Giới hạn giờ chơi của {child.name}</h1>
            <p className="text-sm text-[#64748B] mt-0.5">
              Áp dụng cho game học tập và game offline. Bài tập cô giáo giao vẫn làm được bình thường,
              kể cả trong giờ giới nghiêm.
            </p>
          </div>

          {savedBanner && (
            <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800">
              <Check className="h-4 w-4 shrink-0" />
              <span className="flex-1">Đã lưu giới hạn cho {child.name}.</span>
              {previous && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => saveControls(previous, { undo: true })}
                  className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-extrabold text-emerald-700 border border-emerald-200 disabled:opacity-50"
                >
                  <Undo2 className="h-3.5 w-3.5" /> Hoàn tác
                </button>
              )}
            </div>
          )}

          <div className={`${cardCls} p-5`}>
            <div className="flex items-center gap-3">
              <MoonStar className={`w-5 h-5 shrink-0 ${form.curfewEnabled ? "text-[#6366F1]" : "text-[#94A3B8]"}`} />
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-sm text-[#1E293B]">Giờ giới nghiêm</p>
                <p className="text-xs text-[#64748B]">Trong khung giờ này con không vào được game.</p>
              </div>
              <span className={`rounded-full px-2.5 py-1 text-[11px] font-extrabold ${form.curfewEnabled ? "bg-indigo-100 text-indigo-700" : "bg-slate-100 text-slate-500"}`}>
                {form.curfewEnabled ? "Đang bật" : "Đang tắt"}
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={!!form.curfewEnabled}
                aria-label="Bật giờ giới nghiêm"
                onClick={() => setForm({ ...form, curfewEnabled: !form.curfewEnabled })}
                className={`relative w-11 h-6 rounded-full transition-colors shrink-0 ${form.curfewEnabled ? "bg-[#6366F1]" : "bg-slate-200"}`}
              >
                <span className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-all ${form.curfewEnabled ? "left-[22px]" : "left-0.5"}`} />
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 mt-4">
              <label className="text-sm text-[#64748B]">Từ</label>
              <Time12Field label="Từ" value={form.curfewStart} disabled={!form.curfewEnabled} onChange={(v) => setForm({ ...form, curfewStart: v })} />
              <label className="text-sm text-[#64748B]">đến</label>
              <Time12Field label="Đến" value={form.curfewEnd} disabled={!form.curfewEnabled} onChange={(v) => setForm({ ...form, curfewEnd: v })} />
              <span className="text-xs text-slate-400">(gạt switch Sáng/Chiều; qua nửa đêm được, vd 09:00 Chiều–06:00 Sáng)</span>
            </div>
            {form.curfewEnabled && form.curfewStart === form.curfewEnd && (
              <p className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-600">
                Giờ bắt đầu và giờ kết thúc đang trùng nhau nên chưa lưu được.
              </p>
            )}
          </div>

          <div className={`${cardCls} p-5`}>
            <p className="font-semibold text-sm text-[#1E293B]">Giới hạn phút chơi mỗi ngày</p>
            <p className="text-xs text-[#64748B] mt-0.5">
              Cộng thời gian các ván game trong ngày; đủ hạn mức con không vào được ván mới.
              Muốn bỏ giới hạn hãy bấm rõ nút “Không giới hạn”.
            </p>
            <div className="flex flex-wrap items-center gap-2.5 mt-3">
              <input
                type="number"
                min="0"
                max="1440"
                step="1"
                value={form.dailyLimitMinutes}
                onChange={(e) => setForm({ ...form, dailyLimitMinutes: e.target.value })}
                className="w-28 px-3 py-2 rounded-xl border border-slate-200 text-sm font-semibold"
                aria-label="Số phút chơi mỗi ngày"
              />
              <span className="text-sm text-[#64748B]">phút/ngày</span>
              {[0, 30, 60, 90, 120].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setForm({ ...form, dailyLimitMinutes: m })}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold border ${Number(form.dailyLimitMinutes) === m && form.dailyLimitMinutes !== "" ? "bg-[#3B82F6] text-white border-[#3B82F6]" : "bg-white text-[#1E293B] border-slate-200"}`}
                >
                  {m === 0 ? "Không giới hạn" : `${m} phút`}
                </button>
              ))}
            </div>
          </div>

          <div className={`${cardCls} p-5`}>
            <p className="font-semibold text-sm text-[#1E293B] flex items-center gap-2">
              <Ban className="w-4 h-4 text-red-500" /> Chặn game theo môn học
            </p>
            <p className="text-xs text-[#64748B] mt-0.5">
              Bấm vào môn để đổi trạng thái. Môn “Đang chặn” sẽ không hiện trong danh sách game của con;
              môn “Đang cho phép” vẫn chơi bình thường. Bài tập giáo viên giao vẫn làm được.
            </p>
            {subjectsState === "loading" ? (
              <p className="text-sm text-slate-400 mt-3">Đang tải danh sách môn học…</p>
            ) : subjects.length === 0 && !(form.blockedSubjects || []).length ? (
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <p className="text-sm text-slate-400">Chưa tải được danh sách môn học.</p>
                <button type="button" onClick={loadSubjects} className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-extrabold text-[#1E293B]">Thử lại</button>
              </div>
            ) : (
              <div className="flex flex-wrap gap-2 mt-3">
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
                      className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold border transition-colors ${blocked ? "bg-red-600 text-white border-red-600" : "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100"}`}
                    >
                      {blocked ? <Ban className="h-3.5 w-3.5" /> : <Check className="h-3.5 w-3.5" />}
                      {blocked ? `Đang chặn: ${name}` : `Đang cho phép: ${name}`}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-sky-200 bg-sky-50 p-4 text-sm text-sky-900">
            <p className="flex items-center gap-2 font-extrabold"><Eye className="h-4 w-4" /> Xem trước trước khi lưu</p>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-[13px] leading-relaxed">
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
            {dirty && <p className="mt-2 text-xs font-extrabold text-amber-700">Có thay đổi chưa lưu.</p>}
          </div>

          {(saveError || (dirty && validationError)) && (
            <p className="px-3 py-2 rounded-xl bg-red-50 border border-red-200 text-red-600 text-xs font-semibold">
              {saveError || validationError}
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            <button type="submit" disabled={busy || !dirty || !!validationError} className={`${btnPrimary} disabled:opacity-50`}>
              {busy ? "Đang lưu..." : dirty ? "Lưu giới hạn" : "Chưa có thay đổi"}
            </button>
            <button
              type="button"
              disabled={busy || !dirty}
              onClick={() => { setForm(baseline); setSaveError(""); }}
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-2.5 text-sm font-extrabold text-[#1E293B] disabled:opacity-50"
            >
              <RotateCcw className="h-4 w-4" /> Đặt lại
            </button>
          </div>
        </form>
      )}
    </SectionState>
  );
}
