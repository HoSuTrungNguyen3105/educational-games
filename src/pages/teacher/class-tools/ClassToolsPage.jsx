import { useEffect, useRef, useState } from "react";
import {
  Armchair, Dices, HandHeart, Presentation, Trophy, UsersRound,
} from "lucide-react";
import { useClassRoster } from "../../../hooks/useClassRoster.js";
import { classService } from "../../../services/api.js";
import { apiLocalClassId, applyRemoteOrganization, buildApiClassEntry } from "./apiRoster.js";
import NamePickerTab from "./NamePickerTab.jsx";
import GroupsTab from "./GroupsTab.jsx";
import ScoreTab from "./ScoreTab.jsx";
import SeatingTab from "./SeatingTab.jsx";
import RoutinesTab from "./RoutinesTab.jsx";

import { Button } from "../../../components/ui";
/**
 * ClassToolsPage — trang "Công cụ lớp học" ở /dashboard/class-tools
 * (menu nhóm Quản lý, ngay sau "Lớp học").
 *
 * Bộ công cụ giáo viên dùng ngay trên lớp với danh sách học sinh thật của
 * lớp mình: danh sách lớp (roster) dùng CHUNG cho mọi công cụ, lưu ở
 * localStorage máy giáo viên qua hook useClassRoster.
 *
 * 6 công cụ được gộp thành 3 nhóm để thanh điều hướng gọn hơn:
 *   - Trình chiếu: Gọi tên
 *   - Tổ chức lớp: Chia nhóm, Chỗ ngồi
 *   - Thi đua & nề nếp: Bảng điểm, Nề nếp
 */

const GROUPS = [
  {
    key: "present",
    label: "Trình chiếu",
    description: "Gọi tên ngẫu nhiên",
    hint: "Gọi tên ngẫu nhiên, bốc thăm, xúc xắc / đồng xu.",
    icon: Presentation,
    tools: [
      { key: "picker", label: "Gọi tên", icon: Dices },
    ],
  },
  {
    key: "organize",
    label: "Tổ chức lớp",
    description: "Chia nhóm & chỗ ngồi",
    hint: "Chia nhóm cân bằng, giao vai trò và xếp sơ đồ chỗ ngồi cho cả lớp.",
    icon: UsersRound,
    tools: [
      { key: "groups", label: "Chia nhóm", icon: UsersRound },
      { key: "seating", label: "Chỗ ngồi", icon: Armchair },
    ],
  },
  {
    key: "routine",
    label: "Thi đua & nề nếp",
    description: "Bảng điểm & hoạt động",
    hint: "Cộng điểm thi đua, ghép cặp, âm thanh lớp học và ngân hàng thử thách.",
    icon: Trophy,
    tools: [
      { key: "score", label: "Bảng điểm", icon: Trophy },
      { key: "routines", label: "Nề nếp", icon: HandHeart },
    ],
  },
];

