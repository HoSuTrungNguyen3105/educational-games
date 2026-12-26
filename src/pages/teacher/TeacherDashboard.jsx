import { useCallback, useEffect, useState } from 'react'
import { apiFetch, gameService, statsService } from '../../services/api.js'
import { navigate } from '../../lib/router.js'
import { useTemplates } from '../../lib/hooks.js'
import { EmptyState, ErrorState, GhostButton, IconAdd, IconButton, IconCheckCircle, IconEdit, IconTrash, IconUsers, Loader, Modal, PrimaryButton, TemplateThumb, StatusBadge, TicketStub, IconChart, IconCast } from '../../components/ui';
import { socket } from '../../socket/socket.js'
import { useSocketConnectionState } from '../../socket/socket.listeners.js'
import { SOCKET_EVENTS } from '../../socket/socket.events.js'
import {
  Gamepad2,
  Ticket,
  Target,
    TrendingUp,
  Trophy,
  Medal,
  BookOpen,
  TriangleAlert,
  Library,
  Activity,
  ChartPie,
  CalendarCheck,
  Clock,
  Layers,
} from 'lucide-react'
import { ChartCard, TrendChart, BarsChart, DonutChart, ChartLegend, seriesColor } from '../../components/charts'
import { formatNumberVN } from "../../lib/formatVi.js";

/* eslint-disable react-hooks/set-state-in-effect */

export function GameCard({ game, onEdit, onResults, onDelete, onShare }) {
  const templates = useTemplates();
  const tplId = game.templateId ? (typeof game.templateId === "string" ? game.templateId : game.templateId?.$oid || game.templateId) : null;
  const tpl = tplId ? templates.find(t => t._id === tplId) : templates.find(t => t.slug === game.template || t.id === game.template);

  return (
    <div className="note-card edu-p-4 edu-sm-p-5 edu-flex edu-flex-col edu-gap-3 anim-pop edu-hover-translate-y-0-5 edu-transition edu-shadow-0-2px-0-rgba-0-0-0-0-06">
      <div className="edu-flex edu-items-start edu-justify-between">
        <TemplateThumb thumbnail={tpl?.thumbnail} name={tpl?.name || game.name} ring={tpl ? tpl.ring : "#1D2E4A"} size={44} />
        <StatusBadge status={game.status} />
      </div>
      <div>
        <h3 className="edu-font-display edu-text-base edu-sm-text-lg edu-text-ink edu-leading-snug clamp-2">{game.name}</h3>
        <p className="edu-text-sm edu-text-8a7c63 edu-mt-1-cc2c9a clamp-2">{game.description}</p>
      </div>
      <div className="edu-flex edu-items-center edu-gap-2 edu-sm-gap-3 edu-text-xs edu-text-8a7c63 edu-font-mono edu-flex-wrap">
        <span>{game.subject}</span>
        <span>·</span>
        <span>{tpl ? tpl.category : ""}</span>
        <span>·</span>
        <span>{game.questionsCount} câu hỏi</span>
        <span>·</span>
        <span title="Ván đã được máy chủ chấm, toàn thời gian">{game.playersCount} ván đã chấm</span>
      </div>
      <hr className="dash-rule edu-my-1" />
      <div className="edu-flex edu-flex-wrap edu-items-center edu-justify-between edu-gap-2">
        <div className="edu-flex edu-flex-wrap edu-gap-1-5 edu-sm-gap-2">
          <IconButton title="Chỉnh sửa" onClick={onEdit}><IconEdit className="edu-w-5 edu-h-5" /></IconButton>
          {onShare && game.status === "published" && <IconButton title="Chia sẻ" onClick={onShare}><Ticket className="edu-w-5 edu-h-5" /></IconButton>}
          {onDelete && <IconButton title="Xóa" onClick={onDelete}><IconTrash className="edu-w-5 edu-h-5" /></IconButton>}
        </div>
        <div className="edu-flex edu-flex-wrap edu-items-center edu-gap-2">
          <button onClick={onResults} className="edu-text-xs edu-sm-text-sm edu-font-semibold edu-text-ticket edu-hover-underline edu-whitespace-nowrap">
            Kết quả →
          </button>
        </div>
      </div>
    </div>
  );
}

