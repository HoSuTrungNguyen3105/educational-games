import { useMemo, useState } from "react";
import {
  AlarmClockCheck, Bell, BellRing, Dices, HandHeart, Music, Sparkles, Star, Timer, Trophy, Users,
} from "lucide-react";
import { Select } from "../../../components/ui";
import { ClassPicker, InitialAvatar, StudentName } from "./shared.jsx";
import { makePairs } from "./groupUtils.js";
import { playTeacherSound } from "./sounds.js";
import {
  CHALLENGES, CHALLENGE_LEVELS, CHALLENGE_LEVEL_LABEL, CHALLENGE_SUBJECTS, CHALLENGE_SUBJECT_LABEL,
} from "./challenges.js";

/**
 * RoutinesTab — tab "Nề nếp" của trang Công cụ lớp học (ảnh mẫu 4).
 *
 * Ba khối:
 *  - Ghép cặp đôi (Think-Pair-Share): xáo trộn TOÀN BỘ học sinh của lớp
 *    đang chọn rồi ghép 2 em/cặp (lẻ thì cặp cuối 3 em). Tab này dùng
 *    toàn bộ roster — KHÔNG dùng trạng thái "không tham gia" (excluded)
 *    của tab Chia nhóm, vì nề nếp lớp áp dụng cho cả lớp.
 *  - Âm thanh Sư phạm & Tập trung: 6 âm thanh tổng hợp bằng Web Audio
 *    API (sounds.js) — không file, không thư viện.
 *  - Ngân hàng Thử thách Sư phạm: 35 thẻ viết cho tiểu học (challenges.js),
 *    lọc theo môn / mức rồi bốc ngẫu nhiên trong phạm vi đang lọc.
 *
 * Kết quả ghép cặp và thẻ đang bốc là trạng thái của phiên làm việc
 * (không lưu bền) — đổi lớp thì làm mới.
 */

const SOUND_BUTTONS = [
  { kind: "focus-bell", label: "Chuông định tâm", desc: "Lắng đọng, tập trung", icon: Bell, classes: "bg-teal-50 border-teal-200 text-teal-800 hover:bg-teal-100" },
  { kind: "fanfare", label: "Kèn chiến thắng", desc: "Khen thưởng xuất sắc", icon: Trophy, classes: "edu-bg-amber-50 edu-border-amber-200 edu-text-amber-800 edu-hover-bg-amber-100" },
  { kind: "attention", label: "Tín hiệu chú ý", desc: "Thu hút cả lớp", icon: BellRing, classes: "edu-bg-rose-50 edu-border-rose-200 edu-text-rose-800 edu-hover-bg-rose-100" },
  { kind: "thinking-knock", label: "Gõ nhịp suy nghĩ", desc: "Định hình thời gian", icon: Timer, classes: "edu-bg-sky-50 edu-border-sky-200 edu-text-sky-800 edu-hover-bg-sky-100" },
  { kind: "end-bell", label: "Chuông kết thúc", desc: "Báo hết giờ", icon: AlarmClockCheck, classes: "edu-bg-violet-50 edu-border-violet-200 edu-text-violet-800 edu-hover-bg-violet-100" },
  { kind: "point-ting", label: "Ting ting điểm", desc: "Khích lệ tức thì", icon: Star, classes: "edu-bg-lime-50 edu-border-lime-200 edu-text-lime-800 edu-hover-bg-lime-100" },
];

const LEVEL_BADGE = {
  easy: "edu-bg-emerald-100 edu-text-emerald-700 edu-border-emerald-300",
  medium: "edu-bg-amber-100 edu-text-amber-700 edu-border-amber-300",
  hard: "edu-bg-rose-100 edu-text-rose-700 edu-border-rose-300",
};

