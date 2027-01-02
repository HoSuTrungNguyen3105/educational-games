import TaskProgress from "./TaskProgress.jsx";
import TaskReward from "./TaskReward.jsx";
import TaskIcon from "./TaskIcon.jsx";
import { Check, Coins } from "lucide-react";

// Màu khai hex tường minh: utility gradient (from-cyan-600…) có thể
// không có trong bundle student đang tải → nền trắng, icon trắng mất
// hút (lỗi live 02/01/2027 ở nhiệm vụ "Trả lời 5 câu").
const TASK_GRADIENTS = [
  "linear-gradient(135deg,#7c3aed,#9333ea)",
  "linear-gradient(135deg,#059669,#0d9488)",
  "linear-gradient(135deg,#d97706,#ea580c)",
  "linear-gradient(135deg,#db2777,#e11d48)",
  "linear-gradient(135deg,#0891b2,#2563eb)",
  "linear-gradient(135deg,#4f46e5,#7c3aed)",
  "linear-gradient(135deg,#d97706,#ea580c)",
  "linear-gradient(135deg,#e11d48,#db2777)",
];

export default function TaskItem({ task, index = 0, onClaim, claiming = false, compact = false }) {
  const isDone = task.completed && !task.claimed;

  if (compact) {
    return (
      <div className="flex items-center gap-2.5 group">
        <span
          className="w-8 h-8 shrink-0 rounded-xl text-white flex items-center justify-center text-sm shadow-sm" style={{ background: TASK_GRADIENTS[index % TASK_GRADIENTS.length], color: "#fff" }}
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
        className="w-12 h-12 shrink-0 rounded-2xl text-white flex items-center justify-center text-xl shadow-md" style={{ background: TASK_GRADIENTS[index % TASK_GRADIENTS.length], color: "#fff" }}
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
