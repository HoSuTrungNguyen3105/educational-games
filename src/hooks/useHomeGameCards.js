import { useMemo } from "react";
import { OFFLINE_GAMES, PARKOUR_GAME, SCHOOL_RPG_GAME } from "../components/home/homeConstants.js";
import { STORY_GAMES } from "../components/StoryCollectionPicker.jsx";
import { canAccessAgeRestrictedContent } from "../games/offline/games-src/manifest.js";
import { gameThumbnail } from "../lib/gameThumbnail.js";
import { gamePlayMode } from "../lib/gameMode.js";
import { matchesQuery } from "../lib/searchText.js";
import { hashString, metaForSubject, subjectLabel, tintFor } from "../lib/subjectMeta.js";
import { navigate } from "../lib/router.js";

/* MỘT chỗ duy nhất dựng thẻ game online (trước đây lặp 4 lần: Hôm nay của bé,
 * Số & toán, Game học tập, pool tìm kiếm). */
function toGameCard(game, index, templates, onSelectGame) {
  const templateId = typeof game.templateId === "string" ? game.templateId : game.templateId?.$oid;
  const t = templates.find((x) => x._id === templateId);
  const subject = subjectLabel(game.subject);
  const meta = metaForSubject(subject);
  const mode = gamePlayMode(game, t);
  return {
    key: String(game._id || game.id || index),
    id: String(game._id || game.id || ""),
    name: game.name,
    icon: t?.icon,
    // thumbnail template (Supabase) được ưu tiên, rồi ảnh trong public/
    thumb: gameThumbnail("", game.name) || t?.thumbnail || gameThumbnail(t?.slug || t?.id || t?._id, game.name),
    tint: tintFor(game.name || String(index)),
    badge: meta.kind === "learn" ? "Học" : "Chơi",
    mode,
    age: meta.age,
    subject,
    // Game coop gắn thêm alias để tìm "đồng đội"/"cùng nhau"/"coop" ra đúng nhóm.
    haystack: `${game.name || ""} ${subject}${mode === "coop" ? " đồng đội cùng nhau coop" : ""}`,
    play: () => onSelectGame(game),
  };
}

