import { IconChevronDown, IconLogout } from '../../components/ui/index.js';
import { useState } from "react";
import { Star, ChevronUp, Gamepad2 } from "lucide-react";
import { PetSvg, PetBubble } from "../../components/PetAvatar.jsx";
import { getLevelProgress } from "../../lib/utils.js";

/**
 * GameHud — thanh trạng thái gọn một hàng nằm TRONG flow phía trên iframe
 * (HtmlGameLoader xếp trước iframe), cùng phong cách trang chủ:
 * stats (coin / Lv / tim) + pet phản ứng. Không còn phủ nổi absolute —
 * bản cũ đè lên tiêu đề/header của game trong iframe. Tự thu gọn được.
 */
export default function GameHud({ coins = null, hearts = 100, gameName = "Trò chơi", petMessage, onQuit }) {
  const [open, setOpen] = useState(true);
  // coins=null = ví chưa tải xong: hiện "…" thay vì chớp 0 như bé hết xu.
  const walletKnown = typeof coins === "number";
  const lv = getLevelProgress(walletKnown ? coins : 0);

  return (
    <div className="relative z-20 shrink-0 px-2.5 py-1.5 flex items-center justify-between gap-2">
      {/* Bên trái: tên game + nút thoát */}
      <div className="flex items-center gap-2 min-w-0 shrink-0">
        <button
          onClick={onQuit}
          className="shrink-0 flex items-center gap-1.5 bg-white/95 backdrop-blur rounded-full pl-2 pr-3 py-1.5 shadow-[0_6px_16px_rgba(15,60,120,.16)] text-slate-600 hover:text-rose-500 transition active:scale-95"
          title="Thoát game"
        >
          <span className="w-6 h-6 rounded-full bg-gradient-to-br from-emerald-400 to-green-600 text-white flex items-center justify-center">
            <IconLogout className="w-3.5 h-3.5" />
          </span>
          <span className="text-[11px] font-extrabold max-w-[120px] truncate">Thoát</span>
        </button>
        <span className="hidden sm:flex items-center gap-1.5 bg-white/95 backdrop-blur rounded-full px-3 py-1.5 shadow-[0_6px_16px_rgba(15,60,120,.16)] text-slate-600">
          <Gamepad2 className="w-4 h-4 text-sky-500" />
          <span className="text-[11px] font-extrabold max-w-[160px] truncate">{gameName}</span>
        </span>
      </div>

      {/* Bên phải: stats + pet, một hàng duy nhất để thanh chỉ cao ~40px */}
      <div className="flex items-center gap-1.5 min-w-0">
        <div className={`items-center gap-1.5 ${open ? "flex" : "hidden"}`}>
          <StatChip>
            <span className="w-5 h-5 rounded-full bg-gradient-to-br from-amber-400 to-orange-500 text-white flex items-center justify-center shadow-sm">
              <Star className="w-3 h-3" fill="currentColor" />
            </span>
            <span className="font-extrabold text-slate-700 text-xs" aria-label={walletKnown ? undefined : "Đang tải số xu"}>{walletKnown ? coins.toLocaleString() : "…"}</span>
          </StatChip>

          <StatChip wide>
            <span className="w-5 h-5 rounded-full bg-gradient-to-br from-amber-300 to-yellow-500 text-white flex items-center justify-center shadow-sm">
              <Star className="w-3 h-3" fill="currentColor" />
            </span>
            <span className="font-extrabold text-slate-700 text-xs whitespace-nowrap">{walletKnown ? `Lv ${lv.level}` : "Lv …"}</span>
            <span className="w-14 h-1.5 rounded-full bg-slate-100 overflow-hidden">
              <span className="block h-full rounded-full bg-gradient-to-r from-emerald-400 to-green-500" style={{ width: `${lv.percent ?? 0}%` }} />
            </span>
          </StatChip>

          <StatChip>
            <span className="text-xs leading-none">❤️</span>
            <span className="font-extrabold text-slate-700 text-xs">{hearts}</span>
          </StatChip>

          <button
            onClick={() => setOpen(false)}
            className="w-7 h-7 rounded-full bg-white/95 backdrop-blur shadow-[0_6px_16px_rgba(15,60,120,.16)] text-slate-400 hover:text-slate-600 flex items-center justify-center"
            aria-label="Ẩn thanh trạng thái"
          >
            <ChevronUp className="w-4 h-4" />
          </button>
        </div>

        {!open && (
          <button
            onClick={() => setOpen(true)}
            className="w-7 h-7 rounded-full bg-white/95 backdrop-blur shadow-[0_6px_16px_rgba(15,60,120,.16)] text-slate-400 hover:text-slate-600 flex items-center justify-center"
            aria-label="Hiện thanh trạng thái"
          >
            <IconChevronDown className="w-4 h-4" />
          </button>
        )}

        {/* Pet phản ứng — thu nhỏ, bong bóng ẩn ở màn hẹp/thấp để
            thanh trạng thái không ăn chiều cao của game. */}
        <div className="hidden min-[480px]:flex items-center gap-1.5 shrink-0">
          <span className="hidden lg:block max-w-[180px] [&>div]:truncate [&>div]:py-1">
            <PetBubble message={petMessage} compact />
          </span>
          <div className="w-9 h-9 rounded-full bg-white shadow-[0_6px_16px_rgba(15,60,120,.16)] flex items-center justify-center ring-2 ring-amber-300 shrink-0">
            <PetSvg size={27} bounce />
          </div>
        </div>
      </div>
    </div>
  );
}

function StatChip({ children, wide = false }) {
  return (
    <span className={`flex items-center gap-1.5 bg-white/95 backdrop-blur rounded-full px-2.5 py-1.5 shadow-[0_6px_16px_rgba(15,60,120,.16)] ${wide ? "" : ""}`}>
      {children}
    </span>
  );
}
