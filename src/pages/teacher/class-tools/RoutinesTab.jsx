import { useMemo, useState } from "react";
import {
  AlarmClockCheck, Bell, BellRing, Dices, HandHeart, Music, Sparkles, Star, Timer, Trophy, Users,
} from "lucide-react";
import { Select, Button } from "../../../components/ui";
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
  { kind: "fanfare", label: "Kèn chiến thắng", desc: "Khen thưởng xuất sắc", icon: Trophy, classes: "class-tools-routines-tab__classes admin-bg-surface admin-accent-surface" },
  { kind: "attention", label: "Tín hiệu chú ý", desc: "Thu hút cả lớp", icon: BellRing, classes: "class-tools-routines-tab__classes--2 admin-bg-surface admin-accent-surface" },
  { kind: "thinking-knock", label: "Gõ nhịp suy nghĩ", desc: "Định hình thời gian", icon: Timer, classes: "class-tools-routines-tab__classes--3 admin-bg-surface admin-accent-surface" },
  { kind: "end-bell", label: "Chuông kết thúc", desc: "Báo hết giờ", icon: AlarmClockCheck, classes: "class-tools-routines-tab__classes--4 admin-bg-surface admin-accent-surface" },
  { kind: "point-ting", label: "Ting ting điểm", desc: "Khích lệ tức thì", icon: Star, classes: "class-tools-routines-tab__classes--5 admin-bg-surface" },
];

