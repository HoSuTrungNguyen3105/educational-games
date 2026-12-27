import { useEffect, useState, useRef, useCallback } from "react";
import { conversationApi } from "../../services/conversationApi.js";
import { ensureChatIdentity } from "../../services/chatApi.js";
import { userService } from "../../services/api.js";
import { Loader, ErrorState, Button, Input } from "../../components/ui";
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
    <div className="teacher-chat__layout admin-panel-surface admin-flex-row admin-bg-surface edu-chat-shell">
      {/* SIDEBAR */}
      <aside className={`teacher-chat__sidebar admin-flex-row ${chatTarget ? "teacher-chat__sidebar--2" : "teacher-chat__sidebar--3 admin-flex-row"}`}>
        {/* Sidebar Header */}
        <div className="teacher-chat__layout--2 admin-flex-row">
          <h1 className="teacher-chat__title">Tin nhắn</h1>
          <Button onClick={() => setSidebarOpen(!sidebarOpen)} className="teacher-chat__button admin-muted-text admin-flex-row">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 3v18"/></svg>
          </Button>
        </div>

        {/* New Chat + Search */}
        <div className="teacher-chat__layout--3 admin-flex-row">
          <Button onClick={handleNewChat} className="teacher-chat__button--2 admin-flex-row admin-flex-grow admin-bg-surface admin-accent-surface">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14"/><path d="M12 5v14"/></svg>
            Cuộc trò chuyện mới
          </Button>
          <Button onClick={() => setShowSearch(!showSearch)} className={`teacher-chat__button--3 admin-flex-row ${showSearch ? "teacher-chat__button--4 admin-ink-surface admin-bg-surface admin-accent-surface" : "teacher-chat__button--5 admin-muted-text admin-bg-surface admin-accent-surface"}`}>
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m21 21-4.34-4.34"/><circle cx="11" cy="11" r="8"/></svg>
          </Button>
        </div>

        {/* Search Panel */}
        {showSearch && (
          <div className="teacher-chat__panel">
            <Input variant="plain" eventChange
              value={searchQuery}
              onChange={(e) => handleSearch(e.target.value)}
              placeholder="Tìm người để nhắn tin..."
              autoFocus
              className="teacher-chat__field admin-bg-surface admin-accent-surface"
            />
            {searching && <p className="teacher-chat__text admin-muted-text">Đang tìm...</p>}
            {searchResults.length > 0 && (
              <div className="teacher-chat__block">
                {searchResults.map((u) => (
                  <Button
                    key={u.id}
                    onClick={() => handleStartChat(u)}
                    className="teacher-chat__button--6 admin-flex-row"
                  >
                    <div className="teacher-chat__layout--4 admin-flex-row admin-bg-surface admin-accent-surface admin-pill">
                      {u.name?.charAt(0)?.toUpperCase() || "?"}
                    </div>
                    <div className="teacher-chat__block--2 admin-min-width-zero">
                      <p className="teacher-chat__text--2">{u.name}</p>
                      <p className="teacher-chat__text--3 admin-muted-text">@{u.username}{u.role ? ` · ${{ admin: "Quản trị viên", teacher: "Giáo viên", parent: "Phụ huynh", student: "Học sinh" }[u.role] || u.role}` : ""}</p>
                    </div>
                  </Button>
                ))}
              </div>
            )}
            {searchQuery.length >= 2 && !searching && searchResults.length === 0 && (
              <p className="teacher-chat__text admin-muted-text">Không tìm thấy</p>
            )}
          </div>
        )}

        {/* Lọc nhanh danh sách gần đây */}
        <div className="teacher-chat__block--3">
          <Input variant="plain" eventChange value={listQuery} onChange={(e) => setListQuery(e.target.value)}
            placeholder="Lọc cuộc trò chuyện..."
            className="teacher-chat__field admin-bg-surface admin-accent-surface" />
        </div>

        {/* Nhãn Gần đây */}
        <div className="teacher-chat__layout--5 admin-muted-text admin-flex-row">
          <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m9 18 6-6-6-6"/></svg>
          Gần đây
        </div>

        {/* Conversation List */}
        <div className="teacher-chat__block--4 admin-flex-grow">
          {conversations === null ? (
            <Loader label="Đang tải..." />
          ) : error ? (
            <ErrorState title="Lỗi" subtitle={error} onRetry={loadConversations} />
          ) : conversations.length === 0 ? (
            <div className="teacher-chat__text--4">
              <div className="teacher-chat__layout--6 admin-flex-row"><Inbox className="teacher-chat__inbox admin-muted-text" /></div>
              <p className="teacher-chat__text--5 admin-muted-text">Chưa có tin nhắn</p>
            </div>
          ) : (
            <div className="teacher-chat__block--5">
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
        <div className="teacher-chat__panel--2">
          <div className="teacher-chat__layout--7 admin-flex-row">
            <div className="teacher-chat__layout--8 admin-flex-row admin-bg-surface admin-accent-surface admin-pill">
              {user?.name?.charAt(0)?.toUpperCase() || "U"}
            </div>
            <span className="teacher-chat__text--6 admin-muted-text">{user?.email || user?.name}</span>
          </div>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main className={`teacher-chat__main admin-flex-row admin-flex-grow admin-min-width-zero admin-bg-surface ${chatTarget ? "teacher-chat__main--2 admin-flex-row" : "teacher-chat__main--3"}`}>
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
          <div className="teacher-chat__layout--9 admin-flex-row admin-flex-grow">
            <div className="teacher-chat__block--6"><MessageCircle className="teacher-chat__message-circle admin-muted-text" /></div>
            <h2 className="teacher-chat__section-title admin-muted-text">Chọn một cuộc trò chuyện</h2>
            <p className="teacher-chat__text--7 admin-muted-text">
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
    <Button
      onClick={onClick}
      className={`teacher-chat__button--7 admin-flex-row ${
        isActive
          ? "teacher-chat__button--8 admin-bg-surface admin-accent-surface"
          : "teacher-chat__button--9"
      }`}
    >
      <div className={`teacher-chat__layout--10 admin-flex-row admin-pill ${
        displayUser?.deleted
          ? "teacher-chat__panel--3 admin-muted-text admin-bg-surface admin-accent-surface"
          : isActive
            ? "teacher-chat__panel--4 admin-bg-surface admin-accent-surface"
            : "teacher-chat__panel--5 admin-muted-text admin-bg-surface admin-accent-surface"
      }`}>
        {displayUser?.deleted
          ? <UserX className="teacher-chat__user-x" />
          : displayUser?.name?.charAt(0)?.toUpperCase() || <MessageCircle className="teacher-chat__message-circle--2" />}
      </div>
      <div className="teacher-chat__block--7 admin-flex-grow admin-min-width-zero">
        <h3 className={`teacher-chat__subsection-title ${isActive ? "teacher-chat__subsection-title--2" : "teacher-chat__subsection-title--3"}`}>
          {displayUser?.name || "Tin nhắn trực tiếp"}
        </h3>
        {preview ? (
          <p className={`teacher-chat__text--8 ${unread > 0 ? "teacher-chat__text--9 admin-muted-text" : "teacher-chat__text--10 admin-muted-text"}`}>
            {preview}
          </p>
        ) : (
          <p className="teacher-chat__text--11 admin-muted-text">
            {displayUser ? `@${displayUser.username}` : "Nhắn tin trực tiếp"}
          </p>
        )}
      </div>
      {(timeLabel || unread > 0) && (
        <div className="teacher-chat__layout--11 admin-flex-row">
          {timeLabel && <span className="teacher-chat__text--12 admin-muted-text">{timeLabel}</span>}
          {unread > 0 && (
            <span className="teacher-chat__badge admin-flex-row admin-white-text admin-bg-surface admin-accent-surface admin-pill">
              {unread}
            </span>
          )}
        </div>
      )}
    </Button>
  );
}
