import { useCallback, useEffect, useState } from 'react'
import { gameService, statsService } from '../../services/api.js'
import { navigate } from '../../lib/router.js'
import { gameDataService } from '../../services/gameDataService.js'
import { useSubjects, useCategories, useTemplates } from '../../lib/hooks.js'
import { BulkDeleteBar, Checkbox, EmptyState, ErrorState, GhostButton, RowActions, IconCast, IconEdit, IconPlay, IconTrash, Loader, ManagementHeader, Modal, PrimaryButton, TemplateThumb, StatusBadge, TicketStub, useViewMode, ViewToggle } from '../../components/ui';
import { useBulkSelection, bulkInChunks } from '../../lib/hooks.js';
import { socket } from '../../socket/socket.js'
import { SOCKET_EVENTS } from '../../socket/socket.events.js'
import RangePagination from '../../components/RangePagination.jsx'
import { Copy, Ticket, Search, Layers, Rocket, FilePen, TrendingUp, ClockFading, WifiOff, Wifi, FolderOpen } from 'lucide-react'
import { formatDateTimeVN, formatNumberVN } from "../../lib/formatVi.js";

const PAGE_SIZE = 12;

function StatCard({ icon: Icon, label, value, tone = "ink", hint }) {
  const tones = {
    ink: "edu-bg-f0f6fc edu-text-2271b1 edu-border-c3c4c7",
    teal: "edu-bg-teal-10 edu-text-teal edu-border-teal-30",
    gold: "edu-bg-gold-15 edu-text-8a6a10 edu-border-gold-40",
    ticket: "edu-bg-ticket-10 edu-text-ticket edu-border-ticket-30",
  };
  return (
    <div className="note-card edu-p-3 edu-sm-p-4 edu-flex edu-items-center edu-gap-3">
      <div className={`edu-w-10 edu-h-10 edu-rounded edu-flex edu-items-center edu-justify-center edu-border edu-shrink-0 ${tones[tone] || tones.ink}`}>
        <Icon className="edu-w-5 edu-h-5" />
      </div>
      <div className="edu-min-w-0-179d12 edu-flex-1">
        <p className="edu-text-11px edu-text-8a7c63 edu-leading-tight edu-break-words">{label}</p>
        <p className="edu-text-xl edu-sm-text-2xl edu-text-ink edu-leading-tight edu-whitespace-nowrap">{value}</p>
        {hint && <p className="edu-text-10px edu-text-b7a987 edu-leading-tight edu-break-words">{hint}</p>}
      </div>
    </div>
  );
}

// Resolve template gốc của game: ưu tiên templateId (khớp _id), fallback
// slug/id cũ. Trả { tplId, tpl } — tpl null khi có id mà không tìm thấy.
function templateOf(game, templates) {
  const tplId = game.templateId
    ? (typeof game.templateId === "string" ? game.templateId : game.templateId?.$oid || game.templateId)
    : null;
  const tpl = tplId
    ? templates.find(t => t._id === tplId)
    : templates.find(t => t.slug === game.template || t.id === game.template);
  return { tplId, tpl };
}

