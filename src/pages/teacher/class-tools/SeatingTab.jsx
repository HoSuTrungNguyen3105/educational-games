import { useEffect, useMemo, useRef, useState } from "react";
import {
  Armchair, ArrowLeftRight, FastForward, FlipHorizontal2, Lock, Pin, Printer, Shuffle, Undo2, UserPlus, UserMinus, X,
} from "lucide-react";
import { Checkbox, Input, Modal, Select, Button } from "../../../components/ui";
import { foldText } from "../../../lib/searchText.js";
import { useClassSeating, SWAP_SECONDS_OPTIONS } from "../../../hooks/useClassSeating.js";
import { GROUP_COLORS, groupColor } from "./shared.js";
import { ClassPicker, OrganizationSyncStatus, StudentName } from "./shared.jsx";
import { useClassOrganizationSync } from "../../../hooks/useClassOrganizationSync.js";
import { shortNameOf } from "./shared.js";
import { shuffleWith } from "./groupUtils.js";
import { assignSeatsRandomly, buildSeatIds, deskNumber, seatId, totalSeats } from "./seatingUtils.js";
import PrintSheet from "./PrintSheet.jsx";

/**
 * SeatingTab — tab "Chỗ ngồi" của trang Công cụ lớp học (ảnh mẫu 2).
 *
 * Trái: cấu hình (thông tin lớp, cấu trúc dãy/bàn/chỗ, cách xếp, danh
 * sách học sinh chưa xếp). Phải: sơ đồ chỗ ngồi với 3 chế độ thao tác
 * (Đổi chỗ / Khoá chỗ / Ghim chỗ), hoàn tác, đảo góc nhìn 180°, in sơ đồ.
 *
 * Dữ liệu qua useClassSeating (lưu theo lớp, cùng localStorage của
 * roster). Danh sách học sinh KHÔNG nạp riêng ở tab này — dùng roster
 * dùng chung, sửa ở tab Gọi tên.
 *
 * Xếp ngẫu nhiên: tính kết quả thật TRƯỚC bằng assignSeatsRandomly, nếu
 * cấu hình có hiệu ứng hoán đổi (swapSeconds > 0) thì trong thời gian đó
 * các ô trống khả dụng nhấp nháy tên ngẫu nhiên rồi mới chốt kết quả;
 * "Xem kết quả ngay" chốt ngay lập tức.
 */

const BW_COLOR = { bg: "#F8FAFC", border: "#94A3B8", deep: "#1E293B" };
const LOCKED_STRIPES =
  "repeating-linear-gradient(45deg, rgba(100,116,139,0.16) 0 6px, rgba(100,116,139,0.05) 6px 12px)";

const MODE_HINTS = {
  add: "Bấm vào một ô trống để thêm học sinh của lớp vào chỗ đó. Bấm ô đang có người để đổi sang bạn khác hoặc gỡ khỏi chỗ.",
  swap: "Bấm chọn một ô, rồi bấm ô thứ hai để đổi chỗ hai học sinh (ô trống cũng đổi được). Đổi chỗ sẽ huỷ ghim của hai bạn liên quan (nếu có).",
  lock: "Bấm vào ô để khoá / mở khoá. Ô khoá không ai được ngồi; khoá ô đang có người sẽ đưa bạn đó về danh sách chưa xếp.",
  pin: "Bấm vào ô đang có học sinh để ghim / bỏ ghim bạn đó tại chỗ đó. Hoặc chọn một học sinh chưa xếp ở cột trái, rồi bấm vào ô trống để xếp và ghim luôn.",
};

const range = (n) => Array.from({ length: n }, (_, i) => i);
const numOptions = (from, to, suffix) =>
  range(to - from + 1).map((i) => ({ value: String(from + i), label: `${from + i} ${suffix}` }));

