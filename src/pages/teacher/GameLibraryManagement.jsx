import { useCallback, useEffect, useState } from 'react'
import { gameService, statsService } from '../../services/api.js'
import { navigate } from '../../lib/router.js'
import { gameDataService } from '../../services/gameDataService.js'
import { useSubjects, useCategories, useTemplates } from '../../lib/hooks.js'
import { BulkDeleteBar, Checkbox, EmptyState, ErrorState, GhostButton, IconButton, IconCast, IconEdit, IconPlay, IconTrash, Loader, ManagementHeader, Modal, PrimaryButton, TemplateThumb, StatusBadge, TicketStub, useViewMode, ViewToggle } from '../../components/ui';
import { useBulkSelection, bulkInChunks } from '../../lib/hooks.js';
import { socket } from '../../socket/socket.js'
import { SOCKET_EVENTS } from '../../socket/socket.events.js'
import RangePagination from '../../components/RangePagination.jsx'
import { Copy, Ticket, Search, Layers, Rocket, FilePen, TrendingUp, Database, ClockFading, WifiOff, Wifi, FolderOpen } from 'lucide-react'

const PAGE_SIZE = 12;

function StatCard({ icon: Icon, label, value, tone = "ink" }) {
  const tones = {
    ink: "bg-[#f0f6fc] text-[#2271b1] border-[#c3c4c7]",
    teal: "bg-teal/10 text-teal border-teal/30",
    gold: "bg-gold/15 text-[#8a6a10] border-gold/40",
    ticket: "bg-ticket/10 text-ticket border-ticket/30",
  };
  return (
    <div className="note-card p-3 sm:p-4 flex items-center gap-3">
      <div className={`w-10 h-10 rounded flex items-center justify-center border shrink-0 ${tones[tone] || tones.ink}`}>
        <Icon className="w-5 h-5" />
      </div>
      <div className="min-w-0">
        <p className="text-[11px] text-[#8A7C63] truncate">{label}</p>
        <p className="text-xl sm:text-2xl text-ink leading-tight">{value}</p>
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
    <div className="note-card p-4 flex flex-col gap-3 anim-pop hover:-translate-y-0.5 transition shadow-[0_2px_0_rgba(0,0,0,0.06)]">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-start gap-2">
          {onToggleSelect && <Checkbox checked={!!selected} onChange={() => onToggleSelect()} />}
          <TemplateThumb thumbnail={tpl?.thumbnail} name={tpl?.name || game.name} ring={tpl ? tpl.ring : "#1D2E4A"} size={44} />
        </div>
        <StatusBadge status={game.status} />
      </div>
      <div>
        <h3 className="font-display text-base sm:text-lg text-ink leading-snug clamp-2">{game.name}</h3>
        {tpl ? (
          <button onClick={() => navigate(`/dashboard/templates/${tpl._id}`)} title="Xem template gốc"
            className="mt-1.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-body font-semibold bg-ink/5 text-ink/70 border border-ink/15 hover:border-ink/35 transition max-w-full">
            <Layers className="w-3 h-3 shrink-0" />
            <span className="truncate">{tpl.name}</span>
          </button>
        ) : (tplId && templates.length > 0 ? (
          <p className="mt-1.5 text-[11px] text-[#B7A987] italic">Template không tồn tại</p>
        ) : null)}
        <div className="flex flex-wrap items-center gap-2 mt-2">
          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-body font-semibold bg-teal/10 text-teal border border-teal/20">
            {game.subject || "Khác"}
          </span>
          <span className="text-[11px] font-mono text-[#8A7C63]">
            {game.questionsCount || 0} câu hỏi
          </span>
          {game.deliveryMode && (
            <span
              title={game.deliveryMode === "offline" ? "Học sinh chơi được khi mất mạng (cache IndexedDB)" : "Luôn tải dữ liệu từ server khi chơi"}
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono uppercase border ${game.deliveryMode === "offline" ? "bg-gold/15 text-[#8a6a10] border-gold/40" : "bg-ticket/10 text-ticket border-ticket/30"}`}
            >
              {game.deliveryMode === "offline" ? <WifiOff className="w-3 h-3" /> : <Wifi className="w-3 h-3" />}
              {game.deliveryMode}
            </span>
          )}
          {publishedVersion > 0 && (
            <span className="text-[11px] font-mono text-[#8A7C63]" title="Phiên bản đã xuất bản mới nhất">v{publishedVersion}</span>
          )}
        </div>
      </div>
      <div className="flex items-center gap-2 text-xs text-[#8A7C63] font-mono">
        <IconPlay className="w-3.5 h-3.5" />
        <span>{Number(game.playersCount) || 0} lượt chơi</span>
      </div>
      <hr className="dash-rule my-1" />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          <IconButton title="Chỉnh sửa" onClick={onEdit}><IconEdit className="w-5 h-5" /></IconButton>
          <IconButton title="Nhân bản" onClick={onDuplicate}><Copy className="w-5 h-5" /></IconButton>
          <IconButton title="Xuất bản phiên bản mới" onClick={onPublish}><Rocket className="w-5 h-5" /></IconButton>
          <IconButton title="Lịch sử phiên bản" onClick={onVersions}><ClockFading className="w-5 h-5" /></IconButton>
          {onShare && game.status === "published" && (
            <IconButton title="Chia sẻ" onClick={onShare}><Ticket className="w-5 h-5" /></IconButton>
          )}
          <IconButton title="Xóa" onClick={onDelete}><IconTrash className="w-5 h-5" /></IconButton>
        </div>
        <button onClick={onResults} className="text-xs sm:text-sm font-semibold text-ticket hover:underline whitespace-nowrap">
          Kết quả →
        </button>
      </div>
      {onLive && game.status === "published" && (
        <button onClick={onLive} className="text-xs font-semibold text-teal hover:underline self-start">
          Phát trực tiếp <IconCast className="w-3 h-3 inline ml-1" />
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
    Promise.all(
      games.map(g => {
        const gid = g._id?.toString() || g.id;
        return gameDataService.getVersion(gid)
          .then(info => [gid, info?.version || 0])
          .catch(() => [gid, 0]);
      })
    ).then(pairs => {
      if (!cancelled) setPublishedVersions(Object.fromEntries(pairs));
    });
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

  /**
   * Nạp dữ liệu mẫu từ server/data/*.json (templates, games, câu hỏi...).
   * POST /api/seed chạy idempotent — bỏ qua bản ghi đã có, nên bấm nhiều lần
   * cũng an toàn. Dùng để bổ sung template + game solo/coop còn thiếu.
   */
  const [seeding, setSeeding] = useState(false);
  const handleSeed = async () => {
    if (seeding) return;
    setSeeding(true);
    try {
      const r = await gameService.seed();
      // Server trả { templates:{total,added,updated}, games:{...}, questions:{...} }
      const tpl = r?.templates || {};
      const addedGames = r?.games?.added ?? 0;
      const addedAll = ["templates", "categories", "subjects", "games", "questions", "players"]
        .reduce((s, k) => s + (r?.[k]?.added ?? 0), 0);
      const updatedAll = Object.values(r || {})
        .reduce((s, v) => s + (v?.updated ?? 0), 0);

      let msg;
      if (addedAll === 0 && updatedAll === 0) {
        msg = "Dữ liệu đã đầy đủ và khớp với server — không có gì để nạp.";
      } else {
        const bits = [];
        if (addedAll) bits.push(`${addedAll} mục mới`);
        if (updatedAll) bits.push(`${updatedAll} mục được cập nhật`);
        msg = `Đã nạp: ${bits.join(", ")}.`;
        if (tpl.updated) msg += ` Trong đó ${tpl.updated} template được ghi lại.`;
        if (addedGames) msg += ` Game mới: ${addedGames}.`;
      }
      showToast(msg, "success");
      await load();
      loadStats();
      onChanged?.();
    } catch (e) {
      showToast(e?.message || "Không nạp được dữ liệu mẫu.", "error");
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <ManagementHeader subtitle="Quản lý nội dung" title="Trò chơi" />
        <div className="flex items-center gap-3">
          {/* <button
            onClick={handleSeed}
            disabled={seeding}
            title="Nạp template + trò chơi solo/coop mẫu từ server/data"
            className="note-card px-4 py-2.5 text-sm font-semibold text-ink flex items-center gap-2
                       hover:bg-[#FFF8E7] disabled:opacity-50 disabled:cursor-not-allowed transition"
          >
            <Database className={`w-4 h-4 ${seeding ? "animate-spin" : ""}`} />
            {seeding ? "Đang nạp..." : "Nạp dữ liệu mẫu"}
          </button> */}
          <PrimaryButton onClick={onCreate}>+ Tạo trò chơi</PrimaryButton>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard icon={Layers} label="Tổng số trò chơi" value={stats ? stats.total : "—"} tone="ink" />
        <StatCard icon={Rocket} label="Đã xuất bản" value={stats ? stats.published : "—"} tone="teal" />
        <StatCard icon={FilePen} label="Bản nháp" value={stats ? stats.drafts : "—"} tone="gold" />
        <StatCard icon={TrendingUp} label="Lượt chơi / tuần" value={stats ? stats.weeklyPlays.toLocaleString("vi-VN") : "—"} tone="ticket" />
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#B7A987]" />
          <input value={query} onChange={e => onQueryChange(e.target.value)} placeholder="Tìm theo tên hoặc chủ đề..."
            className="w-full note-card pl-10 pr-4 py-2.5 text-sm placeholder:text-[#B7A987]" />
        </div>
        <select value={subject} onChange={e => onSubjectChange(e.target.value)} className="note-card px-4 py-2.5 text-sm">
          <option value="all">Tất cả môn học</option>
          {subjects.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select value={status} onChange={e => onStatusChange(e.target.value)} className="note-card px-4 py-2.5 text-sm">
          <option value="all">Tất cả trạng thái</option>
          <option value="published">Đã xuất bản</option>
          <option value="draft">Bản nháp</option>
        </select>
        <select value={templateFilter} onChange={e => onTemplateChange(e.target.value)} className="note-card px-4 py-2.5 text-sm">
          <option value="all">Tất cả template</option>
          {templates.map(t => <option key={t._id} value={t._id}>{t.name}</option>)}
        </select>
        <ViewToggle mode={mode} onChange={setMode} className="inline-flex self-center" />
      </div>

      <div className="flex flex-wrap gap-2">
        {categories.map(c => (
          <button key={c.id} onClick={() => onCategoryChange(c.id)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-body border transition ${category === c.id ? "bg-ink text-paper border-ink" : "border-ink/15 text-ink/70 hover:border-ink/35"}`}>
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
        <EmptyState icon={<Search />} title="Không tìm thấy trò chơi phù hợp" subtitle="Thử đổi từ khóa tìm kiếm hoặc bộ lọc, hoặc tạo một trò chơi mới."
          action={<PrimaryButton onClick={onCreate} className="mt-2">+ Tạo trò chơi</PrimaryButton>} />
      )}
      {!error && games && games.length > 0 && (
        <>
          {mode === "grid" ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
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
                  <th>Lượt chơi</th>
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
                      <td className="font-semibold">
                        {g.name}
                        {rowTpl ? (
                          <button onClick={() => navigate(`/dashboard/templates/${rowTpl._id}`)} title="Xem template gốc"
                            className="block text-[11px] font-body font-semibold text-ink/50 hover:text-ticket hover:underline mt-0.5">
                            {rowTpl.name}
                          </button>
                        ) : (rowTplId && templates.length > 0 ? (
                          <span className="block text-[11px] font-normal text-[#B7A987] italic mt-0.5">Template không tồn tại</span>
                        ) : null)}
                      </td>
                      <td><StatusBadge status={g.status} /></td>
                      <td>{g.subject || "Khác"}</td>
                      <td>{g.questionsCount || 0}</td>
                      <td>{Number(g.playersCount) || 0}</td>
                      <td>
                        <div className="flex items-center justify-end gap-3 whitespace-nowrap">
                          <button onClick={() => onEdit(gid)} className="text-xs font-semibold text-[#2271b1] hover:underline">Sửa</button>
                          <button onClick={() => handleDuplicate(gid)} className="text-xs font-semibold text-ink/60 hover:underline">Nhân bản</button>
                          <button onClick={() => setPublishGame(g)} className="text-xs font-semibold text-ink/60 hover:underline">Xuất bản</button>
                          <button onClick={() => openVersions(g)} className="text-xs font-semibold text-ink/60 hover:underline">Phiên bản</button>
                          {g.status === "published" && (
                            <button onClick={() => setShareGame(g)} className="text-xs font-semibold text-ink/60 hover:underline">Chia sẻ</button>
                          )}
                          <button onClick={() => onResults(gid)} className="text-xs font-semibold text-ticket hover:underline">Kết quả</button>
                          {g.status === "published" && (
                            <button onClick={() => handleLive(g)} className="text-xs font-semibold text-teal hover:underline">Phát trực tiếp</button>
                          )}
                          <button onClick={() => setConfirmDelete(g)} className="text-xs font-semibold text-red-400 hover:underline">Xoá</button>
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
            <div className="flex justify-center pt-2">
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
          <h3 className="font-display text-xl text-ink mb-2">Xóa "{confirmDelete.name}"?</h3>
          <p className="text-sm text-[#8A7C63] mb-6">Thao tác này không thể hoàn tác. Toàn bộ câu hỏi và kết quả liên quan sẽ bị xóa.</p>
          <div className="flex justify-end gap-3">
            <GhostButton onClick={() => setConfirmDelete(null)}>Hủy</GhostButton>
            <PrimaryButton onClick={() => handleDelete(confirmDelete._id?.toString() || confirmDelete.id)} className="!bg-ticket">Xóa trò chơi</PrimaryButton>
          </div>
        </Modal>
      )}
      {shareGame && (
        <Modal onClose={() => setShareGame(null)}>
          <h3 className="font-display text-xl text-ink mb-2">Vé mời "{shareGame.name}"</h3>
          <p className="text-sm text-[#8A7C63] mb-4">Học sinh nhập mã vé sau tại màn hình "Tham gia trò chơi":</p>
          <TicketStub icon={<Ticket className="w-4 h-4" />} code={shareGame.code} notchBg="#FFFBF2" />
          <div className="flex justify-end mt-6">
            <PrimaryButton onClick={() => setShareGame(null)}>Đã hiểu</PrimaryButton>
          </div>
        </Modal>
      )}
      {publishGame && (
        <Modal onClose={() => !publishing && setPublishGame(null)}>
          <h3 className="font-display text-xl text-ink mb-2">Xuất bản "{publishGame.name}"?</h3>
          <p className="text-sm text-[#8A7C63] mb-2">
            Bản current ({publishGame.questionsCount || 0} câu hỏi) sẽ được chốt thành một phiên bản mới.
            Học sinh đang online sẽ nhận được thông báo cập nhật và tải bản mới cho lượt chơi kế tiếp.
          </p>
          <p className="text-sm text-[#8A7C63] mb-6">Ván đang chơi vẫn dùng phiên bản cũ cho tới khi kết thúc.</p>
          <div className="flex justify-end gap-3">
            <GhostButton onClick={() => setPublishGame(null)} disabled={publishing}>Hủy</GhostButton>
            <PrimaryButton onClick={handlePublish} disabled={publishing} className="!bg-teal">
              {publishing ? "Đang xuất bản..." : "Xuất bản"}
            </PrimaryButton>
          </div>
        </Modal>
      )}
      {versionsGame && (
        <Modal onClose={() => setVersionsGame(null)}>
          <h3 className="font-display text-xl text-ink mb-4">Lịch sử phiên bản "{versionsGame.name}"</h3>
          {versionsError && <ErrorState subtitle={versionsError} onRetry={() => openVersions(versionsGame)} />}
          {!versionsError && !versions && <Loader label="Đang tải lịch sử..." />}
          {!versionsError && versions && versions.length === 0 && (
            <EmptyState icon={<FolderOpen />} title="Chưa có phiên bản nào" subtitle="Bấm nút Xuất bản trên thẻ trò chơi để tạo phiên bản đầu tiên." />
          )}
          {!versionsError && versions && versions.length > 0 && (
            <div className="max-h-[50vh] overflow-y-auto space-y-2 mb-4">
              {versions.map(v => (
                <div key={v.id || v._id} className="note-card p-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-display text-base text-ink">
                      v{v.version}
                      {publishedVersions[versionsGame._id?.toString() || versionsGame.id] === v.version && (
                        <span className="ml-2 text-[10px] font-mono uppercase px-1.5 py-0.5 rounded-full bg-teal/15 text-teal border border-teal/30 align-middle">hiện hành</span>
                      )}
                    </p>
                    <p className="text-[11px] font-mono text-[#8A7C63]">
                      {v.questionsCount || 0} câu hỏi · {v.publishedAt ? new Date(v.publishedAt).toLocaleString("vi-VN") : "—"}
                      {v.publishedBy?.name ? ` · ${v.publishedBy.name}` : ""}
                    </p>
                  </div>
                  <button
                    onClick={() => handleRestore(v.version)}
                    disabled={restoring !== null}
                    className="text-xs sm:text-sm font-semibold text-ticket hover:underline whitespace-nowrap disabled:opacity-50"
                  >
                    {restoring === v.version ? "Đang khôi phục..." : "Khôi phục"}
                  </button>
                </div>
              ))}
            </div>
          )}
          <div className="flex justify-end">
            <GhostButton onClick={() => setVersionsGame(null)}>Đóng</GhostButton>
          </div>
        </Modal>
      )}
    </div>
  );
}
