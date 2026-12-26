import { useEffect, useMemo, useState } from "react";
import {
  BookOpen, Brain, Calculator, CarFront, CaseSensitive, ChevronLeft,
  FlaskConical, Globe, GraduationCap, Hash, HeartHandshake, Landmark,
  Languages, Laptop, Leaf, Lightbulb, Map as MapIcon, Music, Palette, PawPrint,
  PencilLine, Plus, Puzzle, RefreshCw, Rocket, Ruler, Search, Shapes,
  Sparkles, Star, UtensilsCrossed, X,
} from "lucide-react";
import { gameService } from "../services/api.js";
import { setupService } from "../services/setupService.js";
import { lessonService } from "../services/lessonService.js";
import { useTemplates } from "../lib/hooks.js";
import { navigate } from "../lib/router.js";
import { gameThumbnail, thumbnailForGame } from "../lib/gameThumbnail.js";
import { STORY_COLLECTION, canAccessAgeRestrictedContent, visibleOfflineGamesForUser } from "../games/offline/games-src/manifest.js";
import { StoryCollectionPicker, STORY_GAMES } from "../components/StoryCollectionPicker.jsx";
import { hashString, metaForSubject, subjectLabel, tintFor, topicBaseName } from "../lib/subjectMeta.js";
import GqGameCard from "../components/GqGameCard.jsx";
import { matchesQuery } from "../lib/searchText.js";
import { gamePlayMode } from "../lib/gameMode.js";
import BottomNav from "../components/BottomNav.jsx";
import useChatUnread from "../hooks/useChatUnread.js";
import { EmptyState, ErrorState, Loader } from "../components/ui";
import "./category-gq.css";

/* ════════════════════════════════════════════════════════════════════
   TRANG DANH MỤC BÀI HỌC & TRÒ CHƠI — route /categories (2026-11-09).
   Thay cho việc khám phá theo môn bằng thanh tab cuộn ngang trên trang
   chủ (đã bỏ): cột trái chọn MÔN → lưới CHỦ ĐỀ bên phải → mở chủ đề xem
   danh sách TRÒ CHƠI thuộc chủ đề đó, bấm game chơi ngay (onSelectGame
   dùng chung luồng với trang chủ).

   NGUỒN DỮ LIỆU (toàn bộ là dữ liệu THẬT, không bịa):
   - Môn học: API /subjects (setupService — chính danh sách admin quản
     lý ở dashboard Môn học), hợp nhất với các môn thật đang có trên
     game đã xuất bản (đề phòng game gắn môn chưa có trong danh sách).
   - Chủ đề: trường `topic` trên từng game. Hai biến thể solo / đối
     kháng của cùng một game chỉ khác nhau ở hậu tố "· Đối kháng"
     trong topic (khớp 1-1 với playMode "classroom") → gộp về một chủ
     đề, số lượng đếm cả hai biến thể. Game chưa điền topic rơi vào
     nhóm "Chưa phân chủ đề" — nhãn mô tả đúng tình trạng dữ liệu.
   - Bài học: bài đã xuất bản có `subject` nhưng KHÔNG có `topic` nên
     chỉ nối được ở tầng môn: banner đếm số bài học thật của môn đang
     chọn, bấm vào sang trang /lessons. Không trộn bài học vào thẻ
     chủ đề để khỏi gán chủ đề giả cho bài học.
   - Độ tuổi: game/template KHÔNG có trường tuổi (pill tuổi trên thẻ
     game là nhãn gợi ý cố định theo môn) → không làm bộ lọc tuổi.
   ════════════════════════════════════════════════════════════════════ */

const ALL_SUBJECTS = "Tất cả";
const NO_TOPIC_LABEL = "Chưa phân chủ đề";

/* Tab của trang Danh mục (Nguyên 20/12 tối): modal Menu bấm "Game học
 * tập / Môn học / Thư giãn" phải vào hẳn một trang đúng phần, không
 * cuộn xuống section ở home nữa → /categories?tab=games|subjects|relax.
 * Không có ?tab= (mọi link /categories cũ) giữ nguyên hành vi cũ:
 * cột môn + lưới chủ đề, tức tab "subjects". Router hash giữ nguyên
 * query trong location.hash (parseRoute chỉ bỏ query khi khớp route)
 * nên đọc thẳng từ hash tại đây. */
