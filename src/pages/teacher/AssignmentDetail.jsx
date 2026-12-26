import { useState, useEffect, useMemo } from 'react';
import { assignmentService } from '../../services/api.js';
import { navigate } from '../../lib/router.js';
import { Copy, Trophy, Clock, FileQuestionMark, Lock, Repeat, Link2, Printer } from 'lucide-react';
import { loadMergedQuestionPool } from '../../lib/questionPool.js';
import AssignmentWorksheet from './AssignmentWorksheet.jsx';
import { ConfirmModal, IconBack, IconChart, IconCheck, IconEdit, IconUsers, SearchInput, ViewToggle, cardGridClass, tableWrapClass, useViewMode } from '../../components/ui';
import { useConfirm } from '../../hooks/useConfirm.js';
import { useCopy } from '../../hooks/useCopy.js';
import { rangeAll } from '../../lib/rangePagination.js';
import { DressUpAvatarSmall } from '../../components/avatar/DressUpAvatar.jsx';
import { formatDateTimeVN } from "../../lib/formatVi.js";

export default function AssignmentDetail({ assignmentId }) {
  const [assignment, setAssignment] = useState(null);
  const [submissions, setSubmissions] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [sortDesc, setSortDesc] = useState(true);
  const [viewMode, setViewMode] = useViewMode("assignment-detail");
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

  const topScore = stats?.maxScore;

  if (loading) return <DetailSkeleton />;
  if (!assignment) return <EmptyState text="Không tìm thấy bài giao" />;

  return (
    <div className="w-full space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <button
            onClick={() => navigate('/dashboard')}
            aria-label="Quay lại"
            className="mt-1 w-8 h-8 shrink-0 flex items-center justify-center rounded-full text-ink/40 hover:text-ink hover:bg-ink/5 transition"
          >
            <IconBack className="w-4 h-4" />
          </button>
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="font-display text-2xl sm:text-3xl text-ink">{assignment.title}</h1>
              <StatusPill active={assignment.status === 'ACTIVE'} />
          {assignment.subject && (
            <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-body font-medium bg-gold/10 text-gold">
              {assignment.subject}
            </span>
          )}
            </div>
            {assignment.description && (
              <p className="text-sm font-body text-ink/50 mt-1.5 max-w-2xl">{assignment.description}</p>
            )}
          </div>
        </div>

        <div className="flex gap-2 shrink-0">
          {(assignment.questionIds?.length || 0) > 0 && (
            <button
              onClick={handlePrintWorksheet}
              disabled={worksheet === 'loading'}
              className="px-3.5 py-2 bg-ink/5 text-ink/70 rounded-xl text-sm font-body hover:bg-ink/10 transition flex items-center gap-1.5 disabled:opacity-50"
            >
              <Printer className="w-3.5 h-3.5" /> {worksheet === 'loading' ? 'Đang tải...' : 'In phiếu'}
            </button>
          )}
          {assignment.status === 'ACTIVE' && (
            <>
              <button
                onClick={() => navigate(`/dashboard/assignments/${assignmentId}/edit`)}
                className="px-3.5 py-2 bg-ink/5 text-ink/70 rounded-xl text-sm font-body hover:bg-ink/10 transition flex items-center gap-1.5"
              >
                <IconEdit className="w-3.5 h-3.5" /> Sửa
              </button>
              <button
                onClick={handleClose}
                className="px-3.5 py-2 bg-red-50 text-red-600 rounded-xl text-sm font-body hover:bg-red-100 transition flex items-center gap-1.5"
              >
                <Lock className="w-3.5 h-3.5" /> Đóng bài
              </button>
            </>
          )}
          <button
            onClick={handleDelete}
            className="px-3.5 py-2 text-ink/30 rounded-xl text-sm font-body hover:bg-red-50 hover:text-red-500 transition"
          >
            Xóa
          </button>
        </div>
      </div>

      {/* Key facts strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <InfoCard label="Mã bài giao" accent>
          <button
            onClick={copyCode}
            className="font-mono text-lg font-bold text-gold flex items-center justify-center w-full gap-1.5 hover:opacity-70 transition"
          >
            {assignment.code}
            {copiedKey === 'code' ? <IconCheck className="w-3.5 h-3.5 text-green-600" /> : <Copy className="w-3.5 h-3.5" />}
          </button>
        </InfoCard>
        <InfoCard label="Link bài tập" accent>
          <button
            onClick={copyLink}
            className="text-xs font-body font-semibold text-gold flex items-center justify-center w-full gap-1.5 hover:opacity-70 transition"
          >
            <Link2 className="w-3.5 h-3.5 shrink-0" />
            {copiedKey === 'link' ? 'Đã copy!' : 'Copy link'}
          </button>
        </InfoCard>
        <InfoCard label="Câu hỏi">
          <span className="text-lg font-display text-ink">{assignment.questionIds?.length || 0}</span>
        </InfoCard>
        <InfoCard label="Loại bài">
          <span className="text-sm font-body font-semibold text-ink flex items-center justify-center gap-1.5">
            {assignment.isExam ? <Clock className="w-3.5 h-3.5 text-gold" /> : <FileQuestionMark className="w-3.5 h-3.5 text-gold" />}
            {assignment.isExam ? `${assignment.examDuration} phút` : 'Bài tập'}
          </span>
        </InfoCard>
        <InfoCard label="Số lần làm bài">
          <span className="text-sm font-body font-semibold text-ink flex items-center justify-center gap-1.5">
            <Repeat className="w-3.5 h-3.5 text-gold" />
            {(assignment.maxAttempts ?? 1) === 0 ? 'Không giới hạn' : `${assignment.maxAttempts ?? 1} lần`}
          </span>
        </InfoCard>
        <InfoCard label="Đã nộp">
          <span className="text-lg font-display text-ink">{stats?.total ?? 0}</span>
        </InfoCard>
        <InfoCard label="Điểm TB">
          <span className="text-lg font-display text-ink">{stats ? `${stats.avgScore}%` : '–'}</span>
        </InfoCard>
        <InfoCard label="Cao nhất / thấp nhất">
          <span className="text-sm font-body font-semibold">
            <span className="text-green-600">{stats ? `${stats.maxScore}%` : '–'}</span>
            <span className="text-ink/30 mx-1">/</span>
            <span className="text-ink">{stats ? `${stats.minScore}%` : '–'}</span>
          </span>
        </InfoCard>
      </div>

      {/* Score spread */}
      {stats && stats.total > 0 && (
        <div className="note-card p-5">
          <div className="flex items-center gap-2 mb-4">
            <IconChart className="w-4 h-4 text-gold" />
            <h3 className="font-display text-sm text-ink">Phân bố điểm</h3>
          </div>
          <ScoreSpread min={stats.minScore} avg={stats.avgScore} max={stats.maxScore} />
        </div>
      )}

      {/* Submissions */}
      <div className="note-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2">
            <IconUsers className="w-4 h-4 text-gold" />
            <h3 className="font-display text-sm text-ink">Danh sách nộp bài ({submissions.length})</h3>
          </div>
          {submissions.length > 0 && (
            <div className="flex items-center gap-2">
              <button
                onClick={() => setSortDesc((v) => !v)}
                className="md:hidden px-2.5 py-1.5 rounded-lg bg-ink/5 text-ink/60 text-xs font-body hover:bg-ink/10 transition"
              >
                Điểm {sortDesc ? '↓' : '↑'}
              </button>
              <SearchInput value={query} onChange={setQuery} placeholder="Tìm học sinh..." className="w-36 sm:w-48" />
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
            {/* Mobile + desktop mode lưới: mỗi học sinh một card ngang */}
            <div className={cardGridClass(viewMode)}>
            {filteredSubmissions.map((s) => (
              <div key={s.id} className="bg-paper border border-ink/5 rounded-xl px-3 py-2.5 flex items-center gap-3">
                <div className="flex items-center gap-2 flex-1 min-w-0">
                  <StudentAvatar student={s.student} fallbackId={s.studentId} size={32} />
                  <div className="min-w-0">
                    <p className="text-sm font-body text-ink truncate flex items-center gap-1.5">
                      {s.score != null && s.score === topScore && (
                        <Trophy className="w-3.5 h-3.5 text-gold shrink-0" />
                      )}
                      {studentDisplayName(s.student, s.studentId)}
                    </p>
                    <p className="text-[11px] font-body text-ink/40 truncate">
                      {s.student?.username ? `@${s.student.username} · ` : ''}Lần {s.attemptNumber || 1} · {s.submittedAt ? formatDateTimeVN(s.submittedAt) : '-'}
                    </p>
                  </div>
                </div>
                <div className="shrink-0">
                  <ScoreBadge score={s.score} />
                  <OvertimeBadge sec={s.overtimeSec} />
                </div>
              </div>
            ))}
          </div>

          {/* Desktop mode bảng */}
          <div className={`${tableWrapClass(viewMode)} -mx-5`}>
            <table className="w-full text-sm font-body">
              <thead>
                <tr className="text-left text-ink/40 text-xs border-b border-ink/10">
                  <th className="pb-2.5 pl-5 font-medium w-9" />
                  <th className="pb-2.5 font-medium">Học sinh</th>
                  <th className="pb-2.5 font-medium">Lần</th>
                  <th className="pb-2.5 font-medium">
                    <button
                      onClick={() => setSortDesc((v) => !v)}
                      className="inline-flex items-center gap-1 hover:text-ink transition"
                    >
                      Điểm {sortDesc ? '↓' : '↑'}
                    </button>
                  </th>
                  <th className="pb-2.5 pr-5 font-medium">Thời gian</th>
                </tr>
              </thead>
              <tbody>
                {filteredSubmissions.map((s) => (
                  <tr key={s.id} className="border-t border-ink/5 hover:bg-ink/[0.03] transition">
                    <td className="py-2.5 pl-5">
                      {s.score != null && s.score === topScore && (
                        <Trophy className="w-3.5 h-3.5 text-gold" />
                      )}
                    </td>
                    <td className="py-2.5">
                      <div className="flex items-center gap-2.5">
                        <StudentAvatar student={s.student} fallbackId={s.studentId} size={28} />
                        <div className="min-w-0">
                          <p className="text-ink leading-tight">{studentDisplayName(s.student, s.studentId)}</p>
                          {s.student?.username && (
                            <p className="text-[11px] text-ink/40 leading-tight">@{s.student.username}</p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="py-2.5 text-ink/50">{s.attemptNumber || 1}</td>
                    <td className="py-2.5">
                      <ScoreBadge score={s.score} />
                      <OvertimeBadge sec={s.overtimeSec} />
                    </td>
                    <td className="py-2.5 pr-5 text-ink/40 text-xs">
                      {s.submittedAt ? formatDateTimeVN(s.submittedAt) : '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
          </>
        )}
      </div>

      {/* Chưa nộp — roster sống của lớp trừ đi học sinh đã có bài SUBMITTED (server tính trong stats) */}
      {stats && stats.classTotal > 0 && (
        <div className="note-card p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div className="flex items-center gap-2">
              <IconUsers className="w-4 h-4 text-gold" />
              <h3 className="font-display text-sm text-ink">Chưa nộp bài ({stats.notSubmitted?.length ?? 0})</h3>
            </div>
            <span className="text-xs font-body text-ink/50">
              Đã nộp <span className="font-semibold text-ink">{stats.submittedStudents ?? 0}/{stats.classTotal}</span> học sinh
            </span>
          </div>

          {(stats.notSubmitted || []).length === 0 ? (
            <EmptyState text="Cả lớp đã nộp bài 🎉" />
          ) : (
            <div className={cardGridClass(viewMode)}>
              {stats.notSubmitted.map((u) => (
                <div key={u.id} className="bg-paper border border-ink/5 rounded-xl px-3 py-2.5 flex items-center gap-3">
                  <StudentAvatar student={u} fallbackId={u.id} size={32} />
                  <div className="min-w-0">
                    <p className="text-sm font-body text-ink truncate">{studentDisplayName(u, u.id)}</p>
                    {u.username && (
                      <p className="text-[11px] font-body text-ink/40 truncate">@{u.username}</p>
                    )}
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

function InfoCard({ label, children, accent }) {
  return (
    <div className={`note-card p-3.5 text-center flex flex-col items-center justify-center ${accent ? 'ring-1 ring-gold/20' : ''}`}>
      <p className="text-[11px] font-body text-ink/40 mb-1">{label}</p>
      {children}
    </div>
  );
}

function StatusPill({ active }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-body font-medium ${active ? 'bg-green-100 text-green-700' : 'bg-ink/10 text-ink/50'
        }`}
    >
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
    <span className="inline-block px-1.5 py-0.5 rounded-md text-[10px] font-semibold bg-red-100 text-red-700 ml-1.5">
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

function ScoreSpread({ min, avg, max }) {
  const range = Math.max(max - min, 1);
  const avgPos = ((avg - min) / range) * 100;
  return (
    <div>
      <div className="relative h-2 rounded-full bg-ink/5 overflow-hidden">
        <div className="absolute inset-0 bg-gold/25" />
        <div className="absolute inset-y-0 w-0.5 bg-ink" style={{ left: `${avgPos}%` }} />
      </div>
      <div className="flex justify-between text-xs font-body text-ink/40 mt-2">
        <span>Thấp nhất: <span className="text-ink font-semibold">{min}%</span></span>
        <span>Trung bình: <span className="text-ink font-semibold">{avg}%</span></span>
        <span>Cao nhất: <span className="text-ink font-semibold">{max}%</span></span>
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
    <div className="w-full space-y-6 animate-pulse">
      <div className="h-8 w-64 bg-ink/10 rounded-lg" />
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="h-16 bg-ink/5 rounded-2xl" />
        ))}
      </div>
      <div className="h-24 bg-ink/5 rounded-2xl" />
      <div className="h-64 bg-ink/5 rounded-2xl" />
    </div>
  );
}