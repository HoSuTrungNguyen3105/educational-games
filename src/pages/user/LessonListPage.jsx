import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowLeft, BookOpen, Calculator, Check, ChevronRight, Clock, FileText, FlaskConical, Globe,
  GraduationCap, Landmark, Languages, Layers, LayoutGrid, Library, Map as MapIcon, Monitor, PenLine,
  Play, Puzzle, Rocket, RotateCcw, Route, Search, SearchX, Sprout, X,
} from "lucide-react";
import { ErrorState, Loader, PrimaryButton } from "../../components/ui";
import { lessonService } from "../../services/lessonService.js";
import { apiFetch } from "../../services/api.js";
import { navigate } from "../../lib/router.js";

// Danh sách BÀI HỌC (EduPlay AI Studio) phía học sinh — route /lessons.
// ĐÓNG GÓI THEO MÔN (Nguyên yêu cầu 2026-12-07): mở trang là lưới các MÔN
// lấy từ API /subjects liên kết với bài học đã xuất bản (bài mang field
// subject = tên môn); bấm vào một môn mới thấy bài của môn đó. Tìm kiếm
// thì hiện thẳng kết quả ngang các môn như cũ. Tiến độ của học sinh lấy
// từ /lessons/progress/mine: Chưa học / Đang học / Đã hoàn thành.

const SUBJECT_STYLE = {
  "Toán": { Icon: Calculator, tone: "bg-amber-100 text-amber-600" },
  "Tiếng Anh": { Icon: Languages, tone: "bg-blue-100 text-blue-600" },
  "Tiếng Việt": { Icon: PenLine, tone: "bg-pink-100 text-pink-600" },
  "Khoa học": { Icon: FlaskConical, tone: "bg-emerald-100 text-emerald-600" },
  "Lịch sử": { Icon: Landmark, tone: "bg-orange-100 text-orange-600" },
  "Lịch sử - Địa lý": { Icon: MapIcon, tone: "bg-yellow-100 text-yellow-700" },
  "Địa lý": { Icon: Globe, tone: "bg-teal-100 text-teal-600" },
  "Tin học": { Icon: Monitor, tone: "bg-indigo-100 text-indigo-600" },
  "Kỹ năng sống": { Icon: Sprout, tone: "bg-green-100 text-green-600" },
  "Tổng hợp": { Icon: Puzzle, tone: "bg-purple-100 text-purple-600" },
};
const subjectStyle = (name) => SUBJECT_STYLE[name] || { Icon: Library, tone: "bg-sky-100 text-sky-600" };

const STATUS_BADGE = {
  todo: { text: "Chưa học", tone: "bg-[#EFE6D2] text-[#5B4A12]", Icon: BookOpen },
  doing: { text: "Đang học", tone: "bg-blue-50 text-blue-700", Icon: Clock },
  done: { text: "Đã hoàn thành", tone: "bg-emerald-50 text-emerald-700", Icon: Check },
};

const ACTION = {
  todo: { text: "Học ngay", tone: "bg-sky-500 group-hover:bg-sky-600", Icon: Play },
  doing: { text: "Học tiếp", tone: "bg-blue-600 group-hover:bg-blue-700", Icon: Play },
  done: { text: "Học lại", tone: "bg-emerald-600 group-hover:bg-emerald-700", Icon: RotateCcw },
};

function SubjectIcon({ name, className = "w-14 h-14", iconClassName = "w-7 h-7" }) {
  const { Icon, tone } = subjectStyle(name);
  return (
    <span className={`grid shrink-0 place-items-center rounded-2xl ${tone} ${className}`} aria-hidden="true">
      <Icon className={iconClassName} />
    </span>
  );
}

