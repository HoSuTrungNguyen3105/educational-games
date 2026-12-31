import { useCallback, useEffect, useMemo, useState } from "react";
import { BookOpenCheck, Check, Eye, EyeOff, RefreshCw, Trash2 } from "lucide-react";
import { wrongAnswersService } from "../../services/api.js";
import { Loader, ErrorState, PrimaryButton } from "../../components/ui";
import StudentPageHeader, { StudentPageLayout } from "../../components/student/StudentPageHeader.jsx";

/**
 * Sổ câu sai — sai đâu ôn đó. Câu sai được lưu từ bài tập/game qua
 * POST /api/wrong-answers; ở đây bé lọc theo môn, bấm thẻ để lật xem
 * đáp án đúng, thuộc rồi thì bấm "Đã thuộc" để xoá khỏi sổ.
 * Dùng cả độc lập (/wrong-answers) lẫn nhúng trong trang Bé.
 */
export default function WrongAnswersPage({ userAuth, onBack, embedded = false }) {
  const [items, setItems] = useState(null);
  const [error, setError] = useState(null);
  const [subject, setSubject] = useState("");
  const [flipped, setFlipped] = useState(() => new Set());
  const [busyId, setBusyId] = useState(null);
  const [confirmBulk, setConfirmBulk] = useState(false);

  const load = useCallback(async () => {
    try {
      const r = await wrongAnswersService.list();
      setItems(Array.isArray(r?.items) ? r.items : []);
      setError(null);
    } catch (e) {
      setItems((prev) => prev ?? []);
      setError(e?.message || "Không tải được sổ câu sai");
    }
  }, []);

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { if (userAuth?.user) load(); }, [load, userAuth?.user]);

  const subjects = useMemo(
    () => [...new Set((items || []).map((i) => i.subject).filter(Boolean))],
    [items],
  );
  const visible = (items || []).filter((i) => !subject || i.subject === subject);

  const toggleFlip = (id) => setFlipped((prev) => {
    const next = new Set(prev);
    if (next.has(id)) next.delete(id); else next.add(id);
    return next;
  });

  const mastered = async (item) => {
    if (busyId) return;
    setBusyId(item.id);
    try {
      await wrongAnswersService.mastered(item.id);
      setItems((list) => list.filter((i) => i.id !== item.id));
    } catch (e) {
      setError(e?.message || "Chưa xoá được, bé thử lại nhé");
    } finally {
      setBusyId(null);
    }
  };

  const bulkRemoveVisible = async () => {
    if (!visible.length || busyId) return;
    if (!confirmBulk) { setConfirmBulk(true); return; }
    setBusyId("bulk");
    try {
      await wrongAnswersService.bulkRemove(visible.map((i) => i.id));
      const ids = new Set(visible.map((i) => i.id));
      setItems((list) => list.filter((i) => !ids.has(i.id)));
      setConfirmBulk(false);
    } catch (e) {
      setError(e?.message || "Chưa xoá được, bé thử lại nhé");
    } finally { setBusyId(null); }
  };

  if (!userAuth?.user) {
    return (
      <div className="flex-1 flex items-center justify-center px-6 py-10">
        <div className="text-center anim-pop">
          <div className="mb-4 flex justify-center text-rose-500"><BookOpenCheck className="w-14 h-14" /></div>
          <h2 className="font-display text-xl text-ink mb-2">Chưa đăng nhập</h2>
          <p className="text-sm text-[#8A7C63] mb-4">Bé đăng nhập để xem sổ câu sai của mình nhé</p>
          {onBack && <PrimaryButton onClick={onBack}>← Về trang chủ</PrimaryButton>}
        </div>
      </div>
    );
  }

  return (
    <StudentPageLayout embedded={embedded} widthClass="max-w-6xl">
      {!embedded && <StudentPageHeader title="Sổ câu sai" subtitle="Sai đâu ôn đó — lật thẻ xem đáp án, thuộc rồi thì đánh dấu nhé!" onBack={onBack} />}

      {items !== null && items.length > 0 && (
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-rose-100 px-3 py-1.5 text-xs font-extrabold text-rose-700">
            📕 {items.length} câu cần ôn
          </span>
          {["", ...subjects].map((s) => (
            <button
              key={s || "all"}
              onClick={() => setSubject(s)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-extrabold transition ${subject === s ? "bg-rose-500 text-white shadow" : "bg-white text-ink/60 border border-ink/10 hover:border-rose-300"}`}
            >
              {s || "Tất cả môn"}
            </button>
          ))}
          <button onClick={bulkRemoveVisible} disabled={busyId === "bulk"}
            className="inline-flex items-center gap-1 rounded-full border border-rose-200 px-3 py-1.5 text-xs font-extrabold text-rose-600 hover:bg-rose-50 disabled:opacity-50">
            <Trash2 className="w-3.5 h-3.5" /> {confirmBulk ? `Bấm nữa để xoá ${visible.length} câu đang hiện` : "Xoá các câu đang hiện"}
          </button>
          <button onClick={load} className="ml-auto inline-flex items-center gap-1 text-xs font-bold text-ink/50 hover:text-ink">
            <RefreshCw className="w-3.5 h-3.5" /> Làm mới
          </button>
        </div>
      )}

      {error && items?.length === 0 ? (
        <ErrorState title="Không tải được sổ câu sai" subtitle={error} onRetry={load} />
      ) : items === null ? (
        <Loader label="Đang mở sổ câu sai..." />
      ) : items.length === 0 ? (
        <div className="rounded-3xl border border-emerald-200 bg-emerald-50 px-6 py-10 text-center">
          <div className="text-5xl mb-3">🎉</div>
          <h2 className="font-display text-lg text-ink">Sổ trống trơn — giỏi quá!</h2>
          <p className="mt-1 text-sm text-ink/55">
            Bé chưa có câu sai nào cần ôn. Làm bài tập hoặc chơi game, câu nào sai sẽ tự vào sổ này để ôn lại.
          </p>
        </div>
      ) : visible.length === 0 ? (
        <p className="py-8 text-center text-sm text-ink/50">Môn này không còn câu sai nào 🎈</p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {visible.map((item) => {
            const open = flipped.has(item.id);
            return (
              <article key={item.id} className="note-card flex flex-col p-4">
                <div className="mb-2 flex flex-wrap items-center gap-1.5 text-[11px] font-extrabold">
                  {item.subject && (
                    <span className="rounded-full bg-sky-100 px-2 py-0.5 text-sky-700">{item.subject}</span>
                  )}
                  {item.source && <span className="text-ink/40">{item.source}</span>}
                  {item.count > 1 && (
                    <span className="rounded-full bg-rose-100 px-2 py-0.5 text-rose-600">
                      Sai {item.count} lần
                    </span>
                  )}
                </div>
                <p className="font-bold text-ink leading-snug">{item.question}</p>
                {item.yourAnswer && (
                  <p className="mt-1.5 text-sm text-rose-500">
                    Bé đã trả lời: <span className="font-semibold line-through decoration-rose-300">{item.yourAnswer}</span>
                  </p>
                )}
                {open ? (
                  <p className="mt-2 rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2 text-sm font-bold text-emerald-700">
                    ✅ Đáp án đúng: {item.correctAnswer}
                  </p>
                ) : (
                  <p className="mt-2 rounded-xl bg-ink/5 px-3 py-2 text-sm text-ink/40">
                    Đáp án đang úp — bé tự nhớ lại trước nhé!
                  </p>
                )}
                <div className="mt-3 flex gap-2 pt-1 mt-auto">
                  <button
                    onClick={() => toggleFlip(item.id)}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-sky-500 px-3 py-2 text-xs font-extrabold text-white shadow active:scale-95 transition"
                  >
                    {open ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    {open ? "Úp lại" : "Lật xem đáp án"}
                  </button>
                  <button
                    onClick={() => mastered(item)}
                    disabled={busyId === item.id}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-emerald-500 px-3 py-2 text-xs font-extrabold text-white shadow active:scale-95 transition disabled:opacity-50"
                  >
                    <Check className="w-3.5 h-3.5" /> Đã thuộc
                  </button>
                  <button
                    onClick={() => mastered(item)}
                    disabled={busyId === item.id}
                    aria-label="Xoá khỏi sổ"
                    title="Xoá khỏi sổ"
                    className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-rose-200 text-rose-500 hover:bg-rose-50 disabled:opacity-50"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </StudentPageLayout>
  );
}