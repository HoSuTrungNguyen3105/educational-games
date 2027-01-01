import { useEffect, useState, useCallback } from "react";
import { Trophy, Coins, Medal } from "lucide-react";
import { leaderboardService } from "../../services/api.js";
import { getLevelProgress, getLevelTitle } from "../../lib/utils.js";
import { PrimaryButton, Loader, ErrorState, EmptyState } from "../../components/ui";
import StudentPageHeader, { StudentPageLayout } from "../../components/student/StudentPageHeader.jsx";

const TOP_N = 50;
const RANK_MEDAL_COLOR = ["text-amber-400", "text-slate-400", "text-orange-700"];

function displayName(u) {
  return u?.name || u?.username || u?.displayName || "Người chơi";
}

export default function LeaderboardPage({ userAuth, onBack }) {
  const [users, setUsers] = useState(null);
  const [error, setError] = useState(null);
  const [tab, setTab] = useState("weekly");
  const [weekMeta, setWeekMeta] = useState(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      if (tab === "weekly") {
        const data = await leaderboardService.weekly();
        setWeekMeta(data || null);
        setUsers(Array.isArray(data?.students) ? data.students.slice(0, TOP_N) : []);
      } else {
        const list = await leaderboardService.list();
        const arr = Array.isArray(list) ? list : list?.users || list?.data || [];
        arr.sort((a, b) => (Number(b?.coins) || 0) - (Number(a?.coins) || 0));
        setUsers(arr.slice(0, TOP_N));
      }
    } catch (e) {
      setError(e?.message || "Không tải được bảng xếp hạng");
      setUsers([]);
    }
  }, [tab]);

  useEffect(() => { load(); }, [load]);

  if (!userAuth?.user) {
    return (
      <div className="flex-1 flex items-center justify-center px-6 py-10">
        <div className="text-center anim-pop">
          <div className="mb-4 flex justify-center text-amber-500"><Trophy className="w-14 h-14" /></div>
          <h2 className="font-display text-xl text-ink mb-2">Chưa đăng nhập</h2>
          <p className="text-sm text-[#8A7C63] mb-4">Bạn cần đăng nhập để xem bảng xếp hạng</p>
          <PrimaryButton onClick={onBack}>← Về trang chủ</PrimaryButton>
        </div>
      </div>
    );
  }

  const myId = userAuth.user?.id ?? userAuth.user?._id;
  const myUsername = userAuth.user?.username;
  const isMe = (u) =>
    (myId != null && String(u?.id ?? u?._id ?? "") === String(myId)) ||
    (myUsername && u?.username === myUsername);

  return (
    <StudentPageLayout widthClass="max-w-6xl">
      <StudentPageHeader title="Bảng xếp hạng" subtitle={tab === "weekly" ? `Điểm rank tuần này${weekMeta?.startDay ? ` (${weekMeta.startDay} – ${weekMeta.endDay})` : ""}, tự reset thứ Hai` : `Top ${TOP_N} người chơi nhiều xu nhất`} onBack={onBack} />

      <div className="mb-4 flex gap-2" role="tablist" aria-label="Bảng xếp hạng">
        {[["weekly", "🏆 Tuần này"], ["total", "🪙 Nhiều xu nhất"]].map(([key, label]) => (
          <button key={key} type="button" role="tab" aria-selected={tab === key}
            onClick={() => { setUsers(null); setTab(key); }}
            className={`rounded-full px-4 py-2 text-sm font-extrabold ${tab === key ? "bg-amber-500 text-white" : "bg-white text-slate-600 border border-slate-200"}`}>
            {label}
          </button>
        ))}
      </div>
      {users === null ? (
        <div className="flex justify-center py-10"><Loader label="Đang tải bảng xếp hạng..." /></div>
      ) : error ? (
        <ErrorState title="Không tải được bảng xếp hạng" subtitle={error} onRetry={load} />
      ) : users.length === 0 ? (
        <EmptyState icon={<Trophy className="w-10 h-10" />} title="Chưa có dữ liệu" subtitle="Hãy là người đầu tiên lên bảng xếp hạng!" />
      ) : (
        <div className="nb-card overflow-hidden">
          <ul className="divide-y divide-slate-100">
            {users.map((u, i) => {
              const rank = i + 1;
              const me = isMe(u);
              const lv = getLevelProgress(u?.coins || 0);
              return (
                <li
                  key={u?.id ?? u?._id ?? u?.username ?? rank}
                  className={`flex items-center gap-3 px-4 py-3 ${me ? "bg-emerald-50" : ""}`}
                >
                  <span className="flex w-8 shrink-0 items-center justify-center text-lg font-extrabold text-slate-500">
                    {rank <= 3 ? <Medal className={`w-6 h-6 ${RANK_MEDAL_COLOR[rank - 1]}`} /> : rank}
                  </span>
                  <div className="w-9 h-9 shrink-0 rounded-full bg-gradient-to-br from-sky-400 to-blue-500 text-white flex items-center justify-center font-extrabold">
                    {displayName(u).charAt(0).toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-ink text-sm flex items-center gap-2 min-w-0">
                      <span className="truncate">{displayName(u)}</span>
                      {me && (
                        <span className="shrink-0 text-[10px] font-extrabold text-emerald-700 bg-emerald-100 rounded-full px-2 py-0.5 whitespace-nowrap">
                          Bạn
                        </span>
                      )}
                    </p>
                    <p className="text-[11px] text-[#8A7C63] flex items-center gap-1.5">
                      <span className="whitespace-nowrap">Lv.{lv.level} · {getLevelTitle(lv.level)}</span>
                      <span className="lb-coin-sub items-center gap-1 font-extrabold text-amber-600 whitespace-nowrap">
                        <Coins className="w-3.5 h-3.5" /> {tab === "weekly" ? `${(Number(u?.weeklyPoints) || 0).toLocaleString()} điểm` : (Number(u?.coins) || 0).toLocaleString()}
                      </span>
                    </p>
                  </div>
                  <span className="lb-coin shrink-0 items-center gap-1 text-sm font-extrabold text-amber-600 whitespace-nowrap">
                    <Coins className="w-4 h-4" /> {tab === "weekly" ? `${(Number(u?.weeklyPoints) || 0).toLocaleString()} điểm` : (Number(u?.coins) || 0).toLocaleString()}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </StudentPageLayout>
  );
}