const LEVEL_BADGE = {
  easy: "class-tools-routines-tab__easy admin-bg-surface admin-accent-surface",
  medium: "class-tools-routines-tab__medium admin-bg-surface admin-accent-surface",
  hard: "class-tools-routines-tab__hard admin-bg-surface admin-accent-surface",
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
    <div className="class-tools-routines-tab__layout admin-flex-row">
      <div className="class-tools-routines-tab__layout--2 admin-flex-row">
        <h2 className="class-tools-routines-tab__section-title admin-flex-row">
          <HandHeart className="class-tools-routines-tab__hand-heart" />
          Nề nếp &amp; Hoạt động lớp
        </h2>
        <ClassPicker roster={roster} className="class-tools-routines-tab__class-picker" />
      </div>

      <div className="class-tools-routines-tab__grid">
        {/* ── Cột trái: ghép cặp + ngân hàng thử thách ─────────────── */}
        <div className="class-tools-routines-tab__layout--3 admin-flex-row admin-min-width-zero">
          <section className="class-tools-routines-tab__section admin-flat-shadow admin-flex-row admin-bg-surface">
            <div className="class-tools-routines-tab__layout--2 admin-flex-row">
              <div>
                <h3 className="class-tools-routines-tab__subsection-title admin-flex-row">
                  <Users className="class-tools-routines-tab__users" />
                  Ghép cặp đôi (Think-Pair-Share)
                </h3>
                <p className="class-tools-routines-tab__text admin-muted-text">Tự động bắt cặp 2 bạn để thảo luận nhanh.</p>
              </div>
              <Button type="button" onClick={() => setPairs(makePairs(students))} disabled={students.length < 2}
                className="class-tools-routines-tab__button admin-white-text admin-bg-surface admin-accent-surface">
                Ghép cặp ngay
              </Button>
            </div>

            {students.length === 0 ? (
              <p className="class-tools-routines-tab__text--2 admin-muted-text">Lớp chưa có học sinh nào — nạp danh sách ở tab “Gọi tên” trước.</p>
            ) : pairs === null ? (
              <p className="class-tools-routines-tab__text--3 admin-muted-text">Bấm “Ghép cặp ngay” để tự động tạo danh sách cặp đôi ngẫu nhiên.</p>
            ) : (
              <>
                <div className="class-tools-routines-tab__grid--2 admin-min-width-zero">
                  {pairs.map((group, i) => (
                    <div key={i} className="class-tools-routines-tab__panel admin-bg-surface admin-accent-surface">
                      <p className="class-tools-routines-tab__text--4">
                        {group.length === 3 ? `Nhóm ${i + 1} (3 bạn)` : `Cặp ${i + 1}`}
                      </p>
                      <div className="class-tools-routines-tab__layout--4 admin-flex-row">
                        {group.map((s) => (
                          <span key={s.id} className="class-tools-routines-tab__text--5 admin-flex-row admin-min-width-zero">
                            <InitialAvatar name={s.name} gender={s.gender} size={24} />
                            <StudentName student={s} className="class-tools-routines-tab__student-name" />
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
                <p className="class-tools-routines-tab__text--6 admin-muted-text">Chưa ưng ý? Bấm “Ghép cặp ngay” lần nữa để ghép lại từ đầu.</p>
              </>
            )}
          </section>

          <section className="class-tools-routines-tab__section admin-flat-shadow admin-flex-row admin-bg-surface">
            <div className="class-tools-routines-tab__layout--2 admin-flex-row">
              <div>
                <h3 className="class-tools-routines-tab__subsection-title admin-flex-row">
                  <Sparkles className="class-tools-routines-tab__sparkles" />
                  Ngân hàng Thử thách Sư phạm
                </h3>
                <p className="class-tools-routines-tab__text admin-muted-text">{CHALLENGES.length} thẻ thử thách cho học sinh tiểu học.</p>
              </div>
              <Button type="button" onClick={drawCard} disabled={pool.length === 0}
                className="class-tools-routines-tab__button--2 admin-ink-surface admin-bg-surface admin-accent-surface">
                <Dices className="class-tools-routines-tab__dices" /> Bốc ngẫu nhiên
              </Button>
            </div>

            <div className="class-tools-routines-tab__grid--3 admin-min-width-zero">
              <div>
                <span className="class-tools-routines-tab__text--7 admin-muted-text">Môn học</span>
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
                <span className="class-tools-routines-tab__text--7 admin-muted-text">Mức độ</span>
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
              <p className="class-tools-routines-tab__text--2 admin-muted-text">Không có thẻ nào phù hợp với bộ lọc hiện tại — hãy nới lỏng môn hoặc mức độ.</p>
            ) : card && pool.some((c) => c.id === card.id) ? (
              <div className="class-tools-routines-tab__panel--2 admin-outline-button admin-bg-surface admin-accent-surface">
                <p className="class-tools-routines-tab__text--8 admin-flex-row">
                  <span className="class-tools-routines-tab__text--9">
                    {CHALLENGE_SUBJECT_LABEL[card.subject]}
                  </span>
                  <span className={`class-tools-routines-tab__text--10 admin-pill ${LEVEL_BADGE[card.level]}`}>
                    {CHALLENGE_LEVEL_LABEL[card.level]}
                  </span>
                </p>
                <p className="class-tools-routines-tab__text--11">{card.text}</p>
              </div>
            ) : (
              <p className="class-tools-routines-tab__text--3 admin-muted-text">
                Đang có {pool.length} thẻ trong phạm vi lọc — bấm “Bốc ngẫu nhiên” để rút một thẻ cho cả lớp.
              </p>
            )}
          </section>
        </div>

        {/* ── Cột phải: âm thanh sư phạm ────────────────────────────── */}
        <section className="class-tools-routines-tab__section--2 admin-flat-shadow admin-flex-row admin-min-width-zero admin-bg-surface">
          <div className="class-tools-routines-tab__layout--2 admin-flex-row">
            <div>
              <h3 className="class-tools-routines-tab__subsection-title admin-flex-row">
                <Music className="class-tools-routines-tab__music" />
                Âm thanh Sư phạm &amp; Tập trung
              </h3>
              <p className="class-tools-routines-tab__text admin-muted-text">
                Các tín hiệu âm thanh chuẩn sư phạm giúp thu hút chú ý tức thì và điều hoà nề nếp lớp.
              </p>
            </div>
            <span className="class-tools-routines-tab__badge admin-muted-text admin-bg-surface admin-pill">
              Web Audio API
            </span>
          </div>

          <div className="class-tools-routines-tab__grid--4 admin-min-width-zero">
            {SOUND_BUTTONS.map(({ kind, label, desc, icon: Icon, classes }) => (
              <Button
                key={kind}
                type="button"
                onClick={() => playTeacherSound(kind)}
                className={`class-tools-routines-tab__button--3 admin-outline-button admin-flex-row ${classes}`}
              >
                <Icon className="class-tools-routines-tab__icon" />
                <span className="class-tools-routines-tab__text--12">{label}</span>
                <span className="class-tools-routines-tab__text--13">{desc}</span>
              </Button>
            ))}
          </div>
          <p className="class-tools-routines-tab__text--6 admin-muted-text">
            Âm thanh được tổng hợp trực tiếp bằng Web Audio API — không cần file nhạc, phát ngay cả khi không có mạng.
          </p>
        </section>
      </div>
    </div>
  );
}
