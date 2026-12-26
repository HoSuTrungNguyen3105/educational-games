import { useState } from "react";
import {
  Armchair, Dices, HandHeart, Palette, Presentation, Trophy, UsersRound,
} from "lucide-react";
import { useClassRoster } from "../../../hooks/useClassRoster.js";
import NamePickerTab from "./NamePickerTab.jsx";
import GroupsTab from "./GroupsTab.jsx";
import ScoreTab from "./ScoreTab.jsx";
import SeatingTab from "./SeatingTab.jsx";
import RoutinesTab from "./RoutinesTab.jsx";
import SpriteCharacterStudio from "../SpriteCharacterStudio.jsx";

/**
 * ClassToolsPage — trang "Công cụ lớp học" ở /dashboard/class-tools
 * (menu nhóm Quản lý, ngay sau "Lớp học").
 *
 * Bộ công cụ giáo viên dùng ngay trên lớp với danh sách học sinh thật của
 * lớp mình: danh sách lớp (roster) dùng CHUNG cho mọi công cụ, lưu ở
 * localStorage máy giáo viên qua hook useClassRoster.
 *
 * 6 công cụ được gộp thành 3 nhóm để thanh điều hướng gọn hơn:
 *   - Trình chiếu: Gọi tên, Nhân vật 2D
 *   - Tổ chức lớp: Chia nhóm, Chỗ ngồi
 *   - Thi đua & nề nếp: Bảng điểm, Nề nếp
 */

const GROUPS = [
  {
    key: "present",
    label: "Trình chiếu",
    description: "Gọi tên & nhân vật 2D",
    hint: "Gọi tên ngẫu nhiên, bốc thăm, xúc xắc / đồng xu và sân khấu nhân vật 2D.",
    icon: Presentation,
    tools: [
      { key: "picker", label: "Gọi tên", icon: Dices },
      { key: "sprite", label: "Nhân vật", icon: Palette },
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
                Gọi tên ngẫu nhiên, chia nhóm, xếp chỗ ngồi, cộng điểm thi đua và các tiện ích nề nếp — dùng ngay với danh sách lớp đã lưu trên máy này.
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
              <p className="class-tools-class-tools-page__text--2 admin-muted-text">Đã lưu</p>
              <p className="class-tools-class-tools-page__text--4">{roster.classes.length} lớp</p>
            </div>
          </div>
        </div>
      </header>

      <div className="class-tools-class-tools-page__grid--2" role="tablist" aria-label="Nhóm công cụ lớp học">
        {GROUPS.map((group) => {
          const isActive = activeGroup.key === group.key;
          const Icon = group.icon;
          return (
            <button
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
            </button>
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
              <button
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
              </button>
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
        {activeTool.key === "sprite" && <SpriteCharacterStudio showToast={showToast} variant="class" />}
        {activeTool.key === "groups" && <GroupsTab roster={roster} showToast={showToast} />}
        {activeTool.key === "seating" && <SeatingTab roster={roster} showToast={showToast} />}
        {activeTool.key === "score" && <ScoreTab roster={roster} showToast={showToast} />}
        {activeTool.key === "routines" && <RoutinesTab roster={roster} />}
      </div>
    </div>
  );
}