export default function useHomeGameCards({ games, templates, onSelectGame, recentProgress, userAuth, query }) {
  const visibleGames = useMemo(() => games || [], [games]);

  const onlineGameCards = useMemo(
    () => visibleGames.map((g, i) => toGameCard(g, i, templates, onSelectGame)),
    [visibleGames, templates, onSelectGame]
  );

  // Bảng môn học: gom theo subject thật của game, đếm số game mỗi môn.
  const subjectCards = useMemo(() => {
    const counts = new Map();
    for (const g of visibleGames) {
      const s = subjectLabel(g.subject);
      counts.set(s, (counts.get(s) || 0) + 1);
    }
    return [...counts.entries()]
      .map(([name, count]) => ({ name, count, meta: metaForSubject(name) }))
      .sort((a, b) => b.count - a.count);
  }, [visibleGames]);

  /* "Hôm nay của bé": lấy tối đa 8 game, xáo ổn định theo mã game.
     Thẻ ở hai dải này không dùng icon template (hiện chữ cái đầu khi thiếu ảnh). */
  const todayGames = useMemo(
    () => onlineGameCards
      .map((c) => ({ ...c, icon: undefined }))
      .sort((a, b) => hashString(b.key) - hashString(a.key))
      .slice(0, 8),
    [onlineGameCards]
  );

  const mathGames = useMemo(
    () => onlineGameCards
      .filter((c) => /toan|math|so\b/i.test(c.subject))
      .map((c) => ({ ...c, icon: undefined, badge: "Học" })),
    [onlineGameCards]
  );

  const offlineCards = useMemo(
    () => OFFLINE_GAMES
      .filter((g) => canAccessAgeRestrictedContent(userAuth?.user) || !(Number(g.minAge) >= 13))
      .map((g) => ({
      key: g.id,
      name: g.name,
      icon: g.icon || "🎮",
      thumb: g.thumb,
      tint: g.tint,
      badge: "Offline",
      mode: "solo",
      age: g.tag || "Mọi lứa tuổi",
      // FieldRunner là game offline duy nhất tiêu/cộng XU TÀI KHOẢN thật —
      // gắn nhãn ngay ở thẻ game để phụ huynh thấy trước khi con vào chơi.
      note: g.id === "fieldrunner" ? "💰 Dùng xu tài khoản" : undefined,
        play: () => navigate(g.path),
      })),
    [userAuth?.user]
  );

  // Truyện tương tác + Công Viên Parkour đã có mục riêng ở home nên
  // không lặp lại ở rail Game thư giãn (tìm kiếm/chơi tiếp vẫn thấy).
  const offlineDisplayCards = useMemo(
    () => offlineCards.filter((c) => c.key !== PARKOUR_GAME?.id && !STORY_GAMES.some((g) => g.id === c.key)),
    [offlineCards]
  );

  const parkourCard = useMemo(
    () => (PARKOUR_GAME ? {
      key: PARKOUR_GAME.id,
      name: PARKOUR_GAME.name,
      icon: PARKOUR_GAME.icon || "🏃",
      thumb: PARKOUR_GAME.thumb,
      tint: PARKOUR_GAME.tint,
      badge: "Parkour 3D",
      mode: "solo",
      age: PARKOUR_GAME.tag,
      play: () => navigate(PARKOUR_GAME.path),
    } : null),
    []
  );

  const schoolRpgCard = useMemo(
    () => ({
      name: SCHOOL_RPG_GAME.name,
      icon: SCHOOL_RPG_GAME.icon,
      thumb: gameThumbnail(SCHOOL_RPG_GAME.key, SCHOOL_RPG_GAME.name),
      tint: SCHOOL_RPG_GAME.tint,
      badge: "Nhập vai",
      mode: "solo",
      age: SCHOOL_RPG_GAME.tag,
      play: () => navigate(SCHOOL_RPG_GAME.path),
    }),
    []
  );

  /* Pool thẻ game TOÀN CỤC của trang chủ: online + offline + nhập vai.
     Mỗi thẻ mang `id` (khoá ghép với tiến độ chơi) và `haystack` (chuỗi
     đem so khớp tìm kiếm) — hai tính năng mới dùng chung pool này. */
  const searchPool = useMemo(() => [
    ...onlineGameCards,
    ...offlineCards.map((c) => ({ ...c, id: c.key, haystack: `${c.name || ""} ${c.age || ""}` })),
    { ...schoolRpgCard, key: SCHOOL_RPG_GAME.key, id: SCHOOL_RPG_GAME.key, haystack: `${SCHOOL_RPG_GAME.name} ${SCHOOL_RPG_GAME.tag}` },
  ], [onlineGameCards, offlineCards, schoolRpgCard]);

  // ── Tìm kiếm: so khớp không dấu/không phân biệt hoa thường qua helper
  // dùng chung matchesQuery (lib/searchText.js) trên haystack của thẻ.
  const searching = query.trim().length > 0;
  const searchResults = useMemo(
    () => (searching ? searchPool.filter((c) => matchesQuery(query, c.haystack)) : []),
    [searchPool, query, searching]
  );

  /* ── "Chơi tiếp": tiến độ server trả kèm `lastPlayedAt` (route
     /users/me/games gắn lastPlayedAt = lastPlayedAt || updatedAt) nên
     sắp xếp giảm dần theo field đó; bản ghi thiếu giờ thì coi như 0 và
     giữ nguyên thứ tự tương đối. Ghép thẻ hiển thị theo gameId; game đã
     gỡ khỏi thư viện (server gắn nhãn "Trò chơi đã gỡ", hoặc không còn
     thẻ nào khớp id) thì BỎ QUA — rail này chỉ chứa game còn chơi được. */
  const continueCards = useMemo(() => {
    if (!userAuth?.user || !Array.isArray(recentProgress) || recentProgress.length === 0) return [];
    const byId = new Map();
    for (const c of searchPool) if (c.id) byId.set(c.id, c);
    const sorted = [...recentProgress].sort((a, b) =>
      (Date.parse(b.lastPlayedAt || "") || 0) - (Date.parse(a.lastPlayedAt || "") || 0));
    const seen = new Set();
    const out = [];
    for (const p of sorted) {
      const id = String(p.gameId || "");
      if (!id || seen.has(id)) continue;
      seen.add(id);
      if (p.name === "Trò chơi đã gỡ") continue;
      const card = byId.get(id);
      if (!card) continue;
      out.push(card);
      if (out.length >= 10) break;
    }
    return out;
  }, [recentProgress, searchPool, userAuth?.user]);

  return {
    visibleGames, subjectCards, onlineGameCards, todayGames, mathGames,
    offlineDisplayCards, parkourCard, schoolRpgCard, searchPool, searching, searchResults, continueCards,
  };
}
