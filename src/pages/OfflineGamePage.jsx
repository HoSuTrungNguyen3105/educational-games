import { useEffect, useMemo, useRef, useState, useCallback } from "react";
import { CircleHelp, Gamepad2, WifiOff, Lock } from "lucide-react";
import { navigate } from "../lib/router.js";
import { canAccessAgeRestrictedContent, findOfflineGame, isAgeRestrictedOfflineGame, isParentHiddenOfflineGame, makeFallbackMeta, resolveOfflineId } from "../games/offline/games-src/manifest.js";
import { useGameVersion } from "../hooks/useGameVersion.js";
import { gameCache } from "../lib/gameCache.js";
import { addCoins, loadWallet, readWallet, subscribeWallet } from "../lib/coinWallet.js";
import { startGameSync, endGameSync, noteGameStorageKey } from "../lib/offlineGameSync.js";
import { gameDataService } from "../services/gameDataService.js";
import { trackTaskEvent } from "../services/taskService.js";
import { gameProgressService } from "../services/api.js";
import { API_BASE } from "../services/api.js";
import { Loader } from "../components/ui";
import { hasUserPermission } from "../config/roles.js";
import TOKENS_CSS from "../games/offline/lib/tokens.css?raw";

/**
 * MỖI GAME = MỘT FILE HTML trong src/games/offline/.
 *
 * Dùng `import.meta.glob` để Vite tự quét toàn bộ folder lúc build.
 * Nhờ vậy chỉ cần COPY FILE .html vào src/games/offline/ là chơi được,
 * KHÔNG phải khai báo import/key/route thủ công như trước.
 *
 * ⚠ Phải dùng `query: '?raw'` chứ KHÔNG viết `*.html?raw` trong pattern —
 *   Vite KHÔNG xử lý query string nằm trong glob, nên pattern đó khớp 0 file
 *   và mọi game sẽ biến mất trong bundle mà build vẫn báo thành công.
 *
 * KHÔNG dùng `eager: true`: mỗi game thành một chunk riêng, chỉ tải + parse
 * khi mở đúng game đó. Trước đây cả 43 game bị nhồi vào một chunk ~2,4MB —
 * mở game nào cũng phải tải/parse tất cả, và sửa 1 game làm mất cache cả cụm.
 * Workbox vẫn precache toàn bộ chunk game (vite.config.js) nên chính sách
 * chơi offline không đổi: game chưa từng mở vẫn chơi được khi mất mạng.
 *
 * Bổ sung: `npm run games:sync` sẽ bổ sung metadata (tên/emoji/màu) vào manifest
 * để game mới hiện đẹp trên trang chủ.
 */
const OFFLINE_HTML_LOADERS = import.meta.glob("../games/offline/*.html", {
  query: "?raw",
  import: "default",
});

/**
 * id = tên file bỏ đuôi .html, ví dụ "night-strike.html" → "night-strike",
 * giá trị là hàm tải chunk của game đó: `() => Promise<string>`.
 * Khoá được chuẩn hoá về chữ thường: tên file lỡ viết hoa (vd "Labyrinth.html")
 * vẫn tra được bằng id thường trong manifest — tránh lỗi "Không tìm thấy game"
 * trên hệ thống file phân biệt hoa/thường (Linux).
 */
const HTML_LOADERS_BY_ID = Object.fromEntries(
  Object.entries(OFFLINE_HTML_LOADERS).map(([path, load]) => [
    path.split("/").pop().replace(/\.html$/, "").toLowerCase(),
    load,
  ])
);

/**
 * Game dạng FOLDER riêng (Nguyên chốt 30/12): Công Viên Parkour nằm ở
 * src/games/offline/congvienparkour/parkour/ gồm index.html + style.css +
 * game.js + three.min.js. Iframe srcdoc không nạp được file tương đối nên
 * lúc mở game mới tải các chunk này (lazy, không vào bundle đầu) rồi nội
 * tuyến CSS/JS vào index.html thành một HTML tự chứa như game file đơn.
 */
const PARKOUR_FOLDER_LOADERS = import.meta.glob(
  "../games/offline/congvienparkour/parkour/*.{html,css,js}",
  { query: "?raw", import: "default" }
);

