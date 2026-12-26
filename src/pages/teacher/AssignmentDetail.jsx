import { useState, useEffect, useMemo } from 'react';
import { assignmentService } from '../../services/api.js';
import { navigate } from '../../lib/router.js';
import { Copy, Trophy, Clock, FileQuestionMark, Lock, Repeat, Link2, Printer, Trash2 } from 'lucide-react';
import { loadMergedQuestionPool } from '../../lib/questionPool.js';
import AssignmentWorksheet from './AssignmentWorksheet.jsx';
import { ConfirmModal, IconBack, IconChart, IconCheck, IconEdit, IconUsers, SearchInput, ViewToggle, cardGridClass, tableWrapClass, useViewMode } from '../../components/ui';
import { useConfirm } from '../../hooks/useConfirm.js';
import { useCopy } from '../../hooks/useCopy.js';
import { rangeAll } from '../../lib/rangePagination.js';
import { DressUpAvatarSmall } from '../../components/avatar/DressUpAvatar.jsx';
import { formatDateTimeVN } from '../../lib/formatVi.js';

// Nút hành động: cao tối thiểu 40px để dễ bấm trên điện thoại.
const ACTION_BTN = 'min-h-10 px-3.5 py-2 rounded-xl text-sm font-body transition inline-flex items-center justify-center gap-1.5 whitespace-nowrap disabled:opacity-50';

/** Quay lại trang trước; mở thẳng từ link (không có lịch sử) thì về dashboard. */
function goBack() {
  if (window.history.length > 1) window.history.back();
  else navigate('/dashboard');
}

