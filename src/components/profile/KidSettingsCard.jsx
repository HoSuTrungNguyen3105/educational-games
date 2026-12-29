/**
 * KidSettingsCard.jsx — khối "Cài đặt · Dành cho phụ huynh" trong trang hồ sơ.
 *
 *   · Thanh chọn tuổi của bé (áp dụng từ màn chơi tiếp theo) + chủ đề NÊN HỌC
 *     ở tuổi đó, lấy từ `src/config/ageCurriculum.js`
 *   · Giới tính của bé — avatar vẽ theo đây
 *   · Bật/tắt chế độ Song ngữ Anh–Việt
 *
 * Lưu ở localStorage (`src/lib/kidSettings.js`); lớp + giới tính còn được đẩy
 * lên hồ sơ tài khoản theo dạng MÃ tuổi (`ageCode`) — xem `src/lib/kidProfileSync.js`.
 */

import { useEffect, useState } from "react";
import {
  useKidSettings, setKidSettings, ageBandLabel, gradeLabel,
  AGE_RANGE, BILINGUAL_SAMPLES,
} from "../../lib/kidSettings.js";
import {
  curriculumFrom, curriculumSummaryFrom, loadCurriculum,
  CURRICULUM_BY_GRADE, CURRICULUM_GRADES,
} from "../../config/ageCurriculum.js";
import { navigate } from "../../lib/router.js";
import { ToggleSwitch } from "../ui";
import { Baby, Cake, Check, ChevronDown, Play, Sparkles } from "lucide-react";
import { curriculumIconUrl, resolveCurriculumIconKey } from "../../config/curriculumIcons.js";

/** Giống bảng giới tính ở màn chào (`OnboardingScreen.jsx`). */
const GENDERS = [
  { id: "boy", label: "Bạn trai", icon: `${import.meta.env.BASE_URL}avatars/gender-boy.svg?v=20261229`, tone: "#3d6fd8" },
  { id: "girl", label: "Bạn gái", icon: `${import.meta.env.BASE_URL}avatars/gender-girl.svg?v=20261229`, tone: "#ee7fa6" },
];

/** Màu lần lượt cho các thẻ chủ đề: nền thẻ và bóng đáy. */
const TOPIC_TONES = [
  { bg: "#e8603c", edge: "#b94326" },
  { bg: "#14897a", edge: "#0c6357" },
  { bg: "#6c55d0", edge: "#4d3aa3" },
];

const panel = { background: "var(--card)", border: "1px solid var(--line)" };