const CATEGORY_TABS = [
  { key: "subjects", label: "Môn học" },
  { key: "games", label: "Game học tập" },
  { key: "relax", label: "Thư giãn" },
];
function readCategoryTab() {
  if (typeof window === "undefined") return "subjects";
  const q = (window.location.hash || "").split("?")[1] || "";
  const tab = new URLSearchParams(q).get("tab");
  return CATEGORY_TABS.some((t) => t.key === tab) ? tab : "subjects";
}

const slugify = (s = "") =>
  s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d");

/* Icon cho thẻ chủ đề: khớp từ khoá trong tên chủ đề; không khớp thì
   lấy icon của môn; môn lạ nữa thì bốc từ bộ icon thân thiện theo băm
   tên (ổn định giữa các lần render). Icon chỉ là minh hoạ trang trí. */
const TOPIC_ICON_RULES = [
  { keys: ["bang nhan", "phep nhan", "nhan chia"], icon: X },
  { keys: ["so hoc", "dem so", "con so", "tim so", "find the number"], icon: Hash },
  { keys: ["hinh hoc", "hinh dang", "xep hinh", "block", "puzzle"], icon: Shapes },
  { keys: ["phep tinh", "phep cong", "phep tru", "cong tru", "tinh nham", "maths racing"], icon: Plus },
  { keys: ["do luong", "do dai", "can nang"], icon: Ruler },
  { keys: ["giai toan", "tu duy", "logic"], icon: Brain },
  { keys: ["luyen tap"], icon: PencilLine },
  { keys: ["on tap"], icon: RefreshCw },
  { keys: ["tu vung", "vocabulary", "family"], icon: Languages },
  { keys: ["bang chu cai", "chu cai"], icon: CaseSensitive },
  { keys: ["giao thong"], icon: CarFront },
  { keys: ["trieu dai"], icon: Landmark },
  { keys: ["vung mien", "ban do"], icon: MapIcon }, // MapIcon = lucide "Map" (alias để khỏi đè global Map)
  { keys: ["vu tru", "khong gian", "hanh tinh"], icon: Rocket },
  { keys: ["dong vat"], icon: PawPrint },
  { keys: ["moi truong", "thien nhien", "cay"], icon: Leaf },
  { keys: ["an gi", "am thuc", "mon an", "nau an"], icon: UtensilsCrossed },
  { keys: ["trung thu", "le hoi", "tet"], icon: Sparkles },
  { keys: ["kien thuc chung", "tong hop"], icon: Lightbulb },
];

const SUBJECT_ICONS = [
  { keys: ["toan", "math"], icon: Calculator },
  { keys: ["tieng viet", "ngu van"], icon: BookOpen },
  { keys: ["tieng anh", "english"], icon: Languages },
  { keys: ["khoa hoc", "science"], icon: FlaskConical },
  { keys: ["lich su"], icon: Landmark },
  { keys: ["dia ly", "dia li"], icon: Globe },
  { keys: ["tin hoc", "lap trinh"], icon: Laptop },
  { keys: ["ky nang song"], icon: HeartHandshake },
  { keys: ["nghe thuat", "my thuat"], icon: Palette },
  { keys: ["am nhac"], icon: Music },
  { keys: ["tong hop"], icon: Shapes },
];
const FALLBACK_ICONS = [Shapes, Puzzle, Star, Rocket, Palette, Music, GraduationCap];

function topicIcon(topicName, subject) {
  const t = slugify(topicName);
  const hit = TOPIC_ICON_RULES.find((r) => r.keys.some((k) => t.includes(k)));
  if (hit) return hit.icon;
  const s = slugify(subject);
  const bySubject = SUBJECT_ICONS.find((r) => r.keys.some((k) => s.includes(k)));
  if (bySubject) return bySubject.icon;
  return FALLBACK_ICONS[hashString(topicName || subject) % FALLBACK_ICONS.length];
}

