import { useMemo, useState } from "react";
import { Check, Eraser, Pin, Shuffle, Users } from "lucide-react";
import { ConfirmModal, Select, ToggleSwitch, Button, Input } from "../../../components/ui";
import { useConfirm } from "../../../hooks/useConfirm.js";
import { useClassGroups, MAX_GROUPS, MIN_GROUPS } from "../../../hooks/useClassGroups.js";
import { ClassPicker, GenderBadge, InitialAvatar, OrganizationSyncStatus, RoleBadge, StudentName } from "./shared.jsx";
import { useClassOrganizationSync } from "../../../hooks/useClassOrganizationSync.js";
import { ROLES, groupColor } from "./shared.js";

/**
 * GroupsTab — tab "Chia nhóm" của trang Công cụ lớp học (ảnh mẫu 3).
 *
 * Trên: hàng thẻ nhóm (sĩ số, cơ cấu nam/nữ, thành viên + badge vai trò).
 * Dưới: bảng toàn bộ học sinh để tinh chỉnh tay — bật/tắt tham gia, gán
 * vai trò bằng vòng tròn (mỗi nhóm ≤1 người/vai trò, mỗi bạn ≤1 vai trò),
 * đổi nhóm, ghim nhóm cho các lượt chia ngẫu nhiên sau.
 *
 * Tab này KHÔNG đặt RosterPanel: bảng toàn bộ học sinh ở đây đã bao đủ
 * thông tin; danh sách lớp vẫn là roster dùng chung của trang (nạp/sửa ở
 * tab Gọi tên). Trạng thái nhóm lưu theo từng lớp qua useClassGroups.
 */

const FILTERS = [
  { key: "all", label: "Tất cả" },
  { key: "male", label: "Nam" },
  { key: "female", label: "Nữ" },
  { key: "star", label: "Đặc biệt" },
  { key: "unassigned", label: "Chưa có nhóm" },
];

const cellSelectClass = "class-tools-groups-tab__cell-select admin-paper-surface admin-bg-surface";

