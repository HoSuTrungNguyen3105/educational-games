import { useCallback, useEffect, useRef, useState } from "react";
import { gameService, walletService, notificationService, ticketService, gameProgressService, homeService } from "../services/api.js";
import { taskService } from "../services/taskService.js";
import { useTemplates, seedTemplates, fetchTemplates } from "../lib/hooks.js";
import { seedPet } from "../pet/petApi.js";
import { subscribeWallet } from "../lib/coinWallet.js";
import { requestNotificationPermission } from "../firebase/messaging.js";
import { peekHomeCatalog, resolveHomeCatalog } from "../lib/homeCatalogCache.js";

/** Nạp toàn bộ dữ liệu trang chủ (games, ví, quà ngày, nhiệm vụ, tiến độ). */
export default function useHomeData(userAuth, { setNotifications, setBannerNotifications, loadNotifications }) {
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
  // Dữ liệu gộp trang chủ (/api/home): null = đang tải (các hook con nhận
  // seed "__pending__" để chờ, không gọi API riêng), false = API gộp lỗi
  // (backend cũ) → quay về gọi lẻ từng mục như trước.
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
  // games/templates/plantTypes: cache localStorage + version từ /api/home
  // (lib/homeCatalogCache.js), chỉ gọi API nhóm nào version lệch.

  const loadTasks = async () => {
    if (!userAuth?.user) { setDailyTasks([]); return; }
    try {
      const data = await taskService.getTasks("DAILY");
      setDailyTasks(data?.tasks || []);
    } catch { setDailyTasks([]); }
  };

  // ── Trang chủ (Nguyên chốt 28/12/2026): GET /api/home chỉ trả dữ liệu
  // nhẹ theo user + versions games/templates/plantTypes. Nhóm nào version
  // khớp localStorage thì dùng cache, lệch mới gọi /home/catalog/<group>.
  // Điểm danh + quà ngày gọi API riêng, chỉ học sinh. /home lỗi →
  // homeData=false, quay về gọi lẻ như trước (cache catalog vẫn hiện).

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

    // Hiện ngay catalog đã cache (nếu có) trong lúc chờ /api/home đối
    // chiếu version — mở lại trang chủ không trắng danh sách game.
    const peeked = peekHomeCatalog(user);
    if (peeked.games) setGames(peeked.games);
    if (peeked.templates) seedTemplates(peeked.templates);

    // Đối chiếu versions → dữ liệu catalog; backend cũ trả thẳng mảng
    // games/templates/plantTypes thì dùng luôn (tương thích lúc deploy).
    const applyCatalog = async (data) => {
      if (Array.isArray(data?.games) || Array.isArray(data?.templates)) {
        if (Array.isArray(data.games)) setGames(data.games);
        if (Array.isArray(data.templates)) seedTemplates(data.templates);
        return { games: data.games, templates: data.templates, plantTypes: data.plantTypes };
      }
      const catalog = await resolveHomeCatalog(data?.versions, user);
      if (cancelled) return catalog;
      setGames(catalog.games);
      seedTemplates(catalog.templates);
      return catalog;
    };

    if (!user) {
      setDailyTasks([]);
      setHomeData(null);
      homeService.get()
        .then(async (data) => {
          if (cancelled) return;
          const catalog = await applyCatalog(data);
          if (cancelled) return;
          setHomeData({ ...(data || {}), ...catalog });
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

    walletLoadedRef.current = false;
    setWalletLoaded(false);
    setHomeData(null);

    // Quà hằng ngày: API riêng, CHỈ học sinh, song song với /api/home.
    if (user.role === "student") {
      walletService.claimDailyGift()
        .then((res) => { if (!cancelled) applyDailyGift(res); })
        .catch(() => {});
    }

    homeService.get()
      .then(async (data) => {
        if (cancelled) return;
        seedPet(data?.pet);
        setNotifications(Array.isArray(data?.notifications) ? data.notifications : []);
        notificationService.listBanner().then((b) => setBannerNotifications(Array.isArray(b) ? b : [])).catch(() => {});
        setDailyTasks(data?.dailyTasks?.tasks || []);
        if (data?.wallet && typeof data.wallet.coins === "number") {
          setUserCoins(data.wallet.coins);
          // Quà ngày gọi song song có thể đã cộng sao trước: giữ số lớn hơn.
          setUserStars((prev) => Math.max(prev, typeof data.wallet.stars === "number" ? data.wallet.stars : 0));
          markWalletLoaded();
        } else {
          walletService.get().then((w) => {
            if (cancelled || typeof w?.coins !== "number") return;
            setUserCoins(w.coins);
            setUserStars((prev) => Math.max(prev, typeof w.stars === "number" ? w.stars : 0));
            markWalletLoaded();
          }).catch(() => {});
        }
        setRecentProgress(Array.isArray(data?.recentProgress) ? data.recentProgress : null);
        // Hiện phần nhẹ + catalog cache ngay, catalog mới về thì cập nhật.
        setHomeData({ ...(data || {}), games: peeked.games || [], templates: peeked.templates || [], plantTypes: peeked.plantTypes || [] });
        const catalog = await applyCatalog(data);
        if (cancelled) return;
        setHomeData({ ...(data || {}), ...catalog });
      })
      .catch(() => {
        if (cancelled) return;
        // Dự phòng: gọi lẻ từng mục như trước; catalog cache vẫn giữ.
        setHomeData(false);
        if (!peeked.games) loadGames();
        if (!peeked.templates) fetchTemplates().catch(() => {});
        loadNotifications();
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

  // Tiến độ chơi cho rail "Chơi tiếp" nằm trong /api/home (recentProgress);
  // đăng xuất không cần xoá state: continueCards tự đóng cổng theo userAuth.

  const updateCoins = useCallback((coins) => {
    setUserCoins(coins);
    if (walletLoadedRef.current) setWalletLoaded(true);
  }, []);

  return {
    games, error, loadGames, templates, homeData, homeSeed, loadTasks, dailyTasks, recentProgress,
    userCoins, userStars, walletLoaded, updateCoins, gift, setGift,
  };
}
