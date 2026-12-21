import TaskItem from "./TaskItem.jsx";
import { MoonStar } from "lucide-react";

export default function TaskList({ tasks, onClaim, claiming = false, compact = false }) {
  if (!tasks || tasks.length === 0) {
    return (
      <div className="text-center py-10">
        <MoonStar className="w-10 h-10 mx-auto mb-3 text-ink/25" />
        <p className="text-sm text-[#8A7C63]">Không có nhiệm vụ nào</p>
      </div>
    );
  }

  return (
    <div className={`grid ${compact ? "gap-2.5" : "gap-3"} lg:grid-cols-2`}>
      {tasks.map((task, i) => (
        <TaskItem
          key={task.id}
          task={task}
          index={i}
          onClaim={onClaim}
          claiming={claiming}
          compact={compact}
        />
      ))}
    </div>
  );
}