export default function GroupsTab({ roster, showToast }) {
  const { activeClass } = roster;
  const students = useMemo(() => activeClass?.students ?? [], [activeClass]);
  const groupsApi = useClassGroups(roster);
  const orgSync = useClassOrganizationSync(roster);
  const { groups } = groupsApi;
  const { askConfirm, confirmProps } = useConfirm();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");

  // Đổi lớp → xoá tìm kiếm/lọc (pattern chỉnh state trong render như đợt 1).
  const classId = activeClass?.id;
  const [lastClassId, setLastClassId] = useState(classId);
  if (classId !== lastClassId) {
    setLastClassId(classId);
    setQuery("");
    setFilter("all");
  }

  const { groupCount, assignments, roles, pinned, excluded } = groups;
  const participating = useMemo(() => students.filter((s) => !excluded[s.id]), [students, excluded]);
  const membersByGroup = useMemo(
    () => Array.from({ length: groupCount }, (_, gi) => students.filter((s) => assignments[s.id] === gi)),
    [students, assignments, groupCount],
  );
  const roleSummary = useMemo(
    () => ROLES.map((r) => ({
      ...r,
      count: membersByGroup.filter((members) => members.some((s) => roles[s.id] === r.id)).length,
    })),
    [membersByGroup, roles],
  );
  const hasAnyRole = Object.keys(roles).length > 0;

  const visibleStudents = useMemo(() => {
    const q = query.trim().toLowerCase();
    return students
      .map((s, idx) => ({ s, idx }))
      .filter(({ s }) => {
        if (filter === "male" && s.gender !== "male") return false;
        if (filter === "female" && s.gender !== "female") return false;
        if (filter === "star" && !s.star) return false;
        if (filter === "unassigned" && assignments[s.id] !== undefined) return false;
        if (q && !s.name.toLowerCase().includes(q)) return false;
        return true;
      });
  }, [students, query, filter, assignments]);

  const groupOptions = [
    { value: "", label: "—" },
    ...Array.from({ length: groupCount }, (_, gi) => ({ value: String(gi), label: `Nhóm ${gi + 1}` })),
  ];
  const pinOptions = [
    { value: "", label: "Không ghim" },
    ...Array.from({ length: groupCount }, (_, gi) => ({ value: String(gi), label: `Nhóm ${gi + 1}` })),
  ];

  const handleRandomize = () => {
    groupsApi.randomizeGroups();
    showToast?.(`Đã chia ${participating.length} học sinh vào ${groupCount} nhóm`);
  };

  const handleAssignRoles = () => {
    groupsApi.assignRoles();
    showToast?.("Đã giao vai trò ngẫu nhiên cho các nhóm");
  };

  const handleClearRoles = () => {
    askConfirm({
      title: "Bỏ hết vai trò",
      message: "Xoá vai trò của toàn bộ học sinh trong lớp này?",
      confirmLabel: "Bỏ hết",
      onConfirm: () => { groupsApi.clearRoles(); showToast?.("Đã xoá mọi vai trò"); },
    });
  };

  return (
    <div className="class-tools-groups-tab__layout admin-flex-row">
      <section className="class-tools-groups-tab__section admin-flat-shadow admin-flex-row admin-bg-surface">
        <div className="class-tools-groups-tab__layout--2 admin-flex-row">
          <ClassPicker roster={roster} apiOnly />
          <div className="class-tools-groups-tab__layout--3 admin-flex-row">
            <span className="class-tools-groups-tab__text admin-muted-text">Số nhóm:</span>
            <div className="class-tools-groups-tab__block">
              <Select
                value={String(groupCount)}
                onChange={(v) => groupsApi.setGroupCount(Number(v))}
                options={Array.from({ length: MAX_GROUPS - MIN_GROUPS + 1 }, (_, i) => ({
                  value: String(MIN_GROUPS + i),
                  label: `${MIN_GROUPS + i} nhóm`,
                }))}
              />
            </div>
          </div>
          <div className="class-tools-groups-tab__layout--4 admin-flex-row">
            <Button type="button" onClick={handleRandomize} disabled={participating.length === 0}
              className="class-tools-groups-tab__button admin-flat-shadow admin-white-text admin-bg-surface admin-accent-surface">
              <Shuffle className="class-tools-groups-tab__shuffle" /> Chia nhóm ngẫu nhiên
            </Button>
            <Button type="button" onClick={handleAssignRoles} disabled={participating.length === 0}
              className="class-tools-groups-tab__button--2 admin-bg-surface">
              <Users className="class-tools-groups-tab__users" /> Giao vai trò ngẫu nhiên
            </Button>
            <Button type="button" onClick={handleClearRoles} disabled={!hasAnyRole}
              className="class-tools-groups-tab__button--3 admin-bg-surface admin-accent-surface">
              <Eraser className="class-tools-groups-tab__eraser" /> Bỏ hết vai trò
            </Button>
          </div>
        </div>

        <OrganizationSyncStatus sync={orgSync} />
        <div className="class-tools-groups-tab__layout--5 admin-flex-row">
          <span className="class-tools-groups-tab__text--2 admin-muted-text">Vai trò đã giao:</span>
          {roleSummary.map((r) => (
            <span key={r.id} className="class-tools-groups-tab__badge admin-muted-text admin-panel-surface admin-bg-surface admin-pill">
              <span className="class-tools-groups-tab__text--3 admin-pill" style={{ background: r.color }} />
              {r.label} {r.count}/{groupCount}
            </span>
          ))}
        </div>

        {students.length === 0 ? (
          <div className="class-tools-groups-tab__panel admin-bg-surface">
            <p className="class-tools-groups-tab__text--4">Lớp chưa có học sinh nào</p>
            <p className="class-tools-groups-tab__text--5 admin-muted-text">Nạp danh sách lớp ở tab “Gọi tên” (panel Danh sách lớp) rồi quay lại đây để chia nhóm.</p>
          </div>
        ) : (
          <div className="class-tools-groups-tab__grid">
            {membersByGroup.map((members, gi) => {
              const color = groupColor(gi);
              const male = members.filter((s) => s.gender === "male").length;
              const female = members.filter((s) => s.gender === "female").length;
              return (
                <article key={gi} className="class-tools-groups-tab__card admin-outline-button admin-flex-row admin-min-width-zero" style={{ borderColor: color.border, background: "#fff" }}>
                  <header className="class-tools-groups-tab__header admin-flex-row" style={{ background: color.bg }}>
                    <span className="class-tools-groups-tab__text--6 admin-white-text admin-pill" style={{ background: color.border }}>
                      {gi + 1}
                    </span>
                    <div className="class-tools-groups-tab__block--2 admin-min-width-zero">
                      <p className="class-tools-groups-tab__text--7">Nhóm {gi + 1}</p>
                      <p className="class-tools-groups-tab__text--8" style={{ color: color.deep }}>
                        {members.length} bạn{members.length ? ` • ${male} nam • ${female} nữ` : ""}
                      </p>
                    </div>
                  </header>
                  {members.length === 0 ? (
                    <p className="class-tools-groups-tab__text--9 admin-muted-text">Chưa có thành viên</p>
                  ) : (
                    <ul className="class-tools-groups-tab__list admin-flex-row">
                      {members.map((s) => (
                        <li key={s.id} className="class-tools-groups-tab__list-item admin-flex-row">
                          <InitialAvatar name={s.name} gender={s.gender} size={28} />
                          <StudentName student={s} className="class-tools-groups-tab__student-name admin-flex-grow" />
                          <RoleBadge roleId={roles[s.id]} />
                        </li>
                      ))}
                    </ul>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>

      {students.length > 0 && (
        <section className="class-tools-groups-tab__section--2 admin-flat-shadow admin-flex-row admin-bg-surface">
          <div className="class-tools-groups-tab__layout--6 admin-flex-row">
            <h3 className="class-tools-groups-tab__subsection-title">
              Danh sách toàn bộ học sinh {participating.length}/{students.length}
            </h3>
            <div className="class-tools-groups-tab__block--3">
              <Input variant="search" value={query} onChange={setQuery} placeholder="Tìm tên học sinh…" />
            </div>
            <div className="class-tools-groups-tab__layout--7 admin-flex-row admin-min-width-zero admin-bg-surface admin-accent-surface">
              {FILTERS.map((f) => (
                <Button key={f.key} type="button" onClick={() => setFilter(f.key)}
                  className={`class-tools-groups-tab__button--4 admin-pill ${filter === f.key ? "class-tools-groups-tab__button--5 admin-flat-shadow admin-bg-surface" : "class-tools-groups-tab__button--6 admin-muted-text"}`}>
                  {f.label}
                </Button>
              ))}
            </div>
          </div>

          <p className="class-tools-groups-tab__text--10 admin-muted-text">
            Bấm vào vòng tròn để giao vai trò — mỗi bạn chỉ giữ một vai trò, mỗi nhóm tối đa một người cho mỗi vai trò
            (giao trùng thì bạn giữ trước sẽ nhường). Bấm lại vào vai trò đang giữ để bỏ.
            Chọn nhóm ở cột Ghim <Pin className="class-tools-groups-tab__pin" /> để các lượt chia ngẫu nhiên sau luôn giữ bạn đó ở nhóm đã ghim.
          </p>

          <div className="class-tools-groups-tab__block--4">
            <table className="class-tools-groups-tab__table">
              <thead>
                <tr className="class-tools-groups-tab__table-row admin-muted-text">
                  <th className="class-tools-groups-tab__header-cell">Tham gia</th>
                  <th className="class-tools-groups-tab__header-cell--2">STT</th>
                  <th className="class-tools-groups-tab__header-cell">Họ và tên</th>
                  <th className="class-tools-groups-tab__header-cell">Giới</th>
                  {ROLES.map((r) => (
                    <th key={r.id} className="class-tools-groups-tab__header-cell--3">
                      <span className="class-tools-groups-tab__text--11" style={{ color: r.color }}>
                        <span className="class-tools-groups-tab__text--12 admin-pill" style={{ background: r.color }} />
                        {r.label}
                      </span>
                    </th>
                  ))}
                  <th className="class-tools-groups-tab__header-cell--4">Điểm</th>
                  <th className="class-tools-groups-tab__header-cell--5">Nhóm</th>
                  <th className="class-tools-groups-tab__header-cell--6">Ghim</th>
                </tr>
              </thead>
              <tbody>
                {visibleStudents.map(({ s, idx }) => {
                  const gi = assignments[s.id];
                  const isOut = Boolean(excluded[s.id]);
                  return (
                    <tr key={s.id} className={`class-tools-groups-tab__table-row--2 ${isOut ? "class-tools-groups-tab__table-row--3" : ""}`}>
                      <td className="class-tools-groups-tab__cell">
                        <ToggleSwitch checked={!isOut} onChange={(v) => groupsApi.setExcluded(s.id, !v)} />
                      </td>
                      <td className="class-tools-groups-tab__cell--2 admin-muted-text">{idx + 1}</td>
                      <td className="class-tools-groups-tab__cell">
                        <span className="class-tools-groups-tab__text--13 admin-flex-row admin-min-width-zero">
                          <InitialAvatar name={s.name} gender={s.gender} size={26} />
                          <StudentName student={s} className="class-tools-groups-tab__student-name--2" />
                        </span>
                      </td>
                      <td className="class-tools-groups-tab__cell"><GenderBadge gender={s.gender} /></td>
                      {ROLES.map((r) => {
                        const held = roles[s.id] === r.id;
                        return (
                          <td key={r.id} className="class-tools-groups-tab__cell--3">
                            <Button type="button" disabled={gi === undefined}
                              onClick={() => groupsApi.toggleRole(s.id, r.id)}
                              title={gi === undefined ? "Bạn này chưa có nhóm" : held ? `Bỏ vai trò ${r.label}` : `Giao vai trò ${r.label}`}
                              className="class-tools-groups-tab__button--7 admin-outline-button admin-pill"
                              style={held
                                ? { background: r.color, borderColor: r.color }
                                : { borderColor: `${r.color}59`, background: "transparent" }}>
                              {held && <Check className="class-tools-groups-tab__check admin-white-text" strokeWidth={3} />}
                            </Button>
                          </td>
                        );
                      })}
                      <td className="class-tools-groups-tab__cell--4">{s.points}</td>
                      <td className="class-tools-groups-tab__cell--5">
                        <Select className={cellSelectClass} value={gi === undefined ? "" : String(gi)}
                          onChange={(v) => groupsApi.moveStudent(s.id, v === "" ? null : Number(v))}
                          options={groupOptions} disabled={isOut} />
                      </td>
                      <td className="class-tools-groups-tab__cell--6">
                        <Select className={cellSelectClass} value={pinned[s.id] === undefined ? "" : String(pinned[s.id])}
                          onChange={(v) => groupsApi.setPinned(s.id, v === "" ? null : Number(v))}
                          options={pinOptions} disabled={isOut} />
                      </td>
                    </tr>
                  );
                })}
                {visibleStudents.length === 0 && (
                  <tr>
                    <td colSpan={6 + ROLES.length} className="class-tools-groups-tab__cell--7 admin-muted-text">
                      Không có học sinh nào khớp bộ lọc / từ khoá tìm kiếm.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <ConfirmModal {...confirmProps} />
    </div>
  );
}
