import { useState, useEffect, useMemo } from 'react';
import { Button, Input, ConfirmModal, IconBack, IconChart, IconCheck, IconEdit, IconUsers, ViewToggle, cardGridClass, tableWrapClass, useViewMode } from "../../components/ui";
import { assignmentService } from '../../services/api.js';
import { navigate } from '../../lib/router.js';
import { Copy, Trophy, Clock, FileQuestionMark, Lock, Repeat, Link2, Printer, Trash2 } from 'lucide-react';
import { loadMergedQuestionPool } from '../../lib/questionPool.js';
import AssignmentWorksheet from './AssignmentWorksheet.jsx';
import { useConfirm } from '../../hooks/useConfirm.js';
import { useCopy } from '../../hooks/useCopy.js';
import { rangeAll } from '../../lib/rangePagination.js';
import { DressUpAvatarSmall } from '../../components/avatar/DressUpAvatar.jsx';
import { formatDateTimeVN } from '../../lib/formatVi.js';
import QrCodeImage from '../../components/QrCodeImage.jsx';

// Nút hành động: cao tối thiểu 40px để dễ bấm trên điện thoại.
const ACTION_BTN = "assignment-detail__action-button";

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

  const assignmentUrl = `${window.location.origin}${window.location.pathname}#/assignment/${assignment?.code || assignment?.id || ''}`;

  function copyLink() {
    copy(assignmentUrl, 'link');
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
    <div className="assignment-detail__block admin-min-width-zero">
      {/* Header */}
      <div className="assignment-detail__layout admin-flex-row">
        <div className="assignment-detail__layout--2 admin-flex-row admin-min-width-zero">
          <Button
            type="button"
            onClick={goBack}
            aria-label="Quay lại"
            className="assignment-detail__button admin-muted-text admin-flex-row admin-pill"
          >
            <IconBack className="assignment-detail__icon-back" />
          </Button>
          <div className="assignment-detail__block--2 admin-min-width-zero">
            <h1 className="assignment-detail__title">{assignment.title}</h1>
            <div className="assignment-detail__layout--3 admin-flex-row">
              <StatusPill active={isActive} />
              {assignment.subject && (
                <span className="assignment-detail__badge admin-bg-surface admin-accent-surface admin-pill">
                  {assignment.subject}
                </span>
              )}
            </div>
            {assignment.description && (
              <p className="assignment-detail__text admin-muted-text">{assignment.description}</p>
            )}
          </div>
        </div>

        {/* Mobile: lưới 2 cột, nút lẻ cuối cùng chiếm cả hàng. Từ sm: xếp một hàng. */}
        <div className="assignment-detail__grid">
          {questionCount > 0 && (
            <Button type="button" onClick={handlePrintWorksheet} disabled={worksheet === 'loading'} className={`${ACTION_BTN} assignment-detail__button--2 admin-muted-text admin-bg-surface admin-accent-surface`}>
              <Printer className="assignment-detail__printer" /> {worksheet === 'loading' ? 'Đang tải...' : 'In phiếu'}
            </Button>
          )}
          {isActive && (
            <>
              <Button type="button" onClick={() => navigate(`/dashboard/assignments/${assignmentId}/edit`)} className={`${ACTION_BTN} assignment-detail__button--2 admin-muted-text admin-bg-surface admin-accent-surface`}>
                <IconEdit className="assignment-detail__icon-edit" /> Sửa
              </Button>
              <Button type="button" onClick={handleClose} className={`${ACTION_BTN} assignment-detail__button--3 admin-bg-surface admin-accent-surface`}>
                <Lock className="assignment-detail__lock" /> Đóng bài
              </Button>
            </>
          )}
          <Button type="button" onClick={handleDelete} className={`${ACTION_BTN} assignment-detail__button--4 admin-muted-text`}>
            <Trash2 className="assignment-detail__trash2" /> Xóa
          </Button>
        </div>
      </div>

      {/* Chia sẻ bài giao */}
      <div className="assignment-detail__layout--4 admin-flex-row note-card">
        <QrCodeImage value={assignmentUrl} size={132} alt="Mã QR mở bài giao" />
        <div className="assignment-detail__block--2 admin-min-width-zero">
          <p className="assignment-detail__text--2 admin-muted-text">Mã bài giao — quét QR để mở bài</p>
          <p className="assignment-detail__text--3">{assignment.code}</p>
        </div>
        <div className="assignment-detail__grid--2">
          <Button type="button" onClick={copyCode} className={`${ACTION_BTN} assignment-detail__button--5 admin-bg-surface admin-accent-surface`}>
            {copiedKey === 'code' ? <IconCheck className="assignment-detail__icon-check" /> : <Copy className="assignment-detail__copy" />}
            {copiedKey === 'code' ? 'Đã copy!' : 'Copy mã'}
          </Button>
          <Button type="button" onClick={copyLink} className={`${ACTION_BTN} assignment-detail__button--5 admin-bg-surface admin-accent-surface`}>
            {copiedKey === 'link' ? <IconCheck className="assignment-detail__icon-check" /> : <Link2 className="assignment-detail__link2" />}
            {copiedKey === 'link' ? 'Đã copy!' : 'Copy link'}
          </Button>
        </div>
      </div>

      {/* Thông số chính */}
      <div className="assignment-detail__grid--3">
        <InfoCard label="Câu hỏi">{questionCount}</InfoCard>
        <InfoCard label="Loại bài">
          {assignment.isExam ? <Clock className="assignment-detail__clock" /> : <FileQuestionMark className="assignment-detail__file-question-mark" />}
          {assignment.isExam ? `${assignment.examDuration} phút` : 'Bài tập'}
        </InfoCard>
        <InfoCard label="Số lần làm bài">
          <Repeat className="assignment-detail__repeat" />
          {maxAttempts === 0 ? 'Không giới hạn' : `${maxAttempts} lần`}
        </InfoCard>
        <InfoCard label="Lượt nộp">{stats?.total ?? 0}</InfoCard>
        <InfoCard label="Điểm TB">{hasScores ? `${stats.avgScore}%` : '–'}</InfoCard>
        <InfoCard label="Cao nhất / thấp nhất">
          <span className="assignment-detail__text--4">{hasScores ? `${stats.maxScore}%` : '–'}</span>
          <span className="assignment-detail__text--5 admin-muted-text">/</span>
          <span>{hasScores ? `${stats.minScore}%` : '–'}</span>
        </InfoCard>
      </div>

      {/* Phân bố điểm */}
      {hasScores && (
        <div className="assignment-detail__block--3 note-card">
          <SectionTitle icon={IconChart} className="assignment-detail__section-title">Phân bố điểm</SectionTitle>
          <ScoreSpread min={stats.minScore} avg={stats.avgScore} max={stats.maxScore} />
        </div>
      )}

      {/* Danh sách nộp bài */}
      <div className="assignment-detail__block--3 note-card">
        <div className="assignment-detail__layout--5 admin-flex-row">
          <SectionTitle icon={IconUsers}>Danh sách nộp bài ({submissions.length})</SectionTitle>
          {submissions.length > 0 && (
            <div className="assignment-detail__layout--6 admin-flex-row">
              <div className="assignment-detail__block--4 admin-flex-grow admin-min-width-zero">
                <Input variant="search" value={query} onChange={setQuery} placeholder="Tìm học sinh..." className="assignment-detail__search-input" />
              </div>
              <Button
                type="button"
                onClick={() => setSortDesc((v) => !v)}
                className="assignment-detail__button--6 is-hidden-on-desktop admin-muted-text admin-bg-surface admin-accent-surface"
              >
                Điểm {sortDesc ? '↓' : '↑'}
              </Button>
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
                <div key={s.id} className="assignment-detail__layout--7 admin-paper-surface admin-flex-row admin-min-width-zero admin-bg-surface">
                  <StudentAvatar student={s.student} fallbackId={s.studentId} size={36} />
                  <div className="assignment-detail__block--5 admin-flex-grow admin-min-width-zero">
                    <p className="assignment-detail__text--6 admin-flex-row">
                      {s.score != null && s.score === topScore && <Trophy className="assignment-detail__trophy" />}
                      <span className="assignment-detail__text--7">{studentDisplayName(s.student, s.studentId)}</span>
                    </p>
                    {s.student?.username && (
                      <p className="assignment-detail__text--8 admin-muted-text">@{s.student.username}</p>
                    )}
                    <p className="assignment-detail__text--2 admin-muted-text">
                      Lần {s.attemptNumber || 1} · {s.submittedAt ? formatDateTimeVN(s.submittedAt) : '-'}
                    </p>
                  </div>
                  <div className="assignment-detail__layout--8 admin-flex-row">
                    <ScoreBadge score={s.score} />
                    <OvertimeBadge sec={s.overtimeSec} />
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop mode bảng */}
            <div className={`${tableWrapClass(viewMode)} assignment-detail__block--6`}>
              <div className="assignment-detail__block--7">
                <table className="assignment-detail__table">
                  <thead>
                    <tr className="assignment-detail__table-row admin-muted-text">
                      <th className="assignment-detail__header-cell"><span className="assignment-detail__text--9">Điểm cao nhất</span></th>
                      <th className="assignment-detail__header-cell--2">Học sinh</th>
                      <th className="assignment-detail__header-cell--2">Lần</th>
                      <th className="assignment-detail__header-cell--2" aria-sort={sortDesc ? 'descending' : 'ascending'}>
                        <Button type="button" onClick={() => setSortDesc((v) => !v)} className="assignment-detail__button--7">
                          Điểm {sortDesc ? '↓' : '↑'}
                        </Button>
                      </th>
                      <th className="assignment-detail__header-cell--3">Thời gian</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredSubmissions.map((s) => (
                      <tr key={s.id} className="assignment-detail__table-row--2">
                        <td className="assignment-detail__cell">
                          {s.score != null && s.score === topScore && <Trophy className="assignment-detail__trophy--2" />}
                        </td>
                        <td className="assignment-detail__cell--2">
                          <div className="assignment-detail__layout--9 admin-flex-row">
                            <StudentAvatar student={s.student} fallbackId={s.studentId} size={32} />
                            <div className="assignment-detail__block--2 admin-min-width-zero">
                              <p className="assignment-detail__text--10">{studentDisplayName(s.student, s.studentId)}</p>
                              {s.student?.username && <p className="assignment-detail__text--11 admin-muted-text">@{s.student.username}</p>}
                            </div>
                          </div>
                        </td>
                        <td className="assignment-detail__cell--3 admin-muted-text">{s.attemptNumber || 1}</td>
                        <td className="assignment-detail__cell--4">
                          <ScoreBadge score={s.score} />
                          <span className="assignment-detail__text--12"><OvertimeBadge sec={s.overtimeSec} /></span>
                        </td>
                        <td className="assignment-detail__cell--5 admin-muted-text">{s.submittedAt ? formatDateTimeVN(s.submittedAt) : '-'}</td>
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
        <div className="assignment-detail__block--3 note-card">
          <div className="assignment-detail__layout--10 admin-flex-row">
            <SectionTitle icon={IconUsers}>Chưa nộp bài ({stats.notSubmitted?.length ?? 0})</SectionTitle>
            <span className="assignment-detail__text--13 admin-muted-text">
              Đã nộp <span className="assignment-detail__text--14">{stats.submittedStudents ?? 0}/{stats.classTotal}</span> học sinh
            </span>
          </div>

          {(stats.notSubmitted || []).length === 0 ? (
            <EmptyState text="Cả lớp đã nộp bài 🎉" />
          ) : (
            <div className={cardGridClass(viewMode)}>
              {stats.notSubmitted.map((u) => (
                <div key={u.id} className="assignment-detail__layout--7 admin-paper-surface admin-flex-row admin-min-width-zero admin-bg-surface">
                  <StudentAvatar student={u} fallbackId={u.id} size={36} />
                  <div className="assignment-detail__block--2 admin-min-width-zero">
                    <p className="assignment-detail__text--15">{studentDisplayName(u, u.id)}</p>
                    {u.username && <p className="assignment-detail__text--8 admin-muted-text">@{u.username}</p>}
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
      className="assignment-detail__badge--2 admin-flex-row admin-bg-surface admin-accent-surface admin-pill"
      style={{ width: size, height: size }}
    >
      {studentInitials(student, fallbackId)}
    </span>
  );
}

function SectionTitle({ icon: Icon, children, className = '' }) {
  return (
    <div className={`assignment-detail__layout--11 admin-flex-row ${className}`}>
      <Icon className="assignment-detail__icon" />
      <h3 className="assignment-detail__subsection-title">{children}</h3>
    </div>
  );
}

function InfoCard({ label, children }) {
  return (
    <div className="assignment-detail__layout--12 admin-flex-row admin-min-width-zero note-card">
      <p className="assignment-detail__text--16 admin-muted-text">{label}</p>
      <div className="assignment-detail__layout--13 admin-flex-row">{children}</div>
    </div>
  );
}

function StatusPill({ active }) {
  return (
    <span className={`assignment-detail__text--17 admin-pill ${active ? "assignment-detail__text--18 admin-bg-surface admin-accent-surface" : "assignment-detail__text--19 admin-muted-text admin-bg-surface admin-accent-surface"}`}>
      <span className={`assignment-detail__text--20 admin-pill ${active ? "assignment-detail__text--21 admin-bg-surface admin-accent-surface" : "assignment-detail__text--22 admin-bg-surface admin-accent-surface"}`} />
      {active ? 'Đang mở' : 'Đã đóng'}
    </span>
  );
}

/** Nhãn "quá giờ" cho bài thi nộp sau thời gian quy định (backend ghi overtimeSec khi chấm). */
function OvertimeBadge({ sec }) {
  if (!sec || sec <= 0) return null;
  const mins = Math.ceil(sec / 60);
  return (
    <span className="assignment-detail__badge--3 admin-bg-surface admin-accent-surface">
      Quá giờ {mins}′
    </span>
  );
}

function ScoreBadge({ score }) {
  if (score == null) return <span className="assignment-detail__text--5 admin-muted-text">–</span>;
  const tone =
    score >= 80 ? "assignment-detail__tone admin-bg-surface admin-accent-surface"
      : score >= 50 ? "assignment-detail__tone--2 admin-bg-surface admin-accent-surface"
        : "assignment-detail__tone--3 admin-bg-surface admin-accent-surface";
  return <span className={`assignment-detail__text--23 ${tone}`}>{score}%</span>;
}

/** Thang 0–100%: dải tô từ điểm thấp nhất đến cao nhất, vạch đậm là trung bình. */
function ScoreSpread({ min, avg, max }) {
  return (
    <div>
      <div className="assignment-detail__panel admin-relative admin-bg-surface admin-accent-surface admin-pill">
        <div className="assignment-detail__panel--2 admin-bg-surface admin-accent-surface" style={{ left: `${min}%`, width: `${max - min}%` }} />
        <div className="assignment-detail__panel--3 admin-ink-surface admin-bg-surface admin-accent-surface" style={{ left: `${avg}%` }} />
      </div>
      <div className="assignment-detail__grid--4 admin-muted-text">
        <span>Thấp nhất<span className="assignment-detail__text--24">{min}%</span></span>
        <span className="assignment-detail__text--25">Trung bình<span className="assignment-detail__text--24">{avg}%</span></span>
        <span className="assignment-detail__text--26">Cao nhất<span className="assignment-detail__text--24">{max}%</span></span>
      </div>
    </div>
  );
}

function EmptyState({ text, hint }) {
  return (
    <div className="assignment-detail__text--27">
      <p className="assignment-detail__text--28 admin-muted-text">{text}</p>
      {hint && <p className="assignment-detail__text--29 admin-muted-text">{hint}</p>}
    </div>
  );
}

function DetailSkeleton() {
  return (
    <div className="assignment-detail__block--8">
      <div className="assignment-detail__panel--4 admin-bg-surface admin-accent-surface" />
      <div className="assignment-detail__panel--5 admin-bg-surface admin-accent-surface" />
      <div className="assignment-detail__grid--3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="assignment-detail__panel--6 admin-bg-surface admin-accent-surface" />
        ))}
      </div>
      <div className="assignment-detail__panel--7 admin-bg-surface admin-accent-surface" />
    </div>
  );
}