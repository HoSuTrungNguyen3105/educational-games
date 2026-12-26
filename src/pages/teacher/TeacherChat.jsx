import { useEffect, useState, useRef, useCallback } from "react";
import { conversationApi } from "../../services/conversationApi.js";
import { ensureChatIdentity } from "../../services/chatApi.js";
import { userService } from "../../services/api.js";
import { Loader, ErrorState } from "../../components/ui";
import DMChatScreen from "../user/DMChatScreen.jsx";
import { socket } from "../../socket/socket.js";
import { SOCKET_EVENTS } from "../../socket/socket.events.js";
import { Inbox, MessageCircle, UserX } from "lucide-react";

export default function TeacherChat({ user, showToast }) {
  const [conversations, setConversations] = useState(null);
  const [error, setError] = useState(null);
  const [chatTarget, setChatTarget] = useState(null);
  const [activeConvId, setActiveConvId] = useState(null);
  const [showSearch, setShowSearch] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [listQuery, setListQuery] = useState("");
  const searchTimeout = useRef(null);
  const refreshTimeout = useRef(null);

  const loadConversations = useCallback(() => {
    conversationApi.list().then((data) => {
      setConversations(data);
      setError(null);
    }).catch((e) => {
      setError(e.message);
    });
  }, []);

  useEffect(() => { loadConversations(); }, [loadConversations]);

  // Đăng khóa công khai E2EE của mình để học sinh mã hóa được tin gửi đến.
  useEffect(() => { ensureChatIdentity(); }, [user?.id]);

  // Realtime: refresh list when any chat message / notification arrives
  useEffect(() => {
    const scheduleRefresh = () => {
      clearTimeout(refreshTimeout.current);
      refreshTimeout.current = setTimeout(loadConversations, 300);
    };
    socket.on(SOCKET_EVENTS.CHAT_MESSAGE, scheduleRefresh);
    socket.on(SOCKET_EVENTS.NOTIFICATION_NEW, scheduleRefresh);
    return () => {
      clearTimeout(refreshTimeout.current);
      socket.off(SOCKET_EVENTS.CHAT_MESSAGE, scheduleRefresh);
      socket.off(SOCKET_EVENTS.NOTIFICATION_NEW, scheduleRefresh);
    };
  }, [loadConversations]);

  const handleSearch = useCallback((q) => {
    setSearchQuery(q);
    clearTimeout(searchTimeout.current);
    if (q.trim().length < 2) {
      setSearchResults([]);
      return;
    }
    setSearching(true);
    searchTimeout.current = setTimeout(() => {
      userService.search(q).then((results) => {
        setSearchResults(results || []);
      }).catch(() => {
        setSearchResults([]);
      }).finally(() => setSearching(false));
    }, 300);
  }, []);

  const handleStartChat = useCallback(async (targetUser) => {
    try {
      const conv = await conversationApi.getDM(targetUser.id);
      setChatTarget(targetUser);
      setActiveConvId(conv?.id || null);
      setShowSearch(false);
      setSearchQuery("");
      setSearchResults([]);
      loadConversations();
    } catch {
      showToast?.("Không thể tạo cuộc trò chuyện", "error");
    }
  }, [loadConversations, showToast]);

  const handleSelectConversation = useCallback((conv) => {
    const otherId = conv.memberIds?.find((id) => id !== user.id);
    if (otherId && conv.type === "dm") {
      setActiveConvId(conv.id);
      // Tài khoản đã bị xóa: server đã gắn sẵn partner.deleted trong DTO —
      // mở thẳng bằng placeholder đó. Trước đây cứ gọi GET /users/:id, gặp
      // 404 là nuốt lỗi nên bấm vào cuộc trò chuyện không hiện gì.
      if (conv.partner?.deleted) {
        setChatTarget(conv.partner);
        return;
      }
      userService.getById(otherId).then((found) => {
        if (found) setChatTarget(found);
      }).catch(() => {
        // 404 (user vừa bị xóa, DTO chưa kịp mới) → vẫn mở được khung chat
        // ở trạng thái đã xóa thay vì im lặng không phản hồi.
        if (conv.partner) setChatTarget(conv.partner);
      });
    }
  }, [user]);

  const handleNewChat = useCallback(() => {
    setChatTarget(null);
    setActiveConvId(null);
    setShowSearch(true);
  }, []);

  return (
    <div className="edu-chat-shell edu-flex edu-rounded-2xl edu-border edu-border-ink-10 edu-overflow-hidden edu-bg-paper2">
      {/* SIDEBAR */}
      <aside className={`edu-w-72 edu-lg-w-80 edu-flex edu-flex-col edu-border-r edu-border-ink-10 edu-shrink-0 ${chatTarget ? "edu-hidden edu-md-flex" : "edu-flex"}`}>
        {/* Sidebar Header */}
        <div className="edu-px-4 edu-py-4 edu-border-b edu-border-ink-10 edu-flex edu-items-center edu-justify-between edu-shrink-0">
          <h1 className="edu-font-display edu-text-lg edu-text-ink">Tin nhắn</h1>
          <button onClick={() => setSidebarOpen(!sidebarOpen)} className="edu-w-8 edu-h-8 edu-rounded-lg edu-border edu-border-ink-10 edu-flex edu-items-center edu-justify-center edu-text-ink-50 edu-hover-bg-ink-5 edu-hover-text-ink edu-transition">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 3v18"/></svg>
          </button>
        </div>

        {/* New Chat + Search */}
        <div className="edu-px-4 edu-py-3 edu-flex edu-gap-2 edu-shrink-0">
          <button onClick={handleNewChat} className="edu-flex-1 edu-flex edu-items-center edu-gap-2 edu-px-3 edu-py-2 edu-rounded-xl edu-bg-ink-5 edu-border edu-border-ink-10 edu-text-sm edu-font-body edu-text-ink edu-hover-bg-ink-10 edu-transition">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14"/><path d="M12 5v14"/></svg>
            Cuộc trò chuyện mới
          </button>
          <button onClick={() => setShowSearch(!showSearch)} className={`edu-w-9 edu-h-9 edu-rounded-xl edu-border edu-border-ink-10 edu-flex edu-items-center edu-justify-center edu-transition ${showSearch ? "edu-bg-ink edu-text-paper" : "edu-bg-ink-5 edu-text-ink-50 edu-hover-bg-ink-10 edu-hover-text-ink"}`}>
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m21 21-4.34-4.34"/><circle cx="11" cy="11" r="8"/></svg>
          </button>
        </div>

        {/* Search Panel */}
        {showSearch && (
          <div className="edu-px-4 edu-py-3 edu-border-b edu-border-ink-10 edu-shrink-0">
            <input
              value={searchQuery}
              onChange={(e) => handleSearch(e.target.value)}
              placeholder="Tìm người để nhắn tin..."
              autoFocus
              className="edu-w-full edu-px-3 edu-py-2 edu-rounded-xl edu-border edu-border-ink-10 edu-text-sm edu-font-body edu-text-ink edu-placeholder-text-ink-30 edu-outline-none edu-focus-border-ticket edu-bg-ink-5"
            />
            {searching && <p className="edu-text-xs edu-text-ink-40 edu-mt-2-2c9310">Đang tìm...</p>}
            {searchResults.length > 0 && (
              <div className="edu-mt-2-2c9310 edu-space-y-1 edu-max-h-48 edu-overflow-y-auto">
                {searchResults.map((u) => (
                  <button
                    key={u.id}
                    onClick={() => handleStartChat(u)}
                    className="edu-w-full edu-p-2-5 edu-text-left edu-flex edu-items-center edu-gap-3 edu-rounded-xl edu-hover-bg-ink-5 edu-transition"
                  >
                    <div className="edu-w-8 edu-h-8 edu-rounded-full edu-bg-ticket-20 edu-text-ticket edu-flex edu-items-center edu-justify-center edu-text-sm edu-font-semibold edu-shrink-0">
                      {u.name?.charAt(0)?.toUpperCase() || "?"}
                    </div>
                    <div className="edu-min-w-0-179d12">
                      <p className="edu-text-sm edu-font-body edu-text-ink edu-truncate">{u.name}</p>
                      <p className="edu-text-10px edu-font-mono edu-text-ink-40">@{u.username}{u.role ? ` · ${{ admin: "Quản trị viên", teacher: "Giáo viên", parent: "Phụ huynh", student: "Học sinh" }[u.role] || u.role}` : ""}</p>
                    </div>
                  </button>
                ))}
              </div>
            )}
            {searchQuery.length >= 2 && !searching && searchResults.length === 0 && (
              <p className="edu-text-xs edu-text-ink-40 edu-mt-2-2c9310">Không tìm thấy</p>
            )}
          </div>
        )}

        {/* Lọc nhanh danh sách gần đây */}
        <div className="edu-px-4 edu-pt-2 edu-shrink-0">
          <input value={listQuery} onChange={(e) => setListQuery(e.target.value)}
            placeholder="Lọc cuộc trò chuyện..."
            className="edu-w-full edu-px-3 edu-py-2 edu-rounded-xl edu-border edu-border-ink-10 edu-text-sm edu-font-body edu-text-ink edu-placeholder-text-ink-30 edu-outline-none edu-focus-border-ticket edu-bg-ink-5" />
        </div>

        {/* Nhãn Gần đây */}
        <div className="edu-px-4 edu-pt-3 edu-pb-2 edu-flex edu-items-center edu-gap-1-5 edu-text-11px edu-font-mono edu-font-semibold edu-text-ink-40 edu-uppercase edu-tracking-wider edu-shrink-0">
          <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m9 18 6-6-6-6"/></svg>
          Gần đây
        </div>

        {/* Conversation List */}
        <div className="edu-flex-1 edu-overflow-y-auto edu-px-2 edu-pb-2">
          {conversations === null ? (
            <Loader label="Đang tải..." />
          ) : error ? (
            <ErrorState title="Lỗi" subtitle={error} onRetry={loadConversations} />
          ) : conversations.length === 0 ? (
            <div className="edu-text-center edu-py-8 edu-px-4">
              <div className="edu-flex edu-justify-center edu-mb-2"><Inbox className="edu-w-10 edu-h-10 edu-text-ink-25" /></div>
              <p className="edu-text-xs edu-text-ink-40">Chưa có tin nhắn</p>
            </div>
          ) : (
            <div className="edu-space-y-0-5">
              {conversations.filter(c => c.type === "dm")
                .filter((c) => !listQuery.trim() || [c.partner?.name, c.partner?.username, c.lastMessage?.content]
                  .some((v) => String(v || "").toLowerCase().includes(listQuery.trim().toLowerCase())))
                .map((conv) => (
                <ConversationItem
                  key={conv.id}
                  conversation={conv}
                  currentUser={user}
                  isActive={conv.id === activeConvId}
                  onClick={() => handleSelectConversation(conv)}
                />
              ))}
            </div>
          )}
        </div>

        {/* Sidebar Footer - User */}
        <div className="edu-px-4 edu-py-3 edu-border-t edu-border-ink-10 edu-shrink-0">
          <div className="edu-flex edu-items-center edu-gap-3 edu-p-2 edu-rounded-xl edu-hover-bg-ink-5 edu-transition edu-cursor-pointer">
            <div className="edu-w-8 edu-h-8 edu-rounded-full edu-bg-ticket-20 edu-text-ticket edu-flex edu-items-center edu-justify-center edu-text-xs edu-font-semibold edu-shrink-0">
              {user?.name?.charAt(0)?.toUpperCase() || "U"}
            </div>
            <span className="edu-text-xs edu-text-ink-40 edu-truncate">{user?.email || user?.name}</span>
          </div>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main className={`edu-flex-1 edu-flex edu-flex-col edu-min-w-0-179d12 edu-bg-paper-30 ${chatTarget ? "edu-flex" : "edu-hidden edu-md-flex"}`}>
        {chatTarget ? (
          <DMChatScreen
            targetUser={chatTarget}
            userAuth={{ user }}
            onBack={() => {
              setChatTarget(null);
              setActiveConvId(null);
            }}
          />
        ) : (
          <div className="edu-flex-1 edu-flex edu-flex-col edu-items-center edu-justify-center edu-text-center edu-px-6 edu-gap-3">
            <div className="edu-opacity-40"><MessageCircle className="edu-w-14 edu-h-14 edu-text-ink-40" /></div>
            <h2 className="edu-font-display edu-text-xl edu-text-ink-60">Chọn một cuộc trò chuyện</h2>
            <p className="edu-text-sm edu-text-ink-30 edu-max-w-xs">
              Chọn cuộc trò chuyện từ danh sách bên trái hoặc tìm người dùng để bắt đầu nhắn tin
            </p>
          </div>
        )}
      </main>
    </div>
  );
}

