import { useCallback, useEffect, useRef, useState } from "react";
import { gameService, walletService, notificationService, ticketService, gameProgressService, homeService } from "../services/api.js";
import { taskService } from "../services/taskService.js";
import { useTemplates, seedTemplates, fetchTemplates } from "../lib/hooks.js";
import { seedPet } from "../pet/petApi.js";
import { subscribeWallet } from "../lib/coinWallet.js";
import { requestNotificationPermission } from "../firebase/messaging.js";
import { peekHomeData, resolveHomeData } from "../lib/homeCatalogCache.js";

/** Nạp toàn bộ dữ liệu trang chủ (games, ví, quà ngày, nhiệm vụ, tiến độ). */
export default function useHomeData(userAuth) {
  const [games, setGames] = useState(null);
  const [error, setError] = useState(null);
  const [userCoins, setUserCoins] = useState(0);
  const [userStars, setUserStars] = useState(0);
  // Ví đã nạp xong chưa — trước đây số xu/sao hiện "0" ngay khi mở trang rồi
  // mới nhảy về số thật (audit 2026-11-02); nay hiện dấu chờ tới khi có dữ liệu.
  const [walletLoaded, setWalletLoaded] = useState(false);
  const walletLoadedRef = useRef(false);
  const markWalletLoaded = () => { walletLoadedRef.current = true; setWalletLoaded(true); };
  const [gift, setGift] = useState(null);
  // Dữ liệu trang chủ đã đối chiếu cache: null = đang tải (các hook con
  // nhận seed "__pending__" để chờ, không gọi API riêng trùng), false =
  // /api/home lỗi → quay về gọi lẻ từng mục như trước. /api/home chỉ trả
  // updatedAt/versions; chi tiết nằm ở localStorage + API riêng từng nhóm.
  const [homeData, setHomeData] = useState(null);
  const homeSeed = (value) => (homeData === null ? "__pending__" : homeData === false ? undefined : value);
  const templates = useTemplates(undefined, { defer: true });
  const [dailyTasks, setDailyTasks] = useState(null);
  // Tiến độ chơi của bé (GET /users/me/games) cho rail "Chơi tiếp":
  // null = chưa tải xong hoặc tải lỗi → ẩn rail, không vỡ trang.
  const [recentProgress, setRecentProgress] = useState(null);

  const loadGames = async () => {
    setGames(null); setError(null);
    try {
      setGames(await gameService.list({ status: "published" }));
    } catch (e) {
      setError(e.message);
    }
  };
  // Mọi nhóm trang chủ: cache localStorage + version từ /api/home
  // (lib/homeCatalogCache.js), chỉ gọi API riêng nhóm nào version lệch.

  const loadTasks = async () => {
    if (!userAuth?.user) { setDailyTasks([]); return; }
    try {
      const data = await taskService.getTasks("DAILY");
      setDailyTasks(data?.tasks || []);
    } catch { setDailyTasks([]); }
  };

  // ── Trang chủ (Nguyên chốt 28/12/2026): GET /api/home chỉ trả
  // updatedAt/checkedAt + versions từng nhóm, không notifications/chi
  // tiết. Hiện cache localStorage ngay; nhóm nào version khớp dùng cache,
  // lệch mới gọi API GET riêng của nhóm đó. Thông báo chuông/banner gọi
  // /api/notifications riêng (useHomeNotifications), điểm danh + quà ngày
  // API riêng chỉ học sinh. /home lỗi → homeData=false, gọi lẻ dự phòng.

  const applyDailyGift = async (res) => {
    if (typeof res?.stars === "number") setUserStars((prev) => Math.max(prev, res.stars));
    // claimed=true = đã nhận hôm nay (hoặc admin) → KHÔNG hiện hộp quà.
    // claimed=false kèm amount = vừa nhận xong → mở modal.
    if (res?.claimed === false && Number(res?.amount) > 0) {
      const rewardTypes = ['stars', 'coins', 'tickets'];
      const randomType = rewardTypes[Math.floor(Math.random() * rewardTypes.length)];
      const rewardAmounts = {
        stars: res.amount || 5,
        coins: Math.floor(Math.random() * 20) + 10,
        tickets: 1,
      };
      if (randomType === 'coins') {
        try {
          const w = await walletService.addCoins(rewardAmounts.coins);
          if (typeof w?.coins === "number") setUserCoins(w.coins);
        } catch (e) {
          console.error("[DailyGift] Failed to add coins:", e);
        }
      } else if (randomType === 'tickets') {
        try {
          await ticketService.add(rewardAmounts.tickets);
        } catch (e) {
          console.error("[DailyGift] Failed to add tickets:", e);
        }
      }
      setGift({ type: randomType, amount: rewardAmounts[randomType], total: res.stars || 0 });
    }
  };

  useEffect(() => {
    let cancelled = false;
    const user = userAuth?.user || null;

    // Hiện ngay dữ liệu đã cache (nếu có) trong lúc chờ /api/home đối
    // chiếu version — mở lại trang chủ không trắng danh sách/số liệu.
    const peeked = peekHomeData(user);
    const applyResolved = (resolved, meta = {}) => {
      if (cancelled) return;
      if (Array.isArray(resolved.games)) setGames(resolved.games);
      if (Array.isArray(resolved.templates)) seedTemplates(resolved.templates);
      if (resolved.pet) seedPet(resolved.pet);
      if (resolved.dailyTasks) setDailyTasks(resolved.dailyTasks.tasks || []);
      if (resolved.wallet && typeof resolved.wallet.coins === "number") {
        setUserCoins(resolved.wallet.coins);
        // Quà ngày gọi song song có thể đã cộng sao trước: giữ số lớn hơn.
        setUserStars((prev) => Math.max(prev, typeof resolved.wallet.stars === "number" ? resolved.wallet.stars : 0));
        markWalletLoaded();
      }
      if (Array.isArray(resolved.recentProgress)) setRecentProgress(resolved.recentProgress);
      setHomeData({ ...resolved, updatedAt: meta.updatedAt || null, checkedAt: meta.checkedAt || null });
    };
    if (peeked.games) setGames(peeked.games);
    if (peeked.templates) seedTemplates(peeked.templates);
    if (user && Object.values(peeked).some((v) => v != null)) {
      // Chỉ hiện cache của đúng user này; /api/home về sẽ đối chiếu lại.
      applyResolved({
        ...peeked,
        games: peeked.games || [], templates: peeked.templates || [],
        plantTypes: peeked.plantTypes || [], recentProgress: peeked.recentProgress || [],
        events: peeked.events || [], dueReminders: peeked.dueReminders || [],
        chatUnread: peeked.chatUnread ?? 0,
      });
    }

    // Đối chiếu versions → dữ liệu từng nhóm; backend cũ trả thẳng chi
    // tiết thì dùng luôn (tương thích lúc deploy, bản mới không còn).
    const applyHome = async (data) => {
      if (Array.isArray(data?.games) || Array.isArray(data?.templates) || data?.wallet) {
        const resolved = { ...peeked, ...data };
        applyResolved(resolved, data);
        return resolved;
      }
      const resolved = await resolveHomeData(data?.versions, user);
      applyResolved(resolved, data);
      return resolved;
    };

    if (!user) {
      setDailyTasks([]);
      setHomeData(null);
      homeService.get()
        .then(async (data) => {
          if (cancelled) return;
          await applyHome(data);
        })
        .catch(() => {
          if (cancelled) return;
          setHomeData(false);
          if (!peeked.games) loadGames();
          if (!peeked.templates) fetchTemplates().catch(() => {});
        });
      // Khách / vừa đăng xuất: xoá số ví của tài khoản trước khỏi state.
      setUserCoins(0);
      setUserStars(0);
      walletLoadedRef.current = false;
      setWalletLoaded(false);
      return () => { cancelled = true; };
    }

    if (!Object.values(peeked).some((v) => v != null)) {
      walletLoadedRef.current = false;
      setWalletLoaded(false);
      setHomeData(null);
    }

    // Quà hằng ngày: API riêng, CHỈ học sinh, song song với /api/home.
    if (user.role === "student") {
      walletService.claimDailyGift()
        .then((res) => { if (!cancelled) applyDailyGift(res); })
        .catch(() => {});
    }

    homeService.get()
      .then(async (data) => {
        if (cancelled) return;
        const resolved = await applyHome(data);
        // Ví lỗi/không có trong cache mà version cũng không lấy được:
        // gọi thẳng API ví như trước để header không kẹt dấu chờ.
        if (!resolved?.wallet || typeof resolved.wallet.coins !== "number") {
          walletService.get().then((w) => {
            if (cancelled || typeof w?.coins !== "number") return;
            setUserCoins(w.coins);
            setUserStars((prev) => Math.max(prev, typeof w.stars === "number" ? w.stars : 0));
            markWalletLoaded();
          }).catch(() => {});
        }
      })
      .catch(() => {
        if (cancelled) return;
        // Dự phòng: gọi lẻ từng mục như trước; catalog cache vẫn giữ.
        setHomeData(false);
        if (!peeked.games) loadGames();
        if (!peeked.templates) fetchTemplates().catch(() => {});
        loadTasks();
        walletService.get().then(w => { if (typeof w?.coins === "number") { setUserCoins(w.coins); setUserStars((prev) => Math.max(prev, typeof w.stars === "number" ? w.stars : 0)); markWalletLoaded(); } }).catch(() => {});
        gameProgressService.listGames()
          .then((list) => { if (!cancelled) setRecentProgress(Array.isArray(list) ? list : []); })
          .catch(() => { if (!cancelled) setRecentProgress(null); });
      });

    // Register FCM token if permission is already granted
    if (typeof window !== "undefined" && "Notification" in window && Notification.permission === "granted") {
      requestNotificationPermission().then((token) => {
        if (token) notificationService.registerDevice(token, "WEB").catch(() => { });
      }).catch(() => { });
    }
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userAuth?.user]);

  // Số xu đổi khi chơi game offline (ví ở src/lib/coinWallet.js) → trang chủ
  // cập nhật luôn, không phải tải lại. Chỉ nghe khi ĐÃ đăng nhập: cache ví
  // local vẫn giữ số của tài khoản trước, nếu khách cũng nghe thì số cũ sẽ
  // tự hiện lại trên header sau khi đăng xuất (vd sự kiện "online" kích
  // sync → notify). Đăng xuất → effect cleanup tự huỷ đăng ký nghe.
  useEffect(() => {
    if (!userAuth?.user) return;
    return subscribeWallet((w) => { if (w.updatedAt > 0) setUserCoins(w.coins); });
  }, [userAuth?.user]);

  // Tiến độ chơi cho rail "Chơi tiếp" là nhóm recentProgress (cache +
  // API riêng /users/me/games khi version lệch); đăng xuất không cần xoá
  // state: continueCards tự đóng cổng theo userAuth.

  const updateCoins = useCallback((coins) => {
    setUserCoins(coins);
    if (walletLoadedRef.current) setWalletLoaded(true);
  }, []);

  return {
    games, error, loadGames, templates, homeData, homeSeed, loadTasks, dailyTasks, recentProgress,
    userCoins, userStars, walletLoaded, updateCoins, gift, setGift,
  };
}
