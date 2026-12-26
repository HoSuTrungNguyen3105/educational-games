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
const ACTION_BTN = "edu-min-h-10 edu-px-3-5 edu-py-2 edu-rounded-xl edu-text-sm edu-font-body edu-transition edu-inline-flex edu-items-center edu-justify-center edu-gap-1-5 edu-whitespace-nowrap edu-disabled-opacity-50";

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
    <div className="edu-w-full edu-min-w-0-179d12 edu-space-y-4 edu-sm-space-y-6">
      {/* Header */}
      <div className="edu-flex edu-flex-col edu-lg-flex-row edu-lg-items-start edu-lg-justify-between edu-gap-3 edu-lg-gap-6">
        <div className="edu-flex edu-items-start edu-gap-2 edu-sm-gap-3 edu-min-w-0-179d12">
          <button
            type="button"
            onClick={goBack}
            aria-label="Quay lại"
            className="edu-w-9 edu-h-9 edu-shrink-0 edu-flex edu-items-center edu-justify-center edu-rounded-full edu-text-ink-50 edu-hover-text-ink edu-hover-bg-ink-5 edu-transition"
          >
            <IconBack className="edu-w-4 edu-h-4" />
          </button>
          <div className="edu-min-w-0-179d12">
            <h1 className="edu-font-display edu-text-xl edu-sm-text-3xl edu-leading-snug edu-text-ink edu-break-words">{assignment.title}</h1>
            <div className="edu-flex edu-items-center edu-gap-2 edu-flex-wrap edu-mt-1-5">
              <StatusPill active={isActive} />
              {assignment.subject && (
                <span className="edu-inline-flex edu-items-center edu-px-2-5 edu-py-1 edu-rounded-full edu-text-xs edu-font-body edu-font-medium edu-bg-gold-10 edu-text-gold">
                  {assignment.subject}
                </span>
              )}
            </div>
            {assignment.description && (
              <p className="edu-text-sm edu-font-body edu-text-ink-50 edu-mt-2-2c9310 edu-max-w-2xl edu-break-words">{assignment.description}</p>
            )}
          </div>
        </div>

        {/* Mobile: lưới 2 cột, nút lẻ cuối cùng chiếm cả hàng. Từ sm: xếp một hàng. */}
        <div className="edu-grid edu-grid-cols-2 edu-last-child-nth-child-odd-col-span-2 edu-sm-flex edu-sm-flex-wrap edu-gap-2 edu-lg-justify-end edu-lg-shrink-0">
          {questionCount > 0 && (
            <button type="button" onClick={handlePrintWorksheet} disabled={worksheet === 'loading'} className={`${ACTION_BTN} edu-bg-ink-5 edu-text-ink-70 edu-hover-bg-ink-10`}>
              <Printer className="edu-w-3-5 edu-h-3-5" /> {worksheet === 'loading' ? 'Đang tải...' : 'In phiếu'}
            </button>
          )}
          {isActive && (
            <>
              <button type="button" onClick={() => navigate(`/dashboard/assignments/${assignmentId}/edit`)} className={`${ACTION_BTN} edu-bg-ink-5 edu-text-ink-70 edu-hover-bg-ink-10`}>
                <IconEdit className="edu-w-3-5 edu-h-3-5" /> Sửa
              </button>
              <button type="button" onClick={handleClose} className={`${ACTION_BTN} edu-bg-red-50 edu-text-red-600 edu-hover-bg-red-100`}>
                <Lock className="edu-w-3-5 edu-h-3-5" /> Đóng bài
              </button>
            </>
          )}
          <button type="button" onClick={handleDelete} className={`${ACTION_BTN} edu-text-ink-50 edu-ring-1 edu-ring-ink-10 edu-hover-bg-red-50 edu-hover-text-red-500`}>
            <Trash2 className="edu-w-3-5 edu-h-3-5" /> Xóa
          </button>
        </div>
      </div>

      {/* Chia sẻ bài giao */}
      <div className="note-card edu-p-3 edu-sm-p-4 edu-ring-1 edu-ring-gold-20 edu-flex edu-flex-wrap edu-items-center edu-justify-between edu-gap-3">
        <div className="edu-min-w-0-179d12">
          <p className="edu-text-11px edu-font-body edu-text-ink-40">Mã bài giao</p>
          <p className="edu-font-mono edu-text-2xl edu-font-bold edu-text-gold edu-break-all">{assignment.code}</p>
        </div>
        <div className="edu-grid edu-grid-cols-2 edu-gap-2 edu-w-full edu-sm-w-auto">
          <button type="button" onClick={copyCode} className={`${ACTION_BTN} edu-bg-gold-10 edu-text-gold edu-hover-bg-gold-20`}>
            {copiedKey === 'code' ? <IconCheck className="edu-w-3-5 edu-h-3-5 edu-text-green-600" /> : <Copy className="edu-w-3-5 edu-h-3-5" />}
            {copiedKey === 'code' ? 'Đã copy!' : 'Copy mã'}
          </button>
          <button type="button" onClick={copyLink} className={`${ACTION_BTN} edu-bg-gold-10 edu-text-gold edu-hover-bg-gold-20`}>
            {copiedKey === 'link' ? <IconCheck className="edu-w-3-5 edu-h-3-5 edu-text-green-600" /> : <Link2 className="edu-w-3-5 edu-h-3-5" />}
            {copiedKey === 'link' ? 'Đã copy!' : 'Copy link'}
          </button>
        </div>
      </div>

      {/* Thông số chính */}
      <div className="edu-grid edu-grid-cols-2 edu-sm-grid-cols-3 edu-2xl-grid-cols-6 edu-gap-2 edu-sm-gap-3">
        <InfoCard label="Câu hỏi">{questionCount}</InfoCard>
        <InfoCard label="Loại bài">
          {assignment.isExam ? <Clock className="edu-w-4 edu-h-4 edu-text-gold" /> : <FileQuestionMark className="edu-w-4 edu-h-4 edu-text-gold" />}
          {assignment.isExam ? `${assignment.examDuration} phút` : 'Bài tập'}
        </InfoCard>
        <InfoCard label="Số lần làm bài">
          <Repeat className="edu-w-4 edu-h-4 edu-text-gold" />
          {maxAttempts === 0 ? 'Không giới hạn' : `${maxAttempts} lần`}
        </InfoCard>
        <InfoCard label="Lượt nộp">{stats?.total ?? 0}</InfoCard>
        <InfoCard label="Điểm TB">{hasScores ? `${stats.avgScore}%` : '–'}</InfoCard>
        <InfoCard label="Cao nhất / thấp nhất">
          <span className="edu-text-green-600">{hasScores ? `${stats.maxScore}%` : '–'}</span>
          <span className="edu-text-ink-30">/</span>
          <span>{hasScores ? `${stats.minScore}%` : '–'}</span>
        </InfoCard>
      </div>

      {/* Phân bố điểm */}
      {hasScores && (
        <div className="note-card edu-p-4 edu-sm-p-5">
          <SectionTitle icon={IconChart} className="edu-mb-4">Phân bố điểm</SectionTitle>
          <ScoreSpread min={stats.minScore} avg={stats.avgScore} max={stats.maxScore} />
        </div>
      )}

      {/* Danh sách nộp bài */}
      <div className="note-card edu-p-4 edu-sm-p-5">
        <div className="edu-flex edu-flex-col edu-md-flex-row edu-md-items-center edu-md-justify-between edu-gap-3 edu-mb-4">
          <SectionTitle icon={IconUsers}>Danh sách nộp bài ({submissions.length})</SectionTitle>
          {submissions.length > 0 && (
            <div className="edu-flex edu-items-center edu-gap-2 edu-w-full edu-md-w-auto">
              <div className="edu-flex-1 edu-min-w-0-179d12 edu-md-w-56 edu-md-flex-none">
                <SearchInput value={query} onChange={setQuery} placeholder="Tìm học sinh..." className="edu-w-full" />
              </div>
              <button
                type="button"
                onClick={() => setSortDesc((v) => !v)}
                className="edu-md-hidden edu-shrink-0 edu-min-h-10 edu-px-3 edu-rounded-lg edu-bg-ink-5 edu-text-ink-60 edu-text-xs edu-font-body edu-hover-bg-ink-10 edu-transition"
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
                <div key={s.id} className="edu-min-w-0-179d12 edu-bg-paper edu-border edu-border-ink-5 edu-rounded-xl edu-p-3 edu-flex edu-items-center edu-gap-3">
                  <StudentAvatar student={s.student} fallbackId={s.studentId} size={36} />
                  <div className="edu-min-w-0-179d12 edu-flex-1">
                    <p className="edu-text-sm edu-font-body edu-text-ink edu-flex edu-items-center edu-gap-1-5">
                      {s.score != null && s.score === topScore && <Trophy className="edu-w-3-5 edu-h-3-5 edu-text-gold edu-shrink-0" />}
                      <span className="edu-truncate">{studentDisplayName(s.student, s.studentId)}</span>
                    </p>
                    {s.student?.username && (
                      <p className="edu-text-11px edu-font-body edu-text-ink-40 edu-truncate">@{s.student.username}</p>
                    )}
                    <p className="edu-text-11px edu-font-body edu-text-ink-40">
                      Lần {s.attemptNumber || 1} · {s.submittedAt ? formatDateTimeVN(s.submittedAt) : '-'}
                    </p>
                  </div>
                  <div className="edu-shrink-0 edu-flex edu-flex-col edu-items-end edu-gap-1">
                    <ScoreBadge score={s.score} />
                    <OvertimeBadge sec={s.overtimeSec} />
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop mode bảng */}
            <div className={`${tableWrapClass(viewMode)} edu-mx-5`}>
              <div className="edu-overflow-x-auto">
                <table className="edu-w-full edu-text-sm edu-font-body">
                  <thead>
                    <tr className="edu-text-left edu-text-ink-40 edu-text-xs edu-border-b edu-border-ink-10">
                      <th className="edu-pb-2-5 edu-pl-5 edu-w-12"><span className="edu-sr-only">Điểm cao nhất</span></th>
                      <th className="edu-pb-2-5 edu-pr-3 edu-font-medium">Học sinh</th>
                      <th className="edu-pb-2-5 edu-pr-3 edu-font-medium">Lần</th>
                      <th className="edu-pb-2-5 edu-pr-3 edu-font-medium" aria-sort={sortDesc ? 'descending' : 'ascending'}>
                        <button type="button" onClick={() => setSortDesc((v) => !v)} className="edu-inline-flex edu-items-center edu-gap-1 edu-hover-text-ink edu-transition">
                          Điểm {sortDesc ? '↓' : '↑'}
                        </button>
                      </th>
                      <th className="edu-pb-2-5 edu-pr-5 edu-font-medium">Thời gian</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredSubmissions.map((s) => (
                      <tr key={s.id} className="edu-border-t edu-border-ink-5 edu-hover-bg-ink-0-03 edu-transition">
                        <td className="edu-py-3 edu-pl-5">
                          {s.score != null && s.score === topScore && <Trophy className="edu-w-3-5 edu-h-3-5 edu-text-gold" />}
                        </td>
                        <td className="edu-py-3 edu-pr-3">
                          <div className="edu-flex edu-items-center edu-gap-2-5">
                            <StudentAvatar student={s.student} fallbackId={s.studentId} size={32} />
                            <div className="edu-min-w-0-179d12">
                              <p className="edu-text-ink edu-leading-tight">{studentDisplayName(s.student, s.studentId)}</p>
                              {s.student?.username && <p className="edu-text-11px edu-text-ink-40 edu-leading-tight">@{s.student.username}</p>}
                            </div>
                          </div>
                        </td>
                        <td className="edu-py-3 edu-pr-3 edu-text-ink-50">{s.attemptNumber || 1}</td>
                        <td className="edu-py-3 edu-pr-3 edu-whitespace-nowrap">
                          <ScoreBadge score={s.score} />
                          <span className="edu-ml-1-5"><OvertimeBadge sec={s.overtimeSec} /></span>
                        </td>
                        <td className="edu-py-3 edu-pr-5 edu-text-ink-40 edu-text-xs">{s.submittedAt ? formatDateTimeVN(s.submittedAt) : '-'}</td>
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
        <div className="note-card edu-p-4 edu-sm-p-5">
          <div className="edu-flex edu-flex-wrap edu-items-center edu-justify-between edu-gap-2 edu-mb-4">
            <SectionTitle icon={IconUsers}>Chưa nộp bài ({stats.notSubmitted?.length ?? 0})</SectionTitle>
            <span className="edu-text-xs edu-font-body edu-text-ink-50">
              Đã nộp <span className="edu-font-semibold edu-text-ink">{stats.submittedStudents ?? 0}/{stats.classTotal}</span> học sinh
            </span>
          </div>

          {(stats.notSubmitted || []).length === 0 ? (
            <EmptyState text="Cả lớp đã nộp bài 🎉" />
          ) : (
            <div className={cardGridClass(viewMode)}>
              {stats.notSubmitted.map((u) => (
                <div key={u.id} className="edu-min-w-0-179d12 edu-bg-paper edu-border edu-border-ink-5 edu-rounded-xl edu-p-3 edu-flex edu-items-center edu-gap-3">
                  <StudentAvatar student={u} fallbackId={u.id} size={36} />
                  <div className="edu-min-w-0-179d12">
                    <p className="edu-text-sm edu-font-body edu-text-ink edu-truncate">{studentDisplayName(u, u.id)}</p>
                    {u.username && <p className="edu-text-11px edu-font-body edu-text-ink-40 edu-truncate">@{u.username}</p>}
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
      className="edu-rounded-full edu-bg-gold-10 edu-text-gold edu-text-xs edu-font-semibold edu-flex edu-items-center edu-justify-center edu-shrink-0"
      style={{ width: size, height: size }}
    >
      {studentInitials(student, fallbackId)}
    </span>
  );
}

function SectionTitle({ icon: Icon, children, className = '' }) {
  return (
    <div className={`edu-flex edu-items-center edu-gap-2 ${className}`}>
      <Icon className="edu-w-4 edu-h-4 edu-text-gold edu-shrink-0" />
      <h3 className="edu-font-display edu-text-sm edu-text-ink">{children}</h3>
    </div>
  );
}

function InfoCard({ label, children }) {
  return (
    <div className="note-card edu-min-w-0-179d12 edu-p-3 edu-sm-p-3-5 edu-text-center edu-flex edu-flex-col edu-items-center edu-justify-center">
      <p className="edu-text-11px edu-font-body edu-text-ink-40 edu-mb-1">{label}</p>
      <div className="edu-flex edu-items-center edu-justify-center edu-gap-1-5 edu-text-base edu-font-body edu-font-semibold edu-text-ink">{children}</div>
    </div>
  );
}

function StatusPill({ active }) {
  return (
    <span className={`edu-inline-flex edu-items-center edu-gap-1-5 edu-px-2-5 edu-py-1 edu-rounded-full edu-text-xs edu-font-body edu-font-medium ${active ? "edu-bg-green-100 edu-text-green-700" : "edu-bg-ink-10 edu-text-ink-50"}`}>
      <span className={`edu-w-1-5 edu-h-1-5 edu-rounded-full ${active ? "edu-bg-green-500" : "edu-bg-ink-30"}`} />
      {active ? 'Đang mở' : 'Đã đóng'}
    </span>
  );
}

/** Nhãn "quá giờ" cho bài thi nộp sau thời gian quy định (backend ghi overtimeSec khi chấm). */
function OvertimeBadge({ sec }) {
  if (!sec || sec <= 0) return null;
  const mins = Math.ceil(sec / 60);
  return (
    <span className="edu-inline-block edu-px-1-5 edu-py-0-5 edu-rounded-md edu-text-10px edu-font-semibold edu-bg-red-100 edu-text-red-700 edu-whitespace-nowrap">
      Quá giờ {mins}′
    </span>
  );
}

function ScoreBadge({ score }) {
  if (score == null) return <span className="edu-text-ink-30">–</span>;
  const tone =
    score >= 80 ? "edu-bg-green-100 edu-text-green-700"
      : score >= 50 ? "edu-bg-gold-15 edu-text-gold"
        : "edu-bg-red-100 edu-text-red-600";
  return <span className={`edu-inline-block edu-px-2 edu-py-0-5 edu-rounded-md edu-text-xs edu-font-semibold ${tone}`}>{score}%</span>;
}

/** Thang 0–100%: dải tô từ điểm thấp nhất đến cao nhất, vạch đậm là trung bình. */
function ScoreSpread({ min, avg, max }) {
  return (
    <div>
      <div className="edu-relative edu-h-2-5 edu-rounded-full edu-bg-ink-5 edu-overflow-hidden">
        <div className="edu-absolute edu-inset-y-0 edu-bg-gold-30" style={{ left: `${min}%`, width: `${max - min}%` }} />
        <div className="edu-absolute edu-inset-y-0 edu-w-1 edu-translate-x-1-2 edu-bg-ink" style={{ left: `${avg}%` }} />
      </div>
      <div className="edu-grid edu-grid-cols-3 edu-gap-2 edu-text-xs edu-font-body edu-text-ink-40 edu-mt-2-2c9310">
        <span>Thấp nhất<span className="edu-block edu-sm-inline edu-sm-ml-1 edu-text-ink edu-font-semibold">{min}%</span></span>
        <span className="edu-text-center">Trung bình<span className="edu-block edu-sm-inline edu-sm-ml-1 edu-text-ink edu-font-semibold">{avg}%</span></span>
        <span className="edu-text-right">Cao nhất<span className="edu-block edu-sm-inline edu-sm-ml-1 edu-text-ink edu-font-semibold">{max}%</span></span>
      </div>
    </div>
  );
}

function EmptyState({ text, hint }) {
  return (
    <div className="edu-text-center edu-py-10">
      <p className="edu-text-sm edu-font-body edu-text-ink-40">{text}</p>
      {hint && <p className="edu-text-xs edu-font-body edu-text-ink-30 edu-mt-1-cc2c9a">{hint}</p>}
    </div>
  );
}

function DetailSkeleton() {
  return (
    <div className="edu-w-full edu-space-y-4 edu-sm-space-y-6 edu-animate-pulse">
      <div className="edu-h-8 edu-w-2-3 edu-max-w-64 edu-bg-ink-10 edu-rounded-lg" />
      <div className="edu-h-20 edu-bg-ink-5 edu-rounded-2xl" />
      <div className="edu-grid edu-grid-cols-2 edu-sm-grid-cols-3 edu-2xl-grid-cols-6 edu-gap-2 edu-sm-gap-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="edu-h-16 edu-bg-ink-5 edu-rounded-2xl" />
        ))}
      </div>
      <div className="edu-h-64 edu-bg-ink-5 edu-rounded-2xl" />
    </div>
  );
}