export default function TeacherDashboard({ user, onOpenLibrary, onCreate, onEdit, onResults, showToast }) {
  const [games, setGames] = useState(null);
  const [stats, setStats] = useState(null);
  const [days, setDays] = useState(14);
  const [error, setError] = useState(null);
  const [shareGame, setShareGame] = useState(null);
  const [alerts, setAlerts] = useState(null); // null=đang tải, false=lỗi
  useEffect(() => {
    let alive = true;
    apiFetch('/api/dashboard/alerts', { _noCache: true })
      .then((r) => { if (alive) setAlerts(r || {}); })
      .catch(() => { if (alive) setAlerts(false); });
    return () => { alive = false; };
  }, []);
  // Nhãn Realtime đọc trạng thái socket thật qua hook dùng chung: tự nối
  // khi mở dashboard (phiên BFF mới nhất ở handshake), đổi tài khoản thì
  // nối lại, connect_error để manager nối lại theo backoff — không tự
  // socket.connect() giành nhịp như bản vá trước.
  const realtimeState = useSocketConnectionState({ ensureConnected: true, userId: user?.id || null });
  const live = realtimeState === "connected";

  const load = useCallback(() => {
    setGames(null); setStats(null); setError(null);
    Promise.all([statsService.get(days), gameService.list()])
      .then(([s, g]) => { setStats(s); setGames(g); })
      .catch(e => setError(e.message || "Lỗi tải dữ liệu tổng quan"));
  }, [days]);
  useEffect(() => { load(); }, [load]);

  const handleLive = (g) => {
    if (!socket.connected) {
      showToast("Chưa kết nối realtime. Kiểm tra VITE_SOCKET_URL hoặc backend Socket.IO.", "error");
      return;
    }
    const gid = g._id?.toString() || g.id;
    socket.emit(SOCKET_EVENTS.JOIN_CLASSROOM, { gameId: gid });
    socket.emit(SOCKET_EVENTS.START_GAME, { gameId: gid });
    showToast(`Đã phát trực tiếp "${g.name}" — học sinh nhập mã ${g.code}`, "success");
  };

  const t = stats || { totals: {}, activity: [], topPlayers: [], topGames: [], subjects: [], attention: { drafts: [], neverPlayed: [] } };
  const draftGames = (stats ? stats.attention.drafts : []).map(d => ({ ...d, raw: games?.find(g => (g._id?.toString() || g.id) === d.id) }));
  const neverPlayedGames = (stats ? stats.attention.neverPlayed : []).map(n => ({ ...n, raw: games?.find(g => (g._id?.toString() || g.id) === n.id) }));
  const todoCount = draftGames.length + neverPlayedGames.length;

  return (
    <div>
      {error && <ErrorState subtitle="Không thể tải dữ liệu Dashboard." onRetry={load} />}
      {!error && !games && <Loader label="Đang tải dashboard..." />}

      {!error && games && (
        <div className="edu-flex edu-flex-col edu-xl-flex-row edu-gap-4 edu-sm-gap-5 edu-items-start">
          {/* Cột chính */}
          <div className="edu-flex-1 edu-min-w-0-179d12 edu-w-full edu-space-y-4 edu-sm-space-y-6">
            <div className="edu-flex edu-items-start edu-justify-between edu-gap-3">
              <div>
                <p className="edu-text-8a7c63 edu-text-xs edu-sm-text-sm edu-font-mono">Xin chào,</p>
                <h2 className="edu-font-display edu-text-2xl edu-sm-text-3xl edu-text-ink">{user ? user.name : "Giáo viên"}</h2>
                <p className="edu-text-xs edu-sm-text-sm edu-text-8a7c63 edu-mt-1-cc2c9a">Hôm nay lớp bạn có gì vui nào?</p>
              </div>
            </div>

            {/* Thống kê tổng quan hệ thống */}
            <AdminOverview />

            {/* Phân tích lớp học */}
            <TeacherAnalytics stats={stats} days={days} onDays={setDays} onResults={onResults} onLive={handleLive} />

            {/* Bảng xếp hạng học sinh */}
            <TopPlayers data={t.topPlayers} />

            {/* Trò chơi gần đây */}
            <div className="edu-space-y-4">
              <div className="edu-flex edu-items-center edu-justify-between">
                <h2 className="edu-font-display edu-text-lg edu-sm-text-xl edu-text-ink">Trò chơi gần đây</h2>
                <button onClick={onOpenLibrary} className="edu-text-sm edu-text-ticket edu-font-semibold edu-hover-underline">Xem tất cả →</button>
              </div>
              {games.length === 0 ? (
                <EmptyState icon={<Gamepad2 className="edu-w-10 edu-h-10 edu-text-purple-400" />} title="Chưa có trò chơi nào" subtitle="Bấm “Tạo trò chơi” ở Thao tác nhanh để bắt đầu ôn tập cùng học sinh." />
              ) : (
                <div className="edu-grid edu-sm-grid-cols-2 edu-lg-grid-cols-3 edu-gap-4 edu-sm-gap-5">
                  {games.slice(0, 3).map(g => {
                    const gid = g._id?.toString() || g.id;
                    return <GameCard key={gid} game={g} onEdit={() => onEdit(gid)} onResults={() => onResults(gid)} onShare={() => setShareGame(g)} />;
                  })}
                </div>
              )}
            </div>

          </div>

          {/* Panel phải — trên mobile đưa lên đầu để thấy việc cần làm ngay */}
          <aside className="edu-w-full edu-xl-w-300px edu-shrink-0 edu-space-y-4 edu-order-first edu-xl-order-last edu-xl-sticky edu-xl-top-12">
            {/* Cảnh báo cần chú ý */}
            <DashboardAlerts alerts={alerts} />
            {/* Việc cần làm */}
            <section className="note-card edu-p-4 edu-space-y-3">
              <div className="edu-flex edu-items-center edu-justify-between">
                <h3 className="edu-font-display edu-text-base edu-text-ink"><IconCheckCircle className="edu-w-4 edu-h-4 edu-inline edu-mr-1-5 edu-text-ticket" /> Việc cần làm</h3>
                {todoCount > 0 && (
                  <span className="edu-text-10px edu-font-mono edu-font-semibold edu-px-2 edu-py-0-5 edu-rounded-full edu-bg-ticket-10 edu-text-ticket">{todoCount}</span>
                )}
              </div>
              {todoCount === 0 ? (
                <p className="edu-text-sm edu-text-8a7c63">Mọi thứ đều sẵn sàng!</p>
              ) : (
                <>
                  {draftGames.length > 0 && (
                    <div>
                      <h4 className="edu-text-10px edu-font-mono edu-uppercase edu-tracking-wider edu-text-8a7c63 edu-mb-2"><IconEdit className="edu-w-3 edu-h-3 edu-inline edu-mr-1" /> Bản nháp ({draftGames.length})</h4>
                      <ul className="edu-space-y-1-5">
                        {draftGames.slice(0, 4).map(d => (
                          <li key={d.id} className="edu-flex edu-items-center edu-justify-between edu-gap-2 edu-bg-paper edu-rounded-xl edu-px-3 edu-py-2">
                            <span className="edu-text-sm edu-font-body edu-text-ink edu-truncate">{d.name}</span>
                            <button onClick={() => onEdit(d.id)} className="edu-text-xs edu-font-semibold edu-text-ticket edu-hover-underline edu-shrink-0">Sửa →</button>
                          </li>
                        ))}
                      </ul>
                      {draftGames.length > 4 && <p className="edu-text-10px edu-font-mono edu-text-b7a987 edu-mt-1-5">+{draftGames.length - 4} bản nháp khác</p>}
                    </div>
                  )}
                  {neverPlayedGames.length > 0 && (
                    <div>
                      <h4 className="edu-text-10px edu-font-mono edu-uppercase edu-tracking-wider edu-text-8a7c63 edu-mb-2"><TrendingUp className="edu-w-3 edu-h-3 edu-inline edu-mr-1" /> Chưa có ván đã chấm ({neverPlayedGames.length})</h4>
                      <ul className="edu-space-y-1-5">
                        {neverPlayedGames.slice(0, 4).map(n => (
                          <li key={n.id} className="edu-flex edu-items-center edu-justify-between edu-gap-2 edu-bg-paper edu-rounded-xl edu-px-3 edu-py-2">
                            <span className="edu-text-sm edu-font-body edu-text-ink edu-truncate">{n.name}</span>
                            <button onClick={() => handleLive(n.raw)} className="edu-text-xs edu-font-semibold edu-text-teal edu-hover-underline edu-shrink-0">Phát ▶</button>
                          </li>
                        ))}
                      </ul>
                      {neverPlayedGames.length > 4 && <p className="edu-text-10px edu-font-mono edu-text-b7a987 edu-mt-1-5">+{neverPlayedGames.length - 4} trò chơi khác</p>}
                    </div>
                  )}
                </>
              )}
            </section>

            {/* Thao tác nhanh */}
            <section className="note-card edu-p-4 edu-space-y-2">
              <h3 className="edu-font-display edu-text-base edu-text-ink edu-mb-1"><IconAdd className="edu-w-4 edu-h-4 edu-inline edu-mr-1-5 edu-text-ticket" /> Thao tác nhanh</h3>
              <PrimaryButton onClick={onCreate} className="edu-w-full"><IconAdd className="edu-w-4 edu-h-4 edu-inline edu-mr-1" /> Tạo trò chơi</PrimaryButton>
              <GhostButton onClick={onOpenLibrary} className="edu-w-full"><Library className="edu-w-4 edu-h-4 edu-inline edu-mr-1" /> Xem thư viện</GhostButton>
            </section>

            {/* Trạng thái hệ thống */}
            <section className="note-card edu-p-4 edu-space-y-2-5">
              <h3 className="edu-font-display edu-text-base edu-text-ink"><IconChart className="edu-w-4 edu-h-4 edu-inline edu-mr-1-5 edu-text-ticket" /> Trạng thái</h3>
              <div className="edu-flex edu-items-center edu-justify-between edu-text-xs">
                <span className="edu-text-8a7c63 edu-font-body">API dữ liệu</span>
                <span className="edu-flex edu-items-center edu-gap-1-5 edu-font-mono edu-text-059669">
                  <span className="edu-w-2 edu-h-2 edu-rounded-full edu-bg-10b981" /> Đang hoạt động
                </span>
              </div>
              <div className="edu-flex edu-items-center edu-justify-between edu-text-xs">
                <span className="edu-text-8a7c63 edu-font-body">Realtime (Socket)</span>
                {live ? (
                  <span className="edu-flex edu-items-center edu-gap-1-5 edu-font-mono edu-text-059669">
                    <span className="edu-w-2 edu-h-2 edu-rounded-full edu-bg-10b981 edu-animate-pulse" /> Đã kết nối
                  </span>
                ) : realtimeState === "connecting" ? (
                  <span className="edu-flex edu-items-center edu-gap-1-5 edu-font-mono edu-text-amber-600">
                    <span className="edu-w-2 edu-h-2 edu-rounded-full edu-bg-amber-400 edu-animate-pulse" /> Đang kết nối…
                  </span>
                ) : (
                  <span className="edu-flex edu-items-center edu-gap-1-5 edu-font-mono edu-text-red-500">
                    <span className="edu-w-2 edu-h-2 edu-rounded-full edu-bg-red-400" /> Chưa kết nối
                  </span>
                )}
              </div>
              <hr className="dash-rule" />
              <div className="edu-flex edu-items-center edu-justify-between edu-text-xs">
                <span className="edu-text-8a7c63 edu-font-body">Tỉ lệ xuất bản</span>
                <span className="edu-font-mono edu-text-ink">{t.totals.published || 0}/{t.totals.games || 0}</span>
              </div>
              <div className="edu-flex edu-items-center edu-justify-between edu-text-xs">
                <span className="edu-text-8a7c63 edu-font-body">Điểm trung bình</span>
                <span className="edu-font-mono edu-text-ink">{t.totals.avgScore ?? 0}</span>
              </div>
            </section>
          </aside>
        </div>
      )}

      {/* Modal chia sẻ */}
      {shareGame && (
        <Modal onClose={() => setShareGame(null)}>
          <div className="edu-space-y-4">
            <h3 className="edu-font-display edu-text-xl edu-text-ink">Vé mời "{shareGame.name}"</h3>
            <p className="edu-text-sm edu-text-8a7c63">Học sinh nhập mã vé sau tại màn hình "Tham gia trò chơi":</p>
            <TicketStub icon={<Ticket className="edu-w-5 edu-h-5" />} code={shareGame.code} notchBg="#FFFBF2" />
            <div className="edu-flex edu-flex-wrap edu-justify-end edu-gap-3 edu-pt-2">
              <GhostButton onClick={() => setShareGame(null)}>Đóng</GhostButton>
              <PrimaryButton onClick={() => { handleLive(shareGame); setShareGame(null); }}>Phát trực tiếp <IconCast className="edu-w-4 edu-h-4 edu-inline edu-ml-1" /></PrimaryButton>
            </div>
          </div>
        </Modal>
      )}

    </div>
  );
}