/** Gom game đã xuất bản thành cây môn → chủ đề. */
function buildCatalog(games, apiSubjects) {
  const bySubject = new Map(); // subject -> Map(topicKey -> topic)
  for (const g of games || []) {
    const subject = subjectLabel(g.subject);
    if (!bySubject.has(subject)) bySubject.set(subject, new Map());
    const topics = bySubject.get(subject);
    const base = topicBaseName(g.topic);
    const key = base ? base.toLowerCase() : "__none__";
    if (!topics.has(key)) {
      topics.set(key, {
        key: `${subject}::${key}`,
        subject,
        name: base || NO_TOPIC_LABEL,
        hasTopic: !!base,
        games: [],
      });
    }
    topics.get(key).games.push(g);
  }

  // Thứ tự môn: "Tất cả" ghim đầu; tiếp theo thứ tự API /subjects;
  // môn chỉ có trên game (chưa có trong danh sách API) xếp cuối theo
  // số game giảm dần. Môn có trong API nhưng chưa có game vẫn hiện
  // (kèm trạng thái rỗng trung thực khi chọn).
  const apiNames = (apiSubjects || []).map((s) => (typeof s === "string" ? s : s?.name)).filter(Boolean);
  const gameSubjects = [...bySubject.entries()]
    .sort((a, b) => b[1].size - a[1].size || [...b[1].values()].reduce((n, t) => n + t.games.length, 0) - [...a[1].values()].reduce((n, t) => n + t.games.length, 0));
  const ordered = [];
  for (const name of apiNames) if (!ordered.includes(name)) ordered.push(name);
  for (const [name] of gameSubjects) if (!ordered.includes(name)) ordered.push(name);

  const sortTopics = (topics) =>
    [...topics.values()].sort((a, b) => b.games.length - a.games.length || a.name.localeCompare(b.name, "vi"));

  return { bySubject, subjects: ordered, sortTopics };
}

