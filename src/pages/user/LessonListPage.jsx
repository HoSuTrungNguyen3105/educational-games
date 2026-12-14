import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowLeft, BookOpen, Check, Clock, FileText, Search } from "lucide-react";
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
  "Toán": { emoji: "🔢", bg: "#FEF3C7" },
  "Tiếng Anh": { emoji: "🔤", bg: "#DBEAFE" },
  "Tiếng Việt": { emoji: "📖", bg: "#FCE7F3" },
  "Khoa học": { emoji: "🔬", bg: "#D1FAE5" },
  "Lịch sử": { emoji: "🏛️", bg: "#FDE68A" },
  "Lịch sử - Địa lý": { emoji: "🗺️", bg: "#FDE68A" },
  "Địa lý": { emoji: "🗺️", bg: "#CCFBF1" },
  "Tin học": { emoji: "💻", bg: "#E0E7FF" },
  "Kỹ năng sống": { emoji: "🌱", bg: "#DCFCE7" },
  "Tổng hợp": { emoji: "🧩", bg: "#F3E8FF" },
};
const subjectStyle = (name) => SUBJECT_STYLE[name] || { emoji: "📚", bg: "#FEF9E7" };

export default function LessonListPage({ userAuth, onBack }) {
  const [lessons, setLessons] = useState(null);
  const [apiSubjects, setApiSubjects] = useState([]);
  const [progressByLesson, setProgressByLesson] = useState({});
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [query, setQuery] = useState("");
  const [activeSubject, setActiveSubject] = useState("");
  const [grade, setGrade] = useState("");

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

  if (!userAuth?.user) {
    return (
      <div className="flex-1 flex items-center justify-center px-6 py-10">
        <div className="text-center anim-pop">
          <div className="mb-4 flex justify-center text-sky-600"><BookOpen className="w-14 h-14" /></div>
          <h2 className="font-display text-xl text-ink mb-2">Chưa đăng nhập</h2>
          <p className="text-sm text-[#8A7C63] mb-4">Bạn cần đăng nhập để xem bài học</p>
          <PrimaryButton onClick={onBack}>← Về trang chủ</PrimaryButton>
        </div>
      </div>
    );
  }

  const badgeFor = (lesson) => {
    const p = progressByLesson[lesson.id];
    if (!p || (p.attempts === 0 && p.correctElementIds.length === 0 && !p.completed)) {
      return { text: "Chưa học", bg: "#EFE6D2", color: "#5B4A12", icon: null };
    }
    if (p.completed) {
      return { text: "Đã hoàn thành", bg: "#DBF1EE", color: "#0C5B52", icon: <Check className="w-3.5 h-3.5" /> };
    }
    return {
      text: p.totalQuestions > 0 ? `Đang học · đúng ${p.correctCount}/${p.totalQuestions} câu` : "Đang học",
      bg: "#EAF1FE", color: "#1D4ED8", icon: <Clock className="w-3.5 h-3.5" />,
    };
  };

  // Đang ở lưới môn khi chưa chọn môn và không gõ tìm kiếm.
  const showSubjectGrid = !activeSubject && !query.trim();

  return (
    <div className="flex-1 px-4 sm:px-6 py-6 sm:py-10 w-full">
      <button onClick={onBack} className="text-sm text-[#8A7C63] hover:text-ink transition inline-flex items-center gap-1 mb-6">
        ← Về trang chủ
      </button>

      <div className="mb-6">
        <h1 className="font-display text-2xl sm:text-3xl text-ink flex items-center gap-2">
          <BookOpen className="w-7 h-7 text-sky-600" /> Bài học
        </h1>
        <p className="text-sm text-[#8A7C63] mt-1">
          {lessons === null
            ? "Đang tải..."
            : showSubjectGrid
              ? `${lessons.length} bài học trong ${subjectGroups.length} môn — chọn một môn để bắt đầu nhé`
              : `${filtered.length} bài học đang chờ em khám phá`}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2 mb-6">
        <label className="flex items-center gap-2 rounded-full border border-[#E7D9BE] bg-white px-3.5 py-2 flex-1 min-w-[200px] max-w-sm">
          <Search className="w-4 h-4 text-[#8A7C63] shrink-0" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm bài học..."
            className="flex-1 outline-none text-sm bg-transparent text-ink placeholder:text-[#B4A888]"
          />
        </label>
        {!showSubjectGrid && (
          <select value={grade} onChange={(e) => setGrade(e.target.value)}
            className="rounded-full border border-[#E7D9BE] bg-white px-3.5 py-2 text-sm text-ink outline-none">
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
        <div className="text-center py-16">
          <FileText className="w-12 h-12 mx-auto text-[#C9BBA0] mb-3" />
          <p className="text-[#8A7C63] text-sm">Chưa có bài học nào được xuất bản. Quay lại sau nhé!</p>
        </div>
      ) : showSubjectGrid ? (
        /* ── LƯỚI MÔN HỌC — màn hình đầu tiên của trang ── */
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {subjectGroups.map((g) => {
            const st = subjectStyle(g.name);
            const pct = g.lessons.length ? Math.round((g.completed / g.lessons.length) * 100) : 0;
            return (
              <button key={g.name} type="button" onClick={() => setActiveSubject(g.name)}
                className="text-left rounded-3xl border border-[#E7D9BE] bg-white p-5 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition flex items-center gap-4">
                <span className="w-16 h-16 shrink-0 rounded-2xl flex items-center justify-center text-3xl" style={{ background: st.bg }} aria-hidden="true">
                  {st.emoji}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-display font-bold text-lg text-ink leading-snug">{g.name}</span>
                  <span className="block text-[13px] text-[#8A7C63] mt-0.5">{g.lessons.length} bài học</span>
                  {g.completed > 0 && (
                    <>
                      <span className="block h-1.5 rounded-full bg-[#EFE6D2] mt-2 overflow-hidden">
                        <span className="block h-full rounded-full" style={{ width: `${pct}%`, background: "#1B998B" }} />
                      </span>
                      <span className="block text-[12px] font-semibold text-[#0C5B52] mt-1">Đã hoàn thành {g.completed}/{g.lessons.length} bài</span>
                    </>
                  )}
                </span>
                <span className="shrink-0 text-[#C9BBA0] text-xl" aria-hidden="true">›</span>
              </button>
            );
          })}
        </div>
      ) : (
        <>
          {/* Thanh quay lại lưới môn khi đang xem một môn */}
          {activeSubject && (
            <div className="flex items-center gap-3 mb-5">
              <button onClick={() => setActiveSubject("")}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#E7D9BE] bg-white px-3.5 py-2 text-sm font-semibold text-ink hover:bg-[#FBF6EA] transition">
                <ArrowLeft className="w-4 h-4" /> Tất cả môn học
              </button>
              <h2 className="font-display text-xl text-ink flex items-center gap-2">
                <span aria-hidden="true">{subjectStyle(activeSubject).emoji}</span> {activeSubject}
              </h2>
            </div>
          )}
          {filtered.length === 0 ? (
            <div className="text-center py-16">
              <FileText className="w-12 h-12 mx-auto text-[#C9BBA0] mb-3" />
              <p className="text-[#8A7C63] text-sm">Không tìm thấy bài học phù hợp với bộ lọc.</p>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filtered.map((lesson) => {
                const badge = badgeFor(lesson);
                const done = badge.text === "Đã hoàn thành";
                return (
                  <button key={lesson.id} type="button" onClick={() => navigate(`/lessons/${lesson.id}`)}
                    className="text-left rounded-3xl border border-[#E7D9BE] bg-white p-5 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition flex flex-col gap-3">
                    {lesson.coverImage && (
                      <img src={lesson.coverImage} alt="" className="w-full h-32 object-cover rounded-2xl border border-[#E7D9BE]" />
                    )}
                    <div className="flex items-start justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] font-semibold"
                        style={{ background: badge.bg, color: badge.color }}>
                        {badge.icon}{badge.text}
                      </span>
                      {lesson.grade ? (
                        <span className="text-[12px] font-semibold text-[#8A7C63]">Lớp {lesson.grade}</span>
                      ) : null}
                    </div>
                    <div>
                      <h3 className="font-display font-bold text-lg text-ink leading-snug">{lesson.title || "Bài học"}</h3>
                      {lesson.subject && <p className="text-[13px] font-medium text-sky-700 mt-0.5">{lesson.subject}</p>}
                      {lesson.description && (
                        <p className="text-sm text-[#8A7C63] mt-1.5" style={{ display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
                          {lesson.description}
                        </p>
                      )}
                    </div>
                    <div className="mt-auto flex items-center justify-between">
                      <span className="text-[13px] text-[#8A7C63]">{lesson.pageCount} trang · {lesson.elementCount} nội dung</span>
                      <span className="inline-flex items-center gap-1 rounded-full px-3.5 py-1.5 text-[13px] font-semibold text-white"
                        style={{ background: done ? "#1B998B" : "#2F6FED" }}>
                        {done ? "Học lại" : progressByLesson[lesson.id] ? "Học tiếp" : "Học ngay"}
                      </span>
                    </div>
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
