import { useCallback, useEffect, useMemo, useRef, useState, lazy, Suspense } from "react";
import { MessageCircle, Users, Megaphone, LifeBuoy } from "lucide-react";
import { conversationApi } from "../../services/conversationApi.js";
import { contactBookApi } from "../../services/parentApi.js";
import { supportService } from "../../services/api.js";
import { rangeAll } from "../../lib/rangePagination.js";
import { socket } from "../../socket/socket.js";
import { SOCKET_EVENTS } from "../../socket/socket.events.js";
import { Loader } from "../../components/ui";

// Trung tâm liên lạc — MỘT lối vào duy nhất gộp:
//   · Tin nhắn (hộp thư trực tiếp)        — TeacherChat
//   · Tin nhắn phụ huynh (theo từng em)   — ParentMessagesPanel (dùng chung Sổ liên lạc)
//   · Gửi thông báo                       — NotificationCenterPage
//   · Hỗ trợ (ticket)                     — admin: mọi ticket; giáo viên: ticket được gán
// Route cũ (/dashboard/chat, /dashboard/notifications, /dashboard/support,
// /teacher-support) chuyển hướng về đây kèm ?tab= tương ứng (TeacherApp).
// Badge là số thật từ API: tin trực tiếp chưa đọc, tin phụ huynh chưa đọc,
// ticket chưa đóng/hoàn thành. Nguồn nào lỗi/thiếu quyền thì không hiện
// badge của nguồn đó (không bịa số).

const TeacherChat = lazy(() => import("./TeacherChat.jsx"));
const NotificationCenterPage = lazy(() => import("./NotificationCenterPage.jsx"));
const SupportTicketManagement = lazy(() => import("./SupportTicketManagement.jsx"));
const TeacherSupportTickets = lazy(() => import("./TeacherSupportTickets.jsx"));
const ParentMessagesPanel = lazy(() =>
  import("./ContactBookPage.jsx").then((m) => ({ default: m.ParentMessagesPanel })));

const OPEN_TICKET_STATUSES = new Set(["open", "processing", "pending"]);

function tabFromUrl(fallback) {
  try {
    const query = window.location.hash.split("?")[1] || "";
    return new URLSearchParams(query).get("tab") || fallback;
  } catch {
    return fallback;
  }
}

