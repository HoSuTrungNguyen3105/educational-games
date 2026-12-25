import { useState } from "react";
import { Send } from "lucide-react";
import { parentApi } from "../../../services/parentApi.js";
import { EmptyState } from "../../../components/ui";
import { btnPrimary, cardCls, inputCls } from "./parentStyles.js";
import SectionState from "./SectionState.jsx";
import { useChildData } from "./useChildData.js";

export default function MessagesSection({ child, showToast }) {
  const { data, loading, error, reload } = useChildData(child.id, (id) => parentApi.childMessages(id));
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault();
    if (!text.trim()) return;
    setBusy(true);
    try {
      await parentApi.sendChildMessage(child.id, text.trim());
      setText("");
      reload();
    } catch (err) {
      showToast?.(err.message || "Gửi tin nhắn thất bại", "error");
    } finally { setBusy(false); }
  }
  return (
    <div className="space-y-4 max-w-3xl">
      <div>
        <h1 className="text-xl font-bold text-[#1E293B]">Nhắn giáo viên chủ nhiệm</h1>
        <p className="text-sm text-slate-500 mt-0.5">Trao đổi trực tiếp với giáo viên phụ trách lớp của {child.name}.</p>
      </div>
      <SectionState loading={loading} error={error} onRetry={reload}>
        <div className={`${cardCls} p-5`}>
          <div className="space-y-3 max-h-[50vh] overflow-y-auto pr-1">
            {!data?.length && (
              <EmptyState title="Chưa có tin nhắn nào" subtitle="Gửi lời nhắn đầu tiên tới giáo viên của con ở ô bên dưới." />
            )}
            {(data || []).map((m) => (
              <div key={m.id} className={`flex ${m.fromRole === "parent" ? "justify-end" : "justify-start"}`}>
                <div className={`max-w-[80%] rounded-2xl px-4 py-2.5 ${m.fromRole === "parent" ? "bg-[#3B82F6] text-white" : "bg-slate-100 text-[#1E293B]"}`}>
                  <p className="text-sm whitespace-pre-wrap">{m.content}</p>
                  <p className={`text-[11px] mt-1 ${m.fromRole === "parent" ? "text-white/70" : "text-slate-400"}`}>
                    {m.fromRole === "parent" ? "Bạn" : m.fromName || "Giáo viên"} · {new Date(m.createdAt).toLocaleString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" })}
                  </p>
                </div>
              </div>
            ))}
          </div>
          <form onSubmit={submit} className="flex gap-2 mt-4">
            <input value={text} onChange={(e) => setText(e.target.value)} maxLength={1000}
              placeholder="Nhập tin nhắn tới giáo viên..." className={inputCls} />
            <button type="submit" disabled={busy || !text.trim()} className={`${btnPrimary} shrink-0`}>
              <Send className="w-4 h-4" /> Gửi
            </button>
          </form>
        </div>
      </SectionState>
    </div>
  );
}