async function loadParkourFolderHtml() {
  const byName = {};
  await Promise.all(Object.entries(PARKOUR_FOLDER_LOADERS).map(async ([path, load]) => {
    byName[path.split("/").pop()] = await load();
  }));
  const index = byName["index.html"];
  if (typeof index !== "string") throw new Error("thiếu index.html parkour");
  const inlineJs = (code) => String(code || "").replace(/<\/script/gi, "<\\/script");
  return index
    .replace(/<link[^>]*href="style\.css"[^>]*>/i, () => `<style>${byName["style.css"] || ""}</style>`)
    .replace(/<script[^>]*src="three\.min\.js"[^>]*><\/script>/i, () => `<script>${inlineJs(byName["three.min.js"])}</script>`)
    .replace(/<script[^>]*src="physics\.js"[^>]*><\/script>/i, () => `<script>${inlineJs(byName["physics.js"])}</script>`)
    .replace(/<script[^>]*src="game\.js"[^>]*><\/script>/i, () => `<script>${inlineJs(byName["game.js"])}</script>`);
}

HTML_LOADERS_BY_ID["congvienparkour"] = loadParkourFolderHtml;

/**
 * Nạp bộ UI dùng chung (lib/tokens.css) vào mọi game — kể cả game viết tay.
 *
 * Tiêm ở ĐẦU <head>, trước <style> của game: game giữ được theme riêng (nếu có
 * tự khai báo --ink/--paper…) nhưng vẫn dùng được biến mới (--card, --gq-*) và
 * có cùng hình dạng nút về / HUD / panel với các game khác.
 *
 * Game chạy trong app (iframe) thì React đã vẽ sẵn nút "← Trang chủ" ở góc
 * trên trái — đúng chỗ game tự đặt nút về của nó nên 2 nút đè lên nhau.
 * Cắm class "gq-embedded" vào <html> của game để:
 *   - ẩn nút về của game (injected `#homeBackBtn`, `.bar > .back` của shell)
 *   - đẩy nội dung sảnh shell (`#app`) xuống dưới nút của app
 *   - nút "chơi lại" dạng `.sq#back` (cargo) dời xuống dưới nút của app
 * Mở file .html trực tiếp (không có iframe) thì không có class → game giữ
 * nguyên nút riêng của nó.
 */
const EMBEDDED_SNIPPET = `<style>html.gq-embedded #homeBackBtn,html.gq-embedded .bar>.back{display:none!important}html.gq-embedded body{padding-top:56px!important;box-sizing:border-box}html.gq-embedded #app{padding-top:8px!important}html.gq-embedded .sq#back{top:64px!important}</style><script>try{if(window.parent&&window.parent!==window)document.documentElement.classList.add("gq-embedded")}catch(e){}</script>`;

/**
 * Cầu "ghi tiến độ NGAY" từ app xuống game.
 *
 * Game giữ trạng thái đang chơi trong biến JS và chỉ ghi localStorage khi có
 * mốc (thắng/thua/tick). App là SPA: bấm "← Trang chủ" chỉ đổi route rồi phá
 * iframe, nên `pagehide`/`visibilitychange` của game KHÔNG chạy → ván dở bay
 * sạch, mở lại mất nhiệm vụ đã làm.
 *
 * Vì vậy trước khi rời trang, app postMessage `{type:"gq:flush"}`; game nào
 * đăng ký `window.__gqFlush = fn` hoặc `addEventListener("gq:flush", fn)` sẽ
 * ghi checkpoint ngay, app chờ game xác nhận (tối đa 250ms) mới navigate.
 * Game không đăng ký vẫn an toàn: snapshot localStorage hiện có vẫn được sync.
 */
const FLUSH_BRIDGE = `<script>(function(){window.addEventListener("message",function(ev){var d=ev.data;if(!d||d.type!=="gq:flush")return;try{if(typeof window.__gqFlush==="function")window.__gqFlush();}catch(e){}try{window.dispatchEvent(new CustomEvent("gq:flush"));}catch(e){}try{document.dispatchEvent(new CustomEvent("gq:flush"));}catch(e){}try{ev.source&&ev.source.postMessage({type:"gq:flushed"},"*");}catch(e){}});})();</script>`;

/**
 * Cầu bắt localStorage của GAME (iframe srcdoc = realm JS riêng).
 *
 * Patch Storage.prototype ở host KHÔNG bắt được write của iframe: mỗi realm có
 * Storage.prototype riêng. Đoạn script này chèn vào <head> của game (chạy
 * trước mọi script game) để patch prototype NGAY TRONG iframe rồi báo key về
 * host. Host gọi noteGameStorageKey → offlineGameSync xếp snapshot đẩy lên API.
 * Nhờ vậy tiến trình mọi game offline tự lưu vào tài khoản, đăng nhập máy khác
 * vẫn chơi tiếp. Key của app (edu_, gq_, pwa-) bị lọc ở noteWrite.
 */
