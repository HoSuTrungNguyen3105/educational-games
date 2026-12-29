import { useCallback, useEffect, useMemo, useState } from "react";
import { AlertTriangle, BookOpen, Check, Compass, Flame, GraduationCap, Map as MapIcon, RefreshCw, Target, X } from "lucide-react";
import { learningPathService } from "../../services/api.js";
import { navigate } from "../../lib/router.js";
import { Loader, ErrorState, PrimaryButton } from "../../components/ui";
import StudentPageHeader, { StudentPageLayout } from "../../components/student/StudentPageHeader.jsx";
import BottomNav from "../../components/BottomNav.jsx";

/**
 * Lộ trình học của bé (mục 1–3): bản đồ kỹ năng theo môn/chủ đề + kiểm
 * tra xếp lớp, luyện tập câu dùng nhiều ngữ cảnh, ôn câu sai ĐẾN HẠN
 * theo lịch cách quãng, và kế hoạch gỡ điểm nghẽn. Chấm điểm phía
 * server — client không giữ đáp án đúng trước khi nộp.
 */
const LEVEL_LABEL = { beginner: "Mới bắt đầu 🌱", developing: "Đang tiến bộ 🌿", proficient: "Vững vàng 🌳" };
const STATUS = {
  mastered: { label: "Đã vững", cls: "bg-emerald-100 text-emerald-700", bar: "bg-emerald-500" },
  "in-progress": { label: "Đang học", cls: "bg-sky-100 text-sky-700", bar: "bg-sky-500" },
  "not-started": { label: "Chưa bắt đầu", cls: "bg-ink/5 text-ink/50", bar: "bg-ink/20" },
  bottleneck: { label: "Điểm nghẽn", cls: "bg-rose-100 text-rose-700", bar: "bg-rose-500" },
};

function Quiz({ title, questions, onSubmit, onClose }) {
  const [answers, setAnswers] = useState({});
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const done = Object.keys(answers).length;
  const submit = async () => {
    setBusy(true); setError(null);
    try {
      setResult(await onSubmit(questions.map((q) => ({ questionId: q.id, answer: answers[q.id] }))));
    } catch (e) { setError(e?.message || "Chưa nộp được, bé thử lại nhé"); }
    finally { setBusy(false); }
  };
  const byId = useMemo(() => new Map((result?.results || []).map((r) => [r.questionId, r])), [result]);
  return (
    <section className="rounded-3xl border border-ink/10 bg-white p-4 sm:p-6 shadow-sm">
      <div className="flex items-center gap-2 mb-1">
        <Target className="w-5 h-5 text-teal-600" />
        <h2 className="font-display text-lg text-ink">{title}</h2>
        <button onClick={onClose} className="ml-auto text-sm font-bold text-ink/50 hover:text-ink">Đóng</button>
      </div>
      {result ? (
        <div className="rounded-2xl bg-teal-50 border border-teal-200 px-4 py-3 mb-4 text-sm text-teal-900">
          <b>Kết quả: {result.correctCount}/{result.total} câu đúng ({result.scorePct}%)</b>
          {result.level && <> — Mức của bé: <b>{LEVEL_LABEL[result.level] || result.level}</b>
            {result.recommendedSkill && <>. Nên bắt đầu từ kỹ năng <b>“{result.recommendedSkill}”</b>.</>}</>}
          {result.wrongSaved > 0 && <> {result.wrongSaved} câu sai đã vào sổ, hẹn ôn lại ngày mai 📕</>}
        </div>
      ) : (
        <p className="text-sm text-ink/55 mb-4">Đã chọn {done}/{questions.length} câu — chọn đủ rồi bấm Nộp bài nhé.</p>
      )}
      <ol className="space-y-4">
        {questions.map((q, i) => {
          const r = byId.get(q.id);
          return (
            <li key={q.id} className="rounded-2xl border border-ink/10 p-3.5">
              <p className="font-bold text-ink text-sm sm:text-base">{i + 1}. {q.content}</p>
              <p className="text-xs text-ink/45 mt-0.5">{q.skill}{q.grade ? ` · Lớp ${q.grade}` : ""} · {q.difficulty === "easy" ? "Cơ bản" : q.difficulty === "hard" ? "Nâng cao" : "Trung bình"}</p>
              <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
                {q.options.map((o) => {
                  const picked = answers[q.id] === o.id;
                  const state = result
                    ? o.id === r?.correctAnswer ? "border-emerald-400 bg-emerald-50 text-emerald-800"
                      : picked ? "border-rose-400 bg-rose-50 text-rose-800" : "border-ink/10 text-ink/60"
                    : picked ? "border-teal-500 bg-teal-50 text-teal-900" : "border-ink/10 hover:border-teal-300 text-ink";
                  return (
                    <button key={o.id} disabled={!!result} onClick={() => setAnswers((a) => ({ ...a, [q.id]: o.id }))}
                      className={`rounded-xl border px-3 py-2 text-left text-sm font-semibold transition ${state}`}>
                      {o.content}
                      {result && o.id === r?.correctAnswer && <Check className="inline w-4 h-4 ml-1" />}
                      {result && picked && o.id !== r?.correctAnswer && <X className="inline w-4 h-4 ml-1" />}
                    </button>
                  );
                })}
              </div>
              {r?.explanation && <p className="mt-2 text-sm text-ink/60">💡 {r.explanation}</p>}
            </li>
          );
        })}
      </ol>
      {error && <p className="mt-3 text-sm font-bold text-rose-600">{error}</p>}
      {!result && (
        <PrimaryButton onClick={submit} disabled={busy || done < questions.length} className="mt-4">
          {busy ? "Đang chấm..." : "Nộp bài"}
        </PrimaryButton>
      )}
    </section>
  );
}

