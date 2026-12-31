import { useCallback, useEffect, useState } from 'react'
import { Button, ConfirmModal, EmptyState, ErrorState, IconAdd, IconCheckCircle, IconEdit, IconTrash, IconUsers, Loader, Modal, TemplateThumb, StatusBadge, TicketStub, IconChart, IconCast } from "../../components/ui";
import { apiFetch, gameService, resultService, statsService } from '../../services/api.js'
import { navigate } from '../../lib/router.js'
import { useTemplates } from '../../lib/hooks.js'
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
import TeacherTodayCard from "./TeacherTodayCard.jsx";

/* eslint-disable react-hooks/set-state-in-effect */

export function GameCard({ game, onEdit, onResults, onDelete, onShare }) {
  const templates = useTemplates();
  const tplId = game.templateId ? (typeof game.templateId === "string" ? game.templateId : game.templateId?.$oid || game.templateId) : null;
  const tpl = tplId ? templates.find(t => t._id === tplId) : templates.find(t => t.slug === game.template || t.id === game.template);

  return (
    <div className="teacher-dashboard__layout admin-flat-shadow admin-flex-row note-card anim-pop">
      <div className="teacher-dashboard__layout--2 admin-flex-row">
        <TemplateThumb thumbnail={tpl?.thumbnail} name={tpl?.name || game.name} ring={tpl ? tpl.ring : "#1D2E4A"} size={44} />
        <StatusBadge status={game.status} />
      </div>
      <div>
        <h3 className="teacher-dashboard__subsection-title clamp-2">{game.name}</h3>
        <p className="teacher-dashboard__text admin-muted-text clamp-2">{game.description}</p>
      </div>
      <div className="teacher-dashboard__layout--3 admin-muted-text admin-flex-row">
        <span>{game.subject || "Chưa phân môn"}</span>
        <span>·</span>
        <span>{tpl ? tpl.category : "Mẫu đã gỡ"}</span>
        <span>·</span>
        <span>{game.questionsCount} câu hỏi</span>
        <span>·</span>
        <span title="Ván đã được máy chủ chấm, toàn thời gian">{game.playersCount} ván đã chấm</span>
      </div>
      <hr className="teacher-dashboard__block dash-rule" />
      <div className="teacher-dashboard__layout--4 admin-flex-row">
        <div className="teacher-dashboard__layout--5 admin-flex-row">
          <Button variant="icon" title="Chỉnh sửa" onClick={onEdit}><IconEdit className="teacher-dashboard__icon-edit" /></Button>
          {onShare && game.status === "published" && <Button variant="icon" title="Chia sẻ" onClick={onShare}><Ticket className="teacher-dashboard__ticket" /></Button>}
          {onDelete && <Button variant="icon" title="Xóa" onClick={onDelete}><IconTrash className="teacher-dashboard__icon-trash" /></Button>}
        </div>
        <div className="teacher-dashboard__layout--6 admin-flex-row">
          <Button onClick={onResults} className="teacher-dashboard__button">
            Kết quả →
          </Button>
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
        <div className="teacher-dashboard__layout--7 admin-flex-row">
          {/* Cột chính */}
          <div className="teacher-dashboard__block--2 admin-flex-grow admin-min-width-zero">
            <div className="teacher-dashboard__layout--8 admin-flex-row">
              <div>
                <p className="teacher-dashboard__text--2 admin-muted-text">Xin chào,</p>
                <h2 className="teacher-dashboard__section-title">{user ? user.name : "Giáo viên"}</h2>
                <p className="teacher-dashboard__text--3 admin-muted-text">Hôm nay lớp bạn có gì vui nào?</p>
              </div>
            </div>

            {/* Thống kê tổng quan hệ thống */}
            <AdminOverview />

            {/* Phân tích lớp học */}
            <TeacherAnalytics stats={stats} days={days} onDays={setDays} onResults={onResults} onLive={handleLive} user={user} showToast={showToast} onCleaned={load} />

            {/* Bảng xếp hạng học sinh */}
            <TopPlayers data={t.topPlayers} />

            {/* Trò chơi gần đây */}
            <div className="teacher-dashboard__block--3">
              <div className="teacher-dashboard__layout--9 admin-flex-row">
                <h2 className="teacher-dashboard__section-title--2">Trò chơi gần đây</h2>
                <Button onClick={onOpenLibrary} className="teacher-dashboard__button--2">Xem tất cả →</Button>
              </div>
              {games.length === 0 ? (
                <EmptyState icon={<Gamepad2 className="teacher-dashboard__empty-state" />} title="Chưa có trò chơi nào" subtitle="Bấm “Tạo trò chơi” ở Thao tác nhanh để bắt đầu ôn tập cùng học sinh." />
              ) : (
                <div className="teacher-dashboard__grid">
                  {games.slice(0, 3).map(g => {
                    const gid = g._id?.toString() || g.id;
                    return <GameCard key={gid} game={g} onEdit={() => onEdit(gid)} onResults={() => onResults(gid)} onShare={() => setShareGame(g)} />;
                  })}
                </div>
              )}
            </div>

          </div>

          {/* Panel phải — trên mobile đưa lên đầu để thấy việc cần làm ngay */}
          <aside className="teacher-dashboard__sidebar">
            {/* Cảnh báo cần chú ý */}
            <DashboardAlerts alerts={alerts} />
            {/* Việc cần làm */}
            <section className="teacher-dashboard__section note-card">
              <div className="teacher-dashboard__layout--9 admin-flex-row">
                <h3 className="teacher-dashboard__subsection-title--2"><IconCheckCircle className="teacher-dashboard__icon-check-circle" /> Việc cần làm</h3>
                {todoCount > 0 && (
                  <span className="teacher-dashboard__badge admin-bg-surface admin-accent-surface admin-pill">{todoCount}</span>
                )}
              </div>
              {todoCount === 0 ? (
                <p className="teacher-dashboard__text--4 admin-muted-text">Mọi thứ đều sẵn sàng!</p>
              ) : (
                <>
                  {draftGames.length > 0 && (
                    <div>
                      <h4 className="teacher-dashboard__heading admin-muted-text"><IconEdit className="teacher-dashboard__icon-edit--2" /> Bản nháp ({draftGames.length})</h4>
                      <ul className="teacher-dashboard__list">
                        {draftGames.slice(0, 4).map(d => (
                          <li key={d.id} className="teacher-dashboard__list-item admin-paper-surface admin-flex-row admin-bg-surface">
                            <span className="teacher-dashboard__text--5">{d.name}</span>
                            <Button onClick={() => onEdit(d.id)} className="teacher-dashboard__button--3">Sửa →</Button>
                          </li>
                        ))}
                      </ul>
                      {draftGames.length > 4 && <p className="teacher-dashboard__text--6 admin-muted-text">+{draftGames.length - 4} bản nháp khác</p>}
                    </div>
                  )}
                  {neverPlayedGames.length > 0 && (
                    <div>
                      <h4 className="teacher-dashboard__heading admin-muted-text"><TrendingUp className="teacher-dashboard__trending-up" /> Chưa có ván đã chấm ({neverPlayedGames.length})</h4>
                      <ul className="teacher-dashboard__list">
                        {neverPlayedGames.slice(0, 4).map(n => (
                          <li key={n.id} className="teacher-dashboard__list-item admin-paper-surface admin-flex-row admin-bg-surface">
                            <span className="teacher-dashboard__text--5">{n.name}</span>
                            <Button onClick={() => handleLive(n.raw)} className="teacher-dashboard__button--4">Phát ▶</Button>
                          </li>
                        ))}
                      </ul>
                      {neverPlayedGames.length > 4 && <p className="teacher-dashboard__text--6 admin-muted-text">+{neverPlayedGames.length - 4} trò chơi khác</p>}
                    </div>
                  )}
                </>
              )}
            </section>

            {/* Thao tác nhanh */}
            <section className="teacher-dashboard__section--2 note-card">
              <h3 className="teacher-dashboard__subsection-title--3"><IconAdd className="teacher-dashboard__icon-add" /> Thao tác nhanh</h3>
              <Button variant="primary" onClick={onCreate} className="teacher-dashboard__primary-button"><IconAdd className="teacher-dashboard__icon-add--2" /> Tạo trò chơi</Button>
              <Button variant="ghost" onClick={onOpenLibrary} className="teacher-dashboard__ghost-button"><Library className="teacher-dashboard__library" /> Xem thư viện</Button>
            </section>

            {/* Trạng thái hệ thống */}
            <section className="teacher-dashboard__section--3 note-card">
              <h3 className="teacher-dashboard__subsection-title--2"><IconChart className="teacher-dashboard__icon-chart" /> Trạng thái</h3>
              <div className="teacher-dashboard__layout--10 admin-flex-row">
                <span className="teacher-dashboard__text--7 admin-muted-text">API dữ liệu</span>
                <span className="teacher-dashboard__text--8 admin-flex-row">
                  <span className="teacher-dashboard__badge--2 admin-bg-surface admin-pill" /> Đang hoạt động
                </span>
              </div>
              <div className="teacher-dashboard__layout--10 admin-flex-row">
                <span className="teacher-dashboard__text--7 admin-muted-text">Realtime (Socket)</span>
                {live ? (
                  <span className="teacher-dashboard__text--8 admin-flex-row">
                    <span className="teacher-dashboard__badge--3 admin-bg-surface admin-pill" /> Đã kết nối
                  </span>
                ) : realtimeState === "connecting" ? (
                  <span className="teacher-dashboard__text--9 admin-flex-row">
                    <span className="teacher-dashboard__badge--4 admin-bg-surface admin-accent-surface admin-pill" /> Đang kết nối…
                  </span>
                ) : (
                  <span className="teacher-dashboard__text--10 admin-flex-row">
                    <span className="teacher-dashboard__badge--5 admin-bg-surface admin-accent-surface admin-pill" /> Chưa kết nối
                  </span>
                )}
              </div>
              <hr className="dash-rule" />
              <div className="teacher-dashboard__layout--10 admin-flex-row">
                <span className="teacher-dashboard__text--7 admin-muted-text">Tỉ lệ xuất bản</span>
                <span className="teacher-dashboard__text--11">{t.totals.published || 0}/{t.totals.games || 0}</span>
              </div>
              <div className="teacher-dashboard__layout--10 admin-flex-row">
                <span className="teacher-dashboard__text--7 admin-muted-text">Điểm trung bình</span>
                <span className="teacher-dashboard__text--11">{t.totals.avgScore ?? 0}</span>
              </div>
            </section>
          </aside>
        </div>
      )}

      {/* Modal chia sẻ */}
      {shareGame && (
        <Modal onClose={() => setShareGame(null)}>
          <div className="teacher-dashboard__block--3">
            <h3 className="teacher-dashboard__subsection-title--4">Vé mời "{shareGame.name}"</h3>
            <p className="teacher-dashboard__text--4 admin-muted-text">Học sinh nhập mã vé sau tại màn hình "Tham gia trò chơi":</p>
            <TicketStub icon={<Ticket className="teacher-dashboard__ticket-stub" />} code={shareGame.code} notchBg="#FFFBF2" />
            <div className="teacher-dashboard__layout--11 admin-flex-row">
              <Button variant="ghost" onClick={() => setShareGame(null)}>Đóng</Button>
              <Button variant="primary" onClick={() => { handleLive(shareGame); setShareGame(null); }}>Phát trực tiếp <IconCast className="teacher-dashboard__icon-cast" /></Button>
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
    return <span className="teacher-dashboard__text--12 admin-muted-text">chưa so sánh được</span>;
  }
  const up = c.trend === "up" || c.trend === "new";
  const flat = c.trend === "flat";
  const cls = flat ? "teacher-dashboard__cls admin-muted-text admin-bg-surface admin-accent-surface" : up ? "teacher-dashboard__cls--2 admin-bg-surface" : "teacher-dashboard__cls--3 admin-bg-surface admin-accent-surface";
  const icon = flat
    ? <span className="teacher-dashboard__text--13">–</span>
    : <TrendingUp className={`teacher-dashboard__trending-up--2 ${up ? "" : "teacher-dashboard__trending-up--3"}`} />;
  const text = c.pct === null
    ? (up ? "kỳ trước bằng 0" : "bằng 0")
    : `${c.pct > 0 ? "+" : ""}${formatNumberVN(c.pct)}%`;
  return (
    <span className={`teacher-dashboard__text--14 admin-pill ${cls}`}>
      {icon}{text}
    </span>
  );
}