export default function SeatingTab({ roster, showToast }) {
  const { activeClass } = roster;
  const students = useMemo(() => activeClass?.students ?? [], [activeClass]);
  const seatingApi = useClassSeating(roster);
  const orgSync = useClassOrganizationSync(roster);
  const { config, seats, locked, pinned } = seatingApi;

  const [mode, setMode] = useState("add");
  const [pickerSeat, setPickerSeat] = useState(null); // ô đang mở bộ chọn học sinh
  const [pickerQuery, setPickerQuery] = useState("");
  const [firstSeat, setFirstSeat] = useState(null);
  const [selectedStudentId, setSelectedStudentId] = useState(null);
  const [flipped, setFlipped] = useState(false);
  const [preview, setPreview] = useState(null); // { seatId: studentId } khi đang chạy hiệu ứng
  const [printJob, setPrintJob] = useState(null);

  const animRef = useRef({ interval: null, timeout: null, pending: null });

  const classId = activeClass?.id;
  const gridSignature = `${classId}|${config.cols}|${config.rows}|${config.perDesk}|${config.numberFrom}`;
  const [draft, setDraft] = useState(() => ({
    cols: config.cols, rows: config.rows, perDesk: config.perDesk, numberFrom: config.numberFrom,
  }));
  const [draftFor, setDraftFor] = useState(gridSignature);
  if (draftFor !== gridSignature) {
    // Đổi lớp hoặc cấu hình lưới vừa được áp dụng/hoàn tác → đồng bộ bản nháp.
    setDraftFor(gridSignature);
    setDraft({ cols: config.cols, rows: config.rows, perDesk: config.perDesk, numberFrom: config.numberFrom });
    setFirstSeat(null);
    setSelectedStudentId(null);
    setPickerSeat(null);
    setPrintJob(null);
  }
  const [lastClassId, setLastClassId] = useState(classId);
  if (classId !== lastClassId) {
    setLastClassId(classId);
    setMode("add");
    setPickerSeat(null);
    setFlipped(false);
    setPreview(null);
  }

  const clearAnimTimers = () => {
    if (animRef.current.interval) clearInterval(animRef.current.interval);
    if (animRef.current.timeout) clearTimeout(animRef.current.timeout);
    animRef.current.interval = null;
    animRef.current.timeout = null;
  };
  useEffect(() => clearAnimTimers, []);
  // Đổi lớp giữa chừng: huỷ hiệu ứng hoán đổi đang chạy của lớp cũ.
  useEffect(() => {
    clearAnimTimers();
    animRef.current.pending = null;
  }, [classId]);

  const studentById = useMemo(() => Object.fromEntries(students.map((s) => [s.id, s])), [students]);
  const lockedSet = useMemo(() => new Set(locked), [locked]);
  const seatedIds = useMemo(() => new Set(Object.values(seats)), [seats]);
  const unseatedStudents = useMemo(() => students.filter((s) => !seatedIds.has(s.id)), [students, seatedIds]);
  const animating = preview !== null;

  const finishShuffle = () => {
    clearAnimTimers();
    if (animRef.current.pending) seatingApi.applyAssignment(animRef.current.pending);
    animRef.current.pending = null;
    setPreview(null);
    showToast?.("Đã xếp xong chỗ ngồi");
  };

  const startShuffle = () => {
    if (animating || students.length === 0) return;
    setFirstSeat(null);
    setSelectedStudentId(null);
    const result = assignSeatsRandomly({ students, config, locked, pinned });
    if (config.swapSeconds === 0) {
      seatingApi.applyAssignment(result.seats);
      showToast?.("Đã xếp xong chỗ ngồi");
      return;
    }
    animRef.current.pending = result.seats;
    const pinnedSeatSet = new Set(Object.values(pinned));
    const flashingSeats = buildSeatIds(config).filter((id) => !lockedSet.has(id) && !pinnedSeatSet.has(id));
    const tick = () => {
      const pool = shuffleWith(students);
      const map = {};
      flashingSeats.forEach((sid, i) => {
        if (pool.length) map[sid] = pool[i % pool.length].id;
      });
      for (const [studentId, sid] of Object.entries(pinned)) map[sid] = studentId;
      setPreview(map);
    };
    tick();
    animRef.current.interval = setInterval(tick, 120);
    animRef.current.timeout = setTimeout(finishShuffle, config.swapSeconds * 1000);
  };

  const changeMode = (next) => {
    setMode(next);
    setFirstSeat(null);
    setSelectedStudentId(null);
    setPickerSeat(null);
  };

  const seatLabelOf = (sid) => {
    const m = /^c(\d+)r(\d+)s(\d+)$/.exec(sid || "");
    if (!m) return "";
    return `Dãy ${Number(m[1]) + 1} · Bàn ${deskNumber(config, Number(m[2]))} · Chỗ ${Number(m[3]) + 1}`;
  };

  const pickStudentForSeat = (student) => {
    if (!pickerSeat) return;
    if (seatingApi.assignStudentToSeat(student.id, pickerSeat)) {
      showToast?.(`Đã xếp ${student.name} vào ${seatLabelOf(pickerSeat)}`);
      setPickerSeat(null);
      setPickerQuery("");
    } else {
      showToast?.("Không xếp được — học sinh đã có chỗ hoặc ô đang khoá");
    }
  };

  const handleSeatClick = (sid) => {
    if (animating) return;
    if (mode === "add") {
      if (lockedSet.has(sid)) {
        showToast?.("Ô này đang khoá — mở khoá ở chế độ “Khoá chỗ” trước khi thêm học sinh");
        return;
      }
      setPickerQuery("");
      setPickerSeat(sid);
      return;
    }
    if (mode === "lock") {
      seatingApi.toggleLock(sid);
      return;
    }
    if (mode === "pin") {
      if (selectedStudentId) {
        if (!seats[sid] && !lockedSet.has(sid)) {
          seatingApi.placeStudent(selectedStudentId, sid);
          setSelectedStudentId(null);
        } else {
          showToast?.("Hãy bấm vào một ô trống (chưa khoá) để xếp chỗ cho học sinh đã chọn");
        }
        return;
      }
      if (seats[sid]) seatingApi.togglePinAtSeat(sid);
      return;
    }
    // Chế độ đổi chỗ
    if (lockedSet.has(sid)) {
      showToast?.("Ô này đang khoá — mở khoá ở chế độ “Khoá chỗ” trước khi đổi chỗ");
      return;
    }
    if (!firstSeat) {
      setFirstSeat(sid);
    } else if (firstSeat === sid) {
      setFirstSeat(null);
    } else {
      seatingApi.swapSeats(firstSeat, sid);
      setFirstSeat(null);
    }
  };

  const handleApplyGrid = () => {
    seatingApi.applyGridConfig(draft);
    showToast?.("Đã áp dụng cấu hình — chỗ còn tồn tại được giữ nguyên");
  };

  const colorOf = (col) =>
    config.colorMode === "bw" ? BW_COLOR : config.colorMode === "mono" ? GROUP_COLORS[0] : groupColor(col);

  const displayCols = flipped ? [...range(config.cols)].reverse() : range(config.cols);
  const displayRows = flipped ? [...range(config.rows)].reverse() : range(config.rows);
  const displaySlots = flipped ? [...range(config.perDesk)].reverse() : range(config.perDesk);

  const handlePrint = () => {
    const columns = displayCols.map((col) => {
      const color = colorOf(col);
      return {
        label: `Dãy ${col + 1}`,
        color: config.colorMode === "bw" ? null : { bg: color.bg, border: color.border },
        desks: displayRows.map((row) => ({
          deskNo: deskNumber(config, row),
          seats: displaySlots.map((slot) => {
            const sid = seatId(col, row, slot);
            const occupant = seats[sid] ? studentById[seats[sid]] : null;
            return {
              label: `Chỗ ${slot + 1}`,
              name: occupant?.name ?? null,
              locked: lockedSet.has(sid),
              pinned: occupant ? pinned[occupant.id] === sid : false,
            };
          }),
        })),
      };
    });
    setPrintJob({
      kind: "seating",
      showDate: config.showDate,
      teacher: config.teacher,
      note: config.note,
      columns,
    });
  };

  const now = new Date();
  const dateText = `Ngày ${now.getDate()} tháng ${now.getMonth() + 1} năm ${now.getFullYear()}`;
  const draftTotal = draft.cols * draft.rows * draft.perDesk;
  const selectedStudent = selectedStudentId ? studentById[selectedStudentId] : null;

  const renderSeat = (col, row, slot) => {
    const sid = seatId(col, row, slot);
    const isLocked = lockedSet.has(sid);
    const occupantId = preview ? preview[sid] : seats[sid];
    const occupant = occupantId ? studentById[occupantId] : null;
    const isPinned = occupant ? pinned[occupant.id] === sid : false;
    const isFirst = firstSeat === sid;
    return (
      <Button
        key={sid}
        type="button"
        onClick={() => handleSeatClick(sid)}
        title={occupant ? occupant.name : isLocked ? "Ô đang khoá" : "Ô trống"}
        className={`class-tools-seating-tab__button admin-flex-grow admin-relative admin-min-width-zero ${
          isFirst ? "class-tools-seating-tab__button--2 admin-bg-surface admin-accent-surface" : "class-tools-seating-tab__button--3 admin-bg-surface"
        } ${animating ? "class-tools-seating-tab__button--4" : "class-tools-seating-tab__button--5"}`}
        style={isLocked ? { backgroundImage: LOCKED_STRIPES } : undefined}
      >
        <span className="class-tools-seating-tab__text admin-muted-text">Chỗ {slot + 1}</span>
        {isLocked ? (
          <span className="class-tools-seating-tab__text--2 admin-flex-row">
            <Lock className="class-tools-seating-tab__lock" /> Khoá
          </span>
        ) : occupant ? (
          <span className="class-tools-seating-tab__text--3">
            {shortNameOf(occupant.name)}
          </span>
        ) : (
          <span className="class-tools-seating-tab__text--4 admin-muted-text">Trống</span>
        )}
        {isPinned && !isLocked && (
          <Pin className="class-tools-seating-tab__pin" />
        )}
      </Button>
    );
  };

  const boardBar = (
    <div className="class-tools-seating-tab__panel admin-bg-surface admin-accent-surface">
      BẢNG — PHÍA TRƯỚC LỚP
    </div>
  );

  return (
    <div className="class-tools-seating-tab__grid">
      {/* ── Cột cấu hình ─────────────────────────────────────────── */}
      <div className="class-tools-seating-tab__layout admin-flex-row admin-min-width-zero">
        <section className="class-tools-seating-tab__section admin-flat-shadow admin-flex-row admin-bg-surface">
          <h3 className="class-tools-seating-tab__subsection-title">Thông tin lớp</h3>
          <ClassPicker roster={roster} apiOnly />
          <OrganizationSyncStatus sync={orgSync} />
          <Input
            label="GVCN / Giáo viên"
            placeholder="Ví dụ: Cô Trần Thị B…"
            value={config.teacher}
            onChange={(v) => seatingApi.updateConfig({ teacher: v })}
            maxLength={60}
          />
          <Input
            label="Ghi chú"
            placeholder="Ví dụ: Năm học 2026–2027, học kỳ I…"
            value={config.note}
            onChange={(v) => seatingApi.updateConfig({ note: v })}
            maxLength={120}
          />
          <div className="class-tools-seating-tab__layout--2 admin-flex-row">
            <span className="class-tools-seating-tab__text--5 admin-muted-text">{dateText}</span>
            <Checkbox
              checked={config.showDate}
              onChange={(v) => seatingApi.updateConfig({ showDate: v })}
              label="Hiện ngày trên sơ đồ"
            />
          </div>
        </section>

        <section className="class-tools-seating-tab__section admin-flat-shadow admin-flex-row admin-bg-surface">
          <h3 className="class-tools-seating-tab__subsection-title">Cấu hình lớp học</h3>
          <div className="class-tools-seating-tab__grid--2 admin-min-width-zero">
            <div>
              <span className="class-tools-seating-tab__text--6 admin-muted-text">Số dãy</span>
              <Select value={String(draft.cols)} onChange={(v) => setDraft((d) => ({ ...d, cols: Number(v) }))}
                options={numOptions(1, 6, "dãy")} />
            </div>
            <div>
              <span className="class-tools-seating-tab__text--6 admin-muted-text">Bàn / dãy</span>
              <Select value={String(draft.rows)} onChange={(v) => setDraft((d) => ({ ...d, rows: Number(v) }))}
                options={numOptions(1, 8, "bàn")} />
            </div>
            <div>
              <span className="class-tools-seating-tab__text--6 admin-muted-text">Chỗ / bàn</span>
              <Select value={String(draft.perDesk)} onChange={(v) => setDraft((d) => ({ ...d, perDesk: Number(v) }))}
                options={numOptions(1, 4, "chỗ")} />
            </div>
          </div>
          <div>
            <span className="class-tools-seating-tab__text--6 admin-muted-text">Đánh số bàn từ</span>
            <Select
              value={draft.numberFrom}
              onChange={(v) => setDraft((d) => ({ ...d, numberFrom: v }))}
              options={[
                { value: "back", label: "Cuối lớp ↑ — bàn cuối là Bàn 1" },
                { value: "front", label: "Đầu lớp ↓ — bàn đầu là Bàn 1" },
              ]}
            />
          </div>
          <p className="class-tools-seating-tab__text--5 admin-muted-text">
            Tổng chỗ ngồi khả dụng: <b className="class-tools-seating-tab__text--7">{draftTotal}</b>
          </p>
          <Button type="button" onClick={handleApplyGrid}
            className="class-tools-seating-tab__button--6 admin-white-text admin-bg-surface admin-accent-surface">
            Áp dụng cấu hình
          </Button>
          <p className="class-tools-seating-tab__text--8 admin-muted-text">
            Khi áp dụng, học sinh ở chỗ còn tồn tại được giữ nguyên; chỗ biến mất thì bạn đó về danh sách chưa xếp.
          </p>
        </section>

        <section className="class-tools-seating-tab__section admin-flat-shadow admin-flex-row admin-bg-surface">
          <h3 className="class-tools-seating-tab__subsection-title">Cách xếp chỗ</h3>
          <div>
            <span className="class-tools-seating-tab__text--6 admin-muted-text">Thời gian hiệu ứng hoán đổi</span>
            <Select
              value={String(config.swapSeconds)}
              onChange={(v) => seatingApi.updateConfig({ swapSeconds: Number(v) })}
              options={SWAP_SECONDS_OPTIONS.map((s) => ({
                value: String(s),
                label: s === 0 ? "Ngay lập tức" : `${s} giây`,
              }))}
            />
          </div>
          <div>
            <span className="class-tools-seating-tab__text--6 admin-muted-text">Mẫu màu sơ đồ</span>
            <Select
              value={config.colorMode}
              onChange={(v) => seatingApi.updateConfig({ colorMode: v })}
              options={[
                { value: "multi", label: "Đa màu — mỗi dãy một màu" },
                { value: "mono", label: "Đơn sắc" },
                { value: "bw", label: "Đen trắng" },
              ]}
            />
          </div>
        </section>

        <section className="class-tools-seating-tab__section admin-flat-shadow admin-flex-row admin-bg-surface">
          <h3 className="class-tools-seating-tab__subsection-title">Danh sách học sinh</h3>
          <p className="class-tools-seating-tab__text--5 admin-muted-text">
            <b className="class-tools-seating-tab__text--7">{students.length}</b> học sinh •{" "}
            <b className="class-tools-seating-tab__text--7">{seatedIds.size}</b> đã xếp •{" "}
            <b className="class-tools-seating-tab__text--7">{unseatedStudents.length}</b> chưa xếp
          </p>
          {mode === "add" && (
            <p className="class-tools-seating-tab__text--9 admin-muted-text">
              Bấm vào một ô trống trên sơ đồ để thêm học sinh vào chỗ đó — chỉ học sinh của lớp này, chưa có chỗ.
            </p>
          )}
          {mode === "pin" && (
            <p className="class-tools-seating-tab__text--9 admin-muted-text">
              {selectedStudent
                ? <>Đang chọn <b className="class-tools-seating-tab__text--7">{selectedStudent.name}</b> — bấm vào một ô trống để xếp &amp; ghim bạn đó.</>
                : "Bấm vào tên một bạn chưa xếp để chọn, rồi bấm vào ô trống đích."}
            </p>
          )}
          {unseatedStudents.length === 0 ? (
            <p className="class-tools-seating-tab__text--10 admin-muted-text">
              {students.length === 0
                ? "Lớp chưa có học sinh nào. Nạp danh sách ở tab “Gọi tên”."
                : "Tất cả học sinh đã có chỗ ngồi."}
            </p>
          ) : (
            <div className="class-tools-seating-tab__layout--3 admin-flex-row">
              {unseatedStudents.map((s) => (
                <Button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    if (mode !== "pin") changeMode("pin");
                    setSelectedStudentId((prev) => (prev === s.id ? null : s.id));
                  }}
                  className={`class-tools-seating-tab__button--7 admin-pill ${
                    selectedStudentId === s.id
                      ? "class-tools-seating-tab__button--8 admin-white-text admin-bg-surface admin-accent-surface"
                      : "class-tools-seating-tab__button--9 admin-muted-text admin-bg-surface"
                  }`}
                >
                  <StudentName student={s} />
                </Button>
              ))}
            </div>
          )}
          <p className="class-tools-seating-tab__text--8 admin-muted-text">Thêm / sửa danh sách học sinh ở tab “Gọi tên” — mọi thay đổi tự áp dụng sang sơ đồ này.</p>
        </section>
      </div>

      {/* ── Sơ đồ ────────────────────────────────────────────────── */}
      <section className="class-tools-seating-tab__section--2 admin-flat-shadow admin-flex-row admin-min-width-zero admin-bg-surface">
        <div className="class-tools-seating-tab__layout--4 admin-flex-row">
          <div>
            <h2 className="class-tools-seating-tab__section-title admin-flex-row">
              <Armchair className="class-tools-seating-tab__armchair" />
              Sơ đồ chỗ ngồi{activeClass?.name ? ` — ${activeClass.name}` : ""}
            </h2>
            <p className="class-tools-seating-tab__text--11 admin-muted-text">
              {config.showDate && <>{dateText} • </>}
              {students.length} học sinh • {config.cols} dãy × {config.rows} bàn • {totalSeats(config)} chỗ
              {config.teacher && <> • GV: {config.teacher}</>}
            </p>
            {config.note && <p className="class-tools-seating-tab__text--12 admin-muted-text">{config.note}</p>}
          </div>
          <div className="class-tools-seating-tab__layout--5 admin-flex-row">
            <Button type="button" onClick={seatingApi.undo} disabled={!seatingApi.canUndo || animating}
              className="class-tools-seating-tab__button--10 admin-bg-surface">
              <Undo2 className="class-tools-seating-tab__undo2" /> Hoàn tác
            </Button>
            <Button type="button" onClick={() => setFlipped((f) => !f)}
              className={`class-tools-seating-tab__button--11 ${
                flipped ? "class-tools-seating-tab__button--12 admin-ink-surface admin-bg-surface admin-accent-surface" : "class-tools-seating-tab__button--13 admin-bg-surface"
              }`}>
              <FlipHorizontal2 className="class-tools-seating-tab__flip-horizontal2" /> Đảo góc nhìn
            </Button>
            <Button type="button" onClick={handlePrint} disabled={animating}
              className="class-tools-seating-tab__button--14 admin-white-text admin-bg-surface admin-accent-surface">
              <Printer className="class-tools-seating-tab__printer" /> Xuất / In
            </Button>
          </div>
        </div>

        <div className="class-tools-seating-tab__layout--6 admin-flex-row">
          <div className="class-tools-seating-tab__grid--3 admin-bg-surface admin-accent-surface">
            {[
              { key: "add", label: "Thêm học sinh", icon: UserPlus },
              { key: "swap", label: "Đổi chỗ", icon: ArrowLeftRight },
              { key: "lock", label: "Khoá chỗ", icon: Lock },
              { key: "pin", label: "Ghim chỗ", icon: Pin },
            ].map(({ key, label, icon: Icon }) => (
              <Button key={key} type="button" onClick={() => changeMode(key)}
                className={`class-tools-seating-tab__button--15 ${
                  mode === key ? "class-tools-seating-tab__button--16 admin-flat-shadow admin-bg-surface" : "class-tools-seating-tab__button--17 admin-muted-text"
                }`}>
                <Icon className="class-tools-seating-tab__icon" /> {label}
              </Button>
            ))}
          </div>
          {animating ? (
            <Button type="button" onClick={finishShuffle}
              className="class-tools-seating-tab__button--18 admin-white-text admin-bg-surface admin-accent-surface">
              <FastForward className="class-tools-seating-tab__fast-forward" /> Xem kết quả ngay
            </Button>
          ) : (
            <Button type="button" onClick={startShuffle} disabled={students.length === 0}
              className="class-tools-seating-tab__button--19 admin-white-text admin-bg-surface admin-accent-surface">
              <Shuffle className="class-tools-seating-tab__shuffle" /> Bắt đầu xếp ngẫu nhiên
            </Button>
          )}
        </div>

        <p className="class-tools-seating-tab__text--13 admin-muted-text">
          {animating ? "Đang hoán đổi chỗ ngồi… bấm “Xem kết quả ngay” để chốt kết quả." : MODE_HINTS[mode]}
          {mode === "swap" && firstSeat && " Đã chọn ô đầu tiên — bấm ô thứ hai để đổi."}
        </p>

        {!flipped && boardBar}
        <div className="class-tools-seating-tab__layout--7 admin-flex-row">
          {displayCols.map((col) => {
            const color = colorOf(col);
            return (
              <div key={col} className="class-tools-seating-tab__layout--8 admin-flex-row admin-flex-grow">
                <p className="class-tools-seating-tab__text--14" style={{ color: color.deep }}>
                  DÃY {col + 1}
                </p>
                {displayRows.map((row) => (
                  <div
                    key={row}
                    className="class-tools-seating-tab__panel--2 admin-outline-button"
                    style={{ borderColor: color.border, background: color.bg }}
                  >
                    <p className="class-tools-seating-tab__text--15" style={{ color: color.deep }}>
                      Bàn {deskNumber(config, row)}
                      <span className="class-tools-seating-tab__text--16"> • {config.perDesk} chỗ</span>
                    </p>
                    <div className="class-tools-seating-tab__layout--9 admin-flex-row">
                      {displaySlots.map((slot) => renderSeat(col, row, slot))}
                    </div>
                  </div>
                ))}
              </div>
            );
          })}
        </div>
        {flipped && boardBar}

        <p className="class-tools-seating-tab__text--8 admin-muted-text">
          Ô có dấu <Pin className="class-tools-seating-tab__pin--2" /> là chỗ đã ghim — xếp ngẫu nhiên luôn giữ bạn đó ở đúng chỗ.
          Ô sọc xám là chỗ đang khoá. {flipped && "Đang xem từ góc đối diện (đã đảo 180°) — dữ liệu chỗ ngồi không đổi."}
        </p>
      </section>

      {pickerSeat && (() => {
        const occupant = seats[pickerSeat] ? studentById[seats[pickerSeat]] : null;
        const q = foldText(pickerQuery.trim());
        const candidates = unseatedStudents.filter((st) => !q || foldText(st.name).includes(q));
        return (
          <Modal onClose={() => setPickerSeat(null)}>
            <div className="class-tools-seating-tab__picker">
              <div className="class-tools-seating-tab__picker-head">
                <div>
                  <h3 className="class-tools-seating-tab__picker-title">
                    {occupant ? "Đổi học sinh tại chỗ" : "Thêm học sinh vào chỗ"}
                  </h3>
                  <p className="class-tools-seating-tab__picker-sub">
                    {seatLabelOf(pickerSeat)}{activeClass?.name ? ` · Lớp ${activeClass.name}` : ""}
                    {occupant ? ` · Đang ngồi: ${occupant.name}` : ""}
                  </p>
                </div>
                <Button type="button" onClick={() => setPickerSeat(null)} aria-label="Đóng"
                  className="class-tools-seating-tab__picker-close">
                  <X className="class-tools-seating-tab__picker-close-icon" />
                </Button>
              </div>
              <Input
                label="Tìm học sinh chưa có chỗ"
                placeholder="Gõ tên học sinh của lớp…"
                value={pickerQuery}
                onChange={setPickerQuery}
              />
              {candidates.length === 0 ? (
                <p className="class-tools-seating-tab__picker-empty">
                  {students.length === 0
                    ? "Lớp chưa có học sinh nào."
                    : unseatedStudents.length === 0
                      ? "Tất cả học sinh của lớp đã có chỗ ngồi."
                      : "Không tìm thấy học sinh chưa có chỗ khớp tên đã gõ."}
                </p>
              ) : (
                <div className="class-tools-seating-tab__picker-list">
                  {candidates.map((st) => (
                    <Button key={st.id} type="button" onClick={() => pickStudentForSeat(st)}
                      className="class-tools-seating-tab__picker-item">
                      <UserPlus className="class-tools-seating-tab__picker-item-icon" />
                      <StudentName student={st} />
                    </Button>
                  ))}
                </div>
              )}
              {occupant && (
                <Button type="button"
                  onClick={() => {
                    seatingApi.removeFromSeat(pickerSeat);
                    showToast?.(`Đã gỡ ${occupant.name} khỏi ${seatLabelOf(pickerSeat)}`);
                    setPickerSeat(null);
                  }}
                  className="class-tools-seating-tab__picker-remove">
                  <UserMinus className="class-tools-seating-tab__picker-item-icon" />
                  Gỡ {occupant.name} khỏi chỗ này
                </Button>
              )}
            </div>
          </Modal>
        );
      })()}

      <PrintSheet job={printJob} className={activeClass?.name} onDone={() => setPrintJob(null)} />
    </div>
  );
}
