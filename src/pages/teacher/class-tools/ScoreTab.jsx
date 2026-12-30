import { useMemo, useState } from "react";
import { Pencil, Plus, Printer, RotateCcw, Trophy, X } from "lucide-react";
import { ConfirmModal, Input, Modal, Button } from "../../../components/ui";
import { useConfirm } from "../../../hooks/useConfirm.js";
import { useClassTeams } from "../../../hooks/useClassTeams.js";
import { ClassPicker, GenderBadge, InitialAvatar, StudentName } from "./shared.jsx";
import { LEVELS, TEAM_COLOR_BY_ID, levelForPoints } from "./shared.js";
import PrintSheet from "./PrintSheet.jsx";

/**
 * ScoreTab — tab "Bảng điểm" của trang Công cụ lớp học (ảnh mẫu 5).
 *
 * Hai sub-tab:
 *  - "Điểm các Đội": thẻ đội thi đua theo LỚP đang chọn (+1/+5/−1, thêm /
 *    xoá / đổi tên đội, đặt lại điểm 0) — dữ liệu qua useClassTeams, lưu
 *    cùng object localStorage của roster.
 *  - "Bảng vàng Cá nhân": học sinh xếp hạng theo điểm roster (điểm thi
 *    đua tại lớp của đợt 1), Level theo mốc công khai, cộng/trừ nhanh
 *    ngay tại bảng.
 * "Xuất PDF" ở cả hai sub-tab = in trình duyệt qua PrintSheet (chọn
 * "Lưu thành PDF" trong hộp thoại in) — không thêm thư viện PDF.
 */

const MEDAL_BG = { 1: "#F4B942", 2: "#B8C0CC", 3: "#D08A4E" };

