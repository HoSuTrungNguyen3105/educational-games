import { useEffect, useState, useCallback, useRef } from "react";
import { ArrowLeft, CheckCircle2, ClipboardList, Coins, Gift, Info, Wallet, X, XCircle } from "lucide-react";
import { taskService } from "../../services/taskService.js";
import { walletService } from "../../services/api.js";
import { getLevelProgress, getLevelEmoji, getLevelTitle } from "../../lib/utils.js";
import { PrimaryButton, Loader, ErrorState } from "../../components/ui";
import { TaskList } from "../../components/tasks/index.js";

const SCOPES = [
  { key: "DAILY", label: "Hàng ngày" },
  { key: "WEEKLY", label: "Hàng tuần" },
  { key: "TOTAL", label: "Tổng cộng" },
];

const RING_RADIUS = 42;
const RING_LENGTH = 2 * Math.PI * RING_RADIUS;

function ProgressRing({ percent, done, total }) {
  return (
    <div
      className="relative w-28 h-28 sm:w-32 sm:h-32 shrink-0"
      role="progressbar"
      aria-label="Tiến độ nhiệm vụ"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
    >
      <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
        <circle cx="50" cy="50" r={RING_RADIUS} fill="none" stroke="currentColor" strokeWidth="9" className="text-white/20" />
        <circle
          cx="50"
          cy="50"
          r={RING_RADIUS}
          fill="none"
          stroke="currentColor"
          strokeWidth="9"
          strokeLinecap="round"
          strokeDasharray={RING_LENGTH}
          strokeDashoffset={RING_LENGTH * (1 - percent / 100)}
          className={`text-amber-300 transition-all duration-700 ${percent === 0 ? "opacity-0" : ""}`}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-display text-2xl sm:text-3xl leading-none">{total === null ? "–" : `${done}/${total}`}</span>
        <span className="mt-1 text-[10px] font-mono font-bold uppercase text-white/80">hoàn thành</span>
      </div>
    </div>
  );
}

function StatTile({ icon: Icon, label, value }) {
  return (
    <div className="min-w-0 rounded-2xl bg-white/15 border border-white/20 px-2 py-3 sm:px-4">
      <Icon className="w-4 h-4 sm:w-5 sm:h-5 text-amber-300 mx-auto sm:mx-0" />
      <div className="mt-1 font-display text-lg sm:text-2xl truncate text-center sm:text-left">{value}</div>
      <div className="text-[11px] sm:text-xs text-white/80 text-center sm:text-left">{label}</div>
    </div>
  );
}

