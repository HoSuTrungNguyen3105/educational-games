import { useState, useEffect, useMemo } from 'react';
import { Button, Input, Select, BulkDeleteBar, Checkbox, ConfirmModal, EmptyState, GridCard, GridToolbar, Modal, RowActions, IconAdd, IconCheckCircle, Loader, ManagementHeader, useViewMode } from "../../components/ui";
import { assignmentService, classService } from '../../services/api.js';
import { navigate } from '../../lib/router.js';
import { Clock, Users, CircleX, Eye, Link2, ClipboardList, Trash2, Download, Copy } from 'lucide-react';
import { useBulkSelection, bulkInChunks } from '../../lib/hooks.js';
import { useConfirm } from '../../hooks/useConfirm.js';
import { useCopy } from '../../hooks/useCopy.js';
import { usePagedList } from '../../hooks/usePagedList.js';
import { matchesQuery } from '../../lib/searchText.js';
import { templateLabel } from '../../components/exam/templateLabel.js';
import { exportCsv } from '../../lib/exportCsv.js';
import { rangeAll } from '../../lib/rangePagination.js';
import { formatDateTimeVN } from '../../lib/formatVi.js';

// Nhãn hạn nộp khớp dueState server tính (assignmentProgress): quá hạn /
// sắp hết hạn 48h / còn hạn / không hạn / đã đóng.
const DUE_LABEL = {
  overdue: 'Quá hạn',
  'due-soon': 'Sắp hết hạn (48h)',
  open: 'Còn hạn',
  'no-deadline': 'Không hạn',
  closed: 'Đã đóng',
};
const classLabelOf = (a, classes) => a.className || classes[a.classId]
  || (a.classMissing ? 'Lớp đã xoá' : a.classId || 'Chưa gắn lớp');
const dueLabelOf = (a) => (a.deadline
  ? `Hạn ${formatDateTimeVN(a.deadline)}${DUE_LABEL[a.dueState] ? ` · ${DUE_LABEL[a.dueState]}` : ''}`
  : 'Không hạn nộp');
const submittedLabelOf = (a) => (a.targetCount == null
  ? 'Chưa có số đã nộp'
  : `Đã nộp ${a.submittedStudents ?? 0}/${a.targetCount}${a.submittedPercent == null ? '' : ` (${a.submittedPercent}%)`}`);