function StatusBadge({ status, progress }) {
  const { text, tone, Icon } = STATUS_BADGE[status];
  const score = status === "doing" && progress?.totalQuestions > 0
    ? ` · đúng ${progress.correctCount}/${progress.totalQuestions}`
    : "";
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[12px] font-semibold ${tone}`}>
      <Icon className="w-3.5 h-3.5 shrink-0" />
      {text}{score}
    </span>
  );
}

function EmptyState({ icon: Icon, children }) {
  return (
    <div className="rounded-3xl border border-dashed border-[#E7D9BE] bg-white/70 px-4 py-14 text-center">
      <Icon className="w-12 h-12 mx-auto text-[#C9BBA0] mb-3" />
      <p className="text-[#8A7C63] text-sm">{children}</p>
    </div>
  );
}

export default function LessonListPage({ userAuth, onBack }) {
  const [lessons, setLessons] = useState(null);
  const [apiSubjects, setApiSubjects] = useState([]);
  const [progressByLesson, setProgressByLesson] = useState({});
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [query, setQuery] = useState("");
  const [activeSubject, setActiveSubject] = useState("");
  const [grade, setGrade] = useState("");
  // Chế độ xem trong một môn: lưới thẻ (grid) hoặc lộ trình đường đi (path).
  const [viewMode, setViewMode] = useState("grid");

  // Nạp dữ liệu khi mở trang — pattern chuẩn của codebase (như
  // StudioLessons/ImageLibrary); tắt rule set-state-in-effect cho dòng này.
  useEffect(() => {
    if (!userAuth?.user) return undefined;
    let alive = true;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLessons(null);
    setError("");
    (async () => {
      // Nạp bài học + danh sách môn SONG SONG và đặt state cùng lúc: nạp
      // tuần tự khiến lưới môn chớp "Chưa phân môn — 36 bài" (apiSubjects
      // còn rỗng) rồi mới nhảy thành 10 môn khi /subjects về sau.
      const [lessonsRes, subsRes] = await Promise.allSettled([
        lessonService.listPublished({ perPage: 100 }),
        apiFetch("/subjects"),
      ]);
      if (!alive) return;
      if (subsRes.status === "fulfilled") {
        setApiSubjects(Array.isArray(subsRes.value) ? subsRes.value : []);
      }
      if (lessonsRes.status === "fulfilled") {
        const res = lessonsRes.value;
        // listPublished dùng _withPagination → apiFetch trả envelope
        // { data, pagination } (như listMine ở StudioLessons).
        setLessons(Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : []);
      } else {
        setError(lessonsRes.reason?.message || "Không tải được danh sách bài học");
      }
      // Tiến độ lỗi thì chỉ mất badge trạng thái — không chặn danh sách.
      try {
        const mine = await lessonService.listMyProgress();
        if (!alive) return;
        const map = {};
        for (const p of Array.isArray(mine) ? mine : []) map[p.lessonId] = p;
        setProgressByLesson(map);
      } catch { /* bỏ qua */ }
    })();
    return () => { alive = false; };
  }, [userAuth, reloadKey]);

  // Gom bài theo môn: thứ tự ưu tiên theo danh sách môn của API, môn lạ
  // (có bài nhưng API chưa có) nối phía sau. Chỉ môn có bài mới hiện.
  // Bài học chỉ còn subjectId — tên môn tra từ danh sách /subjects.
  const subjectNameOf = useCallback((l) => {
    const found = (apiSubjects || []).find((s) => String(s?._id ?? s?.id ?? "") === String(l?.subjectId ?? ""));
    return (found?.name || "").trim() || "Chưa phân môn";
  }, [apiSubjects]);

  // Trạng thái một bài: done (đã hoàn thành) / doing (đang học dở) / todo.
  const statusOf = useCallback((lesson) => {
    const p = progressByLesson[lesson.id];
    if (p?.completed) return "done";
    if (p && (p.attempts > 0 || (p.correctElementIds?.length || 0) > 0)) return "doing";
    return "todo";
  }, [progressByLesson]);

  const subjectGroups = useMemo(() => {
    const byName = new Map();
    for (const l of lessons || []) {
      const name = subjectNameOf(l);
      if (!byName.has(name)) byName.set(name, []);
      byName.get(name).push(l);
    }
    const ordered = [];
    const used = new Set();
    for (const s of apiSubjects) {
      const name = (s?.name || "").trim();
      if (name && byName.has(name) && !used.has(name)) {
        ordered.push({ name, lessons: byName.get(name) });
        used.add(name);
      }
    }
    for (const [name, ls] of byName) {
      if (!used.has(name)) ordered.push({ name, lessons: ls });
    }
    return ordered.map((g) => ({
      ...g,
      completed: g.lessons.filter((l) => progressByLesson[l.id]?.completed).length,
    }));
  }, [lessons, apiSubjects, progressByLesson, subjectNameOf]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (lessons || []).filter((l) => {
      if (activeSubject && subjectNameOf(l) !== activeSubject) return false;
      if (grade && String(l.grade ?? "") !== grade) return false;
      if (q && !`${l.title} ${subjectNameOf(l)}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [lessons, query, activeSubject, grade, subjectNameOf]);

  // Gợi ý "Học tiếp bài này": 1) bài đang học dở → 2) bài chưa học của
  // môn đã bắt đầu nhưng tỉ lệ hoàn thành thấp nhất → 3) bài chưa học
  // đầu tiên. Hết bài chưa hoàn thành thì không gợi ý nữa.
  const suggestion = useMemo(() => {
    if (!lessons?.length) return null;
    const doing = lessons.find((l) => statusOf(l) === "doing");
    if (doing) return { lesson: doing, subject: subjectNameOf(doing), reason: "Em đang học dở bài này, học tiếp cho xong nhé!" };
    const started = subjectGroups
      .filter((g) => g.completed > 0 && g.completed < g.lessons.length)
      .sort((a, b) => (a.completed / a.lessons.length) - (b.completed / b.lessons.length));
    for (const g of started) {
      const next = g.lessons.find((l) => statusOf(l) !== "done");
      if (next) return { lesson: next, subject: g.name, reason: `Môn ${g.name} em mới xong ${g.completed}/${g.lessons.length} bài — học tiếp bài này nhé!` };
    }
    const first = lessons.find((l) => statusOf(l) !== "done");
    return first ? { lesson: first, subject: subjectNameOf(first), reason: "Bài học tiếp theo đang chờ em khám phá!" } : null;
  }, [lessons, subjectGroups, statusOf, subjectNameOf]);

  if (!userAuth?.user) {
    return (
      <div className="flex-1 flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-sm rounded-3xl border border-sky-100 bg-white p-8 text-center shadow-lg anim-pop">
          <div className="mx-auto mb-4 grid h-20 w-20 place-items-center rounded-3xl bg-sky-100 text-sky-600">
            <GraduationCap className="w-10 h-10" />
          </div>
          <h2 className="font-display text-xl text-ink mb-2">Chưa đăng nhập</h2>
          <p className="text-sm text-[#8A7C63] mb-5">Bạn cần đăng nhập để xem bài học</p>
          <PrimaryButton onClick={onBack}>← Về trang chủ</PrimaryButton>
        </div>
      </div>
    );
  }

  // Đang ở lưới môn khi chưa chọn môn và không gõ tìm kiếm.
  const showSubjectGrid = !activeSubject && !query.trim();
  const totalLessons = lessons?.length || 0;
  const doneLessons = (lessons || []).filter((l) => statusOf(l) === "done").length;
  const overallPct = totalLessons ? Math.round((doneLessons / totalLessons) * 100) : 0;
  const openLesson = (lesson) => navigate(`/lessons/${lesson.id}`);
  const backToSubjects = () => {
    setActiveSubject("");
    setQuery("");
    setGrade("");
  };

  return (
    <div className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-5 sm:py-8">
      {/* Đầu trang + tiến độ tổng */}
      <header className="mb-5 rounded-3xl bg-gradient-to-br from-sky-600 to-blue-600 p-5 sm:p-7 text-white shadow-lg">
        <button
          type="button"
          onClick={onBack}
          className="mb-4 inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3.5 py-2 text-sm font-semibold transition hover:bg-white/25"
        >
          <ArrowLeft className="w-4 h-4" /> Trang chủ
        </button>
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div className="min-w-0">
            <h1 className="flex items-center gap-2 font-display text-2xl sm:text-3xl">
              <GraduationCap className="w-8 h-8 shrink-0 text-amber-300" /> Bài học
            </h1>
            <p className="mt-1 text-sm text-white/85">
              {lessons === null
                ? (error ? "Chưa tải được dữ liệu" : "Đang tải...")
                : `${totalLessons} bài học trong ${subjectGroups.length} môn`}
            </p>
          </div>
          {totalLessons > 0 && (
            <div className="w-full md:w-72">
              <div className="mb-1.5 flex justify-between text-[13px] font-semibold">
                <span>Đã hoàn thành {doneLessons}/{totalLessons}</span>
                <span>{overallPct}%</span>
              </div>
              <div className="h-2.5 overflow-hidden rounded-full bg-white/25">
                <div className="h-full rounded-full bg-amber-300 transition-all duration-700" style={{ width: `${overallPct}%` }} />
              </div>
            </div>
          )}
        </div>
      </header>

      {/* Gợi ý học tiếp */}
      {suggestion && !error && showSubjectGrid && (
        <section className="mb-5 flex flex-col gap-4 rounded-3xl border border-sky-200 bg-gradient-to-r from-sky-50 to-emerald-50 p-4 sm:flex-row sm:items-center sm:p-5 shadow-sm">
          <div className="flex min-w-0 flex-1 items-start gap-4">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-sky-500 text-white shadow" aria-hidden="true">
              <Rocket className="h-6 w-6" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[12px] font-extrabold uppercase tracking-wide text-sky-600">Gợi ý cho em</p>
              <h2 className="line-clamp-2 font-display text-lg font-bold text-ink">{suggestion.lesson.title || "Bài học"}</h2>
              <p className="text-[13px] text-[#8A7C63]">
                {suggestion.subject}
                {suggestion.lesson.grade ? ` · Lớp ${suggestion.lesson.grade}` : ""} — {suggestion.reason}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => openLesson(suggestion.lesson)}
            className="inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-full bg-sky-500 px-5 py-3 text-sm font-extrabold text-white shadow transition hover:bg-sky-600 active:scale-95 sm:w-auto"
          >
            <Play className="w-4 h-4" /> Học ngay
          </button>
        </section>
      )}

      {/* Tìm kiếm + lọc lớp */}
      <div className="mb-5 flex flex-col gap-2 sm:flex-row">
        <label className="flex min-w-0 flex-1 items-center gap-2 rounded-full border border-[#E7D9BE] bg-white px-4 py-2.5 shadow-sm focus-within:border-sky-400 focus-within:ring-2 focus-within:ring-sky-100">
          <Search className="w-4 h-4 text-[#8A7C63] shrink-0" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm bài học..."
            aria-label="Tìm bài học"
            className="min-w-0 flex-1 bg-transparent text-base sm:text-sm text-ink outline-none placeholder:text-[#B4A888]"
          />
          {query && (
            <button type="button" onClick={() => setQuery("")} aria-label="Xoá từ khoá" className="shrink-0 text-[#8A7C63] hover:text-ink">
              <X className="w-4 h-4" />
            </button>
          )}
        </label>
        {!showSubjectGrid && (
          <select
            value={grade}
            onChange={(e) => setGrade(e.target.value)}
            aria-label="Lọc theo lớp"
            className="rounded-full border border-[#E7D9BE] bg-white px-4 py-2.5 text-sm text-ink shadow-sm outline-none"
          >
            <option value="">Tất cả lớp</option>
            {[1, 2, 3, 4, 5].map((g) => <option key={g} value={String(g)}>Lớp {g}</option>)}
          </select>
        )}
      </div>

      {error ? (
        <ErrorState title="Không tải được bài học" subtitle={error} onRetry={() => setReloadKey((k) => k + 1)} />
      ) : lessons === null ? (
        <div className="py-16 flex justify-center"><Loader label="Đang tải bài học..." /></div>
      ) : lessons.length === 0 ? (
        <EmptyState icon={FileText}>Chưa có bài học nào được xuất bản. Quay lại sau nhé!</EmptyState>
      ) : showSubjectGrid ? (
        /* ── LƯỚI MÔN HỌC — màn hình đầu tiên của trang ── */
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
          {subjectGroups.map((g) => {
            const pct = g.lessons.length ? Math.round((g.completed / g.lessons.length) * 100) : 0;
            return (
              <button
                key={g.name}
                type="button"
                onClick={() => setActiveSubject(g.name)}
                className="group flex items-center gap-4 rounded-3xl border border-[#E7D9BE] bg-white p-4 sm:p-5 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-sky-300 hover:shadow-md"
              >
                <SubjectIcon name={g.name} />
                <span className="min-w-0 flex-1">
                  <span className="block font-display text-lg font-bold leading-snug text-ink">{g.name}</span>
                  <span className="mt-0.5 block text-[13px] text-[#8A7C63]">
                    {g.completed > 0 ? `Xong ${g.completed}/${g.lessons.length} bài` : `${g.lessons.length} bài học`}
                  </span>
                  <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-[#EFE6D2]">
                    <span className="block h-full rounded-full bg-emerald-500" style={{ width: `${pct}%` }} />
                  </span>
                </span>
                <ChevronRight className="w-5 h-5 shrink-0 text-[#C9BBA0] transition group-hover:translate-x-1 group-hover:text-sky-500" />
              </button>
            );
          })}
        </div>
      ) : (
        <>
          <div className="mb-4 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={backToSubjects}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#E7D9BE] bg-white px-3.5 py-2 text-sm font-semibold text-ink transition hover:bg-[#FBF6EA]"
            >
              <ArrowLeft className="w-4 h-4" /> Tất cả môn
            </button>
            {activeSubject ? (
              <>
                <h2 className="flex min-w-0 items-center gap-2 font-display text-xl text-ink">
                  <SubjectIcon name={activeSubject} className="h-10 w-10" iconClassName="h-5 w-5" />
                  {activeSubject}
                </h2>
                <div className="flex w-full rounded-full border border-[#E7D9BE] bg-white p-1 sm:ml-auto sm:w-auto" role="group" aria-label="Chế độ xem bài học">
                  {[
                    { key: "grid", label: "Lưới", Icon: LayoutGrid },
                    { key: "path", label: "Lộ trình", Icon: Route },
                  ].map(({ key, label, Icon }) => (
                    <button
                      key={key}
                      type="button"
                      aria-pressed={viewMode === key}
                      onClick={() => setViewMode(key)}
                      className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-full px-4 py-1.5 text-[13px] font-extrabold transition sm:flex-none ${viewMode === key ? "bg-sky-500 text-white shadow" : "text-ink/60 hover:text-ink"}`}
                    >
                      <Icon className="h-4 w-4" /> {label}
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <p className="text-sm text-[#8A7C63]">{filtered.length} kết quả</p>
            )}
          </div>

          {filtered.length === 0 ? (
            <EmptyState icon={SearchX}>Không tìm thấy bài học phù hợp với bộ lọc.</EmptyState>
          ) : activeSubject && viewMode === "path" ? (
            /* ── LỘ TRÌNH: đường đi dọc qua các bài của môn ── */
            <ol className="relative mx-auto max-w-2xl py-2">
              <span aria-hidden="true" className="absolute bottom-6 left-6 sm:left-7 top-6 w-1 -translate-x-1/2 rounded-full bg-[#E7D9BE]" />
              {filtered.map((lesson, i) => {
                const status = statusOf(lesson);
                return (
                  <li key={lesson.id} className="relative flex items-center gap-3 sm:gap-4 py-2">
                    <span
                      aria-hidden="true"
                      className={`relative z-10 grid h-12 w-12 sm:h-14 sm:w-14 shrink-0 place-items-center rounded-full border-4 font-display text-lg font-extrabold shadow ${
                        status === "done"
                          ? "border-emerald-200 bg-emerald-500 text-white"
                          : status === "doing"
                            ? "border-sky-200 bg-sky-500 text-white ring-4 ring-sky-100"
                            : "border-[#EFE6D2] bg-white text-[#8A7C63]"
                      }`}
                    >
                      {status === "done" ? <Check className="h-6 w-6" /> : i + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() => openLesson(lesson)}
                      className={`group flex min-w-0 flex-1 items-center gap-3 rounded-3xl border bg-white p-4 text-left shadow-sm transition hover:shadow-md ${
                        status === "doing" ? "border-sky-300 ring-2 ring-sky-100" : "border-[#E7D9BE]"
                      }`}
                    >
                      <span className="min-w-0 flex-1">
                        <span className="block font-display text-base font-bold text-ink">{lesson.title || "Bài học"}</span>
                        <span className="mt-1.5 flex flex-wrap items-center gap-2">
                          <StatusBadge status={status} progress={progressByLesson[lesson.id]} />
                          {lesson.grade ? <span className="text-[12px] font-semibold text-[#8A7C63]">Lớp {lesson.grade}</span> : null}
                        </span>
                        <span className="mt-1.5 block text-[13px] text-[#8A7C63]">
                          {lesson.pageCount} trang · {lesson.elementCount} nội dung
                        </span>
                      </span>
                      <ChevronRight className="w-5 h-5 shrink-0 text-[#C9BBA0] group-hover:text-sky-500" />
                    </button>
                  </li>
                );
              })}
            </ol>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filtered.map((lesson) => {
                const status = statusOf(lesson);
                const action = ACTION[status];
                const subject = subjectNameOf(lesson);
                const { Icon: CoverIcon, tone } = subjectStyle(subject);
                return (
                  <button
                    key={lesson.id}
                    type="button"
                    onClick={() => openLesson(lesson)}
                    className="group flex flex-col overflow-hidden rounded-3xl border border-[#E7D9BE] bg-white text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg"
                  >
                    {lesson.coverImage ? (
                      <img src={lesson.coverImage} alt="" loading="lazy" className="aspect-video w-full object-cover" />
                    ) : (
                      <span className={`grid aspect-video w-full place-items-center ${tone}`} aria-hidden="true">
                        <CoverIcon className="h-14 w-14 opacity-80" />
                      </span>
                    )}
                    <span className="flex flex-1 flex-col gap-2 p-4">
                      <span className="flex flex-wrap items-center justify-between gap-2">
                        <StatusBadge status={status} progress={progressByLesson[lesson.id]} />
                        {lesson.grade ? <span className="text-[12px] font-semibold text-[#8A7C63]">Lớp {lesson.grade}</span> : null}
                      </span>
                      <span className="line-clamp-2 font-display text-lg font-bold leading-snug text-ink">{lesson.title || "Bài học"}</span>
                      <span className="text-[13px] font-medium text-sky-700">{subject}</span>
                      {lesson.description && <span className="line-clamp-2 text-sm text-[#8A7C63]">{lesson.description}</span>}
                      <span className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-2">
                        <span className="inline-flex items-center gap-1 text-[13px] text-[#8A7C63]">
                          <Layers className="w-4 h-4" /> {lesson.pageCount} trang · {lesson.elementCount} nội dung
                        </span>
                        <span className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13px] font-semibold text-white transition ${action.tone}`}>
                          <action.Icon className="w-3.5 h-3.5" /> {action.text}
                        </span>
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}