/**
 * Cầu chuyển phím từ trang cha vào game: iframe chưa được focus thì WASD
 * lần đầu bị trang cha nuốt (phải click 2-3 lần mới nhận), trong khi mũi
 * tên vẫn có vẻ nhận. Trang cha forward keydown/keyup qua postMessage,
 * cầu này phát lại KeyboardEvent trong iframe để game nhận ngay lần đầu.
 */
const KEY_BRIDGE = `<script>(function(){window.addEventListener("message",function(ev){var d=ev.data;if(!d||d.type!=="gq:key")return;try{var e=new KeyboardEvent(d.eventType,{code:d.code||"",key:d.key||"",repeat:!!d.repeat,bubbles:true,cancelable:true});(document.body||document).dispatchEvent(e);}catch(err){}});})();</script>`;

const STORAGE_BRIDGE = `<script>(function(){try{var P=Storage.prototype,set=P.setItem,del=P.removeItem;function tell(k){try{if(window.parent&&window.parent!==window)window.parent.postMessage({type:"gq:storage",key:String(k)},"*");}catch(e){}}P.setItem=function(k,v){set.call(this,k,v);tell(k);};P.removeItem=function(k){del.call(this,k);tell(k);};}catch(e){}})();</script>`;

/**
 * Địa chỉ API cho game offline.
 *
 * Game nào cần dữ liệu trên máy chủ (plantvsanimal lấy cấu hình JSON do trang
 * quản trị lưu) đọc `window.EG_API_BASE`, KHÔNG hard-code URL — production đổi
 * domain thì chỉ đổi chỗ này. Mở file .html trực tiếp thì không có biến đó và
 * game tự chạy offline.
 */
const API_BASE_SNIPPET = `<script>window.EG_API_BASE=${JSON.stringify(API_BASE)};</script>`;

/**
 * Gốc tài nguyên tĩnh của app. Game tham chiếu ảnh trong public/ bằng đường
 * dẫn TƯƠNG ĐỐI (vd cubemew: `src="edu_character.png"`). Trong iframe srcdoc,
 * URL tương đối được tính theo URL trang cha — chỉ đúng khi route nằm ngay
 * gốc app. Chèn <base href=BASE_URL> để ảnh luôn trỏ về public/ dù đang ở
 * `/#/offline/<id>` hay route lồng nhau. Chỉ chèn khi game thật sự có đường
 * dẫn tương đối, để không đổi hành vi của các game còn lại.
 */
const BASE_SNIPPET = `<base href="${import.meta.env.BASE_URL || "/"}">`;
const HAS_RELATIVE_ASSET = /(?:src|href)="(?!https?:|data:|#|\/)[^"]+"/i;

function injectGameUi(html) {
  const tokens = `<style id="gq-tokens">${TOKENS_CSS}</style>`;
  const bridge = `${API_BASE_SNIPPET}${EMBEDDED_SNIPPET}${FLUSH_BRIDGE}${KEY_BRIDGE}`;
  const headExtra = `${HAS_RELATIVE_ASSET.test(html) ? BASE_SNIPPET : ""}${tokens}${STORAGE_BRIDGE}`;
  const withTokens = /<head[^>]*>/i.test(html)
    ? html.replace(/<head[^>]*>/i, (m) => `${m}${headExtra}`)
    : `${headExtra}${html}`;
  return /<\/body>/i.test(withTokens)
    ? withTokens.replace(/<\/body>/i, () => `${bridge}</body>`)
    : withTokens + bridge;
}


/* 5 truyện trinh thám (Truyện tương tác): trên mobile nút quay về phải
 * thật rõ, không lẫn vào HUD tối của truyện (Nguyên 23/12). */
const STORY_IDS = new Set([
  "dem-tim-manh-ghep", "tin-nhan-2359", "mua-pho-co",
  "mua-pho-co-2", "vu-an-trang-vien-kuroda",
]);

