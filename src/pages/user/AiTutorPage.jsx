// pages/user/AiTutorPage.jsx
//
// Trang AI Gia Sư riêng (Nguyên 23/12): bấm thẻ "AI Gia Sư" ở trang chủ
// qua đây thay vì mở widget nổi. Bố cục như ảnh mẫu: sidebar tối bên
// trái chứa lịch sử hội thoại, khung chat chính bên phải.
//
// Lịch sử lấy từ API /api/ai/conversations — backend gom ai_chat_logs
// theo đúng tài khoản trong token (kể cả các lượt hỏi từ widget nổi
// trước đây), nên đổi máy vẫn còn. Gửi/nhận qua POST /api/ai/chat thật;
// mỗi cuộc trò chuyện mới tự sinh conversationId để nhóm lịch sử.

import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowLeft, Bot, LoaderCircle, Menu, MessageSquarePlus, Send,
  Trash2, X,
} from "lucide-react";
import { navigate } from "../../lib/router.js";
import { uid } from "../../services/api.js";
import {
  chat, listAiConversations, getAiConversation, deleteAiConversation,
} from "../../services/aiApi.js";
import AiMarkdown from "../../components/ai/AiMarkdown.jsx";
import { aiErrorText } from "../../components/ai/aiErrorText.js";
import { ConfirmModal } from "../../components/ui";
import StudentPageHeader from "../../components/student/StudentPageHeader.jsx";

// Gợi ý mở đầu theo đúng tinh thần GỢI MỞ: AI gợi ý từng bước để bé tự
// làm, không làm hộ/lộ đáp án (guard ở Backend aiTutorGuardService).
const SUGGESTIONS = [
  "Gợi ý cho mình bước đầu tiên của bài toán này nhé",
  "Giải thích phép nhân qua một ví dụ thực tế",
  "Cách học từ vựng tiếng Anh nhớ lâu?",
  "Mình thử làm rồi, kiểm tra giúp mình đúng chưa?",
];

function fmtDate(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const today = new Date();
  const sameDay = d.toDateString() === today.toDateString();
  return sameDay
    ? d.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })
    : d.toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit" });
}

