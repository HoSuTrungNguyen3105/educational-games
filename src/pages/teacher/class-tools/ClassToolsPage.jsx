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
    <div className="edu-flex edu-flex-col edu-gap-4">
      <header className="note-card edu-p-4 edu-sm-p-5">
        <div className="edu-flex edu-flex-col edu-gap-4 edu-lg-flex-row edu-lg-items-start edu-lg-justify-between">
          <div className="edu-flex edu-min-w-0-179d12 edu-items-start edu-gap-3">
            <span className="edu-grid edu-h-10 edu-w-10 edu-shrink-0 edu-place-items-center edu-rounded-2xl edu-bg-emerald-600 edu-text-white edu-sm-h-11 edu-sm-w-11">
              <Dices className="edu-h-5 edu-w-5" />
            </span>
            <div className="edu-min-w-0-179d12">
              <h1 className="edu-font-display edu-text-xl edu-font-bold edu-leading-tight edu-text-ink edu-sm-text-2xl">
                Công cụ lớp học
              </h1>
              <p className="edu-mt-1-5 edu-max-w-2xl edu-text-sm edu-leading-relaxed edu-text-ink-55">
                Gọi tên ngẫu nhiên, chia nhóm, xếp chỗ ngồi, cộng điểm thi đua và các tiện ích nề nếp — dùng ngay với danh sách lớp đã lưu trên máy này.
              </p>
            </div>
          </div>

          <div className="edu-grid edu-shrink-0 edu-grid-cols-2 edu-gap-2 edu-sm-grid-cols-3 edu-lg-w-380px edu-xl-w-430px">
            <div className="edu-col-span-2 edu-min-w-0-179d12 edu-rounded-xl edu-border edu-border-ink-10 edu-bg-paper2 edu-px-3 edu-py-2 edu-sm-col-span-1">
              <p className="edu-text-10px edu-font-semibold edu-uppercase edu-tracking-wide edu-text-ink-40">Lớp đang dùng</p>
              <p className="edu-mt-0-5-f8e47d edu-truncate edu-text-sm edu-font-semibold edu-text-ink" title={activeClassName}>{activeClassName}</p>
            </div>
            <div className="edu-min-w-0-179d12 edu-rounded-xl edu-border edu-border-ink-10 edu-bg-paper2 edu-px-3 edu-py-2">
              <p className="edu-text-10px edu-font-semibold edu-uppercase edu-tracking-wide edu-text-ink-40">Học sinh</p>
              <p className="edu-mt-0-5-f8e47d edu-text-sm edu-font-semibold edu-text-ink">{studentCount}</p>
            </div>
            <div className="edu-min-w-0-179d12 edu-rounded-xl edu-border edu-border-ink-10 edu-bg-paper2 edu-px-3 edu-py-2">
              <p className="edu-text-10px edu-font-semibold edu-uppercase edu-tracking-wide edu-text-ink-40">Đã lưu</p>
              <p className="edu-mt-0-5-f8e47d edu-text-sm edu-font-semibold edu-text-ink">{roster.classes.length} lớp</p>
            </div>
          </div>
        </div>
      </header>

      <div className="edu-grid edu-grid-cols-3 edu-gap-2" role="tablist" aria-label="Nhóm công cụ lớp học">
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
              className={`edu-group edu-flex edu-min-h-76px edu-flex-col edu-items-center edu-justify-center edu-gap-1-5 edu-rounded-2xl edu-border edu-px-2 edu-py-3 edu-text-center edu-transition edu-lg-min-h-0 edu-lg-flex-row edu-lg-justify-start edu-lg-gap-3 edu-lg-px-4 edu-lg-py-3 edu-lg-text-left ${
                isActive
                  ? "edu-border-emerald-600 edu-bg-emerald-50 edu-text-emerald-900"
                  : "edu-border-ink-10 edu-bg-white edu-text-ink edu-hover-border-emerald-300 edu-hover-bg-emerald-50-40"
              }`}
            >
              <span
                className={`edu-grid edu-h-9 edu-w-9 edu-shrink-0 edu-place-items-center edu-rounded-xl edu-transition ${
                  isActive
                    ? "edu-bg-emerald-600 edu-text-white"
                    : "edu-bg-ink-5 edu-text-ink-55 edu-group-hover-bg-emerald-100 edu-group-hover-text-emerald-700"
                }`}
              >
                <Icon className="edu-h-4 edu-w-4 edu-sm-h-18px edu-sm-w-18px" />
              </span>
              <span className="edu-min-w-0-179d12">
                <span className="edu-block edu-text-xs edu-font-display edu-font-bold edu-leading-tight edu-sm-text-sm">{group.label}</span>
                <span className="edu-mt-0-5-f8e47d edu-hidden edu-text-11px edu-leading-snug edu-text-ink-50 edu-lg-block">{group.description}</span>
              </span>
            </button>
          );
        })}
      </div>

      <div className="edu-flex edu-flex-col edu-gap-2-5 edu-rounded-2xl edu-border edu-border-ink-10 edu-bg-white edu-p-2-5 edu-lg-flex-row edu-lg-items-center edu-lg-justify-between">
        <div
          className="edu-grid edu-grid-cols-2 edu-gap-1 edu-rounded-xl edu-bg-ink-5 edu-p-1 edu-lg-inline-flex"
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
                className={`edu-inline-flex edu-items-center edu-justify-center edu-gap-1-5 edu-rounded-lg edu-px-3 edu-py-2 edu-text-xs edu-font-display edu-font-semibold edu-transition edu-sm-text-sm ${
                  isActive ? "edu-bg-white edu-text-emerald-700 edu-shadow-sm" : "edu-text-ink-50 edu-hover-text-ink"
                }`}
              >
                <Icon className="edu-h-4 edu-w-4 edu-shrink-0" />
                {item.label}
              </button>
            );
          })}
        </div>
        <p className="edu-px-1-5 edu-text-xs edu-leading-relaxed edu-text-ink-45 edu-lg-max-w-md edu-lg-text-right">
          {activeGroup.hint}
        </p>
      </div>

      <div
        id={`tool-panel-${activeTool.key}`}
        role="tabpanel"
        aria-label={activeTool.label}
        className="edu-min-w-0-179d12"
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