// Định dạng thời gian tin cuối kiểu gọn cho danh sách chat (không có helper
// dùng chung trong repo — src/components/chat và src/lib chưa có): hôm nay →
// "HH:mm", hôm qua → "Hôm qua", trong tuần → thứ gọn, cũ hơn → "dd/MM/yyyy".
function formatChatListTime(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const startOfDay = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diffDays = Math.round((startOfDay(new Date()) - startOfDay(d)) / 86400000);
  if (diffDays <= 0) {
    return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  }
  if (diffDays === 1) return "Hôm qua";
  if (diffDays < 7) return ["CN", "T2", "T3", "T4", "T5", "T6", "T7"][d.getDay()];
  return `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}/${d.getFullYear()}`;
}

function ConversationItem({ conversation, currentUser, onClick, isActive }) {
  const [otherUser, setOtherUser] = useState(null);

  useEffect(() => {
    if (conversation.type !== "dm" || !conversation.memberIds) return;
    const otherId = conversation.memberIds.find((id) => id !== currentUser.id);
    if (!otherId) return;
    userService.getById(otherId).then((found) => {
      if (found) setOtherUser(found);
    }).catch(() => {});
  }, [conversation, currentUser]);

  // Server đã trả sẵn `partner` trong listConversationsEnriched — dùng làm
  // nguồn dự phòng khi chưa/không tra được user qua API (giữ nguyên cách
  // hiện tên/avatar như cũ).
  const displayUser = otherUser || conversation.partner || null;

  // Preview tin cuối: server trả conversation.lastMessage; tin của chính
  // mình thì thêm tiền tố "Bạn: ". Chưa có tin nào → giữ dòng phụ @username cũ.
  const lastMsg = conversation.lastMessage || null;
  // Tin cuối đã mã hóa đầu-cuối: danh sách không có nội dung (server cũng
  // không trả) — hiện nhãn khóa thay cho preview.
  const preview = lastMsg?.encrypted
    ? `${lastMsg.senderId === currentUser.id ? "Bạn: " : ""}🔒 Tin nhắn đã mã hóa`
    : lastMsg?.content
      ? `${lastMsg.senderId === currentUser.id ? "Bạn: " : ""}${lastMsg.content}`
      : null;
  const timeLabel = lastMsg ? formatChatListTime(lastMsg.createdAt) : "";
  const unread = conversation.unread || 0;

  return (
    <button
      onClick={onClick}
      className={`edu-w-full edu-p-2-5 edu-text-left edu-flex edu-items-center edu-gap-3 edu-rounded-xl edu-transition ${
        isActive
          ? "edu-bg-ink-10 edu-text-ink"
          : "edu-hover-bg-ink-5 edu-text-ink"
      }`}
    >
      <div className={`edu-w-9 edu-h-9 edu-rounded-full edu-flex edu-items-center edu-justify-center edu-text-sm edu-shrink-0 edu-font-semibold ${
        displayUser?.deleted
          ? "edu-bg-ink-10 edu-text-ink-35"
          : isActive
            ? "edu-bg-ticket-20 edu-text-ticket"
            : "edu-bg-ink-5 edu-text-ink-50"
      }`}>
        {displayUser?.deleted
          ? <UserX className="edu-w-4 edu-h-4" />
          : displayUser?.name?.charAt(0)?.toUpperCase() || <MessageCircle className="edu-w-4 edu-h-4" />}
      </div>
      <div className="edu-flex-1 edu-min-w-0-179d12">
        <h3 className={`edu-text-sm edu-font-body edu-truncate ${isActive ? "edu-text-ink edu-font-semibold" : "edu-text-ink"}`}>
          {displayUser?.name || "Tin nhắn trực tiếp"}
        </h3>
        {preview ? (
          <p className={`edu-text-11px edu-font-body edu-truncate ${unread > 0 ? "edu-text-ink-70 edu-font-semibold" : "edu-text-ink-40"}`}>
            {preview}
          </p>
        ) : (
          <p className="edu-text-11px edu-font-mono edu-text-ink-40 edu-truncate">
            {displayUser ? `@${displayUser.username}` : "Nhắn tin trực tiếp"}
          </p>
        )}
      </div>
      {(timeLabel || unread > 0) && (
        <div className="edu-flex edu-flex-col edu-items-end edu-gap-1 edu-shrink-0 edu-self-start">
          {timeLabel && <span className="edu-text-10px edu-font-body edu-text-ink-40 edu-whitespace-nowrap">{timeLabel}</span>}
          {unread > 0 && (
            <span className="edu-min-w-18px edu-h-18px edu-px-1 edu-rounded-full edu-bg-ticket edu-text-white edu-text-10px edu-font-semibold edu-flex edu-items-center edu-justify-center">
              {unread}
            </span>
          )}
        </div>
      )}
    </button>
  );
}
