import { useState, useEffect } from "react";
import { MoonStar, House } from "lucide-react";
import { parentApi } from "../services/parentApi.js";
import { navigate } from "../lib/router.js";
import { Loader } from "./ui";

/**
 * PlayGate — cổng giới hạn giờ chơi do phụ huynh đặt (Nguyên giao 2026-12-11).
 * Bọc quanh màn chơi GAME của học sinh (/play, /offline): hỏi backend
 * GET /parents/my-controls trước khi mở game; đang trong giờ giới nghiêm
 * hoặc đã chơi đủ phút hôm nay thì hiện màn nghỉ ngơi thân thiện thay vì game.
 * - Chỉ áp dụng cho tài khoản học sinh; vai trò khác đi thẳng.
 * - Bài tập cô giáo giao KHÔNG qua cổng này (học vẫn làm được).
 * - Lỗi mạng/API thì cho qua (fail-open): không khóa oan con vì máy chủ chậm.
 */
export default function PlayGate({ user, children }) {
  const isStudent = user?.role === "student";
  const [gate, setGate] = useState(null); // null = đang kiểm tra

  useEffect(() => {
    if (!isStudent) return;
    let alive = true;
    parentApi
      .myPlayGate()
      .then((g) => { if (alive) setGate(g || { blocked: false }); })
      .catch(() => { if (alive) setGate({ blocked: false }); });
    return () => { alive = false; };
  }, [isStudent]);

  if (!isStudent) return children;
  if (!gate) {
    return (
      <div className="min-h-screen bg-paper flex items-center justify-center">
        <Loader label="Đang mở trò chơi..." />
      </div>
    );
  }
  if (!gate.blocked) return children;

  return (
    <div className="min-h-screen bg-paper flex items-center justify-center px-4">
      <div className="max-w-md w-full bg-white rounded-[24px] border border-[#E8EDF3] shadow-[0_8px_24px_-10px_rgba(0,0,0,0.15)] p-7 text-center">
        <div className="mx-auto w-16 h-16 rounded-full bg-[#EEF2FF] flex items-center justify-center mb-4">
          <MoonStar className="w-8 h-8 text-[#6366F1]" />
        </div>
        <h1 className="font-display text-2xl text-[#1E293B] mb-2">
          {gate.reason === "curfew" ? "Giờ nghỉ ngơi rồi!" : "Hôm nay chơi đủ rồi!"}
        </h1>
        <p className="text-[15px] text-[#64748B] leading-relaxed">{gate.message}</p>
        <button
          onClick={() => navigate("/")}
          className="mt-6 inline-flex items-center justify-center gap-1.5 px-6 py-3 bg-[#3B82F6] text-white text-sm font-bold rounded-full hover:bg-[#2563EB] transition-colors"
        >
          <House className="w-4 h-4" /> Về trang chủ
        </button>
      </div>
    </div>
  );
}