export default function CategoryPage({ onSelectGame, userAuth, hideBottomNav = false, showHomeLink = false }) {
  const [games, setGames] = useState(null);
  const [apiSubjects, setApiSubjects] = useState([]);
  const [error, setError] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [tab, setTab] = useState(readCategoryTab);
  const [subject, setSubject] = useState(ALL_SUBJECTS);
  const [query, setQuery] = useState("");
  const [storyPickerOpen, setStoryPickerOpen] = useState(false);
  const [activeTopic, setActiveTopic] = useState(null); // topic object | null
  const [lessonsBySubject, setLessonsBySubject] = useState(null); // Map | null
  const templates = useTemplates();

  useEffect(() => {
    let alive = true;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setGames(null);
    setError(null);
    (async () => {
      try {
        const [list, subjects] = await Promise.all([
          gameService.list({ status: "published" }),
          setupService.listSubjects(),
        ]);
        if (!alive) return;
        setGames(Array.isArray(list) ? list : []);
        setApiSubjects(Array.isArray(subjects) ? subjects : []);
      } catch (e) {
        if (alive) setError(e?.message || "Không tải được danh mục");
      }
    })();
    return () => { alive = false; };
  }, [reloadKey]);

  // Bài học đã xuất bản (chỉ khi đã đăng nhập — API yêu cầu đăng nhập).
  // Lỗi/khách thì im lặng không hiện banner, không chặn trang.
  useEffect(() => {
    // Chưa đăng nhập: giữ lessonsBySubject = null (banner ẩn), không gọi API.
    if (!userAuth?.user) return undefined;
    let alive = true;
    (async () => {
      try {
        const res = await lessonService.listPublished({ perPage: 100 });
        if (!alive) return;
        const items = Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : [];
        const map = new Map();
        for (const l of items) {
          // Bài học chỉ còn subjectId — tra tên môn trong danh sách môn.
          const found = (apiSubjects || []).find((x) => String(x?._id ?? x?.id ?? "") === String(l.subjectId ?? ""));
          const s = subjectLabel(found?.name);
          map.set(s, (map.get(s) || 0) + 1);
        }
        setLessonsBySubject(map);
      } catch { if (alive) setLessonsBySubject(null); }
    })();
    return () => { alive = false; };
  }, [userAuth?.user]);

  // Chỉ đồng bộ tab từ hash ở route độc lập /categories; bản nhúng trong
  // trang Bé (hideBottomNav) giữ tab tại chỗ, không điều hướng ra ngoài.
  useEffect(() => {
    if (hideBottomNav) return undefined;
    const onHash = () => { setTab(readCategoryTab()); setActiveTopic(null); };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, [hideBottomNav]);

  const pickTab = (key) => {
    setTab(key);
    setActiveTopic(null);
    if (!hideBottomNav) navigate(`/categories?tab=${key}`);
  };

  const catalog = useMemo(() => buildCatalog(games || [], apiSubjects), [games, apiSubjects]);

  const railSubjects = useMemo(() => [ALL_SUBJECTS, ...catalog.subjects], [catalog]);

  const topicsForView = useMemo(() => {
    if (!games) return [];
    let topics;
    if (subject === ALL_SUBJECTS) {
      topics = [...catalog.bySubject.values()].flatMap((m) => catalog.sortTopics(m));
      topics.sort((a, b) => b.games.length - a.games.length || a.name.localeCompare(b.name, "vi"));
    } else {
      topics = catalog.bySubject.has(subject) ? catalog.sortTopics(catalog.bySubject.get(subject)) : [];
    }
    const q = query.trim().toLowerCase();
    if (!q) return topics;
    return topics.filter((t) =>
      t.name.toLowerCase().includes(q) ||
      t.subject.toLowerCase().includes(q) ||
      t.games.some((g) => (g.name || "").toLowerCase().includes(q))
    );
  }, [games, catalog, subject, query]);

  const gamesForTopic = useMemo(() => {
    if (!activeTopic) return [];
    const q = query.trim().toLowerCase();
    const list = [...activeTopic.games].sort((a, b) => (a.name || "").localeCompare(b.name || "", "vi"));
    return q ? list.filter((g) => (g.name || "").toLowerCase().includes(q)) : list;
  }, [activeTopic, query]);

  const lessonCount = useMemo(() => {
    if (!lessonsBySubject) return 0;
    if (subject === ALL_SUBJECTS) return [...lessonsBySubject.values()].reduce((n, c) => n + c, 0);
    return lessonsBySubject.get(subject) || 0;
  }, [lessonsBySubject, subject]);

  // Tab Game học tập: toàn bộ game đã xuất bản, tìm theo tên/môn.
  const learningGamesForTab = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = [...(games || [])].sort((a, b) => (a.name || "").localeCompare(b.name || "", "vi"));
    if (!q) return list;
    return list.filter((g) =>
      (g.name || "").toLowerCase().includes(q) ||
      subjectLabel(g.subject).toLowerCase().includes(q) ||
      (g.topic || "").toLowerCase().includes(q));
  }, [games, query]);

  // Tab Thư giãn: game offline từ manifest dùng chung với home,
  // bấm thẻ vào thẳng /offline/<id> như ở trang chủ.
  const relaxGamesForTab = useMemo(() => {
    const visible = visibleOfflineGamesForUser(userAuth?.user);
    if (!query.trim()) return visible;
    return visible.filter((g) => matchesQuery(query, g.name, g.tag));
  }, [query, userAuth?.user]);

  const pickSubject = (name) => {
    setSubject(name);
    setActiveTopic(null);
  };

  const templateOf = (game) =>
    templates.find((x) => x._id === (typeof game.templateId === "string" ? game.templateId : game.templateId?.$oid));

  // Huy hiệu tin nhắn chưa đọc cho thanh điều hướng dưới cùng — cùng hook
  // dùng chung với trang chủ (useChatUnread), không nạp riêng ở đây.
  const { chatUnread } = useChatUnread(userAuth);

  return (
    <div className="gq-home cat-page">
      <div className="cat-wrap">
        {/* Đường về trang chủ cho route độc lập trên desktop: BottomNav
            chỉ hiện dưới breakpoint lg nên ở desktop không còn đường về
            nào khác. CSS chỉ hiện nút này từ 1024px trở lên — mobile giữ
            nguyên hành vi cũ (về bằng BottomNav). Panel nhúng trong trang
            Bé không truyền showHomeLink nên không hiện. */}
        {showHomeLink && (
          <button type="button" className="cat-home-link" onClick={() => navigate("/")}>
            <ChevronLeft className="w-4 h-4" aria-hidden="true" />
            <span>Về trang chủ</span>
          </button>
        )}
        <header className="cat-head">
          <h1 className="cat-title">
            {tab === "games" ? "Game học tập 🎮" : tab === "relax" ? "Game thư giãn 🌿" : "Khám phá danh mục 📚"}
          </h1>
          <p className="cat-sub">
            {tab === "games"
              ? "Tất cả trò chơi học tập đang chờ bé!"
              : tab === "relax"
                ? "Chơi không cần mạng · tiến độ lưu trên máy"
                : "Chọn môn học mà bé yêu thích nhé!"}
          </p>
        </header>

        <div className="cat-tabs" role="tablist" aria-label="Danh mục">
          {CATEGORY_TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              role="tab"
              aria-selected={tab === t.key}
              className={`cat-tab${tab === t.key ? " cat-tab--on" : ""}`}
              onClick={() => pickTab(t.key)}
            >
              {t.label}
            </button>
          ))}
        </div>

        <label className="cat-search">
          <Search className="w-5 h-5" aria-hidden="true" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={tab === "relax" ? "Tìm game thư giãn..." : tab === "games" ? "Tìm game học tập..." : activeTopic ? "Tìm trò chơi trong chủ đề..." : "Tìm môn học, chủ đề..."}
            aria-label="Tìm kiếm trong danh mục"
          />
          {query && (
            <button type="button" className="cat-search__x" onClick={() => setQuery("")} aria-label="Xoá tìm kiếm">
              <X className="w-4 h-4" />
            </button>
          )}
        </label>

        {tab === "relax" ? (
          /* ─────────── TAB THƯ GIÃN: GAME OFFLINE ─────────── */
          <section aria-label="Game thư giãn">
            <h2 className="cat-main__title">Game thư giãn · {relaxGamesForTab.length} trò chơi</h2>
            {relaxGamesForTab.length === 0 ? (
              <EmptyState
                icon={<Search className="w-10 h-10 text-gray-400" />}
                title="Không tìm thấy game nào"
                subtitle="Thử từ khoá khác nhé!"
              />
            ) : (
              <div className="gq-grid cat-games">
                {!query.trim() && canAccessAgeRestrictedContent(userAuth?.user) && (
                  <GqGameCard
                    key={STORY_COLLECTION.id}
                    name={STORY_COLLECTION.name}
                    icon={STORY_COLLECTION.icon}
                    thumb={thumbnailForGame(STORY_GAMES[0])}
                    tint={STORY_COLLECTION.tint}
                    badge="Offline"
                    note={STORY_COLLECTION.tag}
                    play={() => setStoryPickerOpen(true)}
                  />
                )}
                {relaxGamesForTab
                  .filter((g) => query.trim() || g.collection !== STORY_COLLECTION.id)
                  .map((g) => (
                  <GqGameCard
                    key={g.id}
                    name={g.name}
                    icon={g.icon}
                    thumb={thumbnailForGame(g)}
                    tint={tintFor(g.name || g.id)}
                    badge="Offline"
                    note={g.tag}
                    play={() => navigate(`/offline/${g.id}`)}
                  />
                ))}
              </div>
            )}
            <StoryCollectionPicker open={storyPickerOpen} onClose={() => setStoryPickerOpen(false)} userAuth={userAuth} />
          </section>
        ) : error ? (
          <ErrorState title="Không tải được danh mục" subtitle={error} onRetry={() => setReloadKey((k) => k + 1)} />
        ) : games === null ? (
          <Loader label="Đang tải danh mục..." />
        ) : tab === "games" ? (
          /* ─────────── TAB GAME HỌC TẬP: TOÀN BỘ GAME ĐÃ XUẤT BẢN ─────────── */
          <section aria-label="Game học tập">
            <h2 className="cat-main__title">Game học tập · {learningGamesForTab.length} trò chơi</h2>
            {learningGamesForTab.length === 0 ? (
              <EmptyState
                icon={<Search className="w-10 h-10 text-gray-400" />}
                title={query ? "Không tìm thấy trò chơi nào" : "Chưa có trò chơi nào"}
                subtitle={query ? "Thử từ khoá khác nhé!" : "Thầy cô thêm game vào nhé!"}
              />
            ) : (
              <div className="gq-grid cat-games">
                {learningGamesForTab.map((game, i) => {
                  const t = templateOf(game);
                  const meta = metaForSubject(subjectLabel(game.subject));
                  return (
                    <GqGameCard
                      key={game._id || game.id || i}
                      name={game.name}
                      icon={t?.icon}
                      thumb={gameThumbnail("", game.name) || t?.thumbnail || gameThumbnail(t?.slug || t?.id || t?._id, game.name)}
                      tint={tintFor(game.name || String(i))}
                      badge={meta.kind === "learn" ? "Học" : "Chơi"}
                      mode={gamePlayMode(game, t)}
                      age={meta.age}
                      play={() => onSelectGame(game)}
                    />
                  );
                })}
              </div>
            )}
          </section>
        ) : activeTopic ? (
          /* ─────────── MÀN CON: TRÒ CHƠI CỦA MỘT CHỦ ĐỀ ─────────── */
          <section aria-label={`Trò chơi chủ đề ${activeTopic.name}`}>
            <button type="button" className="cat-back" onClick={() => setActiveTopic(null)}>
              <ChevronLeft className="w-5 h-5" aria-hidden="true" />
              <span>Chủ đề</span>
            </button>
            <h2 className="cat-topic-title">{activeTopic.name}</h2>
            <p className="cat-topic-sub">
              {activeTopic.subject} · {activeTopic.games.length} trò chơi
            </p>
            {gamesForTopic.length === 0 ? (
              <EmptyState
                icon={<Search className="w-10 h-10 text-gray-400" />}
                title="Không tìm thấy trò chơi nào"
                subtitle="Thử từ khoá khác nhé!"
              />
            ) : (
              <div className="gq-grid cat-games">
                {gamesForTopic.map((game, i) => {
                  const t = templateOf(game);
                  const meta = metaForSubject(subjectLabel(game.subject));
                  return (
                    <GqGameCard
                      key={game._id || game.id || i}
                      name={game.name}
                      icon={t?.icon}
                      thumb={gameThumbnail("", game.name) || t?.thumbnail || gameThumbnail(t?.slug || t?.id || t?._id, game.name)}
                      tint={tintFor(game.name || String(i))}
                      badge={meta.kind === "learn" ? "Học" : "Chơi"}
                      mode={gamePlayMode(game, t)}
                      age={meta.age}
                      play={() => onSelectGame(game)}
                    />
                  );
                })}
              </div>
            )}
          </section>
        ) : (
          /* ─────────── MÀN CHÍNH: MÔN (trái) + CHỦ ĐỀ (phải) ─────────── */
          <div className="cat-layout">
            <nav className="cat-rail" aria-label="Môn học">
              {railSubjects.map((name) => (
                <button
                  key={name}
                  type="button"
                  className={`cat-rail__item${subject === name ? " cat-rail__item--on" : ""}`}
                  onClick={() => pickSubject(name)}
                  aria-current={subject === name ? "true" : undefined}
                >
                  {name}
                </button>
              ))}
            </nav>

            <section className="cat-main" aria-label="Chủ đề">
              <h2 className="cat-main__title">{subject}</h2>

              {lessonCount > 0 && (
                <button type="button" className="cat-lessons" onClick={() => navigate("/lessons")}>
                  <span className="cat-lessons__ico" aria-hidden="true"><BookOpen className="w-5 h-5" /></span>
                  <span className="cat-lessons__txt">
                    Có {lessonCount} bài học {subject === ALL_SUBJECTS ? "đã xuất bản" : `môn ${subject}`}
                  </span>
                  <span className="cat-lessons__go">Xem bài học →</span>
                </button>
              )}

              {topicsForView.length === 0 ? (
                <EmptyState
                  icon={<BookOpen className="w-10 h-10 text-gray-400" />}
                  title={query ? "Không tìm thấy chủ đề nào" : "Chưa có trò chơi nào"}
                  subtitle={query ? "Thử từ khoá khác hoặc chọn môn khác nhé!" : "Thầy cô thêm game vào nhé!"}
                />
              ) : (
                <div className="cat-grid">
                  {topicsForView.map((t) => {
                    const Icon = topicIcon(t.name, t.subject);
                    return (
                      <button
                        key={t.key}
                        type="button"
                        className="cat-topic"
                        onClick={() => setActiveTopic(t)}
                        aria-label={`Xem trò chơi chủ đề ${t.name}`}
                      >
                        <span className="cat-topic__ring" style={{ backgroundColor: tintFor(`${t.subject}-${t.name}`) }} aria-hidden="true">
                          <Icon className="w-7 h-7" />
                        </span>
                        <span className="cat-topic__name">{t.name}</span>
                        <span className="cat-topic__count">
                          {t.games.length} trò chơi{subject === ALL_SUBJECTS ? ` · ${t.subject}` : ""}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        )}
      </div>

      {/* Thanh điều hướng dưới cùng DÙNG CHUNG với trang chủ (component
          BottomNav) — trước đây trang này không có nên mất đường về;
          mục "Danh mục" active, các mục path đi thẳng, mục "Game" ghi
          ý định cuộn rồi về trang chủ (xem BottomNav.jsx). Hiện ở cả
          màn con liệt kê game theo chủ đề vì cùng một cây render này. */}
      {/* Khi nhúng trong trang Bé (Khám phá nhanh), trang cha đã có
          BottomNav riêng — ẩn bản này để không có hai thanh chồng nhau. */}
      {!hideBottomNav && (
        <BottomNav userAuth={userAuth} activeKey="categories" chatUnread={chatUnread} />
      )}
    </div>
  );
}
