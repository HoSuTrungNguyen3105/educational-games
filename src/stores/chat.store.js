import { create } from "zustand";
import { chatApi } from "../services/chatApi.js";
import { socket } from "../socket/socket.js";
import { SOCKET_EVENTS } from "../socket/socket.events.js";

const MAX_MESSAGES = 200;
const PAGE_SIZE = 30;

// Route chat legacy trả mảng item qua apiFetch (không kèm items/hasMore như
// chatService.listMessages). Chuẩn hoá cả hai dạng để lịch sử tin nhắn không
// bị rỗng khi mở lại phòng.
function normalizeMessagePage(res) {
  const items = Array.isArray(res) ? res : Array.isArray(res?.items) ? res.items : [];
  const hasMore = typeof res?.hasMore === "boolean" ? res.hasMore : items.length >= PAGE_SIZE;
  return { items, hasMore };
}

export const useChatStore = create((set, get) => ({
  // State
  gameId: null,
  playerId: null,
  playerName: "",
  messages: [],
  hasMore: true,
  isLoading: false,
  isLoadingMore: false,
  isSending: false,
  unreadCount: 0,
  isOpen: false,
  isAtBottom: true,
  typingUsers: [],

  // Actions
  init: (gameId, playerId, playerName) => {
    set({ gameId, playerId, playerName, messages: [], hasMore: true, unreadCount: 0 });
    get().loadInitial();
    get().listenSocket();
  },

  reset: () => {
    const { gameId } = get();
    if (gameId) {
      socket.off(SOCKET_EVENTS.CHAT_MESSAGE, get()._onMessage);
      socket.off(SOCKET_EVENTS.CHAT_TYPING, get()._onTyping);
    }
    set({
      gameId: null, playerId: null, playerName: "",
      messages: [], hasMore: true, isLoading: false, isLoadingMore: false,
      isSending: false, unreadCount: 0, isOpen: false, isAtBottom: true, typingUsers: [],
    });
  },

  setOpen: (open) => {
    set({ isOpen: open });
    if (open) {
      // Mark read with latest message
      const { messages, gameId, playerId } = get();
      if (messages.length > 0 && gameId && playerId) {
        const last = messages[messages.length - 1];
        chatApi.markRead(gameId, last.id).catch(() => {});
        set({ unreadCount: 0 });
      }
    }
  },

  toggleOpen: () => get().setOpen(!get().isOpen),

  setAtBottom: (atBottom) => set({ isAtBottom: atBottom }),

  loadInitial: async () => {
    const { gameId } = get();
    if (!gameId || get().isLoading) return;
    set({ isLoading: true });
    try {
      const res = await chatApi.listMessages(gameId, { limit: PAGE_SIZE });
      const { items, hasMore } = normalizeMessagePage(res);
      set({ messages: items, hasMore, isLoading: false });
    } catch (e) {
      console.error("[chat] loadInitial error:", e);
      set({ isLoading: false });
    }
  },

  loadMore: async () => {
    const { gameId, messages, hasMore, isLoadingMore } = get();
    if (!gameId || !hasMore || isLoadingMore) return;
    const oldest = messages[0];
    if (!oldest) return;
    set({ isLoadingMore: true });
    try {
      const res = await chatApi.listMessages(gameId, { before: oldest.id, limit: PAGE_SIZE });
      const { items: older, hasMore } = normalizeMessagePage(res);
      set((s) => ({
        messages: [...older, ...s.messages].slice(-MAX_MESSAGES),
        hasMore,
        isLoadingMore: false,
      }));
    } catch {
      set({ isLoadingMore: false });
    }
  },

  send: async (content) => {
    const { gameId, playerId, playerName } = get();
    if (!content?.trim() || !gameId || !playerId) {
      return;
    }
    const clientMessageId = `client-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const optimistic = {
      id: clientMessageId,
      conversationId: gameId,
      senderId: playerId,
      playerName,
      type: "text",
      content: content.trim(),
      createdAt: new Date().toISOString(),
      status: "sending",
    };
    set((s) => ({
      messages: [...s.messages, optimistic],
      isSending: true,
    }));
    try {
      // Try REST first
      const saved = await chatApi.sendMessage(gameId, {
        content: content.trim(),
        clientMessageId,
      });
      // Replace optimistic with real
      set((s) => ({
        messages: s.messages.map((m) => m.id === clientMessageId ? { ...saved, status: "sent" } : m),
        isSending: false,
      }));
    } catch (e) {
      console.error("[chat] send REST error:", e);
      // Fallback: try via socket
      socket.emit(SOCKET_EVENTS.CHAT_MESSAGE, {
        gameId, content: content.trim(), playerName, clientMessageId,
      });
      set((s) => ({
        messages: s.messages.map((m) =>
          m.id === clientMessageId ? { ...m, status: "sent" } : m
        ),
        isSending: false,
      }));
    }
  },

  retry: async (failedMessage) => {
    if (!failedMessage) return;
    // Remove old optimistic, re-send
    set((s) => ({ messages: s.messages.filter((m) => m.id !== failedMessage.id) }));
    await get().send(failedMessage.content);
  },

  // Internal: socket listener refs
  _onMessage: null,
  _onTyping: null,

  listenSocket: () => {
    const { gameId } = get();
    if (!gameId) return;

    const onMessage = (msg) => {
      if (msg.error) return;
      // Only messages for the currently open conversation (game or DM)
      if (msg.conversationId && msg.conversationId !== gameId) return;
      const { playerId, isOpen } = get();
      set((s) => {
        // Dedup by saved id
        if (msg.id && s.messages.some((m) => m.id === msg.id)) return s;
        // Replace optimistic (sending) by clientMessageId if present
        let nextMessages = s.messages;
        if (msg.clientMessageId) {
          nextMessages = nextMessages.map((m) =>
            m.status === "sending" && m.clientMessageId === msg.clientMessageId
              ? { ...msg, status: "sent" }
              : m
          );
          // Optimistic was replaced → don't append again
          if (nextMessages.some((m) => m.clientMessageId === msg.clientMessageId && m.id === msg.id)) {
            return { ...s, messages: nextMessages };
          }
        }
        const next = [...nextMessages, msg].slice(-MAX_MESSAGES);
        const isFromMe = msg.senderId === playerId;
        const newUnread = !isOpen && !isFromMe ? s.unreadCount + 1 : s.unreadCount;
        return { messages: next, unreadCount: newUnread };
      });
    };

    const onTyping = (data) => {
      if (data.playerId === get().playerId) return;
      set((s) => {
        const exists = s.typingUsers.find((u) => u.playerId === data.playerId);
        if (data.isTyping) {
          if (exists) return s;
          return { typingUsers: [...s.typingUsers, { playerId: data.playerId, playerName: data.playerName }] };
        }
        return { typingUsers: s.typingUsers.filter((u) => u.playerId !== data.playerId) };
      });
    };

    // Clean old listeners
    socket.off(SOCKET_EVENTS.CHAT_MESSAGE, get()._onMessage);
    socket.off(SOCKET_EVENTS.CHAT_TYPING, get()._onTyping);

    socket.on(SOCKET_EVENTS.CHAT_MESSAGE, onMessage);
    socket.on(SOCKET_EVENTS.CHAT_TYPING, onTyping);

    set({ _onMessage: onMessage, _onTyping: onTyping });
  },
}));