function ManagementGameCard({ game, templates, publishedVersion, onEdit, onResults, onDuplicate, onDelete, onShare, onLive, onPublish, onVersions, selected, onToggleSelect }) {
  const { tplId, tpl } = templateOf(game, templates);

  return (
    <div className="note-card edu-p-4 edu-flex edu-flex-col edu-gap-3 anim-pop edu-hover-translate-y-0-5 edu-transition edu-shadow-0-2px-0-rgba-0-0-0-0-06">
      <div className="edu-flex edu-items-start edu-justify-between edu-gap-2">
        <div className="edu-flex edu-items-start edu-gap-2">
          {onToggleSelect && <Checkbox checked={!!selected} onChange={() => onToggleSelect()} />}
          <TemplateThumb thumbnail={tpl?.thumbnail} name={tpl?.name || game.name} ring={tpl ? tpl.ring : "#1D2E4A"} size={44} />
        </div>
        <StatusBadge status={game.status} />
      </div>
      <div>
        <h3 className="edu-font-display edu-text-base edu-sm-text-lg edu-text-ink edu-leading-snug clamp-2">{game.name}</h3>
        {tpl ? (
          <button onClick={() => navigate(`/dashboard/templates/${tpl._id}`)} title="Xem template gốc"
            className="edu-mt-1-5 edu-inline-flex edu-items-center edu-gap-1 edu-px-2 edu-py-0-5 edu-rounded-full edu-text-11px edu-font-body edu-font-semibold edu-bg-ink-5 edu-text-ink-70 edu-border edu-border-ink-15 edu-hover-border-ink-35 edu-transition edu-max-w-full">
            <Layers className="edu-w-3 edu-h-3 edu-shrink-0" />
            <span className="edu-truncate">{tpl.name}</span>
          </button>
        ) : (tplId && templates.length > 0 ? (
          <p className="edu-mt-1-5 edu-text-11px edu-text-b7a987 edu-italic">Template không tồn tại</p>
        ) : null)}
        <div className="edu-flex edu-flex-wrap edu-items-center edu-gap-2 edu-mt-2-2c9310">
          <span className="edu-px-2-5 edu-py-0-5 edu-rounded-full edu-text-11px edu-font-body edu-font-semibold edu-bg-teal-10 edu-text-teal edu-border edu-border-teal-20">
            {game.subject || "Khác"}
          </span>
          <span className="edu-text-11px edu-font-mono edu-text-8a7c63">
            {game.questionsCount || 0} câu hỏi
          </span>
          {game.deliveryMode && (
            <span
              title={game.deliveryMode === "offline" ? "Học sinh chơi được khi mất mạng (cache IndexedDB)" : "Luôn tải dữ liệu từ server khi chơi"}
              className={`edu-inline-flex edu-items-center edu-gap-1 edu-px-2 edu-py-0-5 edu-rounded-full edu-text-10px edu-font-mono edu-uppercase edu-border ${game.deliveryMode === "offline" ? "edu-bg-gold-15 edu-text-8a6a10 edu-border-gold-40" : "edu-bg-ticket-10 edu-text-ticket edu-border-ticket-30"}`}
            >
              {game.deliveryMode === "offline" ? <WifiOff className="edu-w-3 edu-h-3" /> : <Wifi className="edu-w-3 edu-h-3" />}
              {game.deliveryMode}
            </span>
          )}
          {publishedVersion > 0 && (
            <span className="edu-text-11px edu-font-mono edu-text-8a7c63" title="Phiên bản đã xuất bản mới nhất">v{publishedVersion}</span>
          )}
        </div>
      </div>
      <div className="edu-flex edu-items-center edu-gap-2 edu-text-xs edu-text-8a7c63 edu-font-mono">
        <IconPlay className="edu-w-3-5 edu-h-3-5" />
        <span title="Ván đã được máy chủ chấm, toàn thời gian">{Number(game.playersCount) || 0} ván đã chấm</span>
      </div>
      <hr className="dash-rule edu-my-1" />
      <div className="edu-flex edu-flex-wrap edu-items-center edu-justify-between edu-gap-2">
        <RowActions variant="icon" actions={[
          { label: "Chỉnh sửa", icon: <IconEdit className="edu-w-5 edu-h-5" />, onClick: onEdit, tone: "muted" },
          { label: "Nhân bản", icon: <Copy className="edu-w-5 edu-h-5" />, onClick: onDuplicate, tone: "muted" },
          { label: "Xuất bản phiên bản mới", icon: <Rocket className="edu-w-5 edu-h-5" />, onClick: onPublish, tone: "muted" },
          { label: "Lịch sử phiên bản", icon: <ClockFading className="edu-w-5 edu-h-5" />, onClick: onVersions, tone: "muted" },
          ...(onShare && game.status === "published" ? [{ label: "Chia sẻ", icon: <Ticket className="edu-w-5 edu-h-5" />, onClick: onShare, tone: "muted" }] : []),
          { label: "Xóa", icon: <IconTrash className="edu-w-5 edu-h-5" />, onClick: onDelete, tone: "red" },
        ]} />
        <button onClick={onResults} className="edu-text-xs edu-sm-text-sm edu-font-semibold edu-text-ticket edu-hover-underline edu-whitespace-nowrap">
          Kết quả →
        </button>
      </div>
      {onLive && game.status === "published" && (
        <button onClick={onLive} className="edu-text-xs edu-font-semibold edu-text-teal edu-hover-underline edu-self-start">
          Phát trực tiếp <IconCast className="edu-w-3 edu-h-3 edu-inline edu-ml-1" />
        </button>
      )}
    </div>
  );
}