export default function AssignmentList({ showToast }) {
  const [assignments, setAssignments] = useState(null);
  const [classes, setClasses] = useState({});
  const [error, setError] = useState(null);
  const { askConfirm, confirmProps } = useConfirm();
  const [copiedKey, copy] = useCopy();
  const [query, setQuery] = useState('');
  // Nhân bản bài tập sang lớp khác: bài đang chọn + lớp đích + hạn mới.
  const [dupTarget, setDupTarget] = useState(null);
  const [dupClassIds, setDupClassIds] = useState([]);
  const [dupDeadline, setDupDeadline] = useState('');
  const [dupBusy, setDupBusy] = useState(false);
  const [mode, setMode] = useViewMode('assignments');
  const [classFilter, setClassFilter] = useState('');
  const [dueFilter, setDueFilter] = useState('');

  const filtered = useMemo(
    () => (assignments ?? []).filter((a) => {
      if (classFilter && String(a.classId) !== classFilter) return false;
      if (dueFilter && a.dueState !== dueFilter) return false;
      return matchesQuery(query, a.title, a.code, classLabelOf(a, classes), templateLabel(a.templateId), dueLabelOf(a), submittedLabelOf(a));
    }),
    [assignments, query, classes, classFilter, dueFilter]
  );
  const pager = usePagedList(filtered, 12, `${query}|${classFilter}|${dueFilter}`);

  useEffect(() => { load(); }, []);

  async function load() {
    setAssignments(null);
    setError(null);
    try {
      // Danh sách bài tập lọc/phân trang ở client trên toàn bộ dữ liệu →
      // from/to "lấy tất cả". classService.list() ở đây chỉ để dựng map
      // id → tên lớp (dữ liệu phụ trợ cho hiển thị) nên giữ nguyên.
      const [allRes, allClasses] = await Promise.all([
        assignmentService.list(undefined, rangeAll()),
        classService.list(),
      ]);
      setAssignments(allRes.items);
      const cMap = {}; allClasses.forEach(c => { cMap[c.id] = c.name; });
      setClasses(cMap);
    } catch (e) {
      setError(e.message || 'Lỗi tải danh sách bài tập');
    }
  }

  function handleClose(a) {
    askConfirm({
      title: 'Đóng bài tập',
      message: `Đóng bài "${a.title}"? Học sinh sẽ không thể nộp thêm.`,
      confirmLabel: 'Đóng',
      danger: false,
      onConfirm: async () => {
        await assignmentService.close(a.id);
        load();
      },
    });
  }

  // ── Xoá bài tập (trước đây trang này không có nút xoá nào) ──────────
  function handleDelete(a) {
    askConfirm({
      title: 'Xóa bài tập',
      message: `Xóa bài "${a.title}"? Toàn bộ bài nộp của học sinh cũng bị xóa. Không hoàn tác được.`,
      confirmLabel: 'Xóa',
      onConfirm: async () => {
        try {
          await assignmentService.delete_(a.id);
          showToast?.('Đã xóa bài tập');
          load();
        } catch (e) { showToast?.(e.message || 'Lỗi xóa bài tập', 'error'); }
      },
    });
  }

  // ── Xóa hàng loạt (chọn nhiều) ──────────────────────────────────────
  // Không có endpoint removeAll riêng: "Xóa tất cả" = bulk toàn bộ id.
  const sel = useBulkSelection();
  const [bulkDeleting, setBulkDeleting] = useState(false);

  function reportBulkAssignments(r) {
    if (r.failed.length) {
      showToast?.(`Đã xóa ${r.deleted.length} bài tập, ${r.failed.length} không xóa được`, r.deleted.length ? 'info' : 'error');
    } else {
      showToast?.(`Đã xóa ${r.deleted.length} bài tập`);
    }
  }

  async function doBulkRemoveAssignments() {
    if (!sel.count) return;
    setBulkDeleting(true);
    try {
      const r = await bulkInChunks(sel.selected, (ids) => assignmentService.bulkRemove(ids));
      reportBulkAssignments(r);
      sel.clear(); load();
    } catch (e) { showToast?.(e.message || 'Lỗi xóa hàng loạt', 'error'); }
    finally { setBulkDeleting(false); }
  }

  async function doBulkStatusAssignments(status) {
    if (!sel.count) return;
    setBulkDeleting(true);
    try {
      const r = await bulkInChunks(sel.selected, (ids) => assignmentService.bulkUpdate(ids, { status }));
      if (r.failed.length) {
        showToast?.(`Đã ${status === "CLOSED" ? "đóng" : "mở lại"} ${r.updated.length} bài tập, ${r.failed.length} không thực hiện được`, r.updated.length ? 'info' : 'error');
      } else {
        showToast?.(`Đã ${status === "CLOSED" ? "đóng" : "mở lại"} ${r.updated.length} bài tập`);
      }
      sel.clear(); load();
    } catch (e) { showToast?.(e.message || 'Lỗi cập nhật hàng loạt', 'error'); }
    finally { setBulkDeleting(false); }
  }

  async function doRemoveAllAssignments() {
    const ids = (assignments || []).map((a) => a.id);
    if (!ids.length) return;
    setBulkDeleting(true);
    try {
      const r = await bulkInChunks(ids, (chunk) => assignmentService.bulkRemove(chunk));
      reportBulkAssignments(r);
      sel.clear(); load();
    } catch (e) { showToast?.(e.message || 'Lỗi xóa toàn bộ', 'error'); }
    finally { setBulkDeleting(false); }
  }

  function openDuplicate(a) {
    setDupTarget(a);
    setDupClassIds([]);
    setDupDeadline(a.deadline ? String(a.deadline).slice(0, 16) : '');
  }

  async function doDuplicate() {
    if (!dupTarget || !dupClassIds.length || dupBusy) return;
    setDupBusy(true);
    try {
      const r = await assignmentService.duplicate(
        dupTarget.id,
        dupClassIds,
        dupDeadline ? new Date(dupDeadline).toISOString() : null,
      );
      const ok = r?.created?.length || 0;
      const fail = r?.failed?.length || 0;
      showToast?.(
        fail ? `Đã nhân bản sang ${ok} lớp, ${fail} lớp không được` : `Đã nhân bản bài tập sang ${ok} lớp`,
        fail ? 'info' : undefined,
      );
      setDupTarget(null);
      load();
    } catch (e) {
      showToast?.(e.message || 'Không nhân bản được bài tập', 'error');
    } finally {
      setDupBusy(false);
    }
  }

  function copyLink(assignment) {
    const url = `${window.location.origin}/educational-games/#/assignment/${assignment.code || assignment.id}`;
    copy(url, assignment.id);
  }

  function handleExportCsv() {
    exportCsv(
      'assignments.csv',
      ['Tiêu đề', 'Lớp', 'Mã', 'Trạng thái', 'Loại', 'Mẫu game', 'Hạn nộp', 'Tình trạng hạn', 'Đã nộp', 'Sĩ số được giao', '% đã nộp', 'Ngày tạo'],
      filtered.map((a) => [
        a.title,
        classLabelOf(a, classes),
        a.code || '',
        a.status === 'ACTIVE' ? 'Đang mở' : 'Đã đóng',
        a.isExam ? 'Bài thi' : 'Bài tập',
        templateLabel(a.templateId),
        a.deadline || '',
        DUE_LABEL[a.dueState] || '',
        a.submittedStudents ?? '',
        a.targetCount ?? '',
        a.submittedPercent == null ? '' : `${a.submittedPercent}%`,
        a.createdAt || '',
      ]),
    );
  }

  return (
    <div className="assignment-list__block">
      <div className="edu-page-head-row">
        <ManagementHeader subtitle="Quản lý bài tập" title="Bài tập đã giao" />
        <div className="edu-page-title__actions">
          <Button
            type="button"
            onClick={handleExportCsv}
            disabled={!filtered.length}
            title="Xuất CSV"
            className="assignment-list__button admin-muted-text admin-paper-surface admin-bg-surface"
          >
            <Download className="assignment-list__download" />
          </Button>
          <Button variant="primary" onClick={() => navigate('/dashboard/assignments/new')} className="assignment-list__primary-button admin-flex-row">
            <IconAdd className="assignment-list__icon-add" /> Tạo bài tập
          </Button>
        </div>
      </div>

      {error && !assignments && (
        <div className="assignment-list__layout admin-flex-row admin-bg-surface admin-accent-surface">
          <span>{error}</span>
          <Button onClick={load} className="assignment-list__button--2">Thử lại</Button>
        </div>
      )}
      {!error && !assignments && <Loader label="Đang tải bài tập..." />}
      {!error && assignments && assignments.length === 0 && (
        <EmptyState icon={<ClipboardList />} title="Chưa có bài tập nào"
          subtitle="Tạo bài tập đầu tiên để giao cho học sinh."
          action={<Button variant="primary" onClick={() => navigate('/dashboard/assignments/new')} className="assignment-list__empty-state">+ Tạo bài tập</Button>} />
      )}
      {!error && assignments && assignments.length > 0 && (
        <div className="assignment-list__block--2">
          <GridToolbar
            search={{ value: query, onChange: setQuery, placeholder: "Tìm bài tập" }}
            mode={mode}
            onModeChange={setMode}
            pager={pager}
          />
          <div className="assignment-list__layout--3 admin-flex-row">
            <Select
              value={classFilter}
              onChange={setClassFilter}
              aria-label="Lọc theo lớp"
              options={[
                { value: '', label: 'Tất cả lớp' },
                ...Object.entries(classes).map(([id, name]) => ({ value: id, label: name })),
              ]}
            />
            <Select
              value={dueFilter}
              onChange={setDueFilter}
              aria-label="Lọc theo hạn nộp"
              options={[
                { value: '', label: 'Mọi hạn nộp' },
                { value: 'overdue', label: 'Quá hạn' },
                { value: 'due-soon', label: 'Sắp hết hạn (48h)' },
                { value: 'open', label: 'Còn hạn' },
                { value: 'no-deadline', label: 'Không hạn' },
                { value: 'closed', label: 'Đã đóng' },
              ]}
            />
            {(classFilter || dueFilter) && (
              <Button onClick={() => { setClassFilter(''); setDueFilter(''); }} className="assignment-list__button--2">
                Xoá lọc lớp/hạn
              </Button>
            )}
          </div>
          <BulkDeleteBar count={sel.count} itemLabel="bài tập" deleting={bulkDeleting}
            onDeleteSelected={doBulkRemoveAssignments} onDeleteAll={doRemoveAllAssignments} onClear={sel.clear}
            actions={[
              { key: "close", label: "Đóng bài", onAction: () => doBulkStatusAssignments("CLOSED") },
              { key: "reopen", label: "Mở lại", onAction: () => doBulkStatusAssignments("ACTIVE") },
            ]} />
          {filtered.length === 0 ? (
            <div className="note-card edu-empty">Không tìm thấy bài tập nào khớp tìm kiếm/bộ lọc.</div>
          ) : mode === "grid" ? (
            <div className="edu-management-grid">
              {pager.pageItems.map(a => (
                <GridCard
                  key={a.id}
                  title={a.title}
                  badge={a.status === 'ACTIVE' ? { label: 'Đang mở', tone: 'mint' } : { label: 'Đã đóng', tone: 'red' }}
                  mono={a.code}
                  meta={`${classLabelOf(a, classes)} · ${templateLabel(a.templateId)} · ${dueLabelOf(a)} · ${submittedLabelOf(a)}`}
                  extra={(
                    <div className="assignment-list__grid-card admin-flex-row">
                      <Checkbox checked={sel.isSelected(a.id)} onChange={() => sel.toggle(a.id)} />
                      {a.isExam && (
                        <span className="assignment-list__grid-card--2 admin-bg-surface admin-accent-surface admin-pill">Bài thi</span>
                      )}
                    </div>
                  )}
                  footerActions={[
                    { label: 'Xem', icon: <Eye />, onClick: () => navigate(`/dashboard/assignments/${a.id}`), tone: 'blue' },
                    { label: 'Nhân bản', icon: <Copy />, onClick: () => openDuplicate(a), tone: 'muted' },
                    { label: copiedKey === a.id ? 'Đã copy' : 'Copy link', icon: copiedKey === a.id ? <IconCheckCircle /> : <Link2 />, onClick: () => copyLink(a), tone: 'muted' },
                    ...(a.status === 'ACTIVE' ? [{ label: 'Đóng', icon: <CircleX />, onClick: () => handleClose(a), tone: 'red' }] : []),
                    { label: 'Xoá', icon: <Trash2 />, onClick: () => handleDelete(a), tone: 'red' },
                  ]}
                />
              ))}
            </div>
          ) : (
            <div className="assignment-list__block--3">
              {pager.pageItems.map(a => (
            <div key={a.id} className="assignment-list__layout--2 admin-flex-row note-card">
            <Checkbox checked={sel.isSelected(a.id)} onChange={() => sel.toggle(a.id)} />
  {/* Thông tin bài tập */}
            <div className="assignment-list__block--4 admin-flex-grow admin-min-width-zero">
              <h3 className="assignment-list__subsection-title">
                {a.title}
              </h3>

              <div className="assignment-list__layout--3 admin-muted-text admin-flex-row">
                <span>{classLabelOf(a, classes)}</span>
                <span>•</span>
                <span>{templateLabel(a.templateId)}</span>
                <span>•</span>
                <span className="assignment-list__text">{a.code}</span>
                <span>•</span>
                <span><Clock className="assignment-list__row-actions" /> {dueLabelOf(a)}</span>
                <span>•</span>
                <span><Users className="assignment-list__row-actions" /> {submittedLabelOf(a)}</span>
              </div>
            </div>

            {/* Badge và các nút action nằm cùng hàng */}
            <div className="assignment-list__layout--4 admin-flex-row">
              <span
                className={`assignment-list__text--2 admin-pill ${
                  a.status === 'ACTIVE'
                    ? "assignment-list__text--3 admin-bg-surface admin-accent-surface"
                    : "assignment-list__text--4 admin-bg-surface admin-accent-surface"
                }`}
              >
                {a.status === 'ACTIVE' ? 'Đang mở' : 'Đã đóng'}
              </span>

              {a.isExam && (
                <span className="assignment-list__badge admin-bg-surface admin-accent-surface admin-pill">
                  Bài thi
                </span>
              )}

              <RowActions variant="icon" actions={[
                { label: copiedKey === a.id ? "Đã copy" : "Copy link bài tập", icon: copiedKey === a.id ? <IconCheckCircle className="assignment-list__row-actions" /> : <Link2 className="assignment-list__row-actions" />, onClick: () => copyLink(a), tone: "muted" },
                { label: "Xem bài tập", icon: <Eye className="assignment-list__row-actions" />, onClick: () => navigate(`/dashboard/assignments/${a.id}`), tone: "muted" },
                { label: "Nhân bản sang lớp khác", icon: <Copy className="assignment-list__row-actions" />, onClick: () => openDuplicate(a), tone: "muted" },
                ...(a.status === 'ACTIVE' ? [{ label: "Đóng bài tập", icon: <CircleX className="assignment-list__row-actions" />, onClick: () => handleClose(a), tone: "red" }] : []),
                { label: "Xóa bài tập", icon: <Trash2 className="assignment-list__row-actions" />, onClick: () => handleDelete(a), tone: "red" },
              ]} />
            </div>
          </div>
          ))}
            </div>
          )}
        </div>
      )}

      {dupTarget && (
        <Modal onClose={() => !dupBusy && setDupTarget(null)}>
          <div className="assignment-list__panel admin-flat-shadow admin-bg-surface">
            <h3 className="assignment-list__subsection-title--2">Nhân bản bài tập</h3>
            <p className="assignment-list__text--5 admin-muted-text">
              “{dupTarget.title}” sẽ được giao lại nguyên vẹn (câu hỏi, mẫu đề, số lượt làm)
              cho các lớp chọn bên dưới, mã bài mới và báo cho học sinh/phụ huynh lớp đó.
            </p>
            <div className="assignment-list__block--5">
              {Object.entries(classes)
                .filter(([id]) => id !== dupTarget.classId)
                .map(([id, name]) => (
                  <label key={id} className="assignment-list__label admin-flex-row">
                    <Checkbox
                      checked={dupClassIds.includes(id)}
                      onChange={() => setDupClassIds((prev) => prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id])}
                    />
                    {name}
                  </label>
                ))}
              {Object.keys(classes).filter((id) => id !== dupTarget.classId).length === 0 && (
                <p className="assignment-list__text--6 admin-muted-text">Chưa có lớp nào khác để nhân bản sang.</p>
              )}
            </div>
            <label className="assignment-list__label--2 admin-muted-text">
              Hạn nộp cho bản sao (để trống = không hạn)
            </label>
            <Input variant="plain" eventChange
              type="datetime-local"
              value={dupDeadline}
              onChange={(e) => setDupDeadline(e.target.value)}
              className="assignment-list__field"
            />
            <div className="assignment-list__layout--5 admin-flex-row">
              <Button
                type="button"
                onClick={() => setDupTarget(null)}
                disabled={dupBusy}
                className="assignment-list__button--3 admin-muted-text"
              >
                Huỷ
              </Button>
              <Button variant="primary" onClick={doDuplicate} disabled={dupBusy || !dupClassIds.length}>
                {dupBusy ? 'Đang nhân bản…' : `Nhân bản sang ${dupClassIds.length || ''} lớp`}
              </Button>
            </div>
          </div>
        </Modal>
      )}

      <ConfirmModal {...confirmProps} />
    </div>
  );
}