export default function KidSettingsCard({ accountName } = {}) {
  const s = useKidSettings();
  const age = s.age;
  // Tên hiển thị cạnh tuổi: khi ĐÃ đăng nhập thì ưu tiên tên TÀI KHOẢN.
  // `s.name` là tên bé nhập ở màn chào, lưu local theo MÁY — máy từng dùng
  // với tư cách khách (hoặc người khác đăng nhập trước) sẽ còn tên cũ,
  // khiến thẻ này hiện tên không thuộc tài khoản đang xem hồ sơ. Khách
  // (không truyền accountName) giữ nguyên hành vi cũ: hiện s.name.
  // Không ghi ngược tên tài khoản vào kidSettings: tên bé là danh tính
  // theo máy, khác lớp/giới tính vốn có nguồn chuẩn trên server (ageCode)
  // nên mới được syncKidFromAccount đồng bộ.
  const displayName = String(accountName || "").trim() || String(s.name || "").trim();
  // Chương trình theo lớp lấy từ backend (admin sửa ở trang quản trị);
  // hiện bản mặc định ngay, nạp xong thì thay bằng bản server.
  const [curriculum, setCurriculum] = useState(CURRICULUM_BY_GRADE);
  useEffect(() => {
    let alive = true;
    loadCurriculum().then(({ grades }) => { if (alive) setCurriculum(grades); });
    return () => { alive = false; };
  }, []);
  const course = curriculumFrom(curriculum, s.grade);
  const [showAllGrades, setShowAllGrades] = useState(false);

  return (
    <section className="space-y-4" aria-label="Cài đặt dành cho phụ huynh">
      {/* Banner "Ủng hộ cho web" đã chuyển xuống footer trang chủ
          (yêu cầu 2026-12-20) — điểm mở DonateModal nay ở HomeScreen. */}

      {/* ─────────── Tuổi của bé ─────────── */}
      <div className="rounded-2xl p-4" style={panel}>
        <div className="flex items-center gap-3">
          <span className="grid place-items-center w-11 h-11 rounded-2xl shrink-0" style={{ background: "#f7ab2e", color: "#4a2c00" }}>
            <Cake className="w-5 h-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h3 className="font-display text-lg font-extrabold text-ink leading-tight">
              {displayName ? `${displayName}, ` : "Bé "}{age} tuổi
            </h3>
            <p className="text-xs text-ink/55">{ageBandLabel(age)} · áp dụng từ màn chơi tiếp theo</p>
          </div>
        </div>
        <AgeSlider age={age} />
      </div>

      {/* ─────────── Nên học gì ─────────── */}
      <div className="rounded-2xl p-4" style={{ background: "color-mix(in srgb, #f7ab2e 14%, var(--card))", border: "2px solid #f7ab2e" }}>
        <div className="flex items-start gap-2.5">
          <Sparkles className="w-6 h-6 shrink-0" style={{ color: "#ef7d18" }} aria-hidden="true" />
          <div>
            <h4 className="font-display text-xl font-extrabold text-ink leading-tight">
              Nên học gì ở {gradeLabel(course.grade)}?
            </h4>
            <p className="text-sm text-ink/65 mt-0.5">{course.focus}</p>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-3 mt-4">
          {course.topics.map((t, i) => {
            const tone = TOPIC_TONES[i % TOPIC_TONES.length];
            return (
              <button
                key={`${course.grade}-${t.name}`}
                type="button"
                onClick={() => navigate(t.lessonId ? `/lessons/${t.lessonId}` : `/offline/${t.gameId}`)}
                className="flex sm:flex-col items-center gap-3 sm:gap-2 rounded-2xl p-3 sm:py-4 text-left sm:text-center text-white transition hover:-translate-y-0.5 active:translate-y-0.5 focus-visible:ring-4 focus-visible:ring-amber-300 outline-none motion-reduce:transform-none"
                style={{ background: tone.bg, boxShadow: `0 4px 0 ${tone.edge}` }}
              >
                <span className="grid place-items-center w-14 h-14 rounded-full bg-white shrink-0 overflow-hidden" aria-hidden="true"><img src={t.iconUrl || curriculumIconUrl(resolveCurriculumIconKey(t))} alt="" className="w-full h-full object-cover" loading="lazy" /></span>
                <span className="flex-1 min-w-0">
                  <span className="block font-display text-base font-extrabold leading-snug">{t.name}</span>
                  <span className="block text-xs text-white/90">{t.sub}{t.lessonTitle ? ` · ${t.lessonTitle}` : ""}</span>
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1.5 text-xs font-extrabold shrink-0 sm:mt-auto" style={{ color: tone.edge }}>
                  <Play className="w-3 h-3 fill-current" aria-hidden="true" /> {t.lessonId ? "Học bài" : "Chơi"}
                </span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => setShowAllGrades((v) => !v)}
          aria-expanded={showAllGrades}
          className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-ink/65 hover:text-ink transition"
        >
          {showAllGrades ? "Ẩn chương trình các lớp" : "Xem chương trình các lớp khác"}
          <ChevronDown className={`w-4 h-4 transition-transform ${showAllGrades ? "rotate-180" : ""}`} aria-hidden="true" />
        </button>

        {showAllGrades && (
          <dl className="mt-2 space-y-1.5">
            {CURRICULUM_GRADES.map((g) => {
              const current = g === course.grade;
              return (
                <div key={g} className="flex items-center gap-3 rounded-xl p-2 text-xs"
                  style={{ background: "var(--card)", border: current ? "2px solid #ef7d18" : "1px solid var(--line)" }}>
                  <dt className="shrink-0 w-14 text-center rounded-lg py-1 font-extrabold"
                    style={{ background: current ? "#f7ab2e" : "var(--bg)", color: current ? "#4a2c00" : "var(--ink, #1d2e4a)" }}>
                    {gradeLabel(g)}
                  </dt>
                  <dd className="text-ink/65 leading-snug">{curriculumSummaryFrom(curriculum, g)}</dd>
                </div>
              );
            })}
          </dl>
        )}
      </div>

      {/* ─────────── Giới tính của bé ─────────── */}
      <div className="rounded-2xl p-4" style={panel}>
        <div className="flex items-center gap-3 mb-3">
          <Baby className="w-5 h-5 text-ink/45 shrink-0" aria-hidden="true" />
          <div>
            <h3 className="font-display text-base font-extrabold text-ink">Giới tính của bé</h3>
            <p className="text-xs text-ink/55">Avatar mở màn được vẽ theo lựa chọn này</p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          {GENDERS.map((g) => {
            const on = s.gender === g.id;
            return (
              <button
                key={g.id}
                type="button"
                onClick={() => setKidSettings({ gender: g.id })}
                aria-pressed={on}
                className="relative rounded-2xl py-3 flex flex-col items-center gap-1 font-display font-extrabold text-sm transition active:scale-95"
                style={{
                  background: on ? `color-mix(in srgb, ${g.tone} 16%, var(--card))` : "var(--bg)",
                  color: "var(--ink, #1d2e4a)",
                  border: `3px solid ${on ? g.tone : "transparent"}`,
                }}
              >
                {on && (
                  <span className="absolute top-1.5 right-1.5 grid place-items-center w-5 h-5 rounded-full text-white" style={{ background: g.tone }}>
                    <Check className="w-3 h-3" aria-hidden="true" />
                  </span>
                )}
                <img src={g.icon} alt="" aria-hidden="true" className="h-16 w-auto object-contain" />
                {g.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* ─────────── Song ngữ Anh–Việt ─────────── */}
      {/* <div className="rounded-xl p-3.5" style={{ background: "var(--card)", border: "1px solid var(--line)" }}>
        <div className="flex items-center gap-3">
          <span className="text-2xl" aria-hidden="true">🈯</span>
          <div className="flex-1">
            <h3 className="font-display text-base font-extrabold text-ink">Song ngữ Anh-Việt</h3>
            <p className="text-xs text-ink/55">Chữ tiếng Anh hiện ngay dưới chữ Việt</p>
          </div>
          <ToggleSwitch
            checked={s.bilingual}
            onChange={(v) => setKidSettings({ bilingual: v })}
            label="Song ngữ Anh-Việt"
          />
        </div>

        {s.bilingual && (
          <div className="mt-3 rounded-lg p-2.5 flex flex-wrap items-center gap-3"
            style={{ background: "var(--bg)" }}>
            <button
              onClick={() => setKidSettings({ englishFirst: !s.englishFirst })}
              className="rounded-lg px-5 py-2.5 text-center font-display font-extrabold leading-tight text-white transition active:scale-95"
              style={{ background: "#3d7bd1", minWidth: 118 }}
            >
              <span className="block text-base uppercase">{s.englishFirst ? "cat" : "Con mèo"}</span>
              <span className="block text-xs font-bold opacity-90">{s.englishFirst ? "Con mèo" : "cat"}</span>
            </button>
            <div className="text-xs text-ink/60 leading-relaxed">
              Bấm thẻ xanh để đổi chỗ hiển thị tiếng Việt / tiếng Anh.
              <br />
              Ví dụ: {BILINGUAL_SAMPLES.map((b) => `${b.vi} (${b.en})`).join(" · ")}
            </div>
          </div>
        )}
      </div> */}
    </section>
  );
}

/** Thanh chọn tuổi 6 → 10 (tương ứng Lớp 1 → Lớp 5): nút tròn lớn, dễ bấm. */
function AgeSlider({ age }) {
  const years = AGE_RANGE;
  const min = years[0];
  const max = years[years.length - 1];
  return (
    <div className="relative mt-4">
      {/* đường ray */}
      <div className="absolute left-5 right-5 top-1/2 -translate-y-1/2 h-2 rounded-full"
        style={{ background: "#f0e4cf" }} aria-hidden="true">
        <div className="h-full rounded-full" style={{ background: "#f7ab2e", width: `${((age - min) / (max - min)) * 100}%` }} />
      </div>

      <div className="relative flex justify-between">
        {years.map((y) => {
          const on = y === age;
          return (
            <button
              key={y}
              type="button"
              onClick={() => setKidSettings({ age: y })}
              aria-pressed={on}
              aria-label={`Chọn ${y} tuổi`}
              className={`grid place-items-center w-10 h-10 rounded-full font-display text-base font-extrabold transition active:scale-95 ${on ? "scale-110" : "hover:scale-105"}`}
              style={{
                background: on ? "#ef7d18" : "#fbe3bd",
                color: on ? "#fff" : "#7a5310",
                border: "3px solid #fff",
                boxShadow: "0 2px 6px rgba(0,0,0,.18)",
              }}
            >
              {y}
            </button>
          );
        })}
      </div>
    </div>
  );
}