/** Trang chơi 1 game offline — dùng chung cho mọi game trong thư mục offline. */
export default function OfflineGamePage({ gameId: rawGameId, userAuth }) {
  const iframeRef = useRef(null);
  // id cũ (Excel, GenshinUIReplica, COIPhongLinh…) → id hiện tại của file HTML.
  const gameId = resolveOfflineId(rawGameId);
  const isSchoolMissionRedirect =
    gameId === "School_mission" || gameId === "school-mission";
  const ageRestrictedBlocked = isAgeRestrictedOfflineGame(gameId)
    && !canAccessAgeRestrictedContent(userAuth?.user);

  // Link cũ /offline/School_mission → chuyển sang game nhập vai
  useEffect(() => {
    if (isSchoolMissionRedirect) navigate("/school-mission");
  }, [isSchoolMissionRedirect]);

  const loadHtml = isSchoolMissionRedirect
    ? undefined
    : HTML_LOADERS_BY_ID[String(gameId || "").toLowerCase()];
  // HTML của game tải bất đồng bộ. State ghi kèm id của game mà nó thuộc về:
  // khi đổi game, HTML của game trước không bao giờ bị render nhầm trong lúc
  // chờ chunk của game mới, và trạng thái lỗi cũng không rò sang game khác.
  const [htmlState, setHtmlState] = useState({ id: null, html: null, failed: false });

  useEffect(() => {
    if (!loadHtml || ageRestrictedBlocked) return undefined;
    let cancelled = false;
    loadHtml()
      .then((mod) => {
        if (cancelled) return;
        const text = typeof mod === "string" ? mod : mod?.default;
        setHtmlState(
          typeof text === "string"
            ? { id: gameId, html: text, failed: false }
            : { id: gameId, html: null, failed: true }
        );
      })
      .catch(() => {
        if (!cancelled) setHtmlState({ id: gameId, html: null, failed: true });
      });
    return () => {
      cancelled = true;
    };
  }, [gameId, loadHtml, ageRestrictedBlocked]);

  const htmlReady = htmlState.id === gameId && htmlState.html != null;
  const currentHtml = htmlReady ? htmlState.html : null;
  const htmlFailed = htmlState.id === gameId && htmlState.failed;
  const [showUpdateNotification, setShowUpdateNotification] = useState(false);
  // undefined = chưa đọc xong IndexedDB; số = version đang cache cho game này
  const [cachedVersion, setCachedVersion] = useState(undefined);
  const [offlineInfo, setOfflineInfo] = useState(null);
  const [syncedFor, setSyncedFor] = useState(null);
  const gameDataRef = useRef(null);
  const pushDataRef = useRef(null);

  /** Gửi số xu hiện có vào game (chỉ dùng iframeRef nên an toàn khi gọi sớm). */
  const postWallet = (wallet) => {
    const win = iframeRef.current?.contentWindow;
    if (win) win.postMessage({ type: "gq:wallet", ...wallet, online: navigator.onLine }, "*");
  };

  // Focus iframe ngay khi game sẵn sàng + forward phím từ trang cha vào
  // game khi focus đang ở ngoài iframe (WASD lần đầu không bị nuốt).
  // Iframe đã focus thì trang cha không nhận phím nên không bị trùng.
  // Không nuốt phím khi đang nhập liệu / tổ hợp Ctrl-Meta-Alt.
  useEffect(() => {
    const onKey = (event) => {
      const t = event.target;
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (t && (t.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(t.tagName))) return;
      const win = iframeRef.current?.contentWindow;
      if (!win) return;
      if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(event.code)) event.preventDefault();
      win.postMessage({ type: "gq:key", eventType: event.type, code: event.code, key: event.key, repeat: event.repeat }, "*");
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("keyup", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("keyup", onKey);
    };
  }, []);

  /**
   * Bảo game ghi checkpoint ngay, chờ game xác nhận (tối đa 250ms).
   * Sau đó cleanup của effect sync mới chụp snapshot localStorage → tiến độ
   * vừa ghi nằm trong bản lưu, mở lại game là khôi phục được.
   */
  const flushGameSave = useCallback(
    () =>
      new Promise((resolve) => {
        const win = iframeRef.current?.contentWindow;
        if (!win) return resolve();
        let done = false;
        const finish = () => {
          if (done) return;
          done = true;
          window.removeEventListener("message", onAck);
          clearTimeout(timer);
          resolve();
        };
        function onAck(event) {
          if (event.source === win && event.data?.type === "gq:flushed") finish();
        }
        window.addEventListener("message", onAck);
        const timer = setTimeout(finish, 250);
        try {
          win.postMessage({ type: "gq:flush" }, "*");
        } catch {
          finish();
        }
      }),
    []
  );

  /** Đường thoát duy nhất của trang game: lưu xong mới về trang chủ. */
  const leaveGame = useCallback(() => {
    flushGameSave().then(() => navigate("/"));
  }, [flushGameSave]);

  // Manifest giữ tên/emoji/màu đẹp. Nếu game mới chưa có trong manifest thì
  // tự dựng metadata từ <title> trong file để vẫn chơi được ngay.
  const meta = useMemo(() => {
    if (!currentHtml) return null;
    return findOfflineGame(gameId) || makeFallbackMeta(gameId, currentHtml);
  }, [gameId, currentHtml]);

  // Sync save với API phải XONG trước khi iframe chạy — game đọc localStorage
  // ngay lúc boot, khôi phục trễ thì tiến độ server ghi đè mất lượt chơi local.
  // Sync chạy theo gameId, KHÔNG chờ HTML tải xong — hai việc độc lập nhau,
  // iframe chỉ render khi cả hai cùng xong (cổng chờ ở phần render). Tên game
  // chỉ là nhãn của phiên sync nên lấy thẳng từ manifest (ổn định theo gameId)
  // để effect không chạy lại khi HTML về.
  useEffect(() => {
    if (!loadHtml || ageRestrictedBlocked) return undefined;
    let cancelled = false;
    startGameSync(gameId, findOfflineGame(gameId)?.name).finally(() => {
      if (!cancelled) setSyncedFor(gameId);
    });
    return () => {
      cancelled = true;
      endGameSync();
    };
  }, [gameId, loadHtml, ageRestrictedBlocked]);

  // Chỉ render iframe khi save của game này đã sync xong VÀ HTML đã tải về.
  const saveReady = syncedFor === gameId;

  // Ghi lượt chơi offline vào nhiệm vụ/báo cáo phụ huynh: trước đây game
  // offline chỉ lưu localStorage nên chơi xong báo cáo hôm nay vẫn 0.
  // Một lần cho mỗi lần mở game (ref theo gameId), chỉ khi đã đăng nhập.
  const recordedPlayRef = useRef(null);
  useEffect(() => {
    if (ageRestrictedBlocked || !htmlReady || !userAuth?.user || recordedPlayRef.current === gameId) return;
    recordedPlayRef.current = gameId;
    trackTaskEvent("GAME_PLAYED", { gameId }).catch(() => {});
    gameProgressService.incrementPlay(`offline:${gameId}`).catch(() => {});
  }, [ageRestrictedBlocked, htmlReady, gameId, userAuth?.user]);
  const gameReady = saveReady && htmlReady;

  // So sánh version server với bản đang cache (không phải meta tĩnh) để
  // banner "Có phiên bản mới" chỉ hiện đúng khi thật sự có bản chưa tải.
  const { hasUpdate, checkForUpdate, markAsUpdated } = useGameVersion(
    meta?.playMode === "offline" && cachedVersion !== undefined ? gameId : null,
    cachedVersion || 0
  );

  // GĐ3: làm ấm cache IndexedDB — mở game khi online thì tải bản mới nhất về
  // lưu sẵn; mất mạng thì chơi tiếp bằng bản đã lưu và báo cho người chơi biết.
  useEffect(() => {
    if (!loadHtml || ageRestrictedBlocked) return;
    let cancelled = false;

    const pushDataToFrame = () => {
      const win = iframeRef.current?.contentWindow;
      if (win && gameDataRef.current) {
        win.postMessage({ type: "gq:gameData", ...gameDataRef.current }, "*");
      }
    };
    pushDataRef.current = pushDataToFrame;

    (async () => {
      const record = await gameCache.getRecord(gameId).catch(() => null);
      if (cancelled) return;
      setCachedVersion(record?.version || 0);
      if (record) {
        gameDataRef.current = { data: record.data, version: record.version };
        pushDataToFrame();
        if (!navigator.onLine) {
          setOfflineInfo({ version: record.version, cachedAt: record.cachedAt });
        }
      }

      if (!navigator.onLine) return;
      try {
        const [data, versionInfo] = await Promise.all([
          gameDataService.getData(gameId),
          gameDataService.getVersion(gameId),
        ]);
        if (cancelled) return;
        if (data) {
          const v = versionInfo?.version || 0;
          await gameCache.save(gameId, data, v).catch(() => {});
          gameDataRef.current = { data, version: v };
          pushDataToFrame();
          setCachedVersion(v);
          setOfflineInfo(null);
        }
      } catch {
        // API lỗi nhưng vẫn còn cache cũ → chơi tiếp, không cần báo lỗi
      }
    })();

    return () => {
      cancelled = true;
      pushDataRef.current = null;
    };
  }, [gameId, loadHtml, ageRestrictedBlocked]);

  useEffect(() => {
    const handleMessage = (event) => {
      if (event.source !== iframeRef.current?.contentWindow) return;
      if (event.data?.type === "quit") leaveGame();
      // Túi tiền = xu tài khoản: game chỉ báo CHÊNH LỆCH, host mới là nơi
      // lưu localStorage và gọi API (xem src/lib/coinWallet.js).
      if (event.data?.type === "gq:walletGet") {
        postWallet(readWallet());
        loadWallet().then(postWallet);
      }
      if (event.data?.type === "gq:walletDelta") {
        postWallet(addCoins(Number(event.data.data?.amount) || 0));
      }
      // Game báo vừa ghi localStorage (xem STORAGE_BRIDGE) → đưa vào hàng đợi
      // sync API. Đây là đường DUY NHẤT bắt được save của game trong iframe.
      if (event.data?.type === "gq:storage") {
        noteGameStorageKey(event.data.key);
      }
      // Tiến độ Trang của bé: game báo save-progress/game-over thì lưu
      // tỉ lệ 0–1 lên API (kết thúc ván = 1), không chỉ lưu localStorage.
      if (event.data?.type === "save-progress" || event.data?.type === "game-over") {
        const d = event.data.data || {};
        const raw = Number(d.progress);
        const ratio = event.data.type === "game-over" && d.progress == null
          ? 1
          : Math.max(0, Math.min(1, Number.isFinite(raw) ? (raw > 1 ? raw / 100 : raw) : 0));
        gameProgressService.upsertGame(`offline:${gameId}`, {
          progress: ratio,
          gameName: findOfflineGame(gameId)?.name || gameId,
        }).catch(() => {});
      }
    };
    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, [leaveGame, gameId]);

  // Mở trang là lấy xu từ API (có mạng) hoặc từ localStorage (mất mạng), rồi
  // đẩy vào iframe. Mỗi lần ví đổi (đổi vì chơi, vì sync API, vì có mạng lại)
  // thì game nhận số mới — game không tự gọi API nên không lo token/spam request.
  useEffect(() => {
    let cancelled = false;
    const refresh = () => loadWallet().then((w) => { if (!cancelled) postWallet(w); });
    const pushCache = () => postWallet(readWallet());
    refresh();
    const off = subscribeWallet(pushCache);
    window.addEventListener("online", refresh);
    window.addEventListener("offline", pushCache);
    return () => {
      cancelled = true;
      off();
      window.removeEventListener("online", refresh);
      window.removeEventListener("offline", pushCache);
    };
  }, []);

  // Hiển thị thông báo cập nhật khi có phiên bản mới
  useEffect(() => {
    if (hasUpdate && meta?.playMode === 'offline') {
      setShowUpdateNotification(true);
    }
  }, [hasUpdate, meta]);

  // Xử lý cập nhật game
  const handleUpdateGame = async () => {
    if (!meta || meta.playMode !== 'offline') return;

    try {
      // Tải bản mới nhất về cache rồi mới reload để lần mở sau chơi bản mới
      const [data, versionInfo] = await Promise.all([
        gameDataService.getData(gameId),
        gameDataService.getVersion(gameId),
      ]);
      if (data) {
        await gameCache.save(gameId, data, versionInfo?.version || 0).catch(() => {});
      }
    } catch (error) {
      console.error('Lỗi cập nhật game:', error);
    }
    markAsUpdated();
    setShowUpdateNotification(false);
    window.location.reload();
  };

  // Cổng phụ huynh: game offline là nhóm game DUY NHẤT phụ huynh được tự
  // chơi (game học tập phải có lời mời của con — cổng ở StudentApp). Quyền
  // gói trong permission `games.playOffline` (trang Phân quyền): phụ huynh
  // không có quyền này thì chặn tại đây, khớp với danh sách ở Góc phụ huynh.
  const parentUser = userAuth?.user;
  if (ageRestrictedBlocked) {
    return (
      <div className="fixed inset-0 grid place-items-center bg-paper">
        <div className="text-center max-w-md px-5">
          <div className="flex justify-center text-ink/25"><Lock className="w-12 h-12" /></div>
          <p className="mt-3 font-display text-lg font-bold text-ink">Nội dung này dành cho lứa tuổi lớn hơn</p>
          <p className="mt-1 text-sm text-ink/60">Truyện/game kinh dị không mở cho học sinh tiểu học. Bé chọn một trò chơi thư giãn khác nhé.</p>
          <button onClick={() => navigate("/")} className="mt-4 rounded-full border-2 border-ink/10 bg-paper2 px-4 py-2 text-sm font-extrabold text-ink/70 shadow-sm hover:bg-ink/5">← Về trang chủ</button>
        </div>
      </div>
    );
  }
  if (parentUser?.role === "parent" && isParentHiddenOfflineGame(gameId)) {
    return (
      <div className="fixed inset-0 grid place-items-center bg-paper">
        <div className="text-center max-w-md px-5">
          <div className="flex justify-center text-ink/25"><Lock className="w-12 h-12" /></div>
          <p className="mt-3 font-display text-lg font-bold text-ink">Game này không mở trong khu phụ huynh</p>
          <p className="mt-1 text-sm text-ink/60">Game kinh dị/trinh thám đã được ẩn khỏi mục Chơi cùng con. Bố/mẹ chọn game thư giãn khác nhé.</p>
          <button onClick={() => navigate("/parent/play")} className="mt-4 rounded-full border-2 border-ink/10 bg-paper2 px-4 py-2 text-sm font-extrabold text-ink/70 shadow-sm hover:bg-ink/5">← Về Chơi cùng con</button>
        </div>
      </div>
    );
  }
  if (parentUser?.role === "parent" && !hasUserPermission(parentUser, "games.playOffline")) {
    return (
      <div className="fixed inset-0 grid place-items-center bg-paper">
        <div className="text-center max-w-md px-5">
          <div className="flex justify-center text-ink/25"><Lock className="w-12 h-12" /></div>
          <p className="mt-3 font-display text-lg font-bold text-ink">Game offline đang khoá</p>
          <p className="mt-1 text-sm text-ink/60">
            Tài khoản phụ huynh hiện chưa được cấp quyền chơi game offline. Bố/mẹ vẫn xem được
            báo cáo học tập của con ở Góc phụ huynh; game học tập chỉ vào được khi bé mời chơi cùng.
          </p>
          <button
            onClick={() => navigate("/parent")}
            className="mt-4 rounded-full border-2 border-ink/10 bg-paper2 px-4 py-2 text-sm font-extrabold text-ink/70 shadow-sm hover:bg-ink/5"
          >
            ← Về Góc phụ huynh
          </button>
        </div>
      </div>
    );
  }

  if (isSchoolMissionRedirect) {
    return (
      <div className="fixed inset-0 grid place-items-center bg-paper">
        <Loader label="Đang mở Trường Vui Vẻ..." />
      </div>
    );
  }

  if (!loadHtml) {
    return (
      <div className="fixed inset-0 grid place-items-center bg-paper">
        <div className="text-center max-w-md px-5">
          <div className="flex justify-center text-ink/25"><CircleHelp className="w-12 h-12" /></div>
          <p className="mt-3 font-display text-lg font-bold text-ink">Không tìm thấy game</p>
          <p className="mt-1 text-sm text-ink/60">id: {String(gameId || "(rỗng)")}</p>
          <p className="mt-3 text-xs text-ink/45">
            Kiểm tra file <code className="rounded bg-black/5 px-1.5 py-0.5">
              src/games/offline/{String(gameId)}.html
            </code>{" "}
            có tồn tại không. Nếu vừa thêm file, hãy tải lại trang (F5).
          </p>
          <button
            onClick={() => navigate("/")}
            className="mt-4 rounded-full border-2 border-ink/10 bg-paper2 px-4 py-2 text-sm font-extrabold text-ink/70 shadow-sm hover:bg-ink/5"
          >
            ← Về trang chủ
          </button>
        </div>
      </div>
    );
  }

  if (htmlFailed) {
    return (
      <div className="fixed inset-0 grid place-items-center bg-paper">
        <div className="text-center max-w-md px-5">
          <div className="flex justify-center text-ink/25"><CircleHelp className="w-12 h-12" /></div>
          <p className="mt-3 font-display text-lg font-bold text-ink">Không tải được game</p>
          <p className="mt-1 text-sm text-ink/60">id: {String(gameId || "(rỗng)")}</p>
          <p className="mt-3 text-xs text-ink/45">
            File game chưa tải về được (mạng chập chờn hoặc bản mới đang cập nhật). Hãy thử tải lại trang.
          </p>
          <div className="mt-4 flex justify-center gap-2">
            <button
              onClick={() => window.location.reload()}
              className="rounded-full border-2 border-ink bg-paper2 px-4 py-2 text-sm font-extrabold text-ink shadow-sm hover:bg-white"
            >
              Tải lại trang
            </button>
            <button
              onClick={() => navigate("/")}
              className="rounded-full border-2 border-ink/10 bg-paper2 px-4 py-2 text-sm font-extrabold text-ink/70 shadow-sm hover:bg-ink/5"
            >
              ← Về trang chủ
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-paper">
      <div className="absolute top-3 left-3 z-50 flex items-center gap-2">
        <button
          type="button"
          onClick={leaveGame}
          className={`rounded-full border-2 border-ink bg-paper2 px-3 py-1.5 text-sm font-extrabold text-ink shadow hover:bg-white${STORY_IDS.has(gameId) ? " max-[820px]:min-h-11 max-[820px]:bg-white max-[820px]:px-4 max-[820px]:py-2.5 max-[820px]:text-base max-[820px]:shadow-xl" : ""}`}
          aria-label="Quay về trang chủ"
        >
          ← {STORY_IDS.has(gameId) ? "Quay về" : "Trang chủ"}
        </button>
        {/* FieldRunner là game offline duy nhất tiêu/cộng XU TÀI KHOẢN thật —
            báo trước ngay ở trang chơi để phụ huynh/bé không bất ngờ khi bị trừ xu. */}
        {gameId === "fieldrunner" && (
          <span className="rounded-full border-2 border-ink bg-[#ffe9a8] px-3 py-1.5 text-xs font-extrabold text-ink shadow">
            💰 Dùng xu tài khoản
          </span>
        )}
      </div>
      {gameReady ? (
        <iframe
          ref={iframeRef}
          title={meta.name}
          srcDoc={injectGameUi(currentHtml)}
          tabIndex={0}
          onLoad={() => { pushDataRef.current?.(); postWallet(readWallet()); try { iframeRef.current?.contentWindow?.focus(); } catch { /* iframe chua san sang */ } }}
          sandbox="allow-scripts allow-same-origin allow-pointer-lock"
          allow="pointer-lock"
          className="h-full w-full border-0"
        />
      ) : (
        <div className="fixed inset-0 grid place-items-center bg-paper">
          <Loader label={saveReady ? "Đang tải game..." : "Đang tải dữ liệu đã lưu..."} />
        </div>
      )}

      {/* Đang chơi offline bằng dữ liệu đã cache */}
      {offlineInfo && (
        <div className="fixed bottom-3 left-3 z-20 flex items-center gap-1.5 rounded-full bg-ink px-3 py-1.5 text-xs font-bold text-white shadow-lg">
          <WifiOff className="w-3.5 h-3.5" /> Ngoại tuyến — đang dùng dữ liệu đã lưu (bản v{offlineInfo.version})
        </div>
      )}

      {/* Thông báo cập nhật phiên bản mới */}
      {showUpdateNotification && (
        <div className="fixed top-4 right-4 z-50 max-w-sm">
          <div className="rounded-xl border-2 border-teal bg-paper2 p-4 shadow-lg">
            <div className="flex items-start gap-3">
              <div className="text-teal"><Gamepad2 className="w-6 h-6" /></div>
              <div className="flex-1">
                <h3 className="font-display text-sm font-bold text-ink">Có phiên bản mới!</h3>
                <p className="mt-1 text-xs text-ink/60">
                  Game "{meta.name}" đã có phiên bản mới. Cập nhật để trải nghiệm tốt hơn.
                </p>
                <div className="mt-3 flex gap-2">
                  <button
                    onClick={handleUpdateGame}
                    className="flex-1 rounded-lg bg-teal px-3 py-2 text-xs font-bold text-white hover:bg-teal/90"
                  >
                    Cập nhật ngay
                  </button>
                  <button
                    onClick={() => setShowUpdateNotification(false)}
                    className="flex-1 rounded-lg border-2 border-ink/10 bg-white px-3 py-2 text-xs font-bold text-ink/70 hover:bg-ink/5"
                  >
                    Để sau
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}