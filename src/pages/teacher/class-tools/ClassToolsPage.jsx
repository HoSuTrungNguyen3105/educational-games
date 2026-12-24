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
    <div className="flex flex-col gap-4">
      <header className="note-card p-4 sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex min-w-0 items-start gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-emerald-600 text-white sm:h-11 sm:w-11">
              <Dices className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <h1 className="font-display text-xl font-bold leading-tight text-ink sm:text-2xl">
                Công cụ lớp học
              </h1>
              <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-ink/55">
                Gọi tên ngẫu nhiên, chia nhóm, xếp chỗ ngồi, cộng điểm thi đua và các tiện ích nề nếp — dùng ngay với danh sách lớp đã lưu trên máy này.
              </p>
            </div>
          </div>

          <div className="grid shrink-0 grid-cols-2 gap-2 sm:grid-cols-3 lg:w-[380px] xl:w-[430px]">
            <div className="col-span-2 min-w-0 rounded-xl border border-ink/10 bg-paper2 px-3 py-2 sm:col-span-1">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-ink/40">Lớp đang dùng</p>
              <p className="mt-0.5 truncate text-sm font-semibold text-ink" title={activeClassName}>{activeClassName}</p>
            </div>
            <div className="min-w-0 rounded-xl border border-ink/10 bg-paper2 px-3 py-2">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-ink/40">Học sinh</p>
              <p className="mt-0.5 text-sm font-semibold text-ink">{studentCount}</p>
            </div>
            <div className="min-w-0 rounded-xl border border-ink/10 bg-paper2 px-3 py-2">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-ink/40">Đã lưu</p>
              <p className="mt-0.5 text-sm font-semibold text-ink">{roster.classes.length} lớp</p>
            </div>
          </div>
        </div>
      </header>

      <div className="grid grid-cols-3 gap-2" role="tablist" aria-label="Nhóm công cụ lớp học">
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
              className={`group flex min-h-[76px] flex-col items-center justify-center gap-1.5 rounded-2xl border px-2 py-3 text-center transition lg:min-h-0 lg:flex-row lg:justify-start lg:gap-3 lg:px-4 lg:py-3 lg:text-left ${
                isActive
                  ? "border-emerald-600 bg-emerald-50 text-emerald-900"
                  : "border-ink/10 bg-white text-ink hover:border-emerald-300 hover:bg-emerald-50/40"
              }`}
            >
              <span
                className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl transition ${
                  isActive
                    ? "bg-emerald-600 text-white"
                    : "bg-ink/5 text-ink/55 group-hover:bg-emerald-100 group-hover:text-emerald-700"
                }`}
              >
                <Icon className="h-4 w-4 sm:h-[18px] sm:w-[18px]" />
              </span>
              <span className="min-w-0">
                <span className="block text-xs font-display font-bold leading-tight sm:text-sm">{group.label}</span>
                <span className="mt-0.5 hidden text-[11px] leading-snug text-ink/50 lg:block">{group.description}</span>
              </span>
            </button>
          );
        })}
      </div>

      <div className="flex flex-col gap-2.5 rounded-2xl border border-ink/10 bg-white p-2.5 lg:flex-row lg:items-center lg:justify-between">
        <div
          className="grid grid-cols-2 gap-1 rounded-xl bg-ink/5 p-1 lg:inline-flex"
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
                className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-display font-semibold transition sm:text-sm ${
                  isActive ? "bg-white text-emerald-700 shadow-sm" : "text-ink/50 hover:text-ink"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {item.label}
              </button>
            );
          })}
        </div>
        <p className="px-1.5 text-xs leading-relaxed text-ink/45 lg:max-w-md lg:text-right">
          {activeGroup.hint}
        </p>
      </div>

      <div
        id={`tool-panel-${activeTool.key}`}
        role="tabpanel"
        aria-label={activeTool.label}
        className="min-w-0"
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