function KpiCard({ kpi }) {
  const Icon = KPI_ICONS[kpi.key] || IconChart;
  return (
    <div className="teacher-dashboard__layout--12 admin-flex-row note-card">
      <div className="teacher-dashboard__layout--13 admin-flex-row">
        <span className="teacher-dashboard__text--15 admin-muted-text">{kpi.label}</span>
        <Icon className="teacher-dashboard__icon" />
      </div>
      <div className="teacher-dashboard__layout--14 admin-flex-row">
        <span className="teacher-dashboard__text--16">{kpi.value ?? 0}</span>
        {kpi.unit && <span className="teacher-dashboard__text--17 admin-muted-text">{kpi.unit}</span>}
      </div>
      <TrendChip change={kpi.change} />
      {kpi.hint && <p className="teacher-dashboard__text--18 admin-muted-text">{kpi.hint}</p>}
    </div>
  );
}

function RangePicker({ days, onChange }) {
  return (
    <div className="teacher-dashboard__layout--15 admin-paper-surface admin-flex-row admin-bg-surface">
      {RANGES.map((r) => (
        <Button key={r.days} onClick={() => onChange(r.days)}
          className={`teacher-dashboard__button--5 ${days === r.days ? "teacher-dashboard__button--6 admin-ink-surface admin-bg-surface admin-accent-surface" : "teacher-dashboard__button--7 admin-muted-text"}`}>
          {r.label}
        </Button>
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
    <div className="teacher-dashboard__block--4">
      <p className="teacher-dashboard__text--19 admin-muted-text">
        Số tổng hợp toàn hệ thống (ticket cần chú ý theo phạm vi tài khoản) · hôm nay/7 ngày theo ngày lịch Việt Nam ·
        liên kết chỉ tính cặp đang hoạt động · điểm danh lớp khác điểm danh trong app.
      </p>
      <div className="teacher-dashboard__grid--2">
        {tiles.map((t) => (
          <div key={t.label} className={`teacher-dashboard__block--5 note-card ${t.alert ? "teacher-dashboard__panel" : ""}`}>
            <span className="teacher-dashboard__text--20 admin-muted-text">{t.label}</span>
            <div className="teacher-dashboard__text--21">{t.value ?? 0}</div>
            <p className="teacher-dashboard__text--22 admin-muted-text">{t.hint}</p>
          </div>
        ))}
      </div>
      <div className="teacher-dashboard__grid--3">
        <div className="teacher-dashboard__block--5 note-card">
          <p className="teacher-dashboard__text--23">Sĩ số lớp đông nhất <span className="teacher-dashboard__text--24 admin-muted-text">(lớp chưa lưu trữ)</span></p>
          {ov.classes.topBySize.length === 0 ? (
            <p className="teacher-dashboard__text--25 admin-muted-text">Chưa có lớp học nào.</p>
          ) : (
            <ul className="teacher-dashboard__list">
              {ov.classes.topBySize.map((c) => (
                <li key={c.code} className="teacher-dashboard__list-item--2 admin-flex-row">
                  <span className="teacher-dashboard__text--26 admin-muted-text">{c.name}</span>
                  <span className="teacher-dashboard__badge--6 admin-flex-grow admin-bg-surface admin-accent-surface admin-pill">
                    <span className="teacher-dashboard__badge--7 admin-bg-surface admin-accent-surface admin-pill" style={{ width: `${Math.round((c.studentCount / maxClass) * 100)}%` }} />
                  </span>
                  <span className="teacher-dashboard__text--27 admin-muted-text">{c.studentCount} em</span>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="teacher-dashboard__block--5 note-card">
          <p className="teacher-dashboard__text--23">
            Tài khoản mới 14 ngày, mọi vai trò <span className="teacher-dashboard__text--24 admin-muted-text">(+{ov.users.newLast30Days} trong 30 ngày)</span>
          </p>
          <div className="teacher-dashboard__layout--16 admin-flex-row">
            {ov.signups14d.map((d) => (
              <div key={d.date} className="teacher-dashboard__layout--17 admin-flex-row admin-flex-grow" title={`${d.label}: ${d.count} tài khoản`}>
                <span className="teacher-dashboard__text--28 admin-muted-text">{d.count || ""}</span>
                <span
                  className={`teacher-dashboard__text--29 ${d.count ? "teacher-dashboard__text--30 admin-bg-surface admin-accent-surface" : "teacher-dashboard__text--31 admin-bg-surface admin-accent-surface"}`}
                  style={{ height: `${Math.max(6, Math.round((d.count / maxSignup) * 70))}%` }}
                />
              </div>
            ))}
          </div>
          <div className="teacher-dashboard__layout--18 admin-flex-row">
            {ov.signups14d.map((d, i) => (
              <span key={d.date} className="teacher-dashboard__text--32 admin-muted-text admin-flex-grow">
                {i % 2 === 0 ? d.label : ""}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function TeacherAnalytics({ stats, days, onDays, onResults, onLive, user, showToast, onCleaned }) {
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
    <div className="teacher-dashboard__block--6">
      <TeacherTodayCard />
      {/* Dải chỉ số chính */}
      <div className="teacher-dashboard__grid--2">
        {(stats.kpis || []).map((kpi) => <KpiCard key={kpi.key} kpi={kpi} />)}
      </div>

      {stats.meta?.warnings?.length > 0 && (
        <div className="teacher-dashboard__panel--2 admin-bg-surface admin-accent-surface note-card">
          <p className="teacher-dashboard__text--33">
            <TriangleAlert className="teacher-dashboard__triangle-alert" /> Lưu ý về nguồn số liệu
          </p>
          <ul className="teacher-dashboard__list--2 admin-muted-text">
            {stats.meta.warnings.map((w) => <li key={w}>{w}</li>)}
          </ul>
        </div>
      )}

      {/* Xu hướng + cơ cấu thư viện */}
      <div className="teacher-dashboard__grid--4">
        <ChartCard
          className="teacher-dashboard__chart-card"
          title="Nhịp chơi của lớp"
          icon={<Activity className="teacher-dashboard__chart-card--2" />}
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
          icon={<ChartPie className="teacher-dashboard__chart-card--2" />}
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
      <div className="teacher-dashboard__grid--5">
        <ChartCard
          title="Hoạt động theo loại"
          icon={<Layers className="teacher-dashboard__chart-card--2" />}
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
          icon={<Gamepad2 className="teacher-dashboard__chart-card--2" />}
          footer={<TopGameActions games={stats.topGames} onResults={onResults} onLive={onLive} isAdmin={user?.role === "admin"} showToast={showToast} onCleaned={onCleaned} />}
          caption="Toàn thời gian · chỉ ván đã được máy chủ chấm, khớp thẻ game ở Kho trò chơi. Game ghi (đã gỡ) là phiếu cũ của trò chơi không còn trong kho — chỉ để đọc lịch sử."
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
      <div className="teacher-dashboard__grid--5">
        <ChartCard
          title="Thư viện theo môn"
          icon={<BookOpen className="teacher-dashboard__chart-card--2" />}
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
          icon={<Target className="teacher-dashboard__chart-card--2" />}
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
      <div className="teacher-dashboard__grid--5">
        <ChartCard
          title="Phân bố độ chính xác"
          icon={<IconChart className="teacher-dashboard__chart-card--2" />}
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
          icon={<CalendarCheck className="teacher-dashboard__chart-card--2" />}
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
          icon={<Ticket className="teacher-dashboard__chart-card--2" />}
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
  const medals = [<Medal className="teacher-dashboard__medal" />, <Medal className="teacher-dashboard__medal--2" />, <Medal className="teacher-dashboard__medal--3" />];
  return (
    <section className="teacher-dashboard__section--4 note-card">
      <h2 className="teacher-dashboard__section-title--3"><Trophy className="teacher-dashboard__trophy" /> Học sinh xuất sắc <span className="teacher-dashboard__text--34 admin-muted-text">theo ván đã chấm, toàn thời gian</span></h2>
      {!data || data.length === 0 ? (
        <p className="teacher-dashboard__text--4 admin-muted-text">Chưa có ván đã chấm nào để xếp hạng.</p>
      ) : (
        <div className="teacher-dashboard__block--7">
          {data.map((p, i) => (
            <div key={`${p.name}-${i}`} className="teacher-dashboard__layout--19 admin-flex-row">
              <span className="teacher-dashboard__text--35">{medals[i] || `${i + 1}.`}</span>
              <span className="teacher-dashboard__text--36 admin-flex-grow admin-min-width-zero">{p.name}</span>
              <span className="teacher-dashboard__text--37 admin-muted-text">{p.games} trận · {p.accuracy}%</span>
              <span className="teacher-dashboard__text--38">{p.score}</span>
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
function TopGameActions({ games, onResults, onLive, isAdmin, showToast, onCleaned }) {
  const [confirmClean, setConfirmClean] = useState(false);
  const [cleaning, setCleaning] = useState(false);
  // Backend đã có DELETE /results/orphans (chỉ admin) nhưng frontend chưa
  // có lối vào — nút này chỉ hiện với admin khi còn phiếu mồ côi.
  async function cleanOrphans() {
    setCleaning(true);
    try {
      const r = await resultService.deleteOrphans();
      showToast?.(`Đã dọn ${r?.deletedCount ?? 0} phiếu kết quả mồ côi`, "success");
      setConfirmClean(false);
      onCleaned?.();
    } catch (e) {
      showToast?.(e?.message || "Không dọn được phiếu kết quả mồ côi", "error");
    } finally { setCleaning(false); }
  }
  const list = (games || []).filter((g) => g.playedCount > 0).slice(0, 3);
  if (list.length === 0) return null;
  return (
    <div className="teacher-dashboard__block--8">
      {list.map((g) => (
        <div key={g.id} className="teacher-dashboard__layout--20 admin-flex-row">
          <span className="teacher-dashboard__text--39 admin-flex-grow admin-min-width-zero">
            {g.name}
            {g.orphan && (
              <span className="teacher-dashboard__badge admin-bg-surface admin-accent-surface admin-pill" title="Trò chơi không còn trong kho quản trị — phiếu kết quả cũ vẫn được tính vào lịch sử">
                Đã gỡ khỏi kho
              </span>
            )}
          </span>
          <span className="teacher-dashboard__text--40 admin-muted-text">{g.playedCount} ván đã chấm</span>
          {!g.orphan && <Button onClick={() => onResults(g.id)} className="teacher-dashboard__button--8">Kết quả</Button>}
          {g.orphan && isAdmin && (
            <Button onClick={() => setConfirmClean(true)} disabled={cleaning} className="teacher-dashboard__button--8">Dọn phiếu mồ côi</Button>
          )}
          {!g.orphan && g.status === "published" && (
            <Button onClick={() => onLive(g)} className="teacher-dashboard__button--9">Phát <IconCast className="teacher-dashboard__icon-cast--2" /></Button>
          )}
        </div>
      ))}
      <ConfirmModal open={confirmClean} title="Dọn phiếu kết quả mồ côi"
        message="Xóa toàn bộ phiếu kết quả gắn với trò chơi đã bị gỡ khỏi kho? Phiếu của trò chơi còn trong kho không bị ảnh hưởng. Việc này không hoàn tác được."
        confirmLabel="Dọn phiếu mồ côi"
        onConfirm={cleanOrphans}
        onClose={() => setConfirmClean(false)} />
    </div>
  );
}

/** Khối cảnh báo Dashboard: học sinh lâu không hoạt động, bài sắp hết
 * hạn còn nhiều em chưa nộp, điểm thấp liên tục. Bấm vào từng nhóm để
 * tới trang xử lí. */
function DashboardAlerts({ alerts }) {
  if (alerts === null) {
    return (
      <section className="teacher-dashboard__section--5 note-card">
        <h3 className="teacher-dashboard__subsection-title--2"><TriangleAlert className="teacher-dashboard__triangle-alert--2" /> Cảnh báo</h3>
        <p className="teacher-dashboard__text--41 admin-muted-text">Đang kiểm tra lớp học…</p>
      </section>
    );
  }
  if (alerts === false) return null;
  const groups = [
    {
      key: 'inactive', icon: Clock, tone: "teacher-dashboard__tone admin-bg-surface admin-accent-surface",
      title: 'Lâu không hoạt động',
      items: alerts.inactiveStudents || [],
      line: (s) => `${s.name}${s.className ? ` · ${s.className}` : ''} — ${s.inactiveDays == null ? 'chưa hoạt động lần nào' : `${s.inactiveDays} ngày`}`,
      go: () => navigate('/dashboard/student-alerts'),
    },
    {
      key: 'due', icon: CalendarCheck, tone: "teacher-dashboard__tone--2 admin-bg-surface admin-accent-surface",
      title: 'Bài sắp hết hạn (48h)',
      items: alerts.dueSoonAssignments || [],
      line: (a) => `${a.title} — còn ${a.missingCount}/${a.totalStudents} em chưa nộp`,
      go: (a) => navigate(`/dashboard/assignments/${a.id}`),
    },
    {
      key: 'low', icon: TrendingUp, tone: "teacher-dashboard__tone--3 admin-bg-surface admin-accent-surface",
      title: 'Điểm thấp liên tục',
      items: alerts.lowScoreStudents || [],
      line: (s) => `${s.name}${s.className ? ` · ${s.className}` : ''} — ${s.recentScores.join(', ')} điểm`,
      go: () => navigate('/dashboard/student-alerts'),
    },
  ].filter((g) => g.items.length > 0);
  const total = groups.reduce((n, g) => n + g.items.length, 0);
  return (
    <section className="teacher-dashboard__section note-card">
      <div className="teacher-dashboard__layout--9 admin-flex-row">
        <h3 className="teacher-dashboard__subsection-title--2">
          <TriangleAlert className="teacher-dashboard__triangle-alert--2" /> Cảnh báo
        </h3>
        {total > 0 && (
          <span className="teacher-dashboard__badge--8 admin-bg-surface admin-accent-surface admin-pill">{total}</span>
        )}
      </div>
      {total === 0 ? (
        <p className="teacher-dashboard__text--42">✅ Lớp học ổn định — không có cảnh báo nào.</p>
      ) : groups.map((g) => (
        <div key={g.key}>
          <h4 className="teacher-dashboard__heading--2 admin-muted-text">
            <g.icon className="teacher-dashboard__block--9" /> {g.title} ({g.items.length})
          </h4>
          <ul className="teacher-dashboard__list">
            {g.items.slice(0, 4).map((item, i) => (
              <li key={item.id || i}>
                <Button
                  onClick={() => g.go(item)}
                  className={`teacher-dashboard__button--10 ${g.tone}`}
                >
                  {g.line(item)}
                </Button>
              </li>
            ))}
          </ul>
          {g.items.length > 4 && (
            <p className="teacher-dashboard__text--43 admin-muted-text">+{g.items.length - 4} mục khác</p>
          )}
        </div>
      ))}
    </section>
  );
}
