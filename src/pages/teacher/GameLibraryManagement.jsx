import { useCallback, useEffect, useState } from 'react'
import { Button, Input, Select, BulkDeleteBar, Checkbox, EmptyState, ErrorState, RowActions, IconCast, IconEdit, IconPlay, IconTrash, Loader, ManagementHeader, Modal, TemplateThumb, StatusBadge, TicketStub, useViewMode, ViewToggle } from "../../components/ui";
import { gameService, statsService } from '../../services/api.js'
import { navigate } from '../../lib/router.js'
import { gameDataService } from '../../services/gameDataService.js'
import { useSubjects, useCategories, useTemplates } from '../../lib/hooks.js'
import { useBulkSelection, bulkInChunks } from '../../lib/hooks.js';
import { socket } from '../../socket/socket.js'
import { SOCKET_EVENTS } from '../../socket/socket.events.js'
import RangePagination from '../../components/RangePagination.jsx'
import { Copy, Ticket, Search, Layers, Rocket, FilePen, TrendingUp, ClockFading, WifiOff, Wifi, FolderOpen } from 'lucide-react'
import { formatDateTimeVN, formatNumberVN } from "../../lib/formatVi.js";

const PAGE_SIZE = 12;

function StatCard({ icon: Icon, label, value, tone = "ink", hint }) {
  const tones = {
    ink: "game-library__ink admin-bg-surface",
    teal: "game-library__teal admin-bg-surface admin-accent-surface",
    gold: "game-library__gold admin-bg-surface admin-accent-surface",
    ticket: "game-library__ticket admin-border-ticket admin-bg-surface admin-accent-surface",
  };
  return (
    <div className="game-library__layout admin-flex-row note-card">
      <div className={`game-library__layout--2 admin-flex-row ${tones[tone] || tones.ink}`}>
        <Icon className="game-library__icon" />
      </div>
      <div className="game-library__block admin-flex-grow admin-min-width-zero">
        <p className="game-library__text admin-muted-text">{label}</p>
        <p className="game-library__text--2">{value}</p>
        {hint && <p className="game-library__text--3 admin-muted-text">{hint}</p>}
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
    <div className="game-library__layout--3 admin-flat-shadow admin-flex-row note-card anim-pop">
      <div className="game-library__layout--4 admin-flex-row">
        <div className="game-library__layout--5 admin-flex-row">
          {onToggleSelect && <Checkbox checked={!!selected} onChange={() => onToggleSelect()} />}
          <TemplateThumb thumbnail={tpl?.thumbnail} name={tpl?.name || game.name} ring={tpl ? tpl.ring : "#1D2E4A"} size={44} />
        </div>
        <StatusBadge status={game.status} />
      </div>
      <div>
        <h3 className="game-library__subsection-title clamp-2">{game.name}</h3>
        {tpl ? (
          <Button onClick={() => navigate(`/dashboard/templates/${tpl._id}`)} title="Xem template gốc"
            className="game-library__button admin-muted-text admin-bg-surface admin-accent-surface admin-pill">
            <Layers className="game-library__layers" />
            <span className="game-library__text--4">{tpl.name}</span>
          </Button>
        ) : (tplId && templates.length > 0 ? (
          <p className="game-library__text--5 admin-muted-text">Template không tồn tại</p>
        ) : null)}
        <div className="game-library__layout--6 admin-flex-row">
          <span className="game-library__badge admin-bg-surface admin-accent-surface admin-pill">
            {game.subject || "Khác"}
          </span>
          <span className="game-library__text--6 admin-muted-text">
            {game.questionsCount || 0} câu hỏi
          </span>
          {game.deliveryMode && (
            <span
              title={game.deliveryMode === "offline" ? "Học sinh chơi được khi mất mạng (cache IndexedDB)" : "Luôn tải dữ liệu từ server khi chơi"}
              className={`game-library__text--7 admin-pill ${game.deliveryMode === "offline" ? "game-library__text--8 admin-bg-surface admin-accent-surface" : "game-library__text--9 admin-border-ticket admin-bg-surface admin-accent-surface"}`}
            >
              {game.deliveryMode === "offline" ? <WifiOff className="game-library__wifi-off" /> : <Wifi className="game-library__wifi" />}
              {game.deliveryMode}
            </span>
          )}
          {publishedVersion > 0 && (
            <span className="game-library__text--6 admin-muted-text" title="Phiên bản đã xuất bản mới nhất">v{publishedVersion}</span>
          )}
        </div>
      </div>
      <div className="game-library__layout--7 admin-muted-text admin-flex-row">
        <IconPlay className="game-library__icon-play" />
        <span title="Ván đã được máy chủ chấm, toàn thời gian">{Number(game.playersCount) || 0} ván đã chấm</span>
      </div>
      <hr className="game-library__block--2 dash-rule" />
      <div className="game-library__layout--8 admin-flex-row">
        <RowActions variant="icon" actions={[
          { label: "Chỉnh sửa", icon: <IconEdit className="game-library__row-actions" />, onClick: onEdit, tone: "muted" },
          { label: "Nhân bản", icon: <Copy className="game-library__row-actions" />, onClick: onDuplicate, tone: "muted" },
          { label: "Xuất bản phiên bản mới", icon: <Rocket className="game-library__row-actions" />, onClick: onPublish, tone: "muted" },
          { label: "Lịch sử phiên bản", icon: <ClockFading className="game-library__row-actions" />, onClick: onVersions, tone: "muted" },
          ...(onShare && game.status === "published" ? [{ label: "Chia sẻ", icon: <Ticket className="game-library__row-actions" />, onClick: onShare, tone: "muted" }] : []),
          { label: "Xóa", icon: <IconTrash className="game-library__row-actions" />, onClick: onDelete, tone: "red" },
        ]} />
        <Button onClick={onResults} className="game-library__button--2">
          Kết quả →
        </Button>
      </div>
      {onLive && game.status === "published" && (
        <Button onClick={onLive} className="game-library__button--3">
          Phát trực tiếp <IconCast className="game-library__icon-cast" />
        </Button>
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
    statsService.get({ scope: 'library' }).then(s => {
      if (!s?.totals) return;
      const weeklyPlays = Array.isArray(s.activity)
        ? s.activity.reduce((sum, a) => sum + (a.count || 0), 0)
        : 0;
      setStats({
        total: s.totals.games || 0, published: s.totals.published || 0,
        drafts: s.totals.drafts || 0, archived: s.totals.archived || 0,
        plays: s.totals.plays || 0, playsAll: s.totals.playsAllResults || 0,
        unverified: s.totals.unverifiedResults || 0, players: s.totals.players || 0,
        avgScore: s.totals.avgScore, avgAccuracy: s.totals.avgAccuracy, avgTime: s.totals.avgTime || 0,
        weeklyPlays, topGame: s.topGames?.[0] || null,
        neverPlayed: s.attention?.neverPlayed?.length || 0,
        subjects: s.subjects?.length || 0, warnings: s.meta?.warnings || [],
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
    <div className="game-library__block--3">
      <div className="edu-page-head-row">
        <ManagementHeader subtitle="Quản lý nội dung" title="Trò chơi" />
        <div className="edu-page-title__actions">
          <Button variant="primary" onClick={onCreate}>+ Tạo trò chơi</Button>
        </div>
      </div>

      <div className="game-library__grid">
        <StatCard icon={Layers} label="Trò chơi trong kho quản trị" hint="Không gồm game offline có sẵn" value={stats ? stats.total : "—"} tone="ink" />
        <StatCard icon={Rocket} label="Đã xuất bản" value={stats ? stats.published : "—"} tone="teal" />
        <StatCard icon={FilePen} label="Bản nháp" value={stats ? stats.drafts : "—"} tone="gold" />
        <StatCard icon={TrendingUp} label="Ván đã chấm / 7 ngày" hint="7 ngày lịch gồm hôm nay, giờ VN" value={stats ? formatNumberVN(stats.weeklyPlays) : "—"} tone="ticket" />
        <StatCard icon={Layers} label="Trạng thái khác / lưu trữ" value={stats ? formatNumberVN(stats.archived) : "—"} tone="ink" />
        <StatCard icon={TrendingUp} label="Ván đã chấm toàn thời gian" hint={stats ? `${formatNumberVN(stats.playsAll)} phiếu · ${formatNumberVN(stats.unverified)} chưa chấm` : undefined} value={stats ? formatNumberVN(stats.plays) : "—"} tone="teal" />
        <StatCard icon={Rocket} label="Học sinh đã chơi" hint={stats?.topGame ? `Chơi nhiều nhất: ${stats.topGame.name} (${formatNumberVN(stats.topGame.playedCount)} ván)` : undefined} value={stats ? formatNumberVN(stats.players) : "—"} tone="gold" />
        <StatCard icon={FilePen} label="Điểm / chính xác TB" hint={stats ? `TB ${stats.avgTime}s/ván · ${stats.subjects} môn · ${stats.neverPlayed} trò chưa ai chơi` : undefined} value={stats ? `${stats.avgScore ?? "—"} · ${stats.avgAccuracy ?? "—"}%` : "—"} tone="ticket" />
      </div>
      {stats?.warnings?.length > 0 && <p className="game-library__text--3 admin-muted-text">{stats.warnings.join(" ")}</p>}

      <div className="game-library__layout--9 admin-flex-row">
        <div className="game-library__block--4 admin-relative">
          <Search className="game-library__search admin-muted-text" aria-hidden="true" />
          <Input variant="plain" eventChange value={query} onChange={e => onQueryChange(e.target.value)} placeholder="Tìm theo tên hoặc chủ đề..."
            aria-label="Tìm trò chơi theo tên hoặc chủ đề"
            className="game-library__field admin-min-width-zero note-card" />
        </div>
        <Select variant="plain" eventChange value={subject} onChange={e => onSubjectChange(e.target.value)} aria-label="Lọc theo môn học" className="game-library__select admin-min-width-zero note-card">
          <option value="all">Tất cả môn học</option>
          {subjects.map(s => <option key={s} value={s}>{s}</option>)}
        </Select>
        <Select variant="plain" eventChange value={status} onChange={e => onStatusChange(e.target.value)} aria-label="Lọc theo trạng thái" className="game-library__select admin-min-width-zero note-card">
          <option value="all">Tất cả trạng thái</option>
          <option value="published">Đã xuất bản</option>
          <option value="draft">Bản nháp</option>
        </Select>
        <Select variant="plain" eventChange value={templateFilter} onChange={e => onTemplateChange(e.target.value)} aria-label="Lọc theo template" className="game-library__select--2 admin-min-width-zero note-card">
          <option value="all">Tất cả template</option>
          {templates.map(t => <option key={t._id} value={t._id}>{t.name}</option>)}
        </Select>
        <ViewToggle mode={mode} onChange={setMode} className="game-library__view-toggle" />
      </div>

      <div className="game-library__layout--10 admin-flex-row">
        {categories.map(c => (
          <Button key={c.id} onClick={() => onCategoryChange(c.id)}
            className={`game-library__button--4 admin-pill ${category === c.id ? "game-library__button--5 admin-ink-surface admin-bg-surface admin-accent-surface" : "game-library__button--6 admin-muted-text"}`}>
            {c.label}
          </Button>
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
          <div className="game-library__grid--2">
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
                      <td className="game-library__cell">
                        {g.name}
                        {rowTpl ? (
                          <Button onClick={() => navigate(`/dashboard/templates/${rowTpl._id}`)} title="Xem template gốc"
                            className="game-library__button--7 admin-muted-text">
                            {rowTpl.name}
                          </Button>
                        ) : (rowTplId && templates.length > 0 ? (
                          <span className="game-library__text--10 admin-muted-text">Template không tồn tại</span>
                        ) : null)}
                      </td>
                      <td><StatusBadge status={g.status} /></td>
                      <td>{g.subject || "Khác"}</td>
                      <td>{g.questionsCount || 0}</td>
                      <td>{Number(g.playersCount) || 0}</td>
                      <td>
                        <div className="game-library__layout--11 admin-flex-row">
                          <Button onClick={() => onEdit(gid)} className="game-library__button--8">Sửa</Button>
                          <Button onClick={() => handleDuplicate(gid)} className="game-library__button--9 admin-muted-text">Nhân bản</Button>
                          <Button onClick={() => setPublishGame(g)} className="game-library__button--9 admin-muted-text">Xuất bản</Button>
                          <Button onClick={() => openVersions(g)} className="game-library__button--9 admin-muted-text">Phiên bản</Button>
                          {g.status === "published" && (
                            <Button onClick={() => setShareGame(g)} className="game-library__button--9 admin-muted-text">Chia sẻ</Button>
                          )}
                          <Button onClick={() => onResults(gid)} className="game-library__button--10">Kết quả</Button>
                          {g.status === "published" && (
                            <Button onClick={() => handleLive(g)} className="game-library__button--11">Phát trực tiếp</Button>
                          )}
                          <Button onClick={() => setConfirmDelete(g)} className="game-library__button--12">Xoá</Button>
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
            <div className="game-library__layout--12 admin-flex-row">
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
          <h3 className="game-library__subsection-title--2">Xóa "{confirmDelete.name}"?</h3>
          <p className="game-library__text--11 admin-muted-text">Thao tác này không thể hoàn tác. Toàn bộ câu hỏi và kết quả liên quan sẽ bị xóa.</p>
          <div className="game-library__layout--13 admin-flex-row">
            <Button variant="ghost" onClick={() => setConfirmDelete(null)}>Hủy</Button>
            <Button variant="primary" onClick={() => handleDelete(confirmDelete._id?.toString() || confirmDelete.id)} className="game-library__primary-button">Xóa trò chơi</Button>
          </div>
        </Modal>
      )}
      {shareGame && (
        <Modal onClose={() => setShareGame(null)}>
          <h3 className="game-library__subsection-title--2">Vé mời "{shareGame.name}"</h3>
          <p className="game-library__text--12 admin-muted-text">Học sinh nhập mã vé sau tại màn hình "Tham gia trò chơi":</p>
          <TicketStub icon={<Ticket className="game-library__ticket-stub" />} code={shareGame.code} notchBg="#FFFBF2" />
          <div className="game-library__layout--14 admin-flex-row">
            <Button variant="primary" onClick={() => setShareGame(null)}>Đã hiểu</Button>
          </div>
        </Modal>
      )}
      {publishGame && (
        <Modal onClose={() => !publishing && setPublishGame(null)}>
          <h3 className="game-library__subsection-title--2">Xuất bản "{publishGame.name}"?</h3>
          <p className="game-library__text--13 admin-muted-text">
            Bản current ({publishGame.questionsCount || 0} câu hỏi) sẽ được chốt thành một phiên bản mới.
            Học sinh đang online sẽ nhận được thông báo cập nhật và tải bản mới cho lượt chơi kế tiếp.
          </p>
          <p className="game-library__text--11 admin-muted-text">Ván đang chơi vẫn dùng phiên bản cũ cho tới khi kết thúc.</p>
          <div className="game-library__layout--13 admin-flex-row">
            <Button variant="ghost" onClick={() => setPublishGame(null)} disabled={publishing}>Hủy</Button>
            <Button variant="primary" onClick={handlePublish} disabled={publishing} className="game-library__primary-button--2">
              {publishing ? "Đang xuất bản..." : "Xuất bản"}
            </Button>
          </div>
        </Modal>
      )}
      {versionsGame && (
        <Modal onClose={() => setVersionsGame(null)}>
          <h3 className="game-library__subsection-title--3">Lịch sử phiên bản "{versionsGame.name}"</h3>
          {versionsError && <ErrorState subtitle={versionsError} onRetry={() => openVersions(versionsGame)} />}
          {!versionsError && !versions && <Loader label="Đang tải lịch sử..." />}
          {!versionsError && versions && versions.length === 0 && (
            <EmptyState icon={<FolderOpen />} title="Chưa có phiên bản nào" subtitle="Bấm nút Xuất bản trên thẻ trò chơi để tạo phiên bản đầu tiên." />
          )}
          {!versionsError && versions && versions.length > 0 && (
            <div className="game-library__block--5">
              {versions.map(v => (
                <div key={v.id || v._id} className="game-library__layout--15 admin-flex-row note-card">
                  <div className="game-library__block--6 admin-min-width-zero">
                    <p className="game-library__text--14">
                      v{v.version}
                      {publishedVersions[versionsGame._id?.toString() || versionsGame.id] === v.version && (
                        <span className="game-library__badge--2 admin-bg-surface admin-accent-surface admin-pill">hiện hành</span>
                      )}
                    </p>
                    <p className="game-library__text--6 admin-muted-text">
                      {v.questionsCount || 0} câu hỏi · {v.publishedAt ? formatDateTimeVN(v.publishedAt) : "—"}
                      {v.publishedBy?.name ? ` · ${v.publishedBy.name}` : ""}
                    </p>
                  </div>
                  <Button
                    onClick={() => handleRestore(v.version)}
                    disabled={restoring !== null}
                    className="game-library__button--13"
                  >
                    {restoring === v.version ? "Đang khôi phục..." : "Khôi phục"}
                  </Button>
                </div>
              ))}
            </div>
          )}
          <div className="game-library__layout--16 admin-flex-row">
            <Button variant="ghost" onClick={() => setVersionsGame(null)}>Đóng</Button>
          </div>
        </Modal>
      )}
    </div>
  );
}