export default function ScoreTab({ roster, showToast }) {
  const { activeClass } = roster;
  const students = useMemo(() => activeClass?.students ?? [], [activeClass]);
  const teamsApi = useClassTeams(roster);
  const { teams } = teamsApi;
  const { askConfirm, confirmProps } = useConfirm();
  const [sub, setSub] = useState("teams"); // "teams" | "honor"
  const [renameModal, setRenameModal] = useState(null); // { id, name }
  const [query, setQuery] = useState("");
  const [printJob, setPrintJob] = useState(null);

  const classId = activeClass?.id;
  const [lastClassId, setLastClassId] = useState(classId);
  if (classId !== lastClassId) {
    setLastClassId(classId);
    setQuery("");
    setPrintJob(null);
  }

  // Bảng vàng: xếp điểm giảm dần; bằng điểm thì giữ thứ tự danh sách lớp.
  const honorRows = useMemo(
    () => students
      .map((s, idx) => ({ student: s, idx }))
      .sort((a, b) => b.student.points - a.student.points || a.idx - b.idx)
      .map((row, i) => ({ ...row, rank: i + 1 })),
    [students],
  );
  const visibleHonorRows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? honorRows.filter(({ student }) => student.name.toLowerCase().includes(q)) : honorRows;
  }, [honorRows, query]);

  const submitRename = () => {
    if (!renameModal) return;
    teamsApi.renameTeam(renameModal.id, renameModal.name);
    showToast?.("Đã đổi tên đội");
    setRenameModal(null);
  };

  const handleResetTeams = () => {
    askConfirm({
      title: "Đặt lại điểm đội",
      message: "Đưa điểm của TẤT CẢ đội thi đua trong lớp này về 0?",
      confirmLabel: "Đặt lại",
      danger: false,
      onConfirm: () => { teamsApi.resetTeamPoints(); showToast?.("Đã đặt lại điểm của mọi đội về 0"); },
    });
  };

  return (
    <div className="class-tools-score-tab__layout admin-flex-row">
      <section className="class-tools-score-tab__section admin-flat-shadow admin-flex-row admin-bg-surface">
        <div className="class-tools-score-tab__layout--2 admin-flex-row">
          <h2 className="class-tools-score-tab__section-title admin-flex-row">
            <Trophy className="class-tools-score-tab__trophy" />
            Bảng điểm &amp; Vinh danh thành tích
          </h2>
          <ClassPicker roster={roster} className="class-tools-score-tab__class-picker" />
        </div>

        <div className="class-tools-score-tab__layout--3 admin-bg-surface admin-accent-surface">
          {[
            { key: "teams", label: "Điểm các Đội" },
            { key: "honor", label: "Bảng vàng Cá nhân" },
          ].map((t) => (
            <Button key={t.key} type="button" onClick={() => setSub(t.key)}
              className={`class-tools-score-tab__button ${sub === t.key ? "class-tools-score-tab__button--2 admin-flat-shadow admin-white-text admin-bg-surface admin-accent-surface" : "class-tools-score-tab__button--3 admin-muted-text"}`}>
              {t.label}
            </Button>
          ))}
        </div>

        {sub === "teams" ? (
          <>
            <div className="class-tools-score-tab__layout--4 admin-flex-row">
              <p className="class-tools-score-tab__text admin-muted-text">Danh sách các đội thi đua</p>
              <div className="class-tools-score-tab__layout--5 admin-flex-row">
                <Button type="button" onClick={() => { teamsApi.addTeam(); showToast?.("Đã thêm đội mới"); }}
                  className="class-tools-score-tab__button--4 admin-white-text admin-bg-surface admin-accent-surface">
                  <Plus className="class-tools-score-tab__plus" /> Thêm Đội
                </Button>
                <Button type="button" onClick={() => setPrintJob({ kind: "teams", teams })} disabled={teams.length === 0}
                  className="class-tools-score-tab__button--5 admin-white-text admin-bg-surface admin-accent-surface">
                  <Printer className="class-tools-score-tab__printer" /> Xuất PDF Đội
                </Button>
                <Button type="button" onClick={handleResetTeams} disabled={teams.length === 0}
                  className="class-tools-score-tab__button--6 admin-bg-surface admin-accent-surface">
                  <RotateCcw className="class-tools-score-tab__rotate-ccw" /> Đặt lại điểm 0
                </Button>
              </div>
            </div>

            {teams.length === 0 ? (
              <div className="class-tools-score-tab__panel admin-bg-surface">
                <p className="class-tools-score-tab__text--2">Chưa có đội thi đua nào</p>
                <p className="class-tools-score-tab__text--3 admin-muted-text">Bấm “Thêm Đội” để tạo đội đầu tiên cho lớp này.</p>
              </div>
            ) : (
              <div className="class-tools-score-tab__grid">
                {teams.map((t) => {
                  const color = TEAM_COLOR_BY_ID[t.colorId];
                  return (
                    <article key={t.id} className="class-tools-score-tab__card admin-outline-button admin-relative admin-min-width-zero"
                      style={{ borderColor: color.border, background: color.bg }}>
                      <Button type="button" title="Xoá đội"
                        onClick={() => askConfirm({
                          title: "Xoá đội",
                          message: `Xoá đội "${t.name}" khỏi bảng điểm của lớp này?`,
                          confirmLabel: "Xoá đội",
                          onConfirm: () => { teamsApi.removeTeam(t.id); showToast?.(`Đã xoá đội "${t.name}"`); },
                        })}
                        className="class-tools-score-tab__button--7 admin-muted-text admin-pill">
                        <X className="class-tools-score-tab__x" />
                      </Button>
                      <div className="class-tools-score-tab__layout--6 admin-flex-row">
                        <p className="class-tools-score-tab__text--4" style={{ color: color.deep }}>{t.name}</p>
                        <Button type="button" title="Đổi tên đội"
                          onClick={() => setRenameModal({ id: t.id, name: t.name })}
                          className="class-tools-score-tab__button--8 admin-muted-text admin-pill">
                          <Pencil className="class-tools-score-tab__pencil" />
                        </Button>
                      </div>
                      <p className="class-tools-score-tab__text--5" style={{ color: color.deep }}>
                        {t.points}
                      </p>
                      <div className="class-tools-score-tab__layout--7 admin-flex-row">
                        <Button type="button" onClick={() => teamsApi.adjustTeamPoints(t.id, 1)}
                          className="class-tools-score-tab__button--9 admin-white-text admin-bg-surface admin-accent-surface">+1</Button>
                        <Button type="button" onClick={() => teamsApi.adjustTeamPoints(t.id, 5)}
                          className="class-tools-score-tab__button--10 admin-bg-surface admin-accent-surface">+5</Button>
                        <Button type="button" onClick={() => teamsApi.adjustTeamPoints(t.id, -1)}
                          className="class-tools-score-tab__button--11 admin-bg-surface">−1</Button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </>
        ) : (
          <>
            <div className="class-tools-score-tab__layout--2 admin-flex-row">
              <p className="class-tools-score-tab__text--6 admin-muted-text">
                Cấp độ theo điểm:{" "}
                {LEVELS.map((l, i) => (
                  <span key={l.lv} className="class-tools-score-tab__text--7 admin-muted-text">
                    {i > 0 && " • "}{l.label}: {l.range} điểm
                  </span>
                ))}
              </p>
              <div className="class-tools-score-tab__layout--8 admin-flex-row admin-min-width-zero">
                <div className="class-tools-score-tab__block admin-min-width-zero">
                  <Input variant="search" value={query} onChange={setQuery} placeholder="Tìm tên học sinh…" />
                </div>
                <Button type="button" onClick={() => setPrintJob({ kind: "honor", rows: honorRows })} disabled={students.length === 0}
                  className="class-tools-score-tab__button--5 admin-white-text admin-bg-surface admin-accent-surface">
                  <Printer className="class-tools-score-tab__printer" /> Xuất PDF
                </Button>
              </div>
            </div>

            {students.length === 0 ? (
              <div className="class-tools-score-tab__panel admin-bg-surface">
                <p className="class-tools-score-tab__text--2">Lớp chưa có học sinh nào</p>
                <p className="class-tools-score-tab__text--3 admin-muted-text">Nạp danh sách lớp ở tab “Gọi tên” — điểm cộng ở đó sẽ hiện trên bảng vàng này.</p>
              </div>
            ) : (
              <div className="class-tools-score-tab__block--2">
                <table className="class-tools-score-tab__table">
                  <thead>
                    <tr className="class-tools-score-tab__table-row admin-muted-text">
                      <th className="class-tools-score-tab__header-cell">Hạng</th>
                      <th className="class-tools-score-tab__header-cell--2">Học sinh</th>
                      <th className="class-tools-score-tab__header-cell--2">Giới</th>
                      <th className="class-tools-score-tab__header-cell--3">Cấp độ</th>
                      <th className="class-tools-score-tab__header-cell--4">Điểm</th>
                      <th className="class-tools-score-tab__header-cell--5">Cộng / trừ</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleHonorRows.map(({ student: s, rank }) => {
                      const level = levelForPoints(s.points);
                      return (
                        <tr key={s.id} className={`class-tools-score-tab__table-row--2 ${rank <= 3 ? "class-tools-score-tab__table-row--3 admin-bg-surface admin-accent-surface" : ""}`}>
                          <td className="class-tools-score-tab__cell">
                            {MEDAL_BG[rank] ? (
                              <span className="class-tools-score-tab__text--8 admin-flat-shadow admin-white-text admin-pill"
                                style={{ background: MEDAL_BG[rank] }}>
                                {rank}
                              </span>
                            ) : (
                              <span className="class-tools-score-tab__text--9 admin-muted-text">{rank}</span>
                            )}
                          </td>
                          <td className="class-tools-score-tab__cell--2">
                            <span className="class-tools-score-tab__text--10 admin-flex-row admin-min-width-zero">
                              <InitialAvatar name={s.name} gender={s.gender} size={28} />
                              <StudentName student={s} className="class-tools-score-tab__student-name" />
                            </span>
                          </td>
                          <td className="class-tools-score-tab__cell--2"><GenderBadge gender={s.gender} /></td>
                          <td className="class-tools-score-tab__cell--2">
                            <span className={`class-tools-score-tab__text--11 admin-pill ${level.badge}`}>{level.label}</span>
                          </td>
                          <td className="class-tools-score-tab__cell--3">{s.points}</td>
                          <td className="class-tools-score-tab__cell--4">
                            <span className="class-tools-score-tab__text--12">
                              <Button type="button" onClick={() => roster.adjustPoints(s.id, 1)}
                                className="class-tools-score-tab__button--12 admin-white-text admin-bg-surface admin-accent-surface">+1</Button>
                              <Button type="button" onClick={() => roster.adjustPoints(s.id, -1)}
                                className="class-tools-score-tab__button--13 admin-bg-surface">−1</Button>
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                    {visibleHonorRows.length === 0 && (
                      <tr>
                        <td colSpan={6} className="class-tools-score-tab__cell--5 admin-muted-text">
                          Không có học sinh nào khớp từ khoá tìm kiếm.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </section>

      {renameModal && (
        <Modal onClose={() => setRenameModal(null)}>
          <h3 className="class-tools-score-tab__subsection-title">Đổi tên đội</h3>
          <Input
            label="Tên đội"
            placeholder="Ví dụ: Đội Sao Vàng…"
            value={renameModal.name}
            onChange={(v) => setRenameModal((m) => ({ ...m, name: v }))}
            maxLength={40}
          />
          <div className="class-tools-score-tab__layout--9 admin-flex-row">
            <Button variant="ghost" onClick={() => setRenameModal(null)}>Hủy</Button>
            <Button type="button" onClick={submitRename}
              className="class-tools-score-tab__button--14 admin-ink-surface admin-flat-shadow admin-bg-surface admin-accent-surface">
              Lưu tên
            </Button>
          </div>
        </Modal>
      )}

      <PrintSheet job={printJob} className={activeClass?.name} onDone={() => setPrintJob(null)} />
      <ConfirmModal {...confirmProps} />
    </div>
  );
}
