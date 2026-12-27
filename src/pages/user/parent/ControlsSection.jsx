/* eslint-disable react-hooks/set-state-in-effect -- đồng bộ form khi đổi con/dữ liệu tải xong */
import { useEffect, useMemo, useState } from "react";
import { Ban, Check, Eye, MoonStar, RotateCcw, Undo2 } from "lucide-react";
import { parentApi } from "../../../services/parentApi.js";
import { setupService } from "../../../services/setupService.js";
import { btnPrimary, cardCls } from "./parentStyles.js";
import SectionState from "./SectionState.jsx";
import Time12Field from "./Time12Field.jsx";
import { useChildData } from "./useChildData.js";

import { Button, Input } from "../../../components/ui";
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
        <form onSubmit={submit} className="controls-section__form">
          <div>
            <h1 className="controls-section__title">Giới hạn giờ chơi của {child.name}</h1>
            <p className="controls-section__text">
              Áp dụng cho game học tập và game offline. Bài tập cô giáo giao vẫn làm được bình thường,
              kể cả trong giờ giới nghiêm.
            </p>
          </div>

          {savedBanner && (
            <div className="controls-section__layout admin-flex-row admin-bg-surface admin-accent-surface">
              <Check className="controls-section__check" />
              <span className="controls-section__text--2 admin-flex-grow">Đã lưu giới hạn cho {child.name}.</span>
              {previous && (
                <Button
                  type="button"
                  disabled={busy}
                  onClick={() => saveControls(previous, { undo: true })}
                  className="controls-section__button admin-bg-surface admin-pill"
                >
                  <Undo2 className="controls-section__undo2" /> Hoàn tác
                </Button>
              )}
            </div>
          )}

          <div className={`${cardCls} controls-section__block`}>
            <div className="controls-section__layout--2 admin-flex-row">
              <MoonStar className={`controls-section__moon-star ${form.curfewEnabled ? "controls-section__moon-star--2" : "controls-section__moon-star--3"}`} />
              <div className="controls-section__block--2 admin-flex-grow admin-min-width-zero">
                <p className="controls-section__text--3">Giờ giới nghiêm</p>
                <p className="controls-section__text--4">Trong khung giờ này con không vào được game.</p>
              </div>
              <span className={`controls-section__text--5 admin-pill ${form.curfewEnabled ? "controls-section__text--6 admin-bg-surface admin-accent-surface" : "controls-section__text--7 admin-bg-surface"}`}>
                {form.curfewEnabled ? "Đang bật" : "Đang tắt"}
              </span>
              <Button
                type="button"
                role="switch"
                aria-checked={!!form.curfewEnabled}
                aria-label="Bật giờ giới nghiêm"
                onClick={() => setForm({ ...form, curfewEnabled: !form.curfewEnabled })}
                className={`controls-section__button--2 admin-relative admin-pill ${form.curfewEnabled ? "controls-section__button--3 admin-bg-surface" : "controls-section__button--4 admin-bg-surface"}`}
              >
                <span className={`controls-section__badge admin-flat-shadow admin-bg-surface admin-pill ${form.curfewEnabled ? "controls-section__text--8" : "controls-section__text--9"}`} />
              </Button>
            </div>
            <div className="controls-section__layout--3 admin-flex-row">
              <label className="controls-section__label">Từ</label>
              <Time12Field label="Từ" value={form.curfewStart} disabled={!form.curfewEnabled} onChange={(v) => setForm({ ...form, curfewStart: v })} />
              <label className="controls-section__label">đến</label>
              <Time12Field label="Đến" value={form.curfewEnd} disabled={!form.curfewEnabled} onChange={(v) => setForm({ ...form, curfewEnd: v })} />
              <span className="controls-section__text--10">(gạt switch Sáng/Chiều; qua nửa đêm được, vd 09:00 Chiều–06:00 Sáng)</span>
            </div>
            {form.curfewEnabled && form.curfewStart === form.curfewEnd && (
              <p className="controls-section__badge--2 admin-border-danger admin-bg-surface admin-accent-surface">
                Giờ bắt đầu và giờ kết thúc đang trùng nhau nên chưa lưu được.
              </p>
            )}
          </div>

          <div className={`${cardCls} controls-section__block`}>
            <p className="controls-section__text--3">Giới hạn phút chơi mỗi ngày</p>
            <p className="controls-section__text--11">
              Cộng thời gian các ván game trong ngày; đủ hạn mức con không vào được ván mới.
              Muốn bỏ giới hạn hãy bấm rõ nút “Không giới hạn”.
            </p>
            <div className="controls-section__layout--4 admin-flex-row">
              <Input variant="plain" eventChange
                type="number"
                min="0"
                max="1440"
                step="1"
                value={form.dailyLimitMinutes}
                onChange={(e) => setForm({ ...form, dailyLimitMinutes: e.target.value })}
                className="controls-section__field"
                aria-label="Số phút chơi mỗi ngày"
              />
              <span className="controls-section__text--12">phút/ngày</span>
              {[0, 30, 60, 90, 120].map((m) => (
                <Button
                  key={m}
                  type="button"
                  onClick={() => setForm({ ...form, dailyLimitMinutes: m })}
                  className={`controls-section__button--5 admin-pill ${Number(form.dailyLimitMinutes) === m && form.dailyLimitMinutes !== "" ? "controls-section__button--6 admin-white-text admin-bg-surface" : "controls-section__button--7 admin-bg-surface"}`}
                >
                  {m === 0 ? "Không giới hạn" : `${m} phút`}
                </Button>
              ))}
            </div>
          </div>

          <div className={`${cardCls} controls-section__block`}>
            <p className="controls-section__text--13 admin-flex-row">
              <Ban className="controls-section__ban" /> Chặn game theo môn học
            </p>
            <p className="controls-section__text--11">
              Bấm vào môn để đổi trạng thái. Môn “Đang chặn” sẽ không hiện trong danh sách game của con;
              môn “Đang cho phép” vẫn chơi bình thường. Bài tập giáo viên giao vẫn làm được.
            </p>
            {subjectsState === "loading" ? (
              <p className="controls-section__text--14">Đang tải danh sách môn học…</p>
            ) : subjects.length === 0 && !(form.blockedSubjects || []).length ? (
              <div className="controls-section__layout--5 admin-flex-row">
                <p className="controls-section__text--15">Chưa tải được danh sách môn học.</p>
                <Button type="button" onClick={loadSubjects} className="controls-section__button--8 admin-bg-surface admin-pill">Thử lại</Button>
              </div>
            ) : (
              <div className="controls-section__layout--6 admin-flex-row">
                {[...new Set([...subjects, ...(form.blockedSubjects || [])])].map((name) => {
                  const blocked = (form.blockedSubjects || []).includes(name);
                  return (
                    <Button
                      key={name}
                      type="button"
                      aria-pressed={blocked}
                      onClick={() => setForm({
                        ...form,
                        blockedSubjects: blocked
                          ? form.blockedSubjects.filter((x) => x !== name)
                          : [...(form.blockedSubjects || []), name],
                      })}
                      className={`controls-section__button--9 admin-pill ${blocked ? "controls-section__button--10 admin-border-danger admin-white-text admin-bg-surface admin-accent-surface" : "controls-section__button--11 admin-bg-surface admin-accent-surface"}`}
                    >
                      {blocked ? <Ban className="controls-section__ban--2" /> : <Check className="controls-section__check--2" />}
                      {blocked ? `Đang chặn: ${name}` : `Đang cho phép: ${name}`}
                    </Button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="controls-section__panel admin-bg-surface admin-accent-surface">
            <p className="controls-section__text--16 admin-flex-row"><Eye className="controls-section__eye" /> Xem trước trước khi lưu</p>
            <ul className="controls-section__list">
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
            {dirty && <p className="controls-section__text--17">Có thay đổi chưa lưu.</p>}
          </div>

          {(saveError || (dirty && validationError)) && (
            <p className="controls-section__badge--3 admin-border-danger admin-bg-surface admin-accent-surface">
              {saveError || validationError}
            </p>
          )}
          <div className="controls-section__layout--7 admin-flex-row">
            <Button type="submit" disabled={busy || !dirty || !!validationError} className={`${btnPrimary} controls-section__button--12`}>
              {busy ? "Đang lưu..." : dirty ? "Lưu giới hạn" : "Chưa có thay đổi"}
            </Button>
            <Button
              type="button"
              disabled={busy || !dirty}
              onClick={() => { setForm(baseline); setSaveError(""); }}
              className="controls-section__button--13 admin-bg-surface admin-pill"
            >
              <RotateCcw className="controls-section__rotate-ccw" /> Đặt lại
            </Button>
          </div>
        </form>
      )}
    </SectionState>
  );
}
