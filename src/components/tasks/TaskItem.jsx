import TaskProgress from "./TaskProgress.jsx";
import TaskReward from "./TaskReward.jsx";
import TaskIcon from "./TaskIcon.jsx";
import { Check, Coins } from "lucide-react";

const TASK_GRADIENTS = [
  "from-violet-600 to-purple-600",
  "from-emerald-600 to-teal-600",
  "from-amber-600 to-orange-600",
  "from-pink-600 to-rose-600",
  "from-cyan-600 to-blue-600",
  "from-indigo-600 to-violet-600",
  "from-amber-600 to-orange-600",
  "from-rose-600 to-pink-600",
];

export default function TaskItem({ task, index = 0, onClaim, claiming = false, compact = false }) {
  const isDone = task.completed && !task.claimed;

  if (compact) {
    return (
      <div className="flex items-center gap-2.5 group">
        <span
          className={`w-8 h-8 shrink-0 rounded-xl bg-gradient-to-br ${TASK_GRADIENTS[index % TASK_GRADIENTS.length]} text-white flex items-center justify-center text-sm shadow-sm`}
        >
          {/* Icon lấy theo code nhiệm vụ (PLAY_10…), không dùng field `icon` của API */}
          <TaskIcon code={task.code} type={task.type} className="w-4 h-4 drop-shadow-[0_1px_1px_rgba(0,0,0,0.45)]" strokeWidth={2.2} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-semibold text-gray-700 truncate leading-tight mb-0.5">
            {task.name}
          </p>
          <TaskProgress
            progress={task.progress}
            target={task.target}
            completed={task.completed}
            claimed={task.claimed}
          />
        </div>
        <span className="shrink-0 text-[11px] font-bold text-amber-600 whitespace-nowrap inline-flex items-center gap-0.5">
          +{Number(task.rewardCoin||0).toLocaleString("vi-VN")}<Coins className="w-3 h-3" />
        </span>
        {task.claimed ? (
          <span className="shrink-0 text-teal-500 bg-teal-50 p-1.5 rounded-full"><Check className="w-3 h-3" /></span>
        ) : isDone ? (
          <button
            onClick={() => onClaim?.(task.id)}
            className="shrink-0 text-[10px] font-bold text-white bg-gradient-to-r from-amber-600 to-orange-600 px-2.5 py-1 rounded-full hover:from-amber-500 hover:to-orange-500 transition active:scale-95 shadow-sm"
          >
            Nhận
          </button>
        ) : null}
      </div>
    );
  }

  return (
    <div className="note-card p-4 flex items-center gap-4">
      <span
        className={`w-12 h-12 shrink-0 rounded-2xl bg-gradient-to-br ${TASK_GRADIENTS[index % TASK_GRADIENTS.length]} text-white flex items-center justify-center text-xl shadow-md`}
      >
        <TaskIcon code={task.code} type={task.type} className="w-6 h-6 drop-shadow-[0_1px_1px_rgba(0,0,0,0.45)]" strokeWidth={2.2} />
      </span>

      <div className="min-w-0 flex-1">
        <p className="text-sm font-bold text-ink truncate">{task.name}{task.rarity === "rare" && <span className="ml-2 align-middle text-[10px] font-black tracking-wide text-white bg-gradient-to-r from-rose-600 to-amber-600 px-2 py-0.5 rounded-full">HIẾM</span>}</p>
        <p className="text-xs text-[#8A7C63] mt-0.5">{task.description}</p>
        <TaskProgress
          progress={task.progress}
          target={task.target}
          completed={task.completed}
          claimed={task.claimed}
        />
      </div>

      <div className="shrink-0 flex flex-col items-center gap-1">
        <TaskReward
          rewardCoin={task.rewardCoin}
          rewardXp={task.rewardXp}
          completed={task.completed}
          claimed={task.claimed}
          onClaim={() => onClaim?.(task.id)}
          claiming={claiming}
        />
      </div>
    </div>
  );
}
