import { useState } from "react";
import { Send } from "lucide-react";
import { parentApi } from "../../../services/parentApi.js";
import { EmptyState } from "../../../components/ui";
import { btnPrimary, cardCls, inputCls } from "./parentStyles.js";
import SectionState from "./SectionState.jsx";
import { useChildData } from "./useChildData.js";
import { formatDateTimeVN } from "../../../lib/formatVi.js";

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
    <div className="edu-space-y-4 edu-max-w-3xl">
      <div>
        <h1 className="edu-text-xl edu-font-bold edu-text-1e293b">Nhắn giáo viên chủ nhiệm</h1>
        <p className="edu-text-sm edu-text-slate-500 edu-mt-0-5-f8e47d">Trao đổi trực tiếp với giáo viên phụ trách lớp của {child.name}.</p>
      </div>
      <SectionState loading={loading} error={error} onRetry={reload}>
        <div className={`${cardCls} edu-p-5`}>
          <div className="edu-space-y-3 edu-max-h-50vh edu-overflow-y-auto edu-pr-1">
            {!data?.length && (
              <EmptyState title="Chưa có tin nhắn nào" subtitle="Gửi lời nhắn đầu tiên tới giáo viên của con ở ô bên dưới." />
            )}
            {(data || []).map((m) => (
              <div key={m.id} className={`edu-flex ${m.fromRole === "parent" ? "edu-justify-end" : "edu-justify-start"}`}>
                <div className={`edu-max-w-80 edu-rounded-2xl edu-px-4 edu-py-2-5 ${m.fromRole === "parent" ? "edu-bg-3b82f6 edu-text-white" : "edu-bg-slate-100 edu-text-1e293b"}`}>
                  <p className="edu-text-sm edu-whitespace-pre-wrap">{m.content}</p>
                  <p className={`edu-text-11px edu-mt-1-cc2c9a ${m.fromRole === "parent" ? "edu-text-white-70" : "edu-text-slate-400"}`}>
                    {m.fromRole === "parent" ? "Bạn" : m.fromName || "Giáo viên"} · {formatDateTimeVN(m.createdAt)}
                  </p>
                </div>
              </div>
            ))}
          </div>
          <form onSubmit={submit} className="edu-flex edu-gap-2 edu-mt-4">
            <input value={text} onChange={(e) => setText(e.target.value)} maxLength={1000}
              placeholder="Nhập tin nhắn tới giáo viên..." className={inputCls} />
            <button type="submit" disabled={busy || !text.trim()} className={`${btnPrimary} edu-shrink-0`}>
              <Send className="edu-w-4 edu-h-4" /> Gửi
            </button>
          </form>
        </div>
      </SectionState>
    </div>
  );
}