export default function LearningPathPage({ userAuth, onBack, showToast }) {
  const [map, setMap] = useState(null);
  const [due, setDue] = useState(null);
  const [error, setError] = useState(null);
  const [subject, setSubject] = useState("");
  const [quiz, setQuiz] = useState(null); // { kind, title, questions, subject?, skill?, mode? }
  const [revealed, setRevealed] = useState(() => new Set());
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(async () => {
    try {
      const [m, d] = await Promise.all([learningPathService.map(), learningPathService.dueReviews()]);
      setMap(m); setDue(d); setError(null);
    } catch (e) { setError(e?.message || "Không tải được lộ trình học"); }
  }, []);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { if (userAuth?.user) load(); }, [load, userAuth?.user]);

  const startQuiz = async (kind, opts = {}) => {
    try {
      const data = kind === "placement"
        ? await learningPathService.placement(opts.subject)
        : await learningPathService.practice(opts.skill, opts.mode || "practice");
      if (!data?.questions?.length) { showToast?.("Chưa có câu hỏi cho phần này", "error"); return; }
      setQuiz({ kind, ...opts, subject: data.subject || opts.subject, questions: data.questions,
        title: kind === "placement" ? `Kiểm tra xếp lớp — ${data.subject || opts.subject}`
          : opts.mode === "remediation" ? `Gỡ điểm nghẽn: ${opts.skill} (câu cơ bản)` : `Luyện tập: ${opts.skill}` });
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (e) { showToast?.(e?.message || "Chưa mở được bài luyện", "error"); }
  };

  const submitQuiz = async (answers) => {
    const result = quiz.kind === "placement"
      ? await learningPathService.submitPlacement(quiz.subject, answers)
      : await learningPathService.submitPractice(answers, quiz.mode || "practice");
    load();
    return result;
  };

  const answerDue = async (item, payload) => {
    if (busyId) return;
    setBusyId(item.id);
    try {
      const r = await learningPathService.answerReview(item.id, payload);
      showToast?.(r.mastered ? r.message
        : r.correct ? `Đúng rồi! Hẹn ôn lại sau ${r.intervalDays} ngày 🎉`
        : `Chưa đúng — đáp án: ${r.correctAnswerText || ""}. Mai mình ôn lại nhé!`,
        r.correct ? "success" : "error");
      await load();
    } catch (e) { showToast?.(e?.message || "Chưa ghi được kết quả ôn", "error"); }
    finally { setBusyId(null); }
  };

  if (!userAuth?.user) {
    return (
      <div className="flex-1 flex items-center justify-center px-6 py-10">
        <div className="text-center">
          <Compass className="w-14 h-14 mx-auto mb-4 text-teal-600" />
          <h2 className="font-display text-xl text-ink mb-2">Chưa đăng nhập</h2>
          <p className="text-sm text-[#8A7C63] mb-4">Bé đăng nhập để xem lộ trình học của mình nhé</p>
          {onBack && <PrimaryButton onClick={onBack}>← Về trang chủ</PrimaryButton>}
        </div>
      </div>
    );
  }

  const skills = (map?.skills || []).filter((s) => !subject || s.subject === subject);
  const bottlenecks = (map?.skills || []).filter((s) => s.bottleneck);

  return (
    <StudentPageLayout widthClass="max-w-6xl">
      <StudentPageHeader title="Lộ trình học của bé"
        subtitle="Bản đồ kỹ năng, kiểm tra xếp lớp, ôn câu sai đến hạn và gỡ điểm nghẽn" onBack={onBack} />

      {error && !map ? <ErrorState title="Không tải được lộ trình học" subtitle={error} onRetry={load} />
        : !map ? <Loader label="Đang vẽ bản đồ kỹ năng..." /> : (
        <div className="space-y-5">
          <div className="flex flex-wrap gap-2">
            <span className="rounded-full bg-teal-100 px-3 py-1.5 text-xs font-extrabold text-teal-700">
              <MapIcon className="inline w-3.5 h-3.5 mr-1" />{map.skills.length} kỹ năng
            </span>
            <span className="rounded-full bg-rose-100 px-3 py-1.5 text-xs font-extrabold text-rose-700">
              📕 {map.dueReviewTotal} câu sai đến hạn ôn
            </span>
            {map.bottleneckCount > 0 && (
              <span className="rounded-full bg-amber-100 px-3 py-1.5 text-xs font-extrabold text-amber-700">
                <AlertTriangle className="inline w-3.5 h-3.5 mr-1" />{map.bottleneckCount} điểm nghẽn cần gỡ
              </span>
            )}
            {map.nextRecommended && (
              <span className="rounded-full bg-sky-100 px-3 py-1.5 text-xs font-extrabold text-sky-700">
                Tiếp theo nên học: {map.nextRecommended}
              </span>
            )}
            <button onClick={load} className="ml-auto inline-flex items-center gap-1 text-xs font-bold text-ink/50 hover:text-ink">
              <RefreshCw className="w-3.5 h-3.5" /> Làm mới
            </button>
          </div>

          {quiz && <Quiz key={quiz.title} title={quiz.title} questions={quiz.questions}
            onSubmit={submitQuiz} onClose={() => setQuiz(null)} />}

          {/* Ôn câu sai đến hạn */}
          <section className="rounded-3xl border border-rose-200 bg-rose-50/60 p-4 sm:p-6">
            <h2 className="font-display text-lg text-ink flex items-center gap-2">
              <Flame className="w-5 h-5 text-rose-500" /> Ôn câu sai đến hạn
              {due?.upcoming > 0 && <span className="text-xs font-bold text-ink/50">(+{due.upcoming} câu hẹn ngày sau)</span>}
            </h2>
            {!due?.items?.length ? (
              <p className="mt-2 text-sm text-ink/60">🎉 Hôm nay không có câu nào đến hạn. Câu sai mới sẽ được hẹn ôn cách quãng 1 → 3 → 7 ngày.</p>
            ) : (
              <ul className="mt-3 space-y-3">
                {due.items.map((item) => (
                  <li key={item.id} className="rounded-2xl bg-white border border-rose-100 p-3.5">
                    <p className="font-bold text-ink text-sm sm:text-base">{item.question}</p>
                    <p className="text-xs text-ink/45 mt-0.5">{item.skill || item.subject} · đã sai {item.count} lần{item.streak ? ` · đúng liên tiếp ${item.streak} lần` : ""}</p>
                    {item.options ? (
                      <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
                        {item.options.map((o) => (
                          <button key={o.id} disabled={busyId === item.id}
                            onClick={() => answerDue(item, { answer: o.id })}
                            className="rounded-xl border border-ink/10 px-3 py-2 text-left text-sm font-semibold text-ink hover:border-rose-300 transition">
                            {o.content}
                          </button>
                        ))}
                      </div>
                    ) : revealed.has(item.id) ? (
                      <div className="mt-2.5 flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold text-emerald-700">Đáp án: {item.correctAnswerText}</span>
                        <button disabled={busyId === item.id} onClick={() => answerDue(item, { correct: true })}
                          className="rounded-full bg-emerald-500 text-white px-3 py-1.5 text-xs font-extrabold">Bé nhớ đúng ✓</button>
                        <button disabled={busyId === item.id} onClick={() => answerDue(item, { correct: false })}
                          className="rounded-full bg-rose-500 text-white px-3 py-1.5 text-xs font-extrabold">Bé chưa nhớ</button>
                      </div>
                    ) : (
                      <button onClick={() => setRevealed((s) => new Set(s).add(item.id))}
                        className="mt-2.5 rounded-full bg-white border border-rose-300 text-rose-600 px-3 py-1.5 text-xs font-extrabold">
                        Xem đáp án
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Điểm nghẽn + kế hoạch gỡ */}
          {bottlenecks.length > 0 && (
            <section className="rounded-3xl border border-amber-200 bg-amber-50/70 p-4 sm:p-6">
              <h2 className="font-display text-lg text-ink flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-amber-500" /> Điểm nghẽn — mình gỡ từng bước nhé
              </h2>
              <div className="mt-3 grid gap-3 md:grid-cols-2">
                {bottlenecks.map((s) => (
                  <article key={s.skill} className="rounded-2xl bg-white border border-amber-100 p-4">
                    <h3 className="font-display text-ink">{s.skill}</h3>
                    <p className="text-xs text-ink/50">{s.subject} · đúng {s.accuracy ?? 0}% sau {s.attempts} lượt · sai {s.wrongCount} lần</p>
                    <ol className="mt-2 list-decimal pl-5 text-sm text-ink/70 space-y-1">
                      {s.remediation.steps.map((step) => <li key={step}>{step}</li>)}
                    </ol>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <button onClick={() => startQuiz("practice", { skill: s.skill, mode: "remediation" })}
                        className="rounded-full bg-amber-500 text-white px-3.5 py-2 text-xs font-extrabold">
                        Luyện câu cơ bản ({s.remediation.easyQuestionCount})
                      </button>
                      {s.remediation.lesson && (
                        <button onClick={() => navigate(`/lessons/${s.remediation.lesson.id}`)}
                          className="rounded-full bg-white border border-amber-300 text-amber-700 px-3.5 py-2 text-xs font-extrabold inline-flex items-center gap-1">
                          <BookOpen className="w-3.5 h-3.5" /> Học lại bài
                        </button>
                      )}
                      {s.remediation.prerequisiteSkill && (
                        <button onClick={() => startQuiz("practice", { skill: s.remediation.prerequisiteSkill })}
                          className="rounded-full bg-white border border-ink/15 text-ink/70 px-3.5 py-2 text-xs font-extrabold">
                          Ôn nền: {s.remediation.prerequisiteSkill}
                        </button>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            </section>
          )}

          {/* Bản đồ kỹ năng + xếp lớp */}
          <section className="rounded-3xl border border-ink/10 bg-white p-4 sm:p-6 shadow-sm">
            <h2 className="font-display text-lg text-ink flex items-center gap-2">
              <GraduationCap className="w-5 h-5 text-teal-600" /> Bản đồ kỹ năng
            </h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {["", ...map.subjects].map((s) => (
                <button key={s || "all"} onClick={() => setSubject(s)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-extrabold transition ${subject === s ? "bg-teal-600 text-white shadow" : "bg-white text-ink/60 border border-ink/10 hover:border-teal-300"}`}>
                  {s || "Tất cả môn"}
                  {s && map.placements?.[s] ? ` · ${LEVEL_LABEL[map.placements[s].level] || ""}` : ""}
                </button>
              ))}
              {subject && (
                <button onClick={() => startQuiz("placement", { subject })}
                  className="rounded-full bg-teal-600 text-white px-3.5 py-1.5 text-xs font-extrabold">
                  {map.placements?.[subject] ? "Kiểm tra xếp lớp lại" : "Kiểm tra xếp lớp môn này"}
                </button>
              )}
            </div>
            {!subject && <p className="mt-2 text-sm text-ink/55">Chọn một môn để kiểm tra xếp lớp — bé làm vài câu dễ → khó, hệ thống gợi ý kỹ năng nên bắt đầu.</p>}
            {skills.length === 0 ? (
              <p className="py-8 text-center text-sm text-ink/50">Chưa có kỹ năng nào — ngân hàng câu hỏi đang trống.</p>
            ) : (
              <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {skills.map((s) => {
                  const st = STATUS[s.status] || STATUS["not-started"];
                  return (
                    <article key={`${s.subject}-${s.skill}`} className="rounded-2xl border border-ink/10 p-4 flex flex-col">
                      <div className="flex items-start gap-2">
                        <h3 className="font-display text-ink leading-snug">{s.skill}</h3>
                        <span className={`ml-auto shrink-0 rounded-full px-2 py-0.5 text-[11px] font-extrabold ${st.cls}`}>{st.label}</span>
                      </div>
                      <p className="text-xs text-ink/50 mt-1">
                        {s.subject}{s.grades.length ? ` · Lớp ${s.grades.join(", ")}` : ""} · {s.questionCount} câu
                        {s.dueCount ? ` · 📕 ${s.dueCount} câu đến hạn` : ""}
                      </p>
                      <div className="mt-3 h-2.5 rounded-full bg-ink/5 overflow-hidden">
                        <div className={`h-full rounded-full ${st.bar}`} style={{ width: `${s.mastery ?? 0}%` }} />
                      </div>
                      <p className="text-xs text-ink/55 mt-1.5">
                        {s.mastery == null ? "Chưa có dữ liệu — luyện thử để hệ thống đo mức của bé"
                          : `Thành thạo ${s.mastery}% · đúng ${s.accuracy}% / ${s.attempts} lượt`}
                      </p>
                      <button onClick={() => startQuiz("practice", { skill: s.skill })}
                        className="mt-auto pt-3 text-left text-sm font-extrabold text-teal-700 hover:text-teal-900">
                        Luyện kỹ năng này →
                      </button>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}
      <BottomNav userAuth={userAuth} activeKey="learning-path" />
    </StudentPageLayout>
  );
}