export default function GameLibraryManagement({ onCreate, onEdit, onResults, showToast, onChanged }) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [subject, setSubject] = useState("all");
  const [category, setCategory] = useState("all");
  const [templateFilter, setTemplateFilter] = useState("all");
  const [games, setGames] = useState(null);
  const [stats, setStats] = useState(null);
  const [error, setError] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [shareGame, setShareGame] = useState(null);
  const [publishGame, setPublishGame] = useState(null);
  const [publishing, setPublishing] = useState(false);
  const [versionsGame, setVersionsGame] = useState(null);
  const [versions, setVersions] = useState(null);
  const [versionsError, setVersionsError] = useState(null);
  const [restoring, setRestoring] = useState(null);
  const [publishedVersions, setPublishedVersions] = useState({});
  const [from, setFrom] = useState(1);
  const [total, setTotal] = useState(0);
  const [mode, setMode] = useViewMode('game-library');
  const subjects = useSubjects();
  const categories = useCategories();
  const templates = useTemplates();

  const to = from + PAGE_SIZE - 1;

  const onQueryChange = (v) => { setQuery(v); setFrom(1); };
  const onStatusChange = (v) => { setStatus(v); setFrom(1); };
  const onSubjectChange = (v) => { setSubject(v); setFrom(1); };
  const onCategoryChange = (v) => { setCategory(v); setFrom(1); };
  const onTemplateChange = (v) => { setTemplateFilter(v); setFrom(1); };

  const loadStats = useCallback(() => {
    statsService.get().then(s => {
      if (!s?.totals) return;
      const weeklyPlays = Array.isArray(s.activity)
        ? s.activity.reduce((sum, a) => sum + (a.count || 0), 0)
        : 0;
      setStats({
        total: s.totals.games || 0,
        published: s.totals.published || 0,
        drafts: s.totals.drafts || 0,
        weeklyPlays,
      });
    }).catch(() => { /* stats optional */ });
  }, []);

  const load = useCallback(() => {
    setGames(null); setError(null);
    gameService.list({ query, status, subject, category, templateId: templateFilter, from, to }).then(res => {
      if (res && res.items) {
        setGames(res.items);
        setTotal(res.pagination?.total || 0);
      } else {
        setGames(res || []);
        setTotal(0);
      }
    }).catch(e => setError(e.message || "Lỗi tải dữ liệu"));
  }, [query, status, subject, category, templateFilter, from, to]);

  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t); }, [load]);
  useEffect(() => { loadStats(); }, [loadStats]);

  // Số phiên bản đã publish (GĐ2) — đọc từ API version nhẹ, hiển thị v{n} trên card.
  useEffect(() => {
    if (!games || games.length === 0) return;
    let cancelled = false;
    // Một request gộp cho cả trang card, không gọi /version từng game.
    gameDataService.getVersions(games.map(g => g._id?.toString() || g.id))
      .then(versions => { if (!cancelled) setPublishedVersions(versions || {}); });
    return () => { cancelled = true; };
  }, [games]);

  const handlePublish = async () => {
    if (!publishGame || publishing) return;
    setPublishing(true);
    try {
      const gid = publishGame._id?.toString() || publishGame.id;
      const info = await gameService.publish(gid);
      showToast(`Đã xuất bản "${publishGame.name}" phiên bản ${info.version}`, "success");
      setPublishGame(null);
      setPublishedVersions(v => ({ ...v, [gid]: info.version }));
      loadStats();
    } catch (e) {
      showToast(e?.message || "Không xuất bản được trò chơi.", "error");
    } finally {
      setPublishing(false);
    }
  };

  const openVersions = async (g) => {
    setVersionsGame(g);
    setVersions(null);
    setVersionsError(null);
    try {
      const gid = g._id?.toString() || g.id;
      setVersions(await gameService.listVersions(gid));
    } catch (e) {
      setVersionsError(e?.message || "Không tải được lịch sử phiên bản.");
    }
  };

  const handleRestore = async (version) => {
    if (!versionsGame || restoring) return;
    setRestoring(version);
    try {
      const gid = versionsGame._id?.toString() || versionsGame.id;
      const info = await gameService.restoreVersion(gid, version);
      showToast(`Đã khôi phục v${version} thành phiên bản ${info.version}`, "success");
      setVersionsGame(null);
      setPublishedVersions(v => ({ ...v, [gid]: info.version }));
      load();
      loadStats();
    } catch (e) {
      showToast(e?.message || "Không khôi phục được phiên bản.", "error");
    } finally {
      setRestoring(null);
    }
  };

  const handleDelete = async (id) => { await gameService.remove(id); showToast("Đã xóa trò chơi", "success"); setConfirmDelete(null); onChanged(); load(); loadStats(); };

  // ── Xóa hàng loạt (chọn nhiều) ──────────────────────────────────────
  const sel = useBulkSelection();
  const [bulkDeleting, setBulkDeleting] = useState(false);
  const pageIds = (games || []).map(g => g._id?.toString() || g.id);

  const doBulkRemoveGames = async () => {
    if (!sel.count) return;
    setBulkDeleting(true);
    try {
      const r = await bulkInChunks(sel.selected, (ids) => gameService.bulkRemove(ids));
      if (r.failed.length) {
        showToast(`Đã xóa ${r.deleted.length} trò chơi, ${r.failed.length} không xóa được`, r.deleted.length ? "info" : "error");
      } else {
        showToast(`Đã xóa ${r.deleted.length} trò chơi`, "success");
      }
      sel.clear(); onChanged(); load(); loadStats();
    } catch (e) { showToast(e?.message || "Không xóa được hàng loạt", "error"); }
    finally { setBulkDeleting(false); }
  };

  const doBulkStatusGames = (status) => async () => {
    if (!sel.count) return;
    setBulkDeleting(true);
    try {
      const r = await bulkInChunks(sel.selected, (ids) => gameService.bulkUpdate(ids, { status }));
      if (r.failed.length) {
        showToast(`Đã cập nhật ${r.updated.length} trò chơi, ${r.failed.length} không thực hiện được`, r.updated.length ? "info" : "error");
      } else {
        showToast(`Đã ${status === "published" ? "xuất bản" : "chuyển về nháp"} ${r.updated.length} trò chơi`, "success");
      }
      sel.clear(); onChanged(); load(); loadStats();
    } catch (e) { showToast(e?.message || "Không cập nhật được hàng loạt", "error"); }
    finally { setBulkDeleting(false); }
  };

  const doRemoveAllGames = async () => {
    setBulkDeleting(true);
    try {
      const r = await gameService.removeAll();
      showToast(`Đã xóa ${r?.deleted ?? "toàn bộ"} trò chơi`, "success");
      sel.clear(); onChanged(); load(); loadStats();
    } catch (e) { showToast(e?.message || "Không xóa được toàn bộ trò chơi", "error"); }
    finally { setBulkDeleting(false); }
  };
  const handleDuplicate = async (id) => { await gameService.duplicate(id); showToast("Đã sao chép trò chơi vào Bản nháp", "success"); onChanged(); load(); loadStats(); };

  const handleLive = async (g) => {
    if (!socket.connected) {
      showToast("Chưa kết nối realtime. Kiểm tra VITE_SOCKET_URL hoặc backend Socket.IO.", "error");
      return;
    }
    const gid = g._id?.toString() || g.id;
    socket.emit(SOCKET_EVENTS.JOIN_CLASSROOM, { gameId: gid });
    socket.emit(SOCKET_EVENTS.START_GAME, { gameId: gid });
    showToast(`Đã phát trực tiếp "${g.name}" — học sinh nhập mã ${g.code}`, "success");
  };

  // from/to người dùng nhập trong RangePagination được gửi nguyên vẹn xuống API
  // (gameService.list nhận khoảng bản ghi), không quy về trang chẵn.
  const handleRangeChange = (newFrom) => setFrom(newFrom);
  const handlePrev = () => setFrom(f => Math.max(1, f - PAGE_SIZE));
  const handleNext = () => setFrom(f => Math.min(f + PAGE_SIZE, total));

  return (
    <div className="edu-space-y-5">
      <div className="edu-page-head-row">
        <ManagementHeader subtitle="Quản lý nội dung" title="Trò chơi" />
        <div className="edu-page-title__actions">
          <PrimaryButton onClick={onCreate}>+ Tạo trò chơi</PrimaryButton>
        </div>
      </div>

      <div className="edu-grid edu-grid-cols-2 edu-lg-grid-cols-4 edu-gap-3">
        <StatCard icon={Layers} label="Trò chơi trong kho quản trị" hint="Không gồm game offline có sẵn" value={stats ? stats.total : "—"} tone="ink" />
        <StatCard icon={Rocket} label="Đã xuất bản" value={stats ? stats.published : "—"} tone="teal" />
        <StatCard icon={FilePen} label="Bản nháp" value={stats ? stats.drafts : "—"} tone="gold" />
        <StatCard icon={TrendingUp} label="Ván đã chấm / 7 ngày" hint="7 ngày lịch gồm hôm nay, giờ VN" value={stats ? formatNumberVN(stats.weeklyPlays) : "—"} tone="ticket" />
      </div>

      <div className="edu-flex edu-flex-col edu-sm-flex-row edu-sm-flex-wrap edu-gap-3">
        <div className="edu-relative edu-flex-1-1-260px edu-min-w-min-260px-100">
          <Search className="edu-w-4 edu-h-4 edu-shrink-0 edu-absolute edu-left-3-5 edu-top-1-2 edu-translate-y-1-2 edu-text-b7a987 edu-pointer-events-none" aria-hidden="true" />
          <input value={query} onChange={e => onQueryChange(e.target.value)} placeholder="Tìm theo tên hoặc chủ đề..."
            aria-label="Tìm trò chơi theo tên hoặc chủ đề"
            className="edu-w-full edu-min-w-0-179d12 note-card edu-pl-10 edu-pr-4 edu-py-2-5 edu-text-sm edu-placeholder-text-b7a987" />
        </div>
        <select value={subject} onChange={e => onSubjectChange(e.target.value)} aria-label="Lọc theo môn học" className="note-card edu-px-4 edu-py-2-5 edu-text-sm edu-min-w-0-179d12 edu-max-w-full edu-flex-0-1-200px">
          <option value="all">Tất cả môn học</option>
          {subjects.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select value={status} onChange={e => onStatusChange(e.target.value)} aria-label="Lọc theo trạng thái" className="note-card edu-px-4 edu-py-2-5 edu-text-sm edu-min-w-0-179d12 edu-max-w-full edu-flex-0-1-200px">
          <option value="all">Tất cả trạng thái</option>
          <option value="published">Đã xuất bản</option>
          <option value="draft">Bản nháp</option>
        </select>
        <select value={templateFilter} onChange={e => onTemplateChange(e.target.value)} aria-label="Lọc theo template" className="note-card edu-px-4 edu-py-2-5 edu-text-sm edu-min-w-0-179d12 edu-max-w-full edu-flex-1-1-200px">
          <option value="all">Tất cả template</option>
          {templates.map(t => <option key={t._id} value={t._id}>{t.name}</option>)}
        </select>
        <ViewToggle mode={mode} onChange={setMode} className="edu-inline-flex edu-self-center edu-shrink-0" />
      </div>

      <div className="edu-flex edu-flex-wrap edu-gap-2">
        {categories.map(c => (
          <button key={c.id} onClick={() => onCategoryChange(c.id)}
            className={`edu-px-3-5 edu-py-1-5 edu-rounded-full edu-text-xs edu-font-body edu-border edu-transition ${category === c.id ? "edu-bg-ink edu-text-paper edu-border-ink" : "edu-border-ink-15 edu-text-ink-70 edu-hover-border-ink-35"}`}>
            {c.label}
          </button>
        ))}
      </div>

      <BulkDeleteBar count={sel.count} itemLabel="trò chơi" deleting={bulkDeleting}
        onDeleteSelected={doBulkRemoveGames} onDeleteAll={doRemoveAllGames} onClear={sel.clear}
        actions={[
          { key: "publish", label: "Xuất bản", onAction: doBulkStatusGames("published") },
          { key: "draft", label: "Về nháp", onAction: doBulkStatusGames("draft") },
        ]} />

      {error && <ErrorState subtitle="Không thể tải thư viện trò chơi." onRetry={load} />}
      {!error && !games && <Loader label="Đang tìm trò chơi..." />}
      {!error && games && games.length === 0 && (
        <EmptyState icon={<Search />} title="Không tìm thấy trò chơi phù hợp" subtitle="Thử đổi từ khóa tìm kiếm hoặc bộ lọc, hoặc bấm “+ Tạo trò chơi” ở đầu trang." />
      )}
      {!error && games && games.length > 0 && (
        <>
          {mode === "grid" ? (
          <div className="edu-grid edu-sm-grid-cols-2 edu-lg-grid-cols-3 edu-gap-5">
            {games.map(g => {
              const gid = g._id?.toString() || g.id;
              return (
                <ManagementGameCard
                  key={gid}
                  game={g}
                  templates={templates}
                  publishedVersion={publishedVersions[gid] || 0}
                  onEdit={() => onEdit(gid)}
                  onResults={() => onResults(gid)}
                  onDuplicate={() => handleDuplicate(gid)}
                  onDelete={() => setConfirmDelete(g)}
                  onShare={() => setShareGame(g)}
                  onLive={() => handleLive(g)}
                  onPublish={() => setPublishGame(g)}
                  onVersions={() => openVersions(g)}
                  selected={sel.isSelected(gid)}
                  onToggleSelect={() => sel.toggle(gid)}
                />
              );
            })}
          </div>
          ) : (
          <div className="edu-table-wrap">
            <table>
              <thead>
                <tr>
                  <th><Checkbox checked={sel.allSelected(pageIds)} onChange={() => sel.toggleAll(pageIds)} /></th>
                  <th>Tên trò chơi</th>
                  <th>Trạng thái</th>
                  <th>Môn học</th>
                  <th>Câu hỏi</th>
                  <th title="Ván đã được máy chủ chấm, toàn thời gian">Ván đã chấm</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {games.map(g => {
                  const gid = g._id?.toString() || g.id;
                  const { tplId: rowTplId, tpl: rowTpl } = templateOf(g, templates);
                  return (
                    <tr key={gid}>
                      <td><Checkbox checked={sel.isSelected(gid)} onChange={() => sel.toggle(gid)} /></td>
                      <td className="edu-font-semibold">
                        {g.name}
                        {rowTpl ? (
                          <button onClick={() => navigate(`/dashboard/templates/${rowTpl._id}`)} title="Xem template gốc"
                            className="edu-block edu-text-11px edu-font-body edu-font-semibold edu-text-ink-50 edu-hover-text-ticket edu-hover-underline edu-mt-0-5-f8e47d">
                            {rowTpl.name}
                          </button>
                        ) : (rowTplId && templates.length > 0 ? (
                          <span className="edu-block edu-text-11px edu-font-normal edu-text-b7a987 edu-italic edu-mt-0-5-f8e47d">Template không tồn tại</span>
                        ) : null)}
                      </td>
                      <td><StatusBadge status={g.status} /></td>
                      <td>{g.subject || "Khác"}</td>
                      <td>{g.questionsCount || 0}</td>
                      <td>{Number(g.playersCount) || 0}</td>
                      <td>
                        <div className="edu-flex edu-items-center edu-justify-end edu-gap-3 edu-whitespace-nowrap">
                          <button onClick={() => onEdit(gid)} className="edu-text-xs edu-font-semibold edu-text-2271b1 edu-hover-underline">Sửa</button>
                          <button onClick={() => handleDuplicate(gid)} className="edu-text-xs edu-font-semibold edu-text-ink-60 edu-hover-underline">Nhân bản</button>
                          <button onClick={() => setPublishGame(g)} className="edu-text-xs edu-font-semibold edu-text-ink-60 edu-hover-underline">Xuất bản</button>
                          <button onClick={() => openVersions(g)} className="edu-text-xs edu-font-semibold edu-text-ink-60 edu-hover-underline">Phiên bản</button>
                          {g.status === "published" && (
                            <button onClick={() => setShareGame(g)} className="edu-text-xs edu-font-semibold edu-text-ink-60 edu-hover-underline">Chia sẻ</button>
                          )}
                          <button onClick={() => onResults(gid)} className="edu-text-xs edu-font-semibold edu-text-ticket edu-hover-underline">Kết quả</button>
                          {g.status === "published" && (
                            <button onClick={() => handleLive(g)} className="edu-text-xs edu-font-semibold edu-text-teal edu-hover-underline">Phát trực tiếp</button>
                          )}
                          <button onClick={() => setConfirmDelete(g)} className="edu-text-xs edu-font-semibold edu-text-red-400 edu-hover-underline">Xoá</button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          )}
          {total > PAGE_SIZE && (
            <div className="edu-flex edu-justify-center edu-pt-2">
              <RangePagination
                fromRecord={from}
                toRecord={Math.min(to, total)}
                totalItems={total}
                onRangeChange={handleRangeChange}
                onPrevPage={handlePrev}
                onNextPage={handleNext}
              />
            </div>
          )}
        </>
      )}

      {confirmDelete && (
        <Modal onClose={() => setConfirmDelete(null)}>
          <h3 className="edu-font-display edu-text-xl edu-text-ink edu-mb-2">Xóa "{confirmDelete.name}"?</h3>
          <p className="edu-text-sm edu-text-8a7c63 edu-mb-6">Thao tác này không thể hoàn tác. Toàn bộ câu hỏi và kết quả liên quan sẽ bị xóa.</p>
          <div className="edu-flex edu-justify-end edu-gap-3">
            <GhostButton onClick={() => setConfirmDelete(null)}>Hủy</GhostButton>
            <PrimaryButton onClick={() => handleDelete(confirmDelete._id?.toString() || confirmDelete.id)} className="edu-imp-bg-ticket">Xóa trò chơi</PrimaryButton>
          </div>
        </Modal>
      )}
      {shareGame && (
        <Modal onClose={() => setShareGame(null)}>
          <h3 className="edu-font-display edu-text-xl edu-text-ink edu-mb-2">Vé mời "{shareGame.name}"</h3>
          <p className="edu-text-sm edu-text-8a7c63 edu-mb-4">Học sinh nhập mã vé sau tại màn hình "Tham gia trò chơi":</p>
          <TicketStub icon={<Ticket className="edu-w-4 edu-h-4" />} code={shareGame.code} notchBg="#FFFBF2" />
          <div className="edu-flex edu-justify-end edu-mt-6">
            <PrimaryButton onClick={() => setShareGame(null)}>Đã hiểu</PrimaryButton>
          </div>
        </Modal>
      )}
      {publishGame && (
        <Modal onClose={() => !publishing && setPublishGame(null)}>
          <h3 className="edu-font-display edu-text-xl edu-text-ink edu-mb-2">Xuất bản "{publishGame.name}"?</h3>
          <p className="edu-text-sm edu-text-8a7c63 edu-mb-2">
            Bản current ({publishGame.questionsCount || 0} câu hỏi) sẽ được chốt thành một phiên bản mới.
            Học sinh đang online sẽ nhận được thông báo cập nhật và tải bản mới cho lượt chơi kế tiếp.
          </p>
          <p className="edu-text-sm edu-text-8a7c63 edu-mb-6">Ván đang chơi vẫn dùng phiên bản cũ cho tới khi kết thúc.</p>
          <div className="edu-flex edu-justify-end edu-gap-3">
            <GhostButton onClick={() => setPublishGame(null)} disabled={publishing}>Hủy</GhostButton>
            <PrimaryButton onClick={handlePublish} disabled={publishing} className="edu-imp-bg-teal">
              {publishing ? "Đang xuất bản..." : "Xuất bản"}
            </PrimaryButton>
          </div>
        </Modal>
      )}
      {versionsGame && (
        <Modal onClose={() => setVersionsGame(null)}>
          <h3 className="edu-font-display edu-text-xl edu-text-ink edu-mb-4">Lịch sử phiên bản "{versionsGame.name}"</h3>
          {versionsError && <ErrorState subtitle={versionsError} onRetry={() => openVersions(versionsGame)} />}
          {!versionsError && !versions && <Loader label="Đang tải lịch sử..." />}
          {!versionsError && versions && versions.length === 0 && (
            <EmptyState icon={<FolderOpen />} title="Chưa có phiên bản nào" subtitle="Bấm nút Xuất bản trên thẻ trò chơi để tạo phiên bản đầu tiên." />
          )}
          {!versionsError && versions && versions.length > 0 && (
            <div className="edu-max-h-50vh edu-overflow-y-auto edu-space-y-2 edu-mb-4">
              {versions.map(v => (
                <div key={v.id || v._id} className="note-card edu-p-3 edu-flex edu-items-center edu-justify-between edu-gap-3">
                  <div className="edu-min-w-0-179d12">
                    <p className="edu-font-display edu-text-base edu-text-ink">
                      v{v.version}
                      {publishedVersions[versionsGame._id?.toString() || versionsGame.id] === v.version && (
                        <span className="edu-ml-2 edu-text-10px edu-font-mono edu-uppercase edu-px-1-5 edu-py-0-5 edu-rounded-full edu-bg-teal-15 edu-text-teal edu-border edu-border-teal-30 edu-align-middle">hiện hành</span>
                      )}
                    </p>
                    <p className="edu-text-11px edu-font-mono edu-text-8a7c63">
                      {v.questionsCount || 0} câu hỏi · {v.publishedAt ? formatDateTimeVN(v.publishedAt) : "—"}
                      {v.publishedBy?.name ? ` · ${v.publishedBy.name}` : ""}
                    </p>
                  </div>
                  <button
                    onClick={() => handleRestore(v.version)}
                    disabled={restoring !== null}
                    className="edu-text-xs edu-sm-text-sm edu-font-semibold edu-text-ticket edu-hover-underline edu-whitespace-nowrap edu-disabled-opacity-50"
                  >
                    {restoring === v.version ? "Đang khôi phục..." : "Khôi phục"}
                  </button>
                </div>
              ))}
            </div>
          )}
          <div className="edu-flex edu-justify-end">
            <GhostButton onClick={() => setVersionsGame(null)}>Đóng</GhostButton>
          </div>
        </Modal>
      )}
    </div>
  );
}