export default function CommunicationCenterPage({ user, showToast, initialTab = "messages" }) {
  const isAdmin = user?.role === "admin";
  const canBroadcast = isAdmin || user?.role === "teacher";
  const canSupport = isAdmin || user?.role === "teacher"
    || (user?.permissions || []).includes("support.view")
    || (user?.permissions || []).includes("support_all");

  const tabs = useMemo(() => [
    { id: "messages", label: "Tin nhắn", icon: MessageCircle, show: true },
    { id: "parents", label: "Tin nhắn phụ huynh", icon: Users, show: canBroadcast },
    { id: "broadcast", label: "Gửi thông báo", icon: Megaphone, show: canBroadcast },
    { id: "support", label: "Hỗ trợ", icon: LifeBuoy, show: canSupport },
  ].filter((t) => t.show), [canBroadcast, canSupport]);

  const [tab, setTab] = useState(() => {
    const wanted = tabFromUrl(initialTab);
    return tabs.some((t) => t.id === wanted) ? wanted : "messages";
  });
  const [counts, setCounts] = useState({ messages: null, parents: null, support: null });
  const refreshTimer = useRef(null);

  const loadCounts = useCallback(async () => {
    const [conversations, inbox, tickets] = await Promise.all([
      conversationApi.list().catch(() => null),
      canBroadcast ? contactBookApi.inbox().catch(() => null) : Promise.resolve(null),
      canSupport
        ? (isAdmin ? supportService.list(rangeAll()) : supportService.assigned(rangeAll()))
            .then((res) => res.items || []).catch(() => null)
        : Promise.resolve(null),
    ]);
    setCounts({
      messages: Array.isArray(conversations)
        ? conversations.reduce((sum, c) => sum + (c.unread || 0), 0)
        : null,
      parents: Array.isArray(inbox)
        ? inbox.reduce((sum, t) => sum + (t.unreadCount || 0), 0)
        : null,
      support: Array.isArray(tickets)
        ? tickets.filter((t) => OPEN_TICKET_STATUSES.has(t.status)).length
        : null,
    });
  }, [canBroadcast, canSupport, isAdmin]);

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { loadCounts(); }, [loadCounts, tab]);

  // Tin/thông báo mới tới thì làm mới badge (gộp các sự kiện dồn dập).
  useEffect(() => {
    const schedule = () => {
      clearTimeout(refreshTimer.current);
      refreshTimer.current = setTimeout(loadCounts, 400);
    };
    socket.on(SOCKET_EVENTS.CHAT_MESSAGE, schedule);
    socket.on(SOCKET_EVENTS.NOTIFICATION_NEW, schedule);
    return () => {
      clearTimeout(refreshTimer.current);
      socket.off(SOCKET_EVENTS.CHAT_MESSAGE, schedule);
      socket.off(SOCKET_EVENTS.NOTIFICATION_NEW, schedule);
    };
  }, [loadCounts]);

  const selectTab = (id) => {
    setTab(id);
    try {
      window.history.replaceState(null, "", `#/dashboard/communication?tab=${id}`);
    } catch { /* bỏ qua */ }
  };

  const badgeFor = (id) => {
    const n = counts[id];
    if (!n) return null;
    return (
      <span className={`edu-min-w-20px edu-h-5 edu-px-1 edu-rounded-full edu-text-11px edu-font-bold edu-inline-flex edu-items-center edu-justify-center ${
        tab === id ? "edu-bg-white edu-text-blue-700" : id === "support" ? "edu-bg-amber-500 edu-text-white" : "edu-bg-red-500 edu-text-white"
      }`}>
        {n > 99 ? "99+" : n}
      </span>
    );
  };

  return (
    <div className="edu-space-y-4">
      <div>
        <h1 className="edu-text-xl edu-font-bold edu-text-1e293b edu-flex edu-items-center edu-gap-2">
          <MessageCircle className="edu-w-5 edu-h-5 edu-text-3b82f6" /> Trung tâm liên lạc
        </h1>
        <p className="edu-text-sm edu-text-slate-500 edu-mt-0-5-f8e47d">
          Tin nhắn, tin nhắn phụ huynh, gửi thông báo và hỗ trợ ở cùng một nơi.
          {isAdmin ? " Bạn thấy mọi lớp." : " Bạn chỉ thấy lớp mình phụ trách."}
        </p>
      </div>

      <div className="edu-flex edu-flex-wrap edu-gap-2" role="tablist" aria-label="Trung tâm liên lạc">
        {tabs.map((t) => (
          <button key={t.id} type="button" role="tab" aria-selected={tab === t.id}
            onClick={() => selectTab(t.id)}
            className={`edu-inline-flex edu-items-center edu-gap-1-5 edu-px-4 edu-py-2 edu-rounded-full edu-text-sm edu-font-bold edu-transition-colors ${
              tab === t.id ? "edu-bg-3b82f6 edu-text-white" : "edu-bg-white edu-border edu-border-slate-200 edu-text-slate-600 edu-hover-bg-slate-50"
            }`}>
            <t.icon className="edu-w-4 edu-h-4" /> {t.label} {badgeFor(t.id)}
          </button>
        ))}
      </div>

      <Suspense fallback={<div className="edu-py-16 edu-flex edu-justify-center"><Loader label="Đang tải..." /></div>}>
        {tab === "messages" && <TeacherChat user={user} showToast={showToast} />}
        {tab === "parents" && canBroadcast && (
          <ParentMessagesPanel user={user} showToast={showToast} />
        )}
        {tab === "broadcast" && canBroadcast && (
          <NotificationCenterPage showToast={showToast} embedded />
        )}
        {tab === "support" && canSupport && (
          isAdmin
            ? <SupportTicketManagement user={user} showToast={showToast} embedded />
            : <TeacherSupportTickets user={user} showToast={showToast} embedded />
        )}
      </Suspense>
    </div>
  );
}