export default function AiTutorPage({ userAuth, onUserLogin }) {
  const user = userAuth?.user;
  const [conversations, setConversations] = useState([]);
  const [listState, setListState] = useState("loading"); // loading|ready|error
  const [activeId, setActiveId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [pendingDelete, setPendingDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const bottomRef = useRef(null);
  const inputRef = useRef(null);
  const abortRef = useRef(null);

  const refreshList = useCallback(async () => {
    try {
      setConversations(await listAiConversations());
      setListState("ready");
    } catch {
      setListState("error");
    }
  }, []);

  useEffect(() => {
    if (!user) return undefined;
    let alive = true;
    listAiConversations()
      .then((items) => { if (alive) { setConversations(items); setListState("ready"); } })
      .catch(() => { if (alive) setListState("error"); });
    return () => { alive = false; };
  }, [user]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, busy]);

  useEffect(() => () => abortRef.current?.abort(), []);

  function newChat() {
    abortRef.current?.abort();
    setBusy(false);
    setActiveId(null);
    setMessages([]);
    setError(null);
    setInput("");
    setSidebarOpen(false);
    inputRef.current?.focus();
  }

  async function openConversation(id) {
    if (busy || id === activeId) { setSidebarOpen(false); return; }
    setError(null);
    try {
      const data = await getAiConversation(id);
      setActiveId(data.id);
      setMessages(Array.isArray(data.messages) ? data.messages : []);
      setSidebarOpen(false);
    } catch (e) {
      setError(aiErrorText(e));
    }
  }

  async function confirmDelete() {
    if (!pendingDelete || deleting) return;
    setDeleting(true);
    try {
      await deleteAiConversation(pendingDelete.id);
      setConversations((prev) => prev.filter((c) => c.id !== pendingDelete.id));
      if (activeId === pendingDelete.id) newChat();
      setPendingDelete(null);
    } catch (e) {
      setError(aiErrorText(e));
      setPendingDelete(null);
    } finally {
      setDeleting(false);
    }
  }

  async function send(text) {
    const content = String(text ?? input).trim();
    if (!content || busy) return;
    const conversationId = activeId && !activeId.startsWith("log:") ? activeId : uid("conv");
    const history = messages
      .filter((m) => m.role === "user" || m.role === "assistant")
      .slice(-10)
      .map((m) => ({ role: m.role, content: m.content }));
    setError(null);
    setInput("");
    setActiveId(conversationId);
    setMessages((prev) => [...prev, { role: "user", content }]);
    setBusy(true);
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    try {
      const res = await chat({ message: content, conversationId, history, signal: ctrl.signal });
      setMessages((prev) => [...prev, {
        role: "assistant",
        content: res.answer,
        sources: Array.isArray(res.sources) ? res.sources : [],
        tutorMode: res.tutorMode || null,
        hintLevel: res.hintLevel || null,
      }]);
      // Lượt vừa hỏi đã được backend ghi vào lịch sử → nạp lại sidebar.
      refreshList();
    } catch (e) {
      if (!ctrl.signal.aborted) setError(aiErrorText(e));
    } finally {
      setBusy(false);
      abortRef.current = null;
    }
  }

  if (!user) {
    return (
      <div className="min-h-[100dvh] grid place-items-center bg-[#f6f3ec] px-4">
        <div className="max-w-md text-center">
          <span className="mx-auto mb-4 grid h-16 w-16 place-items-center rounded-full bg-violet-600 text-white">
            <Bot className="h-8 w-8" aria-hidden="true" />
          </span>
          <h1 className="font-display text-2xl font-bold text-ink">Đăng nhập để hỏi AI Gia Sư</h1>
          <p className="mt-2 text-sm text-[#8A7C63]">
            Lịch sử trò chuyện được lưu theo tài khoản của bé, nên cần đăng nhập trước nhé.
          </p>
          <div className="mt-5 flex justify-center gap-2">
            <button
              type="button"
              onClick={() => navigate("/")}
              className="rounded-full bg-white px-5 py-2.5 font-semibold text-ink shadow"
            >
              Về trang chủ
            </button>
            <button
              type="button"
              onClick={onUserLogin}
              className="rounded-full bg-violet-600 px-5 py-2.5 font-semibold text-white shadow"
            >
              Đăng nhập
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Đúng quyền (mục 4): AI Gia Sư dành cho học sinh (giáo viên/admin kiểm
  // thử); phụ huynh theo dõi con qua portfolio/báo cáo, không chat và
  // không xem lịch sử AI của con — Backend cũng chặn 403 ở /api/ai/*.
  if (user.role === "parent") {
    return (
      <div className="min-h-[100dvh] grid place-items-center bg-[#f6f3ec] px-4">
        <div className="max-w-md text-center">
          <span className="mx-auto mb-4 grid h-16 w-16 place-items-center rounded-full bg-violet-600 text-white">
            <Bot className="h-8 w-8" aria-hidden="true" />
          </span>
          <h1 className="font-display text-2xl font-bold text-ink">AI Gia Sư dành cho bé</h1>
          <p className="mt-2 text-sm text-[#8A7C63]">
            Lịch sử hỏi AI là của riêng tài khoản của bé. Phụ huynh xem bài làm,
            thành tích và nhận xét cho con ở Portfolio nhé.
          </p>
          <div className="mt-5 flex justify-center gap-2">
            <button type="button" onClick={() => navigate("/parent")}
              className="rounded-full bg-white px-5 py-2.5 font-semibold text-ink shadow">
              Khu phụ huynh
            </button>
            <button type="button" onClick={() => navigate("/portfolio")}
              className="rounded-full bg-violet-600 px-5 py-2.5 font-semibold text-white shadow">
              Portfolio của con
            </button>
          </div>
        </div>
      </div>
    );
  }

  const sidebar = (
    <aside className="flex h-full w-[280px] shrink-0 flex-col bg-[#171717] text-white">
      <div className="flex items-center gap-2 px-4 pt-4">
        <button
          type="button"
          onClick={() => navigate("/")}
          aria-label="Về trang chủ"
          className="grid h-9 w-9 place-items-center rounded-full text-white/80 hover:bg-white/10"
        >
          <ArrowLeft className="h-5 w-5" aria-hidden="true" />
        </button>
        <span className="grid h-9 w-9 place-items-center rounded-full bg-violet-600">
          <Bot className="h-5 w-5" aria-hidden="true" />
        </span>
        <b className="font-display text-lg">AI Gia Sư</b>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          aria-label="Đóng lịch sử"
          className="ml-auto grid h-9 w-9 place-items-center rounded-full text-white/80 hover:bg-white/10 lg:hidden"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      <div className="px-3 pt-4">
        <button
          type="button"
          onClick={newChat}
          className="flex w-full items-center gap-2 rounded-xl bg-white/10 px-3 py-2.5 text-left font-semibold hover:bg-white/15"
        >
          <MessageSquarePlus className="h-5 w-5" aria-hidden="true" />
          Cuộc trò chuyện mới
        </button>
      </div>

      <p className="px-4 pb-1 pt-5 text-xs font-bold uppercase tracking-wide text-white/50">
        Lịch sử trò chuyện
      </p>
      <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-3">
        {listState === "loading" && (
          <p className="flex items-center gap-2 px-2 py-3 text-sm text-white/60">
            <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" /> Đang tải lịch sử…
          </p>
        )}
        {listState === "error" && (
          <p className="px-2 py-3 text-sm text-white/60">
            Không tải được lịch sử.{" "}
            <button type="button" className="underline" onClick={refreshList}>Thử lại</button>
          </p>
        )}
        {listState === "ready" && conversations.length === 0 && (
          <p className="px-2 py-3 text-sm text-white/60">
            Chưa có cuộc trò chuyện nào. Hỏi AI Gia Sư câu đầu tiên nhé!
          </p>
        )}
        {conversations.map((c) => (
          <div
            key={c.id}
            className={`group flex items-center gap-1 rounded-xl px-2 py-1 ${
              c.id === activeId ? "bg-white/15" : "hover:bg-white/10"
            }`}
          >
            <button
              type="button"
              onClick={() => openConversation(c.id)}
              className="min-w-0 flex-1 px-1 py-1.5 text-left"
              title={c.title}
            >
              <span className="block truncate text-sm font-medium">{c.title}</span>
              <span className="block text-xs text-white/45">
                {fmtDate(c.updatedAt)} · {c.count} lượt hỏi
              </span>
            </button>
            <button
              type="button"
              aria-label={`Xóa cuộc trò chuyện: ${c.title}`}
              onClick={() => setPendingDelete(c)}
              className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-white/50 opacity-0 hover:bg-white/10 hover:text-white focus:opacity-100 group-hover:opacity-100 max-lg:opacity-60"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        ))}
      </div>

      <div className="border-t border-white/10 px-4 py-3 text-sm">
        <b className="block truncate">{user.name || user.username}</b>
        <span className="text-xs text-white/50">Lịch sử lưu theo tài khoản này</span>
      </div>
    </aside>
  );

  return (
    <div className="flex h-[100dvh] bg-[#f6f3ec]">
      {/* Sidebar desktop */}
      <div className="max-lg:hidden">{sidebar}</div>
      {/* Sidebar mobile dạng drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div
            className="absolute inset-0 bg-black/50"
            onClick={() => setSidebarOpen(false)}
            aria-hidden="true"
          />
          <div className="absolute inset-y-0 left-0">{sidebar}</div>
        </div>
      )}

      <main className="flex min-w-0 flex-1 flex-col">
        <div className="border-b border-black/5 bg-white/70 px-4 pt-5 backdrop-blur">
          <StudentPageHeader
            title="AI Gia Sư"
            subtitle="Hỏi bài, giải thích kiến thức, luyện tập cùng AI"
            onBack={() => navigate("/")}
            className="mb-3"
            actions={(
              <>
                <button type="button" onClick={() => setSidebarOpen(true)} aria-label="Mở lịch sử trò chuyện" className="grid h-10 w-10 place-items-center rounded-full hover:bg-black/5 lg:hidden">
                  <Menu className="h-5 w-5" aria-hidden="true" />
                </button>
                <button type="button" onClick={newChat} className="flex items-center gap-1.5 rounded-full bg-violet-100 px-3.5 py-2 text-sm font-bold text-violet-700 hover:bg-violet-200">
                  <MessageSquarePlus className="h-4 w-4" aria-hidden="true" />
                  <span className="max-sm:hidden">Trò chuyện mới</span>
                </button>
              </>
            )}
          />
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-5">
          <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
            {messages.length === 0 && (
              <div className="pt-8 text-center">
                <span className="mx-auto mb-4 grid h-20 w-20 place-items-center rounded-full bg-violet-600 text-white shadow-lg">
                  <Bot className="h-10 w-10" aria-hidden="true" />
                </span>
                <h2 className="font-display text-2xl font-bold text-ink">
                  Chào {user.name || "bạn nhỏ"}! Mình là AI Gia Sư
                </h2>
                <p className="mx-auto mt-2 max-w-md text-sm text-[#8A7C63]">
                  Bé hỏi bất cứ điều gì về bài học nhé. AI sẽ GỢI Ý TỪNG BƯỚC để
                  bé tự tìm ra đáp án, không làm hộ bài đâu. Các cuộc trò chuyện
                  trước nằm ở cột lịch sử bên trái.
                </p>
                <div className="mx-auto mt-6 grid max-w-xl gap-2 sm:grid-cols-2">
                  {SUGGESTIONS.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => send(q)}
                      className="rounded-2xl bg-white px-4 py-3 text-left text-sm font-semibold text-ink shadow-sm hover:shadow"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((m, i) => (
              <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                {m.role === "assistant" && (
                  <span className="mr-2 mt-1 grid h-8 w-8 shrink-0 place-items-center rounded-full bg-violet-600 text-white">
                    <Bot className="h-4 w-4" aria-hidden="true" />
                  </span>
                )}
                <div
                  className={`max-w-[85%] rounded-3xl px-4 py-3 text-[15px] leading-relaxed shadow-sm sm:max-w-[75%] ${
                    m.role === "user"
                      ? "rounded-br-md bg-violet-600 text-white"
                      : "rounded-bl-md bg-white text-ink"
                  }`}
                >
                  {m.role === "assistant" ? <AiMarkdown>{m.content}</AiMarkdown> : m.content}
                  {m.role === "assistant" && m.tutorMode === "solve" && (
                    <p className="mt-2 border-t border-black/5 pt-2 text-xs font-semibold text-violet-600">
                      Gợi ý cấp {m.hintLevel || 1} — bé thử làm bước tiếp theo rồi gửi lại nhé!
                    </p>
                  )}
                  {m.role === "assistant" && Array.isArray(m.sources) && m.sources.length > 0 && (
                    <p className="mt-2 border-t border-black/5 pt-2 text-xs text-[#8A7C63]">
                      Nguồn bài học: {m.sources.map((s) => (typeof s === "string" ? s : s.title)).filter(Boolean).join(" · ")}
                    </p>
                  )}
                </div>
              </div>
            ))}

            {busy && (
              <div className="flex items-center gap-2 text-sm font-semibold text-[#8A7C63]">
                <span className="grid h-8 w-8 place-items-center rounded-full bg-violet-600 text-white">
                  <Bot className="h-4 w-4" aria-hidden="true" />
                </span>
                <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />
                AI Gia Sư đang suy nghĩ…
              </div>
            )}
            {error && (
              <p role="alert" className="rounded-2xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
                {error}
              </p>
            )}
            <div ref={bottomRef} />
          </div>
        </div>

        <div className="px-4 pb-4 pt-1">
          <div className="mx-auto flex w-full max-w-3xl items-end gap-2 rounded-[28px] bg-white p-2 shadow-md">
            <textarea
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  send();
                }
              }}
              rows={1}
              maxLength={2000}
              placeholder="Hỏi AI Gia Sư… (Enter để gửi)"
              aria-label="Câu hỏi cho AI Gia Sư"
              className="max-h-36 min-h-[44px] flex-1 resize-none bg-transparent px-3 py-2.5 text-base text-ink outline-none"
            />
            <button
              type="button"
              onClick={() => send()}
              disabled={busy || !input.trim()}
              aria-label="Gửi câu hỏi"
              className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-violet-600 text-white shadow disabled:opacity-40"
            >
              {busy
                ? <LoaderCircle className="h-5 w-5 animate-spin" aria-hidden="true" />
                : <Send className="h-5 w-5" aria-hidden="true" />}
            </button>
          </div>
          <p className="mx-auto mt-2 max-w-3xl text-center text-xs text-[#8A7C63]">
            AI có thể trả lời chưa chính xác — bé kiểm tra lại với bài học và thầy cô nhé.
          </p>
        </div>
      </main>

      <ConfirmModal
        open={!!pendingDelete}
        title="Xóa cuộc trò chuyện?"
        message={`“${pendingDelete?.title || ""}” sẽ bị xóa khỏi lịch sử của tài khoản này và không khôi phục được.`}
        confirmLabel="Xóa"
        busy={deleting}
        onClose={() => setPendingDelete(null)}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
