import { useMemo, useState } from "react";
import { Pencil, Plus, Printer, RotateCcw, Trophy, X } from "lucide-react";
import { ConfirmModal, GhostButton, Input, Modal, SearchInput } from "../../../components/ui";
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
    <div className="edu-flex edu-flex-col edu-gap-4">
      <section className="edu-bg-white edu-rounded-3xl edu-border edu-border-ink-10 edu-shadow-sm edu-p-4 edu-sm-p-5 edu-flex edu-flex-col edu-gap-4">
        <div className="edu-flex edu-items-center edu-gap-3 edu-flex-wrap">
          <h2 className="edu-font-display edu-font-bold edu-text-lg edu-text-ink edu-flex edu-items-center edu-gap-2">
            <Trophy className="edu-w-5 edu-h-5 edu-text-amber-500" />
            Bảng điểm &amp; Vinh danh thành tích
          </h2>
          <ClassPicker roster={roster} className="edu-ml-auto" />
        </div>

        <div className="edu-inline-flex edu-self-start edu-rounded-xl edu-bg-ink-5 edu-p-1">
          {[
            { key: "teams", label: "Điểm các Đội" },
            { key: "honor", label: "Bảng vàng Cá nhân" },
          ].map((t) => (
            <button key={t.key} type="button" onClick={() => setSub(t.key)}
              className={`edu-text-sm edu-font-display edu-font-semibold edu-rounded-lg edu-px-4 edu-py-2 edu-transition ${sub === t.key ? "edu-bg-emerald-600 edu-text-white edu-shadow-sm" : "edu-text-ink-55 edu-hover-text-ink"}`}>
              {t.label}
            </button>
          ))}
        </div>

        {sub === "teams" ? (
          <>
            <div className="edu-flex edu-items-center edu-gap-2 edu-flex-wrap">
              <p className="edu-text-sm edu-font-semibold edu-text-ink-60">Danh sách các đội thi đua</p>
              <div className="edu-flex edu-items-center edu-gap-2 edu-flex-wrap edu-ml-auto">
                <button type="button" onClick={() => { teamsApi.addTeam(); showToast?.("Đã thêm đội mới"); }}
                  className="edu-inline-flex edu-items-center edu-gap-1 edu-text-xs edu-font-display edu-font-semibold edu-rounded-xl edu-px-3 edu-py-2 edu-bg-emerald-600 edu-text-white edu-hover-bg-emerald-700 edu-active-scale-0-98 edu-transition">
                  <Plus className="edu-w-3-5 edu-h-3-5" /> Thêm Đội
                </button>
                <button type="button" onClick={() => setPrintJob({ kind: "teams", teams })} disabled={teams.length === 0}
                  className="edu-inline-flex edu-items-center edu-gap-1 edu-text-xs edu-font-display edu-font-semibold edu-rounded-xl edu-px-3 edu-py-2 edu-bg-violet-600 edu-text-white edu-hover-bg-violet-700 edu-active-scale-0-98 edu-transition edu-disabled-opacity-40">
                  <Printer className="edu-w-3-5 edu-h-3-5" /> Xuất PDF Đội
                </button>
                <button type="button" onClick={handleResetTeams} disabled={teams.length === 0}
                  className="edu-inline-flex edu-items-center edu-gap-1 edu-text-xs edu-font-display edu-font-semibold edu-rounded-xl edu-px-3 edu-py-2 edu-bg-rose-50 edu-text-rose-600 edu-border edu-border-rose-200 edu-hover-bg-rose-100 edu-active-scale-0-98 edu-transition edu-disabled-opacity-40">
                  <RotateCcw className="edu-w-3-5 edu-h-3-5" /> Đặt lại điểm 0
                </button>
              </div>
            </div>

            {teams.length === 0 ? (
              <div className="edu-rounded-2xl edu-border edu-border-dashed edu-border-ink-20 edu-bg-paper2-60 edu-px-4 edu-py-10 edu-text-center">
                <p className="edu-font-display edu-font-bold edu-text-ink">Chưa có đội thi đua nào</p>
                <p className="edu-text-sm edu-text-ink-55 edu-mt-1-cc2c9a">Bấm “Thêm Đội” để tạo đội đầu tiên cho lớp này.</p>
              </div>
            ) : (
              <div className="edu-grid edu-gap-3 edu-md-grid-cols-2 edu-xl-grid-cols-4">
                {teams.map((t) => {
                  const color = TEAM_COLOR_BY_ID[t.colorId];
                  return (
                    <article key={t.id} className="edu-relative edu-min-w-0-179d12 edu-rounded-2xl edu-border-2 edu-px-4 edu-pt-4 edu-pb-4 edu-text-center"
                      style={{ borderColor: color.border, background: color.bg }}>
                      <button type="button" title="Xoá đội"
                        onClick={() => askConfirm({
                          title: "Xoá đội",
                          message: `Xoá đội "${t.name}" khỏi bảng điểm của lớp này?`,
                          confirmLabel: "Xoá đội",
                          onConfirm: () => { teamsApi.removeTeam(t.id); showToast?.(`Đã xoá đội "${t.name}"`); },
                        })}
                        className="edu-absolute edu-top-2 edu-right-2 edu-w-6 edu-h-6 edu-grid edu-place-items-center edu-rounded-full edu-text-ink-35 edu-hover-text-rose-600 edu-hover-bg-white-70 edu-transition">
                        <X className="edu-w-4 edu-h-4" />
                      </button>
                      <div className="edu-flex edu-items-center edu-justify-center edu-gap-1-5 edu-px-5">
                        <p className="edu-font-display edu-font-bold edu-truncate" style={{ color: color.deep }}>{t.name}</p>
                        <button type="button" title="Đổi tên đội"
                          onClick={() => setRenameModal({ id: t.id, name: t.name })}
                          className="edu-shrink-0 edu-w-6 edu-h-6 edu-grid edu-place-items-center edu-rounded-full edu-text-ink-40 edu-hover-text-ink edu-hover-bg-white-70 edu-transition">
                          <Pencil className="edu-w-3-5 edu-h-3-5" />
                        </button>
                      </div>
                      <p className="edu-font-display edu-font-extrabold edu-text-6xl edu-leading-none edu-my-3" style={{ color: color.deep }}>
                        {t.points}
                      </p>
                      <div className="edu-flex edu-items-center edu-justify-center edu-gap-2">
                        <button type="button" onClick={() => teamsApi.adjustTeamPoints(t.id, 1)}
                          className="edu-text-sm edu-font-bold edu-rounded-xl edu-px-4 edu-py-2 edu-bg-emerald-600 edu-text-white edu-hover-bg-emerald-700 edu-active-scale-95 edu-transition">+1</button>
                        <button type="button" onClick={() => teamsApi.adjustTeamPoints(t.id, 5)}
                          className="edu-text-sm edu-font-bold edu-rounded-xl edu-px-4 edu-py-2 edu-bg-amber-400 edu-text-amber-950 edu-hover-bg-amber-500 edu-active-scale-95 edu-transition">+5</button>
                        <button type="button" onClick={() => teamsApi.adjustTeamPoints(t.id, -1)}
                          className="edu-text-sm edu-font-bold edu-rounded-xl edu-px-4 edu-py-2 edu-bg-white-80 edu-text-ink edu-border edu-border-ink-20 edu-hover-bg-white edu-active-scale-95 edu-transition">−1</button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </>
        ) : (
          <>
            <div className="edu-flex edu-items-center edu-gap-3 edu-flex-wrap">
              <p className="edu-text-sm edu-text-ink-60">
                Cấp độ theo điểm:{" "}
                {LEVELS.map((l, i) => (
                  <span key={l.lv} className="edu-font-semibold edu-text-ink-75">
                    {i > 0 && " • "}{l.label}: {l.range} điểm
                  </span>
                ))}
              </p>
              <div className="edu-flex edu-min-w-0-179d12 edu-max-w-full edu-flex-wrap edu-items-center edu-gap-2 edu-sm-ml-auto">
                <div className="edu-w-full edu-min-w-0-179d12 edu-sm-w-52">
                  <SearchInput value={query} onChange={setQuery} placeholder="Tìm tên học sinh…" />
                </div>
                <button type="button" onClick={() => setPrintJob({ kind: "honor", rows: honorRows })} disabled={students.length === 0}
                  className="edu-inline-flex edu-items-center edu-gap-1 edu-text-xs edu-font-display edu-font-semibold edu-rounded-xl edu-px-3 edu-py-2 edu-bg-violet-600 edu-text-white edu-hover-bg-violet-700 edu-active-scale-0-98 edu-transition edu-disabled-opacity-40">
                  <Printer className="edu-w-3-5 edu-h-3-5" /> Xuất PDF
                </button>
              </div>
            </div>

            {students.length === 0 ? (
              <div className="edu-rounded-2xl edu-border edu-border-dashed edu-border-ink-20 edu-bg-paper2-60 edu-px-4 edu-py-10 edu-text-center">
                <p className="edu-font-display edu-font-bold edu-text-ink">Lớp chưa có học sinh nào</p>
                <p className="edu-text-sm edu-text-ink-55 edu-mt-1-cc2c9a">Nạp danh sách lớp ở tab “Gọi tên” — điểm cộng ở đó sẽ hiện trên bảng vàng này.</p>
              </div>
            ) : (
              <div className="edu-overflow-x-auto edu-mx-1 edu-px-1">
                <table className="edu-w-full edu-min-w-640px edu-text-sm edu-border-collapse">
                  <thead>
                    <tr className="edu-text-left edu-text-11px edu-uppercase edu-tracking-wide edu-text-ink-45 edu-border-b edu-border-ink-10">
                      <th className="edu-py-2 edu-pr-2 edu-font-semibold edu-w-16 edu-text-center">Hạng</th>
                      <th className="edu-py-2 edu-pr-2 edu-font-semibold">Học sinh</th>
                      <th className="edu-py-2 edu-pr-2 edu-font-semibold">Giới</th>
                      <th className="edu-py-2 edu-pr-2 edu-font-semibold edu-w-24">Cấp độ</th>
                      <th className="edu-py-2 edu-pr-2 edu-font-semibold edu-w-20 edu-text-center">Điểm</th>
                      <th className="edu-py-2 edu-font-semibold edu-w-28 edu-text-center">Cộng / trừ</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleHonorRows.map(({ student: s, rank }) => {
                      const level = levelForPoints(s.points);
                      return (
                        <tr key={s.id} className={`edu-border-b edu-border-ink-5 ${rank <= 3 ? "edu-bg-amber-50-50" : ""}`}>
                          <td className="edu-py-2 edu-pr-2 edu-text-center">
                            {MEDAL_BG[rank] ? (
                              <span className="edu-inline-grid edu-place-items-center edu-w-8 edu-h-8 edu-rounded-full edu-text-white edu-font-display edu-font-extrabold edu-text-sm edu-shadow-sm"
                                style={{ background: MEDAL_BG[rank] }}>
                                {rank}
                              </span>
                            ) : (
                              <span className="edu-font-bold edu-text-ink-50">{rank}</span>
                            )}
                          </td>
                          <td className="edu-py-2 edu-pr-2">
                            <span className="edu-flex edu-items-center edu-gap-2 edu-min-w-0-179d12">
                              <InitialAvatar name={s.name} size={28} />
                              <StudentName student={s} className="edu-font-semibold edu-text-ink" />
                            </span>
                          </td>
                          <td className="edu-py-2 edu-pr-2"><GenderBadge gender={s.gender} /></td>
                          <td className="edu-py-2 edu-pr-2">
                            <span className={`edu-text-11px edu-font-bold edu-rounded-full edu-border edu-px-2 edu-py-0-5 ${level.badge}`}>{level.label}</span>
                          </td>
                          <td className="edu-py-2 edu-pr-2 edu-text-center edu-font-display edu-font-extrabold edu-text-base edu-text-ink">{s.points}</td>
                          <td className="edu-py-2 edu-text-center">
                            <span className="edu-inline-flex edu-items-center edu-gap-1-5">
                              <button type="button" onClick={() => roster.adjustPoints(s.id, 1)}
                                className="edu-text-xs edu-font-bold edu-rounded-lg edu-px-2 edu-py-1 edu-bg-emerald-600 edu-text-white edu-hover-bg-emerald-700 edu-active-scale-95 edu-transition">+1</button>
                              <button type="button" onClick={() => roster.adjustPoints(s.id, -1)}
                                className="edu-text-xs edu-font-bold edu-rounded-lg edu-px-2 edu-py-1 edu-bg-white edu-text-ink edu-border edu-border-ink-20 edu-hover-bg-ink-5 edu-active-scale-95 edu-transition">−1</button>
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                    {visibleHonorRows.length === 0 && (
                      <tr>
                        <td colSpan={6} className="edu-py-8 edu-text-center edu-text-sm edu-text-ink-45">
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
          <h3 className="edu-font-display edu-text-lg edu-text-ink edu-mb-3">Đổi tên đội</h3>
          <Input
            label="Tên đội"
            placeholder="Ví dụ: Đội Sao Vàng…"
            value={renameModal.name}
            onChange={(v) => setRenameModal((m) => ({ ...m, name: v }))}
            maxLength={40}
          />
          <div className="edu-flex edu-justify-end edu-gap-2 edu-mt-4">
            <GhostButton onClick={() => setRenameModal(null)}>Hủy</GhostButton>
            <button type="button" onClick={submitRename}
              className="edu-font-display edu-font-semibold edu-rounded-2xl edu-px-5 edu-py-3 edu-bg-ink edu-text-paper edu-hover-bg-ink2 edu-active-scale-0-98 edu-transition edu-shadow-0-3px-0-rgba-0-0-0-0-18">
              Lưu tên
            </button>
          </div>
        </Modal>
      )}

      <PrintSheet job={printJob} className={activeClass?.name} onDone={() => setPrintJob(null)} />
      <ConfirmModal {...confirmProps} />
    </div>
  );
}