export default function DailyTasksPage({ userAuth, onBack, embedded = false }) {
  const [tasks, setTasks] = useState(null);
  const [coins, setCoins] = useState(0);
  const [error, setError] = useState(null);
  const [claiming, setClaiming] = useState(false);
  const [toast, setToast] = useState(null);
  const [scope, setScope] = useState("DAILY");
  const requestRef = useRef(0);

  const load = useCallback(async () => {
    // Chỉ nhận kết quả của lần tải mới nhất, tránh đổi tab nhanh bị đè dữ liệu cũ.
    const requestId = ++requestRef.current;
    setError(null);
    try {
      const [taskData, coinData] = await Promise.all([
        taskService.getTasks(scope),
        walletService.get(),
      ]);
      if (requestId !== requestRef.current) return;
      setTasks(taskData?.tasks || []);
      setCoins(coinData?.coins || 0);
    } catch (e) {
      if (requestId !== requestRef.current) return;
      // Lỗi tải KHÔNG được giả vờ là "không có nhiệm vụ" — hiện trạng thái
      // lỗi có nút Thử lại, đúng mẫu StorePage/GardenPage. tasks giữ nguyên
      // (null nếu chưa tải được lần nào) để render phân biệt lỗi với rỗng.
      setError(e?.message || "Không tải được nhiệm vụ");
    }
  }, [scope]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(timer);
  }, [toast]);

  const changeScope = (key) => {
    if (key === scope) return;
    setTasks(null);
    setError(null);
    setScope(key);
  };

  const handleClaim = async (taskId) => {
    if (claiming) return;
    setClaiming(true);
    setToast(null);
    try {
      const res = await taskService.claimReward(taskId);
      setCoins(res?.newCoins ?? coins);
      setToast({ type: "success", msg: `Nhận thành công ${res?.rewardCoin || 0} xu!` });
      await load();
    } catch (e) {
      setToast({ type: "error", msg: e?.message || "Không thể nhận thưởng" });
    } finally {
      setClaiming(false);
    }
  };

  if (!userAuth?.user) {
    return (
      <div className="flex-1 flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-sm text-center anim-pop rounded-3xl bg-white border border-violet-100 shadow-lg p-8">
          <div className="mx-auto mb-4 w-20 h-20 rounded-3xl bg-violet-100 text-violet-500 flex items-center justify-center">
            <ClipboardList className="w-10 h-10" />
          </div>
          <h2 className="font-display text-xl text-ink mb-2">Chưa đăng nhập</h2>
          <p className="text-sm text-[#8A7C63] mb-5">Bạn cần đăng nhập để xem nhiệm vụ</p>
          <PrimaryButton onClick={onBack}>← Về trang chủ</PrimaryButton>
        </div>
      </div>
    );
  }

  const lv = getLevelProgress(coins);
  // Hoàn thành = đã xong (kể cả chưa nhận thưởng) — đếm riêng claimed khiến
  // nhiệm vụ đăng nhập 1/1 vẫn hiện tổng 0/10.
  const completedCount = tasks ? tasks.filter((t) => t.completed || t.claimed).length : 0;
  const totalReward = tasks ? tasks.reduce((s, t) => s + (t.claimed ? t.rewardCoin : 0), 0) : 0;
  const pendingReward = tasks ? tasks.reduce((s, t) => s + (t.completed && !t.claimed ? t.rewardCoin : 0), 0) : 0;
  const percent = tasks?.length ? Math.round((completedCount / tasks.length) * 100) : 0;

  return (
    <div className={embedded ? "w-full" : "flex-1 w-full max-w-4xl mx-auto px-4 sm:px-6 py-5 sm:py-8"}>
      {!embedded && (
        <header className="flex items-center gap-3 mb-5">
          <button
            type="button"
            onClick={onBack}
            aria-label="Về trang chủ"
            className="w-10 h-10 shrink-0 rounded-full bg-white border border-violet-100 text-ink flex items-center justify-center shadow-sm hover:bg-violet-50 transition"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="min-w-0">
            <h1 className="font-display text-2xl sm:text-3xl text-ink">Nhiệm vụ</h1>
            <p className="text-sm text-[#8A7C63]">Hoàn thành nhiệm vụ, nhận xu thưởng!</p>
          </div>
        </header>
      )}

      {toast && (
        <div className="fixed inset-x-0 top-4 z-50 flex justify-center px-4 pointer-events-none" role="status">
          <button
            type="button"
            onClick={() => setToast(null)}
            className={`pointer-events-auto anim-pop flex items-center gap-2 max-w-full rounded-full px-5 py-3 text-sm font-semibold text-white shadow-xl ${
              toast.type === "success" ? "bg-emerald-600" : "bg-rose-600"
            }`}
          >
            {toast.type === "success" ? <CheckCircle2 className="w-5 h-5 shrink-0" /> : <XCircle className="w-5 h-5 shrink-0" />}
            <span>{toast.msg}</span>
            <X className="w-4 h-4 shrink-0 opacity-70" />
          </button>
        </div>
      )}

      {/* Thẻ tổng quan */}
      <section className="rounded-3xl bg-gradient-to-br from-violet-600 to-purple-500 text-white shadow-lg p-4 sm:p-6 mb-4">
        <div className="flex flex-col sm:flex-row items-center gap-4 sm:gap-6">
          <ProgressRing percent={percent} done={completedCount} total={tasks ? tasks.length : null} />
          <div className="w-full flex-1 min-w-0">
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 mb-3">
              <span className="rounded-full bg-white text-violet-700 px-3 py-1 text-xs font-bold">
                {getLevelEmoji(lv.level)} Level {lv.level}
              </span>
              <span className="text-sm font-semibold">{getLevelTitle(lv.level)}</span>
            </div>
            <div className="grid grid-cols-3 gap-2 sm:gap-3">
              <StatTile icon={Wallet} label="Số dư xu" value={coins.toLocaleString()} />
              <StatTile icon={Gift} label="Chờ nhận" value={tasks ? `+${pendingReward.toLocaleString()}` : "–"} />
              <StatTile icon={Coins} label="Đã nhận" value={tasks ? `+${totalReward.toLocaleString()}` : "–"} />
            </div>
          </div>
        </div>
      </section>

      {/* Tab chu kỳ */}
      <div className="grid grid-cols-3 gap-1 rounded-full bg-white border border-violet-100 shadow-sm p-1 mb-4">
        {SCOPES.map((s) => (
          <button
            key={s.key}
            type="button"
            onClick={() => changeScope(s.key)}
            disabled={claiming}
            aria-pressed={scope === s.key}
            className={`min-w-0 rounded-full py-2.5 text-xs sm:text-sm font-semibold transition disabled:cursor-wait ${
              scope === s.key ? "bg-violet-600 text-white shadow" : "text-gray-600 hover:bg-violet-50"
            }`}
          >
            {s.label}
          </button>
        ))}
      </div>

      {/* Danh sách nhiệm vụ */}
      {error ? (
        <ErrorState title="Không tải được nhiệm vụ" subtitle={error} onRetry={load} />
      ) : tasks === null ? (
        <Loader label="Đang tải nhiệm vụ..." />
      ) : (
        <TaskList tasks={tasks} onClaim={handleClaim} claiming={claiming} />
      )}

      <p className="mt-5 flex items-start justify-center gap-1.5 text-center text-xs text-[#8A7C63]">
        <Info className="w-4 h-4 shrink-0" />
        <span>Nhiệm vụ ngày/tuần tự làm mới theo chu kỳ, nhớ nhận thưởng trước khi hết kỳ nhé!</span>
      </p>
    </div>
  );
}