import { useMemo, useState } from "react";
import { Check, Eraser, Pin, Shuffle, Users } from "lucide-react";
import { ConfirmModal, SearchInput, Select, ToggleSwitch } from "../../../components/ui";
import { useConfirm } from "../../../hooks/useConfirm.js";
import { useClassGroups, MAX_GROUPS, MIN_GROUPS } from "../../../hooks/useClassGroups.js";
import { ClassPicker, GenderBadge, InitialAvatar, RoleBadge, StudentName } from "./shared.jsx";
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

const cellSelectClass = "edu-w-full edu-rounded-lg edu-border edu-border-ink-15 edu-bg-paper edu-px-2 edu-py-1-5 edu-text-xs edu-font-body edu-outline-none";

export default function GroupsTab({ roster, showToast }) {
  const { activeClass } = roster;
  const students = useMemo(() => activeClass?.students ?? [], [activeClass]);
  const groupsApi = useClassGroups(roster);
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
    <div className="edu-flex edu-flex-col edu-gap-4">
      <section className="edu-bg-white edu-rounded-3xl edu-border edu-border-ink-10 edu-shadow-sm edu-p-4 edu-sm-p-5 edu-flex edu-flex-col edu-gap-4">
        <div className="edu-flex edu-items-center edu-gap-x-4 edu-gap-y-3 edu-flex-wrap">
          <ClassPicker roster={roster} />
          <div className="edu-flex edu-items-center edu-gap-2">
            <span className="edu-text-sm edu-font-semibold edu-text-ink-60">Số nhóm:</span>
            <div className="edu-w-24">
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
          <div className="edu-flex edu-items-center edu-gap-2 edu-flex-wrap edu-ml-auto">
            <button type="button" onClick={handleRandomize} disabled={participating.length === 0}
              className="edu-inline-flex edu-items-center edu-gap-1-5 edu-font-display edu-font-semibold edu-text-sm edu-rounded-2xl edu-px-4 edu-py-2-5 edu-bg-emerald-600 edu-text-white edu-hover-bg-emerald-700 edu-active-scale-0-98 edu-transition edu-disabled-opacity-40 edu-shadow-0-3px-0-rgba-0-0-0-0-18">
              <Shuffle className="edu-w-4 edu-h-4" /> Chia nhóm ngẫu nhiên
            </button>
            <button type="button" onClick={handleAssignRoles} disabled={participating.length === 0}
              className="edu-inline-flex edu-items-center edu-gap-1-5 edu-font-display edu-font-semibold edu-text-sm edu-rounded-2xl edu-px-4 edu-py-2-5 edu-bg-white edu-text-ink edu-border edu-border-ink-20 edu-hover-bg-ink-5 edu-active-scale-0-98 edu-transition edu-disabled-opacity-40">
              <Users className="edu-w-4 edu-h-4" /> Giao vai trò ngẫu nhiên
            </button>
            <button type="button" onClick={handleClearRoles} disabled={!hasAnyRole}
              className="edu-inline-flex edu-items-center edu-gap-1-5 edu-font-display edu-font-semibold edu-text-sm edu-rounded-2xl edu-px-4 edu-py-2-5 edu-bg-rose-50 edu-text-rose-600 edu-border edu-border-rose-200 edu-hover-bg-rose-100 edu-active-scale-0-98 edu-transition edu-disabled-opacity-40">
              <Eraser className="edu-w-4 edu-h-4" /> Bỏ hết vai trò
            </button>
          </div>
        </div>

        <div className="edu-flex edu-items-center edu-gap-1-5 edu-flex-wrap edu-text-xs">
          <span className="edu-font-semibold edu-text-ink-50 edu-mr-1">Vai trò đã giao:</span>
          {roleSummary.map((r) => (
            <span key={r.id} className="edu-inline-flex edu-items-center edu-gap-1-5 edu-rounded-full edu-border edu-border-ink-10 edu-bg-paper2 edu-px-2-5 edu-py-1 edu-font-semibold edu-text-ink-70">
              <span className="edu-w-2 edu-h-2 edu-rounded-full" style={{ background: r.color }} />
              {r.label} {r.count}/{groupCount}
            </span>
          ))}
        </div>

        {students.length === 0 ? (
          <div className="edu-rounded-2xl edu-border edu-border-dashed edu-border-ink-20 edu-bg-paper2-60 edu-px-4 edu-py-10 edu-text-center">
            <p className="edu-font-display edu-font-bold edu-text-ink">Lớp chưa có học sinh nào</p>
            <p className="edu-text-sm edu-text-ink-55 edu-mt-1-cc2c9a">Nạp danh sách lớp ở tab “Gọi tên” (panel Danh sách lớp) rồi quay lại đây để chia nhóm.</p>
          </div>
        ) : (
          <div className="edu-grid edu-gap-3 edu-md-grid-cols-2 edu-xl-grid-cols-4">
            {membersByGroup.map((members, gi) => {
              const color = groupColor(gi);
              const male = members.filter((s) => s.gender === "male").length;
              const female = members.filter((s) => s.gender === "female").length;
              return (
                <article key={gi} className="edu-min-w-0-179d12 edu-rounded-2xl edu-border-2 edu-overflow-hidden edu-flex edu-flex-col" style={{ borderColor: color.border, background: "#fff" }}>
                  <header className="edu-px-3 edu-py-2-5 edu-flex edu-items-center edu-gap-2" style={{ background: color.bg }}>
                    <span className="edu-w-7 edu-h-7 edu-grid edu-place-items-center edu-rounded-full edu-text-white edu-font-display edu-font-bold edu-text-sm edu-shrink-0" style={{ background: color.border }}>
                      {gi + 1}
                    </span>
                    <div className="edu-min-w-0-179d12">
                      <p className="edu-font-display edu-font-bold edu-text-ink edu-leading-tight">Nhóm {gi + 1}</p>
                      <p className="edu-text-11px edu-font-semibold" style={{ color: color.deep }}>
                        {members.length} bạn{members.length ? ` • ${male} nam • ${female} nữ` : ""}
                      </p>
                    </div>
                  </header>
                  {members.length === 0 ? (
                    <p className="edu-px-3 edu-py-3 edu-text-xs edu-text-ink-40">Chưa có thành viên</p>
                  ) : (
                    <ul className="edu-px-2 edu-py-2 edu-flex edu-flex-col edu-gap-1">
                      {members.map((s) => (
                        <li key={s.id} className="edu-flex edu-items-center edu-gap-2 edu-rounded-xl edu-px-1-5 edu-py-1 edu-hover-bg-ink-0-03">
                          <InitialAvatar name={s.name} size={28} />
                          <StudentName student={s} className="edu-flex-1 edu-text-13px edu-font-semibold edu-text-ink" />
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
        <section className="edu-bg-white edu-rounded-3xl edu-border edu-border-ink-10 edu-shadow-sm edu-p-4 edu-sm-p-5 edu-flex edu-flex-col edu-gap-3">
          <div className="edu-flex edu-items-center edu-gap-3 edu-flex-wrap">
            <h3 className="edu-font-display edu-font-bold edu-text-ink">
              Danh sách toàn bộ học sinh {participating.length}/{students.length}
            </h3>
            <div className="edu-w-56 edu-max-w-full">
              <SearchInput value={query} onChange={setQuery} placeholder="Tìm tên học sinh…" />
            </div>
            <div className="edu-flex edu-max-w-full edu-min-w-0-179d12 edu-flex-wrap edu-gap-1 edu-rounded-2xl edu-bg-ink-5 edu-p-1 edu-sm-ml-auto">
              {FILTERS.map((f) => (
                <button key={f.key} type="button" onClick={() => setFilter(f.key)}
                  className={`edu-text-xs edu-font-display edu-font-semibold edu-rounded-full edu-px-3 edu-py-1-5 edu-transition ${filter === f.key ? "edu-bg-white edu-text-ink edu-shadow-sm" : "edu-text-ink-50 edu-hover-text-ink"}`}>
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <p className="edu-text-xs edu-text-ink-50 edu-leading-relaxed">
            Bấm vào vòng tròn để giao vai trò — mỗi bạn chỉ giữ một vai trò, mỗi nhóm tối đa một người cho mỗi vai trò
            (giao trùng thì bạn giữ trước sẽ nhường). Bấm lại vào vai trò đang giữ để bỏ.
            Chọn nhóm ở cột Ghim <Pin className="edu-inline edu-w-3 edu-h-3 edu-mt-0-5" /> để các lượt chia ngẫu nhiên sau luôn giữ bạn đó ở nhóm đã ghim.
          </p>

          <div className="edu-overflow-x-auto edu-mx-1 edu-px-1">
            <table className="edu-w-full edu-min-w-1060px edu-text-sm edu-border-collapse">
              <thead>
                <tr className="edu-text-left edu-text-11px edu-uppercase edu-tracking-wide edu-text-ink-45 edu-border-b edu-border-ink-10">
                  <th className="edu-py-2 edu-pr-2 edu-font-semibold">Tham gia</th>
                  <th className="edu-py-2 edu-pr-2 edu-font-semibold edu-w-10">STT</th>
                  <th className="edu-py-2 edu-pr-2 edu-font-semibold">Họ và tên</th>
                  <th className="edu-py-2 edu-pr-2 edu-font-semibold">Giới</th>
                  {ROLES.map((r) => (
                    <th key={r.id} className="edu-py-2 edu-px-1 edu-font-semibold edu-text-center edu-w-74px">
                      <span className="edu-inline-flex edu-items-center edu-gap-1 edu-normal-case edu-tracking-normal edu-text-11px" style={{ color: r.color }}>
                        <span className="edu-w-2 edu-h-2 edu-rounded-full edu-shrink-0" style={{ background: r.color }} />
                        {r.label}
                      </span>
                    </th>
                  ))}
                  <th className="edu-py-2 edu-px-2 edu-font-semibold edu-text-center edu-w-14">Điểm</th>
                  <th className="edu-py-2 edu-px-1 edu-font-semibold edu-w-104px">Nhóm</th>
                  <th className="edu-py-2 edu-pl-1 edu-font-semibold edu-w-128px">Ghim</th>
                </tr>
              </thead>
              <tbody>
                {visibleStudents.map(({ s, idx }) => {
                  const gi = assignments[s.id];
                  const isOut = Boolean(excluded[s.id]);
                  return (
                    <tr key={s.id} className={`edu-border-b edu-border-ink-5 ${isOut ? "edu-opacity-45" : ""}`}>
                      <td className="edu-py-1-5 edu-pr-2">
                        <ToggleSwitch checked={!isOut} onChange={(v) => groupsApi.setExcluded(s.id, !v)} />
                      </td>
                      <td className="edu-py-1-5 edu-pr-2 edu-text-ink-45 edu-font-semibold edu-text-xs">{idx + 1}</td>
                      <td className="edu-py-1-5 edu-pr-2">
                        <span className="edu-flex edu-items-center edu-gap-2 edu-min-w-0-179d12">
                          <InitialAvatar name={s.name} size={26} />
                          <StudentName student={s} className="edu-font-semibold edu-text-ink edu-text-13px" />
                        </span>
                      </td>
                      <td className="edu-py-1-5 edu-pr-2"><GenderBadge gender={s.gender} /></td>
                      {ROLES.map((r) => {
                        const held = roles[s.id] === r.id;
                        return (
                          <td key={r.id} className="edu-py-1-5 edu-px-1 edu-text-center">
                            <button type="button" disabled={gi === undefined}
                              onClick={() => groupsApi.toggleRole(s.id, r.id)}
                              title={gi === undefined ? "Bạn này chưa có nhóm" : held ? `Bỏ vai trò ${r.label}` : `Giao vai trò ${r.label}`}
                              className="edu-w-7 edu-h-7 edu-rounded-full edu-inline-grid edu-place-items-center edu-border-2 edu-transition edu-active-scale-90 edu-disabled-opacity-30"
                              style={held
                                ? { background: r.color, borderColor: r.color }
                                : { borderColor: `${r.color}59`, background: "transparent" }}>
                              {held && <Check className="edu-w-4 edu-h-4 edu-text-white" strokeWidth={3} />}
                            </button>
                          </td>
                        );
                      })}
                      <td className="edu-py-1-5 edu-px-2 edu-text-center edu-font-bold edu-text-ink">{s.points}</td>
                      <td className="edu-py-1-5 edu-px-1">
                        <Select className={cellSelectClass} value={gi === undefined ? "" : String(gi)}
                          onChange={(v) => groupsApi.moveStudent(s.id, v === "" ? null : Number(v))}
                          options={groupOptions} disabled={isOut} />
                      </td>
                      <td className="edu-py-1-5 edu-pl-1">
                        <Select className={cellSelectClass} value={pinned[s.id] === undefined ? "" : String(pinned[s.id])}
                          onChange={(v) => groupsApi.setPinned(s.id, v === "" ? null : Number(v))}
                          options={pinOptions} disabled={isOut} />
                      </td>
                    </tr>
                  );
                })}
                {visibleStudents.length === 0 && (
                  <tr>
                    <td colSpan={6 + ROLES.length} className="edu-py-8 edu-text-center edu-text-sm edu-text-ink-45">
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