export default function ClassToolsPage({ showToast }) {
  const roster = useClassRoster();
  const [tool, setTool] = useState("picker");
  const activeClass = roster.activeClass;
  const activeIndex = roster.classes.findIndex((c) => c.id === activeClass?.id);
  const activeClassName = activeClass
    ? (activeClass.name?.trim() || `Lớp ${activeIndex + 1} (chưa đặt tên)`)
    : "Chưa có lớp";
  const studentCount = activeClass?.students?.length || 0;

  const activeGroup = GROUPS.find((group) => group.tools.some((item) => item.key === tool)) || GROUPS[0];
  const activeTool = activeGroup.tools.find((item) => item.key === tool) || activeGroup.tools[0];

  // Chia nhóm/Chỗ ngồi lưu theo lớp THẬT: đang chọn lớp local (vd lớp
  // trống chưa đặt tên) mà đã nạp lớp hệ thống thì chuyển sang lớp hệ
  // thống đầu tiên — select không còn hiện lớp chưa đặt tên ở hai tab này.
  useEffect(() => {
    if (tool !== "groups" && tool !== "seating") return;
    if (activeClass?.source === "api") return;
    const apiClass = roster.classes.find((c) => c.source === "api" && c.apiClassId);
    if (apiClass) roster.setActiveClass(apiClass.id);
  }, [tool, activeClass, roster]);

  // Nạp TẤT CẢ lớp hệ thống + organization ngay khi mở trang (admin: mọi
  // lớp, vd đủ 3 lớp; giáo viên: lớp mình phụ trách) — selector Chia
  // nhóm/Chỗ ngồi có đủ lớp mà không phải bấm nạp từng lớp ở tab Gọi tên.
  // Lớp đang dùng có học sinh thì giữ; lớp local trống thì chọn lớp hệ
  // thống đầu tiên có học sinh. Lỗi từng lớp không chặn các lớp còn lại.
  const preloadStartedRef = useRef(false);
  const rosterRef = useRef(roster);
  rosterRef.current = roster;
  useEffect(() => {
    if (preloadStartedRef.current) return;
    preloadStartedRef.current = true;
    let cancelled = false;
    (async () => {
      let apiClasses = [];
      try {
        const list = await classService.list();
        apiClasses = Array.isArray(list) ? list : [];
      } catch {
        return; // RosterPanel báo lỗi + vẫn dùng lớp local
      }
      if (!apiClasses.length || cancelled) return;
      const current = rosterRef.current;
      const results = await Promise.allSettled(apiClasses.map(async (apiCls) => {
        const existing = current.classes.find((c) => c.id === apiLocalClassId(apiCls.id)) || null;
        const [students, org] = await Promise.all([
          classService.getStudents(apiCls.id),
          classService.getOrganization(apiCls.id).catch(() => null),
        ]);
        return applyRemoteOrganization(buildApiClassEntry(apiCls, students, existing), org);
      }));
      if (cancelled) return;
      const entries = results.filter((r) => r.status === "fulfilled").map((r) => r.value);
      if (!entries.length) return;
      const active = rosterRef.current.activeClass;
      const keepActive = active?.source === "api" || (active?.students?.length || 0) > 0;
      const firstReal = entries.find((entry) => entry.students.length > 0) || entries[0];
      rosterRef.current.upsertClasses(entries, { activeId: keepActive ? null : firstReal.id });
    })();
    return () => { cancelled = true; };
  }, []);

  const openGroup = (group) => {
    if (group.tools.some((item) => item.key === tool)) return;
    setTool(group.tools[0].key);
  };

  return (
    <div className="class-tools-class-tools-page__layout admin-flex-row">
      <header className="class-tools-class-tools-page__header note-card">
        <div className="class-tools-class-tools-page__layout--2 admin-flex-row">
          <div className="class-tools-class-tools-page__layout--3 admin-flex-row admin-min-width-zero">
            <span className="class-tools-class-tools-page__badge admin-white-text admin-bg-surface admin-accent-surface">
              <Dices className="class-tools-class-tools-page__dices" />
            </span>
            <div className="class-tools-class-tools-page__block admin-min-width-zero">
              <h1 className="class-tools-class-tools-page__title">
                Công cụ lớp học
              </h1>
              <p className="class-tools-class-tools-page__text admin-muted-text">
                Gọi tên ngẫu nhiên, chia nhóm, xếp chỗ ngồi, cộng điểm thi đua và các tiện ích nề nếp — chia nhóm/chỗ ngồi lưu lên hệ thống để học sinh xem được.
              </p>
            </div>
          </div>

          <div className="class-tools-class-tools-page__grid">
            <div className="class-tools-class-tools-page__panel admin-panel-surface admin-min-width-zero admin-bg-surface">
              <p className="class-tools-class-tools-page__text--2 admin-muted-text">Lớp đang dùng</p>
              <p className="class-tools-class-tools-page__text--3" title={activeClassName}>{activeClassName}</p>
            </div>
            <div className="class-tools-class-tools-page__panel--2 admin-panel-surface admin-min-width-zero admin-bg-surface">
              <p className="class-tools-class-tools-page__text--2 admin-muted-text">Học sinh</p>
              <p className="class-tools-class-tools-page__text--4">{studentCount}</p>
            </div>
            <div className="class-tools-class-tools-page__panel--2 admin-panel-surface admin-min-width-zero admin-bg-surface">
              <p className="class-tools-class-tools-page__text--2 admin-muted-text">Lớp hệ thống</p>
              <p className="class-tools-class-tools-page__text--4">{roster.classes.filter((c) => c.source === "api").length} lớp</p>
            </div>
          </div>
        </div>
      </header>

      <div className="class-tools-class-tools-page__grid--2" role="tablist" aria-label="Nhóm công cụ lớp học">
        {GROUPS.map((group) => {
          const isActive = activeGroup.key === group.key;
          const Icon = group.icon;
          return (
            <Button
              key={group.key}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => openGroup(group)}
              className={`class-tools-class-tools-page__button admin-hover-group admin-flex-row ${
                isActive
                  ? "class-tools-class-tools-page__button--2 admin-bg-surface admin-accent-surface"
                  : "class-tools-class-tools-page__button--3 admin-bg-surface"
              }`}
            >
              <span
                className={`class-tools-class-tools-page__text--5 ${
                  isActive
                    ? "class-tools-class-tools-page__text--6 admin-white-text admin-bg-surface admin-accent-surface"
                    : "class-tools-class-tools-page__text--7 admin-muted-text admin-bg-surface admin-accent-surface"
                }`}
              >
                <Icon className="class-tools-class-tools-page__icon" />
              </span>
              <span className="class-tools-class-tools-page__text--8 admin-min-width-zero">
                <span className="class-tools-class-tools-page__text--9">{group.label}</span>
                <span className="class-tools-class-tools-page__text--10 admin-muted-text">{group.description}</span>
              </span>
            </Button>
          );
        })}
      </div>

      <div className="class-tools-class-tools-page__layout--4 admin-flex-row admin-bg-surface">
        <div
          className="class-tools-class-tools-page__grid--3 admin-bg-surface admin-accent-surface"
          role="tablist"
          aria-label={`Công cụ ${activeGroup.label}`}
        >
          {activeGroup.tools.map((item) => {
            const isActive = tool === item.key;
            const Icon = item.icon;
            return (
              <Button
                key={item.key}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setTool(item.key)}
                className={`class-tools-class-tools-page__button--4 ${
                  isActive ? "class-tools-class-tools-page__button--5 admin-flat-shadow admin-bg-surface" : "class-tools-class-tools-page__button--6 admin-muted-text"
                }`}
              >
                <Icon className="class-tools-class-tools-page__icon--2" />
                {item.label}
              </Button>
            );
          })}
        </div>
        <p className="class-tools-class-tools-page__text--11 admin-muted-text">
          {activeGroup.hint}
        </p>
      </div>

      <div
        id={`tool-panel-${activeTool.key}`}
        role="tabpanel"
        aria-label={activeTool.label}
        className="class-tools-class-tools-page__block admin-min-width-zero"
      >
        {activeTool.key === "picker" && <NamePickerTab roster={roster} showToast={showToast} />}
        {activeTool.key === "groups" && <GroupsTab roster={roster} showToast={showToast} />}
        {activeTool.key === "seating" && <SeatingTab roster={roster} showToast={showToast} />}
        {activeTool.key === "score" && <ScoreTab roster={roster} showToast={showToast} />}
        {activeTool.key === "routines" && <RoutinesTab roster={roster} />}
      </div>
    </div>
  );
}