export default function AssignmentDetail({ assignmentId }) {
  const [assignment, setAssignment] = useState(null);
  const [submissions, setSubmissions] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [sortDesc, setSortDesc] = useState(true);
  const [viewMode, setViewMode] = useViewMode('assignment-detail');
  const { askConfirm, confirmProps } = useConfirm();
  const [copiedKey, copy] = useCopy();
  // Phiếu in giấy: null = đóng; 'loading' = đang tải câu hỏi; object = dữ liệu phiếu.
  const [worksheet, setWorksheet] = useState(null);

  useEffect(() => {
    if (!assignmentId) return;
    load();
  }, [assignmentId]);

  async function load() {
    setLoading(true);
    try {
      const [a, subsRes, st] = await Promise.all([
        assignmentService.get(assignmentId),
        assignmentService.getSubmissions(assignmentId, rangeAll()),
        assignmentService.getStats(assignmentId),
      ]);
      setAssignment(a);
      setSubmissions(subsRes.items);
      setStats(st);
    } catch { }
    setLoading(false);
  }

  function copyCode() {
    copy(assignment?.code || '', 'code');
  }

  /**
   * Mở phiếu bài tập để in ra giấy: tải câu hỏi đầy đủ bằng helper dùng chung
   * (giữ đáp án đúng — phía giáo viên) và sắp theo đúng thứ tự questionIds.
   * Tải lười khi bấm nút để trang chi tiết không phải kéo cả ngân hàng câu hỏi.
   */
  async function handlePrintWorksheet() {
    if (!assignment?.questionIds?.length || worksheet === 'loading') return;
    setWorksheet('loading');
    try {
      const pool = await loadMergedQuestionPool({ ids: assignment.questionIds });
      const byId = new Map((pool || []).map((q) => [q.id, q]));
      const ordered = assignment.questionIds.map((id) => byId.get(id)).filter(Boolean);
      setWorksheet({ questions: ordered, total: assignment.questionIds.length, loadError: false });
    } catch {
      setWorksheet({ questions: [], total: assignment.questionIds.length, loadError: true });
    }
  }

  function copyLink() {
    const url = `${window.location.origin}/educational-games/#/assignment/${assignment?.code || assignment?.id}`;
    copy(url, 'link');
  }

  function handleClose() {
    askConfirm({
      title: 'Đóng bài tập',
      message: 'Đóng bài giao? Học sinh sẽ không thể nộp thêm.',
      confirmLabel: 'Đóng',
      danger: false,
      onConfirm: async () => {
        await assignmentService.close(assignmentId);
        load();
      },
    });
  }

  function handleDelete() {
    askConfirm({
      title: 'Xóa bài tập',
      message: 'Xóa bài giao? Hành động này không thể hoàn tác.',
      onConfirm: async () => {
        await assignmentService.delete_(assignmentId);
        navigate('/dashboard');
      },
    });
  }

  const filteredSubmissions = useMemo(() => {
    let list = submissions;
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      list = list.filter((s) =>
        [s.studentId, s.student?.name, s.student?.username]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()
          .includes(q),
      );
    }
    return [...list].sort((a, b) => {
      const av = a.score ?? -1, bv = b.score ?? -1;
      return sortDesc ? bv - av : av - bv;
    });
  }, [submissions, query, sortDesc]);

  if (loading) return <DetailSkeleton />;
  if (!assignment) return <EmptyState text="Không tìm thấy bài giao" />;

  const topScore = stats?.maxScore;
  const hasScores = (stats?.total ?? 0) > 0;
  const isActive = assignment.status === 'ACTIVE';
  const questionCount = assignment.questionIds?.length || 0;
  const maxAttempts = assignment.maxAttempts ?? 1;

  return (
    <div className="w-full min-w-0 space-y-4 sm:space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-3 lg:gap-6">
        <div className="flex items-start gap-2 sm:gap-3 min-w-0">
          <button
            type="button"
            onClick={goBack}
            aria-label="Quay lại"
            className="w-9 h-9 shrink-0 flex items-center justify-center rounded-full text-ink/50 hover:text-ink hover:bg-ink/5 transition"
          >
            <IconBack className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            <h1 className="font-display text-xl sm:text-3xl leading-snug text-ink break-words">{assignment.title}</h1>
            <div className="flex items-center gap-2 flex-wrap mt-1.5">
              <StatusPill active={isActive} />
              {assignment.subject && (
                <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-body font-medium bg-gold/10 text-gold">
                  {assignment.subject}
                </span>
              )}
            </div>
            {assignment.description && (
              <p className="text-sm font-body text-ink/50 mt-2 max-w-2xl break-words">{assignment.description}</p>
            )}
          </div>
        </div>

        {/* Mobile: lưới 2 cột, nút lẻ cuối cùng chiếm cả hàng. Từ sm: xếp một hàng. */}
        <div className="grid grid-cols-2 [&>*:last-child:nth-child(odd)]:col-span-2 sm:flex sm:flex-wrap gap-2 lg:justify-end lg:shrink-0">
          {questionCount > 0 && (
            <button type="button" onClick={handlePrintWorksheet} disabled={worksheet === 'loading'} className={`${ACTION_BTN} bg-ink/5 text-ink/70 hover:bg-ink/10`}>
              <Printer className="w-3.5 h-3.5" /> {worksheet === 'loading' ? 'Đang tải...' : 'In phiếu'}
            </button>
          )}
          {isActive && (
            <>
              <button type="button" onClick={() => navigate(`/dashboard/assignments/${assignmentId}/edit`)} className={`${ACTION_BTN} bg-ink/5 text-ink/70 hover:bg-ink/10`}>
                <IconEdit className="w-3.5 h-3.5" /> Sửa
              </button>
              <button type="button" onClick={handleClose} className={`${ACTION_BTN} bg-red-50 text-red-600 hover:bg-red-100`}>
                <Lock className="w-3.5 h-3.5" /> Đóng bài
              </button>
            </>
          )}
          <button type="button" onClick={handleDelete} className={`${ACTION_BTN} text-ink/50 ring-1 ring-ink/10 hover:bg-red-50 hover:text-red-500`}>
            <Trash2 className="w-3.5 h-3.5" /> Xóa
          </button>
        </div>
      </div>

      {/* Chia sẻ bài giao */}
      <div className="note-card p-3 sm:p-4 ring-1 ring-gold/20 flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-body text-ink/40">Mã bài giao</p>
          <p className="font-mono text-2xl font-bold text-gold break-all">{assignment.code}</p>
        </div>
        <div className="grid grid-cols-2 gap-2 w-full sm:w-auto">
          <button type="button" onClick={copyCode} className={`${ACTION_BTN} bg-gold/10 text-gold hover:bg-gold/20`}>
            {copiedKey === 'code' ? <IconCheck className="w-3.5 h-3.5 text-green-600" /> : <Copy className="w-3.5 h-3.5" />}
            {copiedKey === 'code' ? 'Đã copy!' : 'Copy mã'}
          </button>
          <button type="button" onClick={copyLink} className={`${ACTION_BTN} bg-gold/10 text-gold hover:bg-gold/20`}>
            {copiedKey === 'link' ? <IconCheck className="w-3.5 h-3.5 text-green-600" /> : <Link2 className="w-3.5 h-3.5" />}
            {copiedKey === 'link' ? 'Đã copy!' : 'Copy link'}
          </button>
        </div>
      </div>

      {/* Thông số chính */}
      <div className="grid grid-cols-2 sm:grid-cols-3 2xl:grid-cols-6 gap-2 sm:gap-3">
        <InfoCard label="Câu hỏi">{questionCount}</InfoCard>
        <InfoCard label="Loại bài">
          {assignment.isExam ? <Clock className="w-4 h-4 text-gold" /> : <FileQuestionMark className="w-4 h-4 text-gold" />}
          {assignment.isExam ? `${assignment.examDuration} phút` : 'Bài tập'}
        </InfoCard>
        <InfoCard label="Số lần làm bài">
          <Repeat className="w-4 h-4 text-gold" />
          {maxAttempts === 0 ? 'Không giới hạn' : `${maxAttempts} lần`}
        </InfoCard>
        <InfoCard label="Lượt nộp">{stats?.total ?? 0}</InfoCard>
        <InfoCard label="Điểm TB">{hasScores ? `${stats.avgScore}%` : '–'}</InfoCard>
        <InfoCard label="Cao nhất / thấp nhất">
          <span className="text-green-600">{hasScores ? `${stats.maxScore}%` : '–'}</span>
          <span className="text-ink/30">/</span>
          <span>{hasScores ? `${stats.minScore}%` : '–'}</span>
        </InfoCard>
      </div>

      {/* Phân bố điểm */}
      {hasScores && (
        <div className="note-card p-4 sm:p-5">
          <SectionTitle icon={IconChart} className="mb-4">Phân bố điểm</SectionTitle>
          <ScoreSpread min={stats.minScore} avg={stats.avgScore} max={stats.maxScore} />
        </div>
      )}

      {/* Danh sách nộp bài */}
      <div className="note-card p-4 sm:p-5">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 mb-4">
          <SectionTitle icon={IconUsers}>Danh sách nộp bài ({submissions.length})</SectionTitle>
          {submissions.length > 0 && (
            <div className="flex items-center gap-2 w-full md:w-auto">
              <div className="flex-1 min-w-0 md:w-56 md:flex-none">
                <SearchInput value={query} onChange={setQuery} placeholder="Tìm học sinh..." className="w-full" />
              </div>
              <button
                type="button"
                onClick={() => setSortDesc((v) => !v)}
                className="md:hidden shrink-0 min-h-10 px-3 rounded-lg bg-ink/5 text-ink/60 text-xs font-body hover:bg-ink/10 transition"
              >
                Điểm {sortDesc ? '↓' : '↑'}
              </button>
              <ViewToggle mode={viewMode} onChange={setViewMode} />
            </div>
          )}
        </div>

        {submissions.length === 0 ? (
          <EmptyState text="Chưa có ai nộp bài" hint="Chia sẻ mã bài giao để học sinh bắt đầu làm bài." />
        ) : filteredSubmissions.length === 0 ? (
          <EmptyState text={`Không tìm thấy học sinh khớp với "${query}"`} />
        ) : (
          <>
            {/* Mobile + desktop mode lưới */}
            <div className={cardGridClass(viewMode)}>
              {filteredSubmissions.map((s) => (
                <div key={s.id} className="min-w-0 bg-paper border border-ink/5 rounded-xl p-3 flex items-center gap-3">
                  <StudentAvatar student={s.student} fallbackId={s.studentId} size={36} />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-body text-ink flex items-center gap-1.5">
                      {s.score != null && s.score === topScore && <Trophy className="w-3.5 h-3.5 text-gold shrink-0" />}
                      <span className="truncate">{studentDisplayName(s.student, s.studentId)}</span>
                    </p>
                    {s.student?.username && (
                      <p className="text-[11px] font-body text-ink/40 truncate">@{s.student.username}</p>
                    )}
                    <p className="text-[11px] font-body text-ink/40">
                      Lần {s.attemptNumber || 1} · {s.submittedAt ? formatDateTimeVN(s.submittedAt) : '-'}
                    </p>
                  </div>
                  <div className="shrink-0 flex flex-col items-end gap-1">
                    <ScoreBadge score={s.score} />
                    <OvertimeBadge sec={s.overtimeSec} />
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop mode bảng */}
            <div className={`${tableWrapClass(viewMode)} -mx-5`}>
              <div className="overflow-x-auto">
                <table className="w-full text-sm font-body">
                  <thead>
                    <tr className="text-left text-ink/40 text-xs border-b border-ink/10">
                      <th className="pb-2.5 pl-5 w-12"><span className="sr-only">Điểm cao nhất</span></th>
                      <th className="pb-2.5 pr-3 font-medium">Học sinh</th>
                      <th className="pb-2.5 pr-3 font-medium">Lần</th>
                      <th className="pb-2.5 pr-3 font-medium" aria-sort={sortDesc ? 'descending' : 'ascending'}>
                        <button type="button" onClick={() => setSortDesc((v) => !v)} className="inline-flex items-center gap-1 hover:text-ink transition">
                          Điểm {sortDesc ? '↓' : '↑'}
                        </button>
                      </th>
                      <th className="pb-2.5 pr-5 font-medium">Thời gian</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredSubmissions.map((s) => (
                      <tr key={s.id} className="border-t border-ink/5 hover:bg-ink/[0.03] transition">
                        <td className="py-3 pl-5">
                          {s.score != null && s.score === topScore && <Trophy className="w-3.5 h-3.5 text-gold" />}
                        </td>
                        <td className="py-3 pr-3">
                          <div className="flex items-center gap-2.5">
                            <StudentAvatar student={s.student} fallbackId={s.studentId} size={32} />
                            <div className="min-w-0">
                              <p className="text-ink leading-tight">{studentDisplayName(s.student, s.studentId)}</p>
                              {s.student?.username && <p className="text-[11px] text-ink/40 leading-tight">@{s.student.username}</p>}
                            </div>
                          </div>
                        </td>
                        <td className="py-3 pr-3 text-ink/50">{s.attemptNumber || 1}</td>
                        <td className="py-3 pr-3 whitespace-nowrap">
                          <ScoreBadge score={s.score} />
                          <span className="ml-1.5"><OvertimeBadge sec={s.overtimeSec} /></span>
                        </td>
                        <td className="py-3 pr-5 text-ink/40 text-xs">{s.submittedAt ? formatDateTimeVN(s.submittedAt) : '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Chưa nộp — roster sống của lớp trừ đi học sinh đã có bài SUBMITTED (server tính trong stats) */}
      {stats && stats.classTotal > 0 && (
        <div className="note-card p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <SectionTitle icon={IconUsers}>Chưa nộp bài ({stats.notSubmitted?.length ?? 0})</SectionTitle>
            <span className="text-xs font-body text-ink/50">
              Đã nộp <span className="font-semibold text-ink">{stats.submittedStudents ?? 0}/{stats.classTotal}</span> học sinh
            </span>
          </div>

          {(stats.notSubmitted || []).length === 0 ? (
            <EmptyState text="Cả lớp đã nộp bài 🎉" />
          ) : (
            <div className={cardGridClass(viewMode)}>
              {stats.notSubmitted.map((u) => (
                <div key={u.id} className="min-w-0 bg-paper border border-ink/5 rounded-xl p-3 flex items-center gap-3">
                  <StudentAvatar student={u} fallbackId={u.id} size={36} />
                  <div className="min-w-0">
                    <p className="text-sm font-body text-ink truncate">{studentDisplayName(u, u.id)}</p>
                    {u.username && <p className="text-[11px] font-body text-ink/40 truncate">@{u.username}</p>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <ConfirmModal {...confirmProps} />

      {worksheet && worksheet !== 'loading' && (
        <AssignmentWorksheet
          assignment={assignment}
          questions={worksheet.questions}
          totalQuestions={worksheet.total}
          loadError={worksheet.loadError}
          onClose={() => setWorksheet(null)}
        />
      )}
    </div>
  );
}

/**
 * Tên hiển thị của học sinh: ưu tiên `student.name` do server gắn vào bài nộp;
 * thiếu bản ghi user (học sinh đã xoá / bài nộp khách) thì rơi về mã ID như cũ.
 */
function studentDisplayName(student, fallbackId) {
  return student?.name || fallbackId;
}

/** Chữ viết tắt cho avatar dự phòng — lấy từ TÊN học sinh, không phải mã ID. */
function studentInitials(student, fallbackId) {
  const name = (student?.name || '').trim();
  if (!name) return String(fallbackId || '?').slice(0, 2).toUpperCase();
  const parts = name.split(/\s+/);
  const first = parts[0].charAt(0);
  const last = parts.length > 1 ? parts[parts.length - 1].charAt(0) : (parts[0].charAt(1) || '');
  return (first + last).toUpperCase();
}

/** Avatar học sinh: vẽ đúng bộ đồ đã lưu (avatarLoadout) nếu có, không thì vòng tròn chữ viết tắt. */
function StudentAvatar({ student, fallbackId, size = 32 }) {
  if (student?.avatarLoadout) {
    return <DressUpAvatarSmall kind="avatar" state={student.avatarLoadout} size={size} label={student.name || 'Avatar học sinh'} />;
  }
  return (
    <span
      className="rounded-full bg-gold/10 text-gold text-xs font-semibold flex items-center justify-center shrink-0"
      style={{ width: size, height: size }}
    >
      {studentInitials(student, fallbackId)}
    </span>
  );
}

function SectionTitle({ icon: Icon, children, className = '' }) {
  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <Icon className="w-4 h-4 text-gold shrink-0" />
      <h3 className="font-display text-sm text-ink">{children}</h3>
    </div>
  );
}

function InfoCard({ label, children }) {
  return (
    <div className="note-card min-w-0 p-3 sm:p-3.5 text-center flex flex-col items-center justify-center">
      <p className="text-[11px] font-body text-ink/40 mb-1">{label}</p>
      <div className="flex items-center justify-center gap-1.5 text-base font-body font-semibold text-ink">{children}</div>
    </div>
  );
}

function StatusPill({ active }) {
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-body font-medium ${active ? 'bg-green-100 text-green-700' : 'bg-ink/10 text-ink/50'}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${active ? 'bg-green-500' : 'bg-ink/30'}`} />
      {active ? 'Đang mở' : 'Đã đóng'}
    </span>
  );
}

/** Nhãn "quá giờ" cho bài thi nộp sau thời gian quy định (backend ghi overtimeSec khi chấm). */
function OvertimeBadge({ sec }) {
  if (!sec || sec <= 0) return null;
  const mins = Math.ceil(sec / 60);
  return (
    <span className="inline-block px-1.5 py-0.5 rounded-md text-[10px] font-semibold bg-red-100 text-red-700 whitespace-nowrap">
      Quá giờ {mins}′
    </span>
  );
}

function ScoreBadge({ score }) {
  if (score == null) return <span className="text-ink/30">–</span>;
  const tone =
    score >= 80 ? 'bg-green-100 text-green-700'
      : score >= 50 ? 'bg-gold/15 text-gold'
        : 'bg-red-100 text-red-600';
  return <span className={`inline-block px-2 py-0.5 rounded-md text-xs font-semibold ${tone}`}>{score}%</span>;
}

/** Thang 0–100%: dải tô từ điểm thấp nhất đến cao nhất, vạch đậm là trung bình. */
function ScoreSpread({ min, avg, max }) {
  return (
    <div>
      <div className="relative h-2.5 rounded-full bg-ink/5 overflow-hidden">
        <div className="absolute inset-y-0 bg-gold/30" style={{ left: `${min}%`, width: `${max - min}%` }} />
        <div className="absolute inset-y-0 w-1 -translate-x-1/2 bg-ink" style={{ left: `${avg}%` }} />
      </div>
      <div className="grid grid-cols-3 gap-2 text-xs font-body text-ink/40 mt-2">
        <span>Thấp nhất<span className="block sm:inline sm:ml-1 text-ink font-semibold">{min}%</span></span>
        <span className="text-center">Trung bình<span className="block sm:inline sm:ml-1 text-ink font-semibold">{avg}%</span></span>
        <span className="text-right">Cao nhất<span className="block sm:inline sm:ml-1 text-ink font-semibold">{max}%</span></span>
      </div>
    </div>
  );
}

function EmptyState({ text, hint }) {
  return (
    <div className="text-center py-10">
      <p className="text-sm font-body text-ink/40">{text}</p>
      {hint && <p className="text-xs font-body text-ink/30 mt-1">{hint}</p>}
    </div>
  );
}

function DetailSkeleton() {
  return (
    <div className="w-full space-y-4 sm:space-y-6 animate-pulse">
      <div className="h-8 w-2/3 max-w-64 bg-ink/10 rounded-lg" />
      <div className="h-20 bg-ink/5 rounded-2xl" />
      <div className="grid grid-cols-2 sm:grid-cols-3 2xl:grid-cols-6 gap-2 sm:gap-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="h-16 bg-ink/5 rounded-2xl" />
        ))}
      </div>
      <div className="h-64 bg-ink/5 rounded-2xl" />
    </div>
  );
}