/* ── Phân tích lớp học (biểu đồ Chartist) ─────────────────────── */

const RANGES = [
  { days: 7, label: "7 ngày" },
  { days: 14, label: "14 ngày" },
  { days: 30, label: "30 ngày" },
  { days: 90, label: "90 ngày" },
];

const KPI_ICONS = {
  plays: Gamepad2,
  activeStudents: IconUsers,
  avgAccuracy: Target,
  published: IconCheckCircle,
  submissions: CalendarCheck,
  avgTime: Clock,
};

/** "2026-10-09" → "9/10" để ghi chú cửa sổ ngày gọn. */
const dmy = (iso) => {
  const parts = String(iso || "").split("-");
  return parts.length === 3 ? `${+parts[2]}/${+parts[1]}` : String(iso || "");
};

function TrendChip({ change }) {
  const c = change || {};
  if (!c.trend || c.trend === "none") {
    return <span className="edu-text-9px edu-sm-text-10px edu-font-mono edu-text-b7a987">chưa so sánh được</span>;
  }
  const up = c.trend === "up" || c.trend === "new";
  const flat = c.trend === "flat";
  const cls = flat ? "edu-text-8a7c63 edu-bg-ink-5" : up ? "edu-text-059669 edu-bg-10b981-10" : "edu-text-red-600 edu-bg-red-500-10";
  const icon = flat
    ? <span className="edu-w-3 edu-text-center edu-leading-none">–</span>
    : <TrendingUp className={`edu-w-3 edu-h-3 ${up ? "" : "edu-rotate-180"}`} />;
  const text = c.pct === null
    ? (up ? "kỳ trước bằng 0" : "bằng 0")
    : `${c.pct > 0 ? "+" : ""}${formatNumberVN(c.pct)}%`;
  return (
    <span className={`edu-inline-flex edu-items-center edu-gap-1 edu-rounded-full edu-px-1-5 edu-py-0-5 edu-text-9px edu-sm-text-10px edu-font-mono edu-font-semibold ${cls}`}>
      {icon}{text}
    </span>
  );
}

