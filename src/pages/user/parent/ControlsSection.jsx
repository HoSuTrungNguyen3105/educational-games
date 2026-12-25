/* eslint-disable react-hooks/set-state-in-effect -- giữ nguyên hành vi cũ: đồng bộ form khi dữ liệu con tải xong */
import { useEffect, useState } from "react";
import { Ban, MoonStar } from "lucide-react";
import { parentApi } from "../../../services/parentApi.js";
import { setupService } from "../../../services/setupService.js";
import { btnPrimary, cardCls } from "./parentStyles.js";
import SectionState from "./SectionState.jsx";
import Time12Field from "./Time12Field.jsx";
import { useChildData } from "./useChildData.js";

// ── Giới hạn giờ chơi của con ─────────────────────────────────────────────
export default function ControlsSection({ child, showToast }) {
  const { data, loading, error, reload } = useChildData(child.id, parentApi.childControls);
  const [form, setForm] = useState(null);
  const [busy, setBusy] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [subjects, setSubjects] = useState([]);

  useEffect(() => { if (data) setForm({ blockedSubjects: [], ...data }); }, [data]);
  useEffect(() => {
    setupService.listSubjects()
      .then((list) => setSubjects((Array.isArray(list) ? list : list?.items || []).map((x) => x.name || x).filter(Boolean)))
      .catch(() => setSubjects([]));
  }, []);

  async function submit(e) {
    e.preventDefault();
    if (!form) return;
    setBusy(true);
    setSaveError("");
    try {
      const saved = await parentApi.setChildControls(child.id, {
        curfewEnabled: form.curfewEnabled,
        curfewStart: form.curfewStart,
        curfewEnd: form.curfewEnd,
        dailyLimitMinutes: Number(form.dailyLimitMinutes) || 0,
        blockedSubjects: form.blockedSubjects || [],
      });
      setForm(saved);
      if (showToast) showToast(`Đã lưu giới hạn giờ chơi cho ${child.name}`, "success");
    } catch (err) {
      setSaveError(err.message || "Lưu thất bại, vui lòng thử lại.");
    } finally {
      setBusy(false);
    }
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

          <div className={`${cardCls} p-5`}>
            <div className="flex items-center gap-3">
              <MoonStar className={`w-5 h-5 shrink-0 ${form.curfewEnabled ? "text-[#6366F1]" : "text-[#94A3B8]"}`} />
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-sm text-[#1E293B]">Giờ giới nghiêm</p>
                <p className="text-xs text-[#64748B]">Trong khung giờ này con không vào được game.</p>
              </div>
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
              <Time12Field
                label="Từ"
                value={form.curfewStart}
                disabled={!form.curfewEnabled}
                onChange={(v) => setForm({ ...form, curfewStart: v })}
              />
              <label className="text-sm text-[#64748B]">đến</label>
              <Time12Field
                label="Đến"
                value={form.curfewEnd}
                disabled={!form.curfewEnabled}
                onChange={(v) => setForm({ ...form, curfewEnd: v })}
              />
              <span className="text-xs text-slate-400">(gạt switch Sáng/Chiều; qua nửa đêm được, vd 09:00 Chiều–06:00 Sáng)</span>
            </div>
            {form.curfewEnabled && form.curfewStart && form.curfewEnd && form.curfewStart !== form.curfewEnd && (
              <p className="mt-3 px-3 py-2 rounded-xl bg-indigo-50 border border-indigo-100 text-xs font-semibold text-indigo-700">
                Con sẽ không vào được game từ {form.curfewStart} đến {form.curfewEnd}
                {form.curfewStart > form.curfewEnd ? " sáng hôm sau" : " cùng ngày"}.
                Muốn con chơi tới giờ nào rồi mới tắt thì đặt ô "Từ" là giờ đó.
              </p>
            )}
          </div>

          <div className={`${cardCls} p-5`}>
            <p className="font-semibold text-sm text-[#1E293B]">Giới hạn phút chơi mỗi ngày</p>
            <p className="text-xs text-[#64748B] mt-0.5">
              Cộng thời gian các ván game trong ngày; đủ hạn mức con không vào được ván mới.
              Để 0 là không giới hạn.
            </p>
            <div className="flex items-center gap-2.5 mt-3">
              <input
                type="number"
                min="0"
                max="1440"
                step="5"
                value={form.dailyLimitMinutes}
                onChange={(e) => setForm({ ...form, dailyLimitMinutes: e.target.value })}
                className="w-28 px-3 py-2 rounded-xl border border-slate-200 text-sm font-semibold"
              />
              <span className="text-sm text-[#64748B]">phút/ngày</span>
              {[30, 60, 90, 120].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setForm({ ...form, dailyLimitMinutes: m })}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold border ${
                    Number(form.dailyLimitMinutes) === m
                      ? "bg-[#3B82F6] text-white border-[#3B82F6]"
                      : "bg-white text-[#1E293B] border-slate-200"
                  }`}
                >
                  {m} phút
                </button>
              ))}
            </div>
          </div>

          <div className={`${cardCls} p-5`}>
            <p className="font-semibold text-sm text-[#1E293B] flex items-center gap-2">
              <Ban className="w-4 h-4 text-red-500" /> Chặn game theo môn học
            </p>
            <p className="text-xs text-[#64748B] mt-0.5">
              Môn bị chặn sẽ không hiện trong danh sách game của con. Bài tập giáo viên giao vẫn làm bình thường.
            </p>
            {subjects.length === 0 ? (
              <p className="text-sm text-slate-400 mt-3">Chưa tải được danh sách môn học.</p>
            ) : (
              <div className="flex flex-wrap gap-2 mt-3">
                {subjects.map((name) => {
                  const blocked = (form.blockedSubjects || []).includes(name);
                  return (
                    <button
                      key={name}
                      type="button"
                      onClick={() => setForm({
                        ...form,
                        blockedSubjects: blocked
                          ? form.blockedSubjects.filter((x) => x !== name)
                          : [...(form.blockedSubjects || []), name],
                      })}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition-colors ${blocked ? "bg-red-600 text-white border-red-600" : "bg-white text-[#1E293B] border-slate-200 hover:bg-slate-50"}`}
                    >
                      {blocked ? `Đã chặn: ${name}` : name}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {saveError && <p className="px-3 py-2 rounded-xl bg-red-50 border border-red-200 text-red-600 text-xs font-semibold">{saveError}</p>}
          <button type="submit" disabled={busy} className={btnPrimary}>
            {busy ? "Đang lưu..." : "Lưu giới hạn"}
          </button>
        </form>
      )}
    </SectionState>
  );
}