export default function RoutinesTab({ roster }) {
  const { activeClass } = roster;
  const students = useMemo(() => activeClass?.students ?? [], [activeClass]);

  const [pairs, setPairs] = useState(null); // null = chưa ghép
  const [subjectFilter, setSubjectFilter] = useState("all");
  const [levelFilter, setLevelFilter] = useState("all");
  const [card, setCard] = useState(null);

  // Đổi lớp → làm mới kết quả ghép cặp (tránh hiện cặp của lớp khác).
  const classId = activeClass?.id;
  const [lastClassId, setLastClassId] = useState(classId);
  if (classId !== lastClassId) {
    setLastClassId(classId);
    setPairs(null);
  }

  const pool = useMemo(
    () => CHALLENGES.filter(
      (c) => (subjectFilter === "all" || c.subject === subjectFilter)
        && (levelFilter === "all" || c.level === levelFilter),
    ),
    [subjectFilter, levelFilter],
  );

  const drawCard = () => {
    if (!pool.length) return;
    // Bốc lại mà còn lựa chọn khác thì tránh lặp đúng thẻ đang hiện.
    const candidates = pool.length > 1 && card ? pool.filter((c) => c.id !== card.id) : pool;
    setCard(candidates[Math.floor(Math.random() * candidates.length)]);
  };

  return (
    <div className="edu-flex edu-flex-col edu-gap-4">
      <div className="edu-flex edu-items-center edu-gap-3 edu-flex-wrap">
        <h2 className="edu-font-display edu-font-bold edu-text-lg edu-text-ink edu-flex edu-items-center edu-gap-2">
          <HandHeart className="edu-w-5 edu-h-5 edu-text-rose-500" />
          Nề nếp &amp; Hoạt động lớp
        </h2>
        <ClassPicker roster={roster} className="edu-ml-auto" />
      </div>

      <div className="edu-grid edu-gap-4 edu-lg-grid-cols-2 edu-items-start">
        {/* ── Cột trái: ghép cặp + ngân hàng thử thách ─────────────── */}
        <div className="edu-flex edu-flex-col edu-gap-4 edu-min-w-0-179d12">
          <section className="edu-bg-white edu-rounded-3xl edu-border edu-border-ink-10 edu-shadow-sm edu-p-4 edu-sm-p-5 edu-flex edu-flex-col edu-gap-3">
            <div className="edu-flex edu-items-center edu-gap-3 edu-flex-wrap">
              <div>
                <h3 className="edu-font-display edu-font-bold edu-text-ink edu-flex edu-items-center edu-gap-2">
                  <Users className="edu-w-5 edu-h-5 edu-text-emerald-600" />
                  Ghép cặp đôi (Think-Pair-Share)
                </h3>
                <p className="edu-text-sm edu-text-ink-55 edu-mt-0-5-f8e47d">Tự động bắt cặp 2 bạn để thảo luận nhanh.</p>
              </div>
              <button type="button" onClick={() => setPairs(makePairs(students))} disabled={students.length < 2}
                className="edu-ml-auto edu-font-display edu-font-semibold edu-rounded-xl edu-px-4 edu-py-2-5 edu-bg-emerald-600 edu-text-white edu-hover-bg-emerald-700 edu-active-scale-0-98 edu-transition edu-disabled-opacity-40">
                Ghép cặp ngay
              </button>
            </div>

            {students.length === 0 ? (
              <p className="edu-text-sm edu-text-ink-45">Lớp chưa có học sinh nào — nạp danh sách ở tab “Gọi tên” trước.</p>
            ) : pairs === null ? (
              <p className="edu-text-sm edu-text-ink-45 edu-italic">Bấm “Ghép cặp ngay” để tự động tạo danh sách cặp đôi ngẫu nhiên.</p>
            ) : (
              <>
                <div className="edu-grid edu-gap-2 edu-sm-grid-cols-2 edu-min-w-0">
                  {pairs.map((group, i) => (
                    <div key={i} className="edu-rounded-2xl edu-border edu-border-emerald-200 edu-bg-emerald-50-60 edu-px-3 edu-py-2-5">
                      <p className="edu-text-11px edu-font-bold edu-uppercase edu-tracking-wide edu-text-emerald-700 edu-mb-1-5">
                        {group.length === 3 ? `Nhóm ${i + 1} (3 bạn)` : `Cặp ${i + 1}`}
                      </p>
                      <div className="edu-flex edu-flex-col edu-gap-1-5">
                        {group.map((s) => (
                          <span key={s.id} className="edu-flex edu-items-center edu-gap-2 edu-min-w-0-179d12">
                            <InitialAvatar name={s.name} size={24} />
                            <StudentName student={s} className="edu-text-sm edu-font-semibold edu-text-ink" />
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
                <p className="edu-text-xs edu-text-ink-45">Chưa ưng ý? Bấm “Ghép cặp ngay” lần nữa để ghép lại từ đầu.</p>
              </>
            )}
          </section>

          <section className="edu-bg-white edu-rounded-3xl edu-border edu-border-ink-10 edu-shadow-sm edu-p-4 edu-sm-p-5 edu-flex edu-flex-col edu-gap-3">
            <div className="edu-flex edu-items-center edu-gap-3 edu-flex-wrap">
              <div>
                <h3 className="edu-font-display edu-font-bold edu-text-ink edu-flex edu-items-center edu-gap-2">
                  <Sparkles className="edu-w-5 edu-h-5 edu-text-amber-500" />
                  Ngân hàng Thử thách Sư phạm
                </h3>
                <p className="edu-text-sm edu-text-ink-55 edu-mt-0-5-f8e47d">{CHALLENGES.length} thẻ thử thách cho học sinh tiểu học.</p>
              </div>
              <button type="button" onClick={drawCard} disabled={pool.length === 0}
                className="edu-ml-auto edu-inline-flex edu-items-center edu-gap-1-5 edu-font-display edu-font-semibold edu-rounded-xl edu-px-4 edu-py-2-5 edu-bg-ink edu-text-paper edu-hover-bg-ink2 edu-active-scale-0-98 edu-transition edu-disabled-opacity-40">
                <Dices className="edu-w-4 edu-h-4" /> Bốc ngẫu nhiên
              </button>
            </div>

            <div className="edu-grid edu-grid-cols-2 edu-gap-2 edu-min-w-0">
              <div>
                <span className="edu-block edu-text-xs edu-font-semibold edu-text-ink-55 edu-mb-1">Môn học</span>
                <Select
                  value={subjectFilter}
                  onChange={(v) => { setSubjectFilter(v); }}
                  options={[
                    { value: "all", label: "Tất cả các môn" },
                    ...CHALLENGE_SUBJECTS.map((s) => ({ value: s.id, label: s.label })),
                  ]}
                />
              </div>
              <div>
                <span className="edu-block edu-text-xs edu-font-semibold edu-text-ink-55 edu-mb-1">Mức độ</span>
                <Select
                  value={levelFilter}
                  onChange={(v) => { setLevelFilter(v); }}
                  options={[
                    { value: "all", label: "Tất cả các mức" },
                    ...CHALLENGE_LEVELS.map((l) => ({ value: l.id, label: l.label })),
                  ]}
                />
              </div>
            </div>

            {pool.length === 0 ? (
              <p className="edu-text-sm edu-text-ink-45">Không có thẻ nào phù hợp với bộ lọc hiện tại — hãy nới lỏng môn hoặc mức độ.</p>
            ) : card && pool.some((c) => c.id === card.id) ? (
              <div className="edu-rounded-2xl edu-border-2 edu-border-amber-300 edu-bg-amber-50 edu-px-4 edu-py-4">
                <p className="edu-flex edu-items-center edu-gap-2 edu-mb-2">
                  <span className="edu-text-11px edu-font-extrabold edu-uppercase edu-tracking-wider edu-text-amber-700">
                    {CHALLENGE_SUBJECT_LABEL[card.subject]}
                  </span>
                  <span className={`edu-text-10px edu-font-bold edu-rounded-full edu-border edu-px-2 edu-py-0-5 ${LEVEL_BADGE[card.level]}`}>
                    {CHALLENGE_LEVEL_LABEL[card.level]}
                  </span>
                </p>
                <p className="edu-font-display edu-font-semibold edu-text-base edu-leading-relaxed edu-text-ink">{card.text}</p>
              </div>
            ) : (
              <p className="edu-text-sm edu-text-ink-45 edu-italic">
                Đang có {pool.length} thẻ trong phạm vi lọc — bấm “Bốc ngẫu nhiên” để rút một thẻ cho cả lớp.
              </p>
            )}
          </section>
        </div>

        {/* ── Cột phải: âm thanh sư phạm ────────────────────────────── */}
        <section className="edu-bg-white edu-rounded-3xl edu-border edu-border-ink-10 edu-shadow-sm edu-p-4 edu-sm-p-5 edu-flex edu-flex-col edu-gap-3 edu-min-w-0-179d12">
          <div className="edu-flex edu-items-center edu-gap-3 edu-flex-wrap">
            <div>
              <h3 className="edu-font-display edu-font-bold edu-text-ink edu-flex edu-items-center edu-gap-2">
                <Music className="edu-w-5 edu-h-5 edu-text-violet-500" />
                Âm thanh Sư phạm &amp; Tập trung
              </h3>
              <p className="edu-text-sm edu-text-ink-55 edu-mt-0-5-f8e47d">
                Các tín hiệu âm thanh chuẩn sư phạm giúp thu hút chú ý tức thì và điều hoà nề nếp lớp.
              </p>
            </div>
            <span className="edu-ml-auto edu-text-11px edu-font-bold edu-rounded-full edu-border edu-border-ink-15 edu-bg-paper2-70 edu-text-ink-55 edu-px-2-5 edu-py-1">
              Web Audio API
            </span>
          </div>

          <div className="edu-grid edu-gap-2-5 edu-sm-grid-cols-2 edu-min-w-0">
            {SOUND_BUTTONS.map(({ kind, label, desc, icon: Icon, classes }) => (
              <button
                key={kind}
                type="button"
                onClick={() => playTeacherSound(kind)}
                className={`edu-flex edu-flex-col edu-items-center edu-gap-1 edu-rounded-2xl edu-border-2 edu-px-3 edu-py-4 edu-text-center edu-active-scale-0-98 edu-transition ${classes}`}
              >
                <Icon className="edu-w-6 edu-h-6" />
                <span className="edu-font-display edu-font-bold edu-text-sm">{label}</span>
                <span className="edu-text-xs edu-opacity-70">{desc}</span>
              </button>
            ))}
          </div>
          <p className="edu-text-xs edu-text-ink-45">
            Âm thanh được tổng hợp trực tiếp bằng Web Audio API — không cần file nhạc, phát ngay cả khi không có mạng.
          </p>
        </section>
      </div>
    </div>
  );
}