function KpiCard({ kpi }) {
  const Icon = KPI_ICONS[kpi.key] || IconChart;
  return (
    <div className="note-card edu-p-3 edu-sm-p-4 edu-flex edu-flex-col edu-gap-1-5">
      <div className="edu-flex edu-items-center edu-justify-between edu-gap-2">
        <span className="edu-text-9px edu-sm-text-10px edu-font-mono edu-uppercase edu-tracking-wide edu-text-8a7c63 edu-truncate">{kpi.label}</span>
        <Icon className="edu-w-4 edu-h-4 edu-shrink-0 edu-text-ticket" />
      </div>
      <div className="edu-flex edu-items-end edu-gap-1">
        <span className="edu-font-display edu-text-xl edu-sm-text-2xl edu-text-ink edu-leading-none">{kpi.value ?? 0}</span>
        {kpi.unit && <span className="edu-text-10px edu-sm-text-xs edu-font-mono edu-text-8a7c63 edu-mb-0-5">{kpi.unit}</span>}
      </div>
      <TrendChip change={kpi.change} />
      {kpi.hint && <p className="edu-text-9px edu-sm-text-10px edu-font-mono edu-text-b7a987 edu-leading-tight">{kpi.hint}</p>}
    </div>
  );
}

function RangePicker({ days, onChange }) {
  return (
    <div className="edu-flex edu-items-center edu-gap-1 edu-rounded-xl edu-border edu-border-ink-10 edu-bg-paper edu-p-0-5">
      {RANGES.map((r) => (
        <button key={r.days} onClick={() => onChange(r.days)}
          className={`edu-px-2 edu-py-1 edu-rounded-lg edu-text-10px edu-sm-text-11px edu-font-mono edu-transition ${days === r.days ? "edu-bg-ink edu-text-paper edu-font-semibold" : "edu-text-8a7c63 edu-hover-bg-ink-5"}`}>
          {r.label}
        </button>
      ))}
    </div>
  );
}

/**
 * AdminOverview — thống kê tổng quan hệ thống ở đầu Dashboard (Nguyên yêu
 * cầu 18/12/2026): quy mô người dùng/lớp/bài học, hoạt động hôm nay, việc
 * cần chú ý, sĩ số các lớp đông nhất và đăng ký mới 14 ngày. Tự tải riêng
 * từ /api/stats/overview; lỗi thì tự ẩn để không chặn phần phân tích dưới.
 */
