import { useState } from "react";
import { Send } from "lucide-react";
import { parentApi } from "../../../services/parentApi.js";
import { EmptyState, Button, Input } from "../../../components/ui";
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
    <div className="messages-section__block">
      <div>
        <h1 className="messages-section__title">Nhắn giáo viên chủ nhiệm</h1>
        <p className="messages-section__text">Trao đổi trực tiếp với giáo viên phụ trách lớp của {child.name}.</p>
      </div>
      <SectionState loading={loading} error={error} onRetry={reload}>
        <div className={`${cardCls} messages-section__block--2`}>
          <div className="messages-section__block--3">
            {!data?.length && (
              <EmptyState title="Chưa có tin nhắn nào" subtitle="Gửi lời nhắn đầu tiên tới giáo viên của con ở ô bên dưới." />
            )}
            {(data || []).map((m) => (
              <div key={m.id} className={`messages-section__layout admin-flex-row ${m.fromRole === "parent" ? "messages-section__block--4" : "messages-section__block--5"}`}>
                <div className={`messages-section__panel ${m.fromRole === "parent" ? "messages-section__panel--2 admin-white-text admin-bg-surface" : "messages-section__panel--3 admin-bg-surface"}`}>
                  <p className="messages-section__text--2">{m.content}</p>
                  <p className={`messages-section__text--3 ${m.fromRole === "parent" ? "messages-section__text--4" : "messages-section__text--5"}`}>
                    {m.fromRole === "parent" ? "Bạn" : m.fromName || "Giáo viên"} · {formatDateTimeVN(m.createdAt)}
                  </p>
                </div>
              </div>
            ))}
          </div>
          <form onSubmit={submit} className="messages-section__form admin-flex-row">
            <Input variant="plain" eventChange value={text} onChange={(e) => setText(e.target.value)} maxLength={1000}
              placeholder="Nhập tin nhắn tới giáo viên..." className={inputCls} />
            <Button type="submit" disabled={busy || !text.trim()} className={`${btnPrimary} messages-section__button`}>
              <Send className="messages-section__send" /> Gửi
            </Button>
          </form>
        </div>
      </SectionState>
    </div>
  );
}