function AdminOverview() {
  const [ov, setOv] = useState(null);
  useEffect(() => {
    let alive = true;
    statsService.overview().then((d) => { if (alive) setOv(d); }).catch(() => {});
    return () => { alive = false; };
  }, []);
  if (!ov) return null;

  const newStudents7d = ov.users.newByRoleLast7Days?.student ?? ov.users.newLast7Days;
  const tiles = [
    { label: "Học sinh", value: ov.users.byRole.student, hint: `+${newStudents7d} học sinh mới 7 ngày · +${ov.users.newLast7Days} tài khoản mọi vai trò` },
    { label: "Giáo viên", value: ov.users.byRole.teacher, hint: `${ov.users.byRole.parent} phụ huynh · ${ov.parentLinks} liên kết đang hoạt động` },
    { label: "Lớp học", value: ov.classes.total, hint: `${ov.classes.active} đang hoạt động${ov.classes.archived ? ` · ${ov.classes.archived} đã lưu trữ` : ""}` },
    { label: "Bài học", value: ov.content.lessons, hint: `${ov.content.lessonsPublished ?? 0} đã xuất bản · ${ov.users.total} tài khoản${ov.users.otherRoles ? ` (gồm ${ov.users.otherRoles} vai trò khác)` : ""}` },
    {
      label: "Điểm danh lớp hôm nay",
      value: ov.today.attendance?.attended ?? ov.today.checkins,
      hint: `${ov.today.attendance?.absent ?? 0} vắng · ${ov.today.appCheckins ?? 0} điểm danh trong app · ${ov.today.submissions} bài đã nộp`,
    },
    {
      label: "Cần chú ý",
      value: ov.attention.openSupportTickets + ov.attention.studentsWithoutClass,
      hint: `${ov.attention.openSupportTickets} ticket chưa xong · ${ov.attention.studentsWithoutClass} học sinh chưa có lớp dùng được`,
      alert: ov.attention.openSupportTickets + ov.attention.studentsWithoutClass > 0,
    },
  ];
  const maxClass = Math.max(1, ...ov.classes.topBySize.map((c) => c.studentCount));
  const maxSignup = Math.max(1, ...ov.signups14d.map((d) => d.count));

  return (
    <div className="edu-space-y-3">
      <p className="edu-text-10px edu-sm-text-11px edu-font-mono edu-text-b7a987 edu-leading-relaxed">
        Số tổng hợp toàn hệ thống (ticket cần chú ý theo phạm vi tài khoản) · hôm nay/7 ngày theo ngày lịch Việt Nam ·
        liên kết chỉ tính cặp đang hoạt động · điểm danh lớp khác điểm danh trong app.
      </p>
      <div className="edu-grid edu-grid-cols-2 edu-sm-grid-cols-3 edu-xl-grid-cols-6 edu-gap-3">
        {tiles.map((t) => (
          <div key={t.label} className={`note-card edu-p-3 edu-sm-p-4 ${t.alert ? "edu-border-l-4 edu-border-l-gold" : ""}`}>
            <span className="edu-text-9px edu-sm-text-10px edu-font-mono edu-uppercase edu-tracking-wide edu-text-8a7c63">{t.label}</span>
            <div className="edu-font-display edu-text-xl edu-sm-text-2xl edu-text-ink edu-leading-none edu-mt-1-cc2c9a">{t.value ?? 0}</div>
            <p className="edu-text-9px edu-sm-text-10px edu-font-mono edu-text-b7a987 edu-leading-tight edu-mt-1-cc2c9a">{t.hint}</p>
          </div>
        ))}
      </div>
      <div className="edu-grid edu-lg-grid-cols-2 edu-gap-3">
        <div className="note-card edu-p-3 edu-sm-p-4">
          <p className="edu-text-xs edu-font-semibold edu-text-ink edu-mb-2">Sĩ số lớp đông nhất <span className="edu-font-mono edu-font-normal edu-text-b7a987">(lớp chưa lưu trữ)</span></p>
          {ov.classes.topBySize.length === 0 ? (
            <p className="edu-text-xs edu-text-8a7c63">Chưa có lớp học nào.</p>
          ) : (
            <ul className="edu-space-y-1-5">
              {ov.classes.topBySize.map((c) => (
                <li key={c.code} className="edu-flex edu-items-center edu-gap-2 edu-text-xs">
                  <span className="edu-w-24 edu-shrink-0 edu-truncate edu-font-semibold edu-text-ink-80">{c.name}</span>
                  <span className="edu-flex-1 edu-h-2-5 edu-rounded-full edu-bg-ink-0-06 edu-overflow-hidden">
                    <span className="edu-block edu-h-full edu-rounded-full edu-bg-teal-500" style={{ width: `${Math.round((c.studentCount / maxClass) * 100)}%` }} />
                  </span>
                  <span className="edu-w-10 edu-shrink-0 edu-text-right edu-font-mono edu-text-8a7c63">{c.studentCount} em</span>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="note-card edu-p-3 edu-sm-p-4">
          <p className="edu-text-xs edu-font-semibold edu-text-ink edu-mb-2">
            Tài khoản mới 14 ngày, mọi vai trò <span className="edu-font-mono edu-font-normal edu-text-b7a987">(+{ov.users.newLast30Days} trong 30 ngày)</span>
          </p>
          <div className="edu-flex edu-items-end edu-gap-1 edu-h-16">
            {ov.signups14d.map((d) => (
              <div key={d.date} className="edu-flex-1 edu-flex edu-flex-col edu-items-center edu-justify-end edu-gap-1 edu-h-full" title={`${d.label}: ${d.count} tài khoản`}>
                <span className="edu-text-9px edu-font-mono edu-text-8a7c63">{d.count || ""}</span>
                <span
                  className={`edu-w-full edu-rounded-t ${d.count ? "edu-bg-gold" : "edu-bg-ink-0-06"}`}
                  style={{ height: `${Math.max(6, Math.round((d.count / maxSignup) * 70))}%` }}
                />
              </div>
            ))}
          </div>
          <div className="edu-flex edu-gap-1 edu-mt-1-cc2c9a">
            {ov.signups14d.map((d, i) => (
              <span key={d.date} className="edu-flex-1 edu-text-center edu-text-8px edu-font-mono edu-text-b7a987">
                {i % 2 === 0 ? d.label : ""}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function TeacherAnalytics({ stats, days, onDays, onResults, onLive }) {
  const s = stats?.series;
  if (!s) return null;

  const labels = s.days.map((d) => d.label);
  const windowNote = `${dmy(stats.meta?.window.from)} – ${dmy(stats.meta?.window.to)}`;
  const eventSeries = s.events.slice(0, 4).map((e) => ({ name: e.label, values: e.values }));
  const statusSlices = s.status.labels
    .map((name, i) => ({ name, value: s.status.values[i] }))
    .filter((x) => x.value > 0);
  const accuracySubjects = s.subjects.accuracies.map((v) => (v === null ? null : v));

  return (
    <div className="edu-space-y-4 edu-sm-space-y-5">
      {/* Dải chỉ số chính */}
      <div className="edu-grid edu-grid-cols-2 edu-sm-grid-cols-3 edu-xl-grid-cols-6 edu-gap-3">
        {(stats.kpis || []).map((kpi) => <KpiCard key={kpi.key} kpi={kpi} />)}
      </div>

      {stats.meta?.warnings?.length > 0 && (
        <div className="note-card edu-p-3 edu-sm-p-4 edu-border-l-4 edu-border-l-gold edu-bg-gold-5">
          <p className="edu-text-11px edu-sm-text-xs edu-font-semibold edu-text-b07d10 edu-mb-1">
            <TriangleAlert className="edu-w-3-5 edu-h-3-5 edu-inline edu-mr-1" /> Lưu ý về nguồn số liệu
          </p>
          <ul className="edu-space-y-0-5 edu-text-10px edu-sm-text-11px edu-font-mono edu-text-8a7c63 edu-leading-relaxed edu-list-disc edu-pl-4">
            {stats.meta.warnings.map((w) => <li key={w}>{w}</li>)}
          </ul>
        </div>
      )}

      {/* Xu hướng + cơ cấu thư viện */}
      <div className="edu-grid edu-lg-grid-cols-3 edu-gap-4 edu-sm-gap-5">
        <ChartCard
          className="edu-lg-col-span-2"
          title="Nhịp chơi của lớp"
          icon={<Activity className="edu-w-5 edu-h-5" />}
          actions={<RangePicker days={days} onChange={onDays} />}
          footer={<ChartLegend items={[
            { label: "Sự kiện chơi", value: s.plays.reduce((a, b) => a + b, 0), color: seriesColor(0) },
            { label: "Học sinh hoạt động", value: `cao nhất ${Math.max(0, ...s.activeStudents)} bạn`, color: seriesColor(1) },
          ]} />}
          caption={`Cửa sổ ${windowNote} (ngày Việt Nam) · sự kiện GAME_PLAYED gồm coop/offline và tiến độ nhiệm vụ ngày — khác số ván đã chấm ở Kho trò chơi/Phân tích AI.`}
        >
          <TrendChart
            labels={labels}
            series={[
              { name: "Sự kiện chơi", values: s.plays },
              { name: "Học sinh hoạt động", values: s.activeStudents },
            ]}
            format={(v) => `${v} sự kiện`}
            empty="Chưa có sự kiện chơi nào trong khoảng ngày này."
            ariaLabel="Sự kiện chơi và số học sinh hoạt động theo ngày"
          />
        </ChartCard>

        <ChartCard
          title="Thư viện trò chơi"
          icon={<ChartPie className="edu-w-5 edu-h-5" />}
          footer={<ChartLegend items={statusSlices.map((x, i) => ({ label: x.name, value: x.value, color: seriesColor(i) }))} />}
          caption={`${stats.totals.games} trò chơi trong kho quản trị (không gồm game offline có sẵn) · ${stats.totals.published || 0} đã xuất bản · ${stats.totals.students} học sinh · ${stats.totals.players} bạn có ván đã chấm.`}
        >
          <DonutChart
            slices={statusSlices}
            height={188}
            centerValue={stats.totals.games}
            centerLabel="trò chơi"
            empty="Thư viện chưa có trò chơi nào."
            ariaLabel="Cơ cấu trạng thái trò chơi"
          />
        </ChartCard>
      </div>

      {/* Loại hoạt động + trò chơi hot */}
      <div className="edu-grid edu-lg-grid-cols-2 edu-gap-4 edu-sm-gap-5">
        <ChartCard
          title="Hoạt động theo loại"
          icon={<Layers className="edu-w-5 edu-h-5" />}
          footer={<ChartLegend items={eventSeries.map((e, i) => ({ label: e.name, value: e.values.reduce((a, b) => a + b, 0), color: seriesColor(i) }))} />}
          caption={`Cột chồng cho ${eventSeries.length} loại sự kiện hay xảy ra nhất trong ${windowNote} · rê chuột vào từng đoạn để xem số của ngày đó.`}
        >
          <BarsChart
            labels={labels}
            series={eventSeries}
            stack
            height={220}
            format={(v) => `${v} sự kiện`}
            empty="Chưa ghi nhận sự kiện nào trong khoảng ngày này."
            ariaLabel="Số sự kiện mỗi ngày theo loại"
          />
        </ChartCard>

        <ChartCard
          title="Trò chơi nhiều ván đã chấm nhất"
          icon={<Gamepad2 className="edu-w-5 edu-h-5" />}
          footer={<TopGameActions games={stats.topGames} onResults={onResults} onLive={onLive} />}
          caption="Toàn thời gian · chỉ ván đã được máy chủ chấm, khớp thẻ game ở Kho trò chơi."
        >
          <BarsChart
            labels={s.topGames.labels}
            series={[{ name: "Ván đã chấm", values: s.topGames.values }]}
            horizontal
            height={Math.max(160, s.topGames.labels.length * 30)}
            format={(v) => `${v} ván`}
            empty="Chưa có ván đã chấm nào."
            ariaLabel="Xếp hạng trò chơi theo ván đã chấm"
          />
        </ChartCard>
      </div>

      {/* Môn học + chất lượng */}
      <div className="edu-grid edu-lg-grid-cols-2 edu-gap-4 edu-sm-gap-5">
        <ChartCard
          title="Thư viện theo môn"
          icon={<BookOpen className="edu-w-5 edu-h-5" />}
          footer={<ChartLegend items={[{ label: "Tổng trò chơi" }, { label: "Đã xuất bản" }]} />}
          caption="Mỗi môn hai cột: tổng số và số đã xuất bản."
        >
          <BarsChart
            labels={s.subjects.labels}
            series={[
              { name: "Tổng trò chơi", values: s.subjects.counts },
              { name: "Đã xuất bản", values: s.subjects.published },
            ]}
            height={210}
            format={(v) => `${v} trò chơi`}
            empty="Chưa có trò chơi nào để phân môn."
            ariaLabel="Số trò chơi theo môn học"
          />
        </ChartCard>

        <ChartCard
          title="Độ chính xác theo môn"
          icon={<Target className="edu-w-5 edu-h-5" />}
          caption="TB độ chính xác từng ván đã chấm khớp được với trò chơi trong kho; môn trống cột là chưa có dữ liệu. Khác tỷ lệ câu đúng chung ở Phân tích AI."
        >
          <BarsChart
            labels={s.subjects.labels}
            series={[{ name: "Độ chính xác TB", values: accuracySubjects }]}
            height={210}
            format={(v) => `${v}%`}
            tickFormat={(v) => `${v}%`}
            empty="Chưa có phiếu kết quả nào gắn với môn học."
            ariaLabel="Độ chính xác trung bình theo môn"
          />
        </ChartCard>
      </div>

      {/* Chất lượng phân bố + nhịp tuần */}
      <div className="edu-grid edu-lg-grid-cols-2 edu-gap-4 edu-sm-gap-5">
        <ChartCard
          title="Phân bố độ chính xác"
          icon={<IconChart className="edu-w-5 edu-h-5" />}
          caption={`${stats.meta?.sources?.results ?? 0} ván đã chấm toàn thời gian · cột dồn về phía phải nghĩa là lớp làm chắc bài hơn.`}
        >
          <BarsChart
            labels={s.accuracyBands.map((b) => b.label)}
            series={[{ name: "Số phiếu", values: s.accuracyBands.map((b) => b.count) }]}
            height={200}
            format={(v) => `${v} phiếu`}
            empty="Chưa có phiếu kết quả nào."
            ariaLabel="Số phiếu kết quả chia theo dải độ chính xác"
          />
        </ChartCard>

        <ChartCard
          title="Ngày nào lớp năng nổ"
          icon={<CalendarCheck className="edu-w-5 edu-h-5" />}
          caption={`Trung bình sự kiện chơi mỗi thứ trong ${windowNote}.`}
        >
          <BarsChart
            labels={s.weekday.map((w) => w.label)}
            series={[{ name: "Sự kiện chơi TB/ngày", values: s.weekday.map((w) => w.avg) }]}
            height={200}
            format={(v) => `${v} sự kiện/ngày`}
            empty="Chưa đủ dữ liệu ngày để tính nhịp trong tuần."
            ariaLabel="Sự kiện chơi trung bình theo thứ trong tuần"
          />
        </ChartCard>
      </div>

      {/* Giao đề */}
      {s.assignments.labels.length > 0 && (
        <ChartCard
          title="Tiến độ giao đề"
          icon={<Ticket className="edu-w-5 edu-h-5" />}
          footer={<ChartLegend items={[{ label: "Đã nộp" }, { label: "Đã chấm" }]} />}
          caption="6 giao đề gần đây nhất · đã nộp = SUBMITTED, đã chấm = bài đã nộp có điểm (kể cả 0); điểm TB trong tooltip."
        >
          <BarsChart
            labels={s.assignments.labels}
            series={[
              { name: "Đã nộp", values: s.assignments.submitted },
              { name: "Đã chấm", values: s.assignments.graded },
            ]}
            height={210}
            format={(v, i) => `${v} bài · điểm TB ${s.assignments.avgScores[i] ?? 0}`}
            empty="Chưa có giao đề nào."
            ariaLabel="Số bài đã nộp và đã chấm theo giao đề"
          />
        </ChartCard>
      )}
    </div>
  );
}

function TopPlayers({ data }) {
  const medals = [<Medal className="edu-w-5 edu-h-5 edu-text-amber-400" />, <Medal className="edu-w-5 edu-h-5 edu-text-gray-400" />, <Medal className="edu-w-5 edu-h-5 edu-text-orange-400" />];
  return (
    <section className="note-card edu-p-4 edu-sm-p-5">
      <h2 className="edu-font-display edu-text-lg edu-sm-text-xl edu-text-ink edu-mb-4 edu-sm-mb-5"><Trophy className="edu-w-5 edu-h-5 edu-inline edu-mr-2 edu-text-amber-500" /> Học sinh xuất sắc <span className="edu-text-11px edu-font-mono edu-font-normal edu-text-b7a987">theo ván đã chấm, toàn thời gian</span></h2>
      {!data || data.length === 0 ? (
        <p className="edu-text-sm edu-text-8a7c63">Chưa có ván đã chấm nào để xếp hạng.</p>
      ) : (
        <div className="edu-space-y-2">
          {data.map((p, i) => (
            <div key={`${p.name}-${i}`} className="edu-flex edu-items-center edu-gap-2 edu-sm-gap-3 edu-p-2 edu-rounded-xl edu-hover-bg-ink-5 edu-transition">
              <span className="edu-text-lg edu-sm-text-xl edu-w-6 edu-sm-w-8 edu-text-center edu-shrink-0">{medals[i] || `${i + 1}.`}</span>
              <span className="edu-flex-1 edu-min-w-0-179d12 edu-text-sm edu-sm-text-base edu-font-body edu-text-ink edu-truncate">{p.name}</span>
              <span className="edu-text-10px edu-sm-text-xs edu-text-8a7c63 edu-font-mono edu-whitespace-nowrap">{p.games} trận · {p.accuracy}%</span>
              <span className="edu-font-display edu-text-ink edu-font-bold edu-text-sm edu-sm-text-base">{p.score}</span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

/**
 * Bảng thao tác nhanh dưới biểu đồ "Trò chơi được chơi nhiều nhất":
 * mở kết quả hoặc phát trực tiếp ngay tại chỗ, khỏi phải vào thư viện.
 */
function TopGameActions({ games, onResults, onLive }) {
  const list = (games || []).filter((g) => g.playedCount > 0).slice(0, 3);
  if (list.length === 0) return null;
  return (
    <div className="edu-mt-1-cc2c9a edu-space-y-1-5">
      {list.map((g) => (
        <div key={g.id} className="edu-flex edu-items-center edu-gap-2 edu-text-xs edu-sm-text-sm">
          <span className="edu-flex-1 edu-min-w-0-179d12 edu-font-body edu-text-ink edu-truncate">{g.name}</span>
          <span className="edu-font-mono edu-text-10px edu-sm-text-xs edu-text-8a7c63 edu-shrink-0">{g.playedCount} ván đã chấm</span>
          <button onClick={() => onResults(g.id)} className="edu-text-ticket edu-font-semibold edu-hover-underline edu-shrink-0">Kết quả</button>
          {g.status === "published" && (
            <button onClick={() => onLive(g)} className="edu-text-teal edu-font-semibold edu-hover-underline edu-shrink-0">Phát <IconCast className="edu-w-3 edu-h-3 edu-inline edu-ml-0-5" /></button>
          )}
        </div>
      ))}
    </div>
  );
}

/** Khối cảnh báo Dashboard: học sinh lâu không hoạt động, bài sắp hết
 * hạn còn nhiều em chưa nộp, điểm thấp liên tục. Bấm vào từng nhóm để
 * tới trang xử lí. */
function DashboardAlerts({ alerts }) {
  if (alerts === null) {
    return (
      <section className="note-card edu-p-4">
        <h3 className="edu-font-display edu-text-base edu-text-ink"><TriangleAlert className="edu-w-4 edu-h-4 edu-inline edu-mr-1-5 edu-text-amber-500" /> Cảnh báo</h3>
        <p className="edu-mt-2-2c9310 edu-text-sm edu-text-8a7c63 edu-animate-pulse">Đang kiểm tra lớp học…</p>
      </section>
    );
  }
  if (alerts === false) return null;
  const groups = [
    {
      key: 'inactive', icon: Clock, tone: "edu-text-amber-600 edu-bg-amber-50",
      title: 'Lâu không hoạt động',
      items: alerts.inactiveStudents || [],
      line: (s) => `${s.name}${s.className ? ` · ${s.className}` : ''} — ${s.inactiveDays == null ? 'chưa hoạt động lần nào' : `${s.inactiveDays} ngày`}`,
      go: () => navigate('/dashboard/student-alerts'),
    },
    {
      key: 'due', icon: CalendarCheck, tone: "edu-text-red-600 edu-bg-red-50",
      title: 'Bài sắp hết hạn (48h)',
      items: alerts.dueSoonAssignments || [],
      line: (a) => `${a.title} — còn ${a.missingCount}/${a.totalStudents} em chưa nộp`,
      go: (a) => navigate(`/dashboard/assignments/${a.id}`),
    },
    {
      key: 'low', icon: TrendingUp, tone: "edu-text-violet-600 edu-bg-violet-50",
      title: 'Điểm thấp liên tục',
      items: alerts.lowScoreStudents || [],
      line: (s) => `${s.name}${s.className ? ` · ${s.className}` : ''} — ${s.recentScores.join(', ')} điểm`,
      go: () => navigate('/dashboard/student-alerts'),
    },
  ].filter((g) => g.items.length > 0);
  const total = groups.reduce((n, g) => n + g.items.length, 0);
  return (
    <section className="note-card edu-p-4 edu-space-y-3">
      <div className="edu-flex edu-items-center edu-justify-between">
        <h3 className="edu-font-display edu-text-base edu-text-ink">
          <TriangleAlert className="edu-w-4 edu-h-4 edu-inline edu-mr-1-5 edu-text-amber-500" /> Cảnh báo
        </h3>
        {total > 0 && (
          <span className="edu-text-10px edu-font-mono edu-font-semibold edu-px-2 edu-py-0-5 edu-rounded-full edu-bg-amber-100 edu-text-amber-700">{total}</span>
        )}
      </div>
      {total === 0 ? (
        <p className="edu-text-sm edu-text-emerald-600 edu-font-semibold">✅ Lớp học ổn định — không có cảnh báo nào.</p>
      ) : groups.map((g) => (
        <div key={g.key}>
          <h4 className="edu-text-10px edu-font-mono edu-uppercase edu-tracking-wider edu-text-8a7c63 edu-mb-1-5">
            <g.icon className="edu-w-3 edu-h-3 edu-inline edu-mr-1" /> {g.title} ({g.items.length})
          </h4>
          <ul className="edu-space-y-1-5">
            {g.items.slice(0, 4).map((item, i) => (
              <li key={item.id || i}>
                <button
                  onClick={() => g.go(item)}
                  className={`edu-w-full edu-rounded-xl edu-px-3 edu-py-2 edu-text-left edu-text-13px edu-font-semibold edu-hover-brightness-95 edu-transition ${g.tone}`}
                >
                  {g.line(item)}
                </button>
              </li>
            ))}
          </ul>
          {g.items.length > 4 && (
            <p className="edu-text-10px edu-font-mono edu-text-b7a987 edu-mt-1-cc2c9a">+{g.items.length - 4} mục khác</p>
          )}
        </div>
      ))}
    </section>
  );
}
