import { useState, useEffect, useMemo } from 'react';
import { assignmentService, classService } from '../../services/api.js';
import { navigate } from '../../lib/router.js';
import { Clock, Users, CircleX, Eye, Link2, ClipboardList, Trash2, Download, Copy } from 'lucide-react';
import { BulkDeleteBar, Checkbox, ConfirmModal, EmptyState, GridCard, GridToolbar, Modal, RowActions, IconAdd, IconCheckCircle, Loader, ManagementHeader, PrimaryButton, useViewMode } from '../../components/ui';
import { useBulkSelection, bulkInChunks } from '../../lib/hooks.js';
import { useConfirm } from '../../hooks/useConfirm.js';
import { useCopy } from '../../hooks/useCopy.js';
import { usePagedList } from '../../hooks/usePagedList.js';
import { matchesQuery } from '../../lib/searchText.js';
import { templateLabel } from '../../components/exam/templateLabel.js';
import { exportCsv } from '../../lib/exportCsv.js';
import { rangeAll } from '../../lib/rangePagination.js';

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

  const filtered = useMemo(
    () => (assignments ?? []).filter((a) => matchesQuery(query, a.title, a.code, classes[a.classId], templateLabel(a.templateId))),
    [assignments, query, classes]
  );
  const pager = usePagedList(filtered, 12, query);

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
      ['Tiêu đề', 'Lớp', 'Mã', 'Trạng thái', 'Loại', 'Mẫu game', 'Hạn nộp', 'Ngày tạo'],
      filtered.map((a) => [
        a.title,
        classes[a.classId] || a.classId || '',
        a.code || '',
        a.status === 'ACTIVE' ? 'Đang mở' : 'Đã đóng',
        a.isExam ? 'Bài thi' : 'Bài tập',
        templateLabel(a.templateId),
        a.deadline || '',
        a.createdAt || '',
      ]),
    );
  }

  return (
    <div className="edu-space-y-6">
      <div className="edu-page-head-row">
        <ManagementHeader subtitle="Quản lý bài tập" title="Bài tập đã giao" />
        <div className="edu-page-title__actions">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={!filtered.length}
            title="Xuất CSV"
            className="edu-w-9 edu-h-9 edu-rounded-lg edu-border edu-border-ink-15 edu-bg-paper edu-inline-flex edu-items-center edu-justify-center edu-text-ink-60 edu-hover-text-teal edu-disabled-opacity-40 edu-transition"
          >
            <Download className="edu-w-4 edu-h-4" />
          </button>
          <PrimaryButton onClick={() => navigate('/dashboard/assignments/new')} className="edu-imp-bg-gold edu-hover-imp-bg-gold-80 edu-imp-px-4 edu-imp-py-2 edu-imp-text-sm edu-flex edu-items-center edu-gap-2">
            <IconAdd className="edu-w-4 edu-h-4" /> Tạo bài tập
          </PrimaryButton>
        </div>
      </div>

      {error && !assignments && (
        <div className="edu-p-4 edu-rounded-xl edu-bg-red-50 edu-text-red-600 edu-text-sm edu-font-body edu-flex edu-items-center edu-justify-between">
          <span>{error}</span>
          <button onClick={load} className="edu-font-semibold edu-hover-underline">Thử lại</button>
        </div>
      )}
      {!error && !assignments && <Loader label="Đang tải bài tập..." />}
      {!error && assignments && assignments.length === 0 && (
        <EmptyState icon={<ClipboardList />} title="Chưa có bài tập nào"
          subtitle="Tạo bài tập đầu tiên để giao cho học sinh."
          action={<PrimaryButton onClick={() => navigate('/dashboard/assignments/new')} className="edu-imp-bg-gold edu-hover-imp-bg-gold-80 edu-imp-px-4 edu-imp-py-2 edu-imp-text-sm">+ Tạo bài tập</PrimaryButton>} />
      )}
      {!error && assignments && assignments.length > 0 && (
        <div className="edu-space-y-4">
          <GridToolbar
            search={{ value: query, onChange: setQuery, placeholder: "Tìm bài tập" }}
            mode={mode}
            onModeChange={setMode}
            pager={pager}
          />
          <BulkDeleteBar count={sel.count} itemLabel="bài tập" deleting={bulkDeleting}
            onDeleteSelected={doBulkRemoveAssignments} onDeleteAll={doRemoveAllAssignments} onClear={sel.clear}
            actions={[
              { key: "close", label: "Đóng bài", onAction: () => doBulkStatusAssignments("CLOSED") },
              { key: "reopen", label: "Mở lại", onAction: () => doBulkStatusAssignments("ACTIVE") },
            ]} />
          {filtered.length === 0 ? (
            <div className="note-card edu-empty">Không tìm thấy bài tập nào khớp tìm kiếm.</div>
          ) : mode === "grid" ? (
            <div className="edu-management-grid">
              {pager.pageItems.map(a => (
                <GridCard
                  key={a.id}
                  title={a.title}
                  badge={a.status === 'ACTIVE' ? { label: 'Đang mở', tone: 'mint' } : { label: 'Đã đóng', tone: 'red' }}
                  mono={a.code}
                  meta={`${classes[a.classId] || a.classId} · ${templateLabel(a.templateId)}`}
                  extra={(
                    <div className="edu-flex edu-items-center edu-gap-2">
                      <Checkbox checked={sel.isSelected(a.id)} onChange={() => sel.toggle(a.id)} />
                      {a.isExam && (
                        <span className="edu-self-start edu-px-2 edu-py-0-5 edu-rounded-full edu-text-10px edu-font-body edu-font-semibold edu-bg-blue-100 edu-text-blue-600">Bài thi</span>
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
            <div className="edu-space-y-3">
              {pager.pageItems.map(a => (
            <div key={a.id} className="note-card edu-p-4 edu-flex edu-items-center edu-gap-4">
            <Checkbox checked={sel.isSelected(a.id)} onChange={() => sel.toggle(a.id)} />
  {/* Thông tin bài tập */}
            <div className="edu-flex-1 edu-min-w-0-179d12">
              <h3 className="edu-font-display edu-text-sm edu-text-ink edu-truncate">
                {a.title}
              </h3>

              <div className="edu-flex edu-items-center edu-gap-3 edu-mt-1-cc2c9a edu-text-xs edu-font-body edu-text-ink-40">
                <span>{classes[a.classId] || a.classId}</span>
                <span>•</span>
                <span>{templateLabel(a.templateId)}</span>
                <span>•</span>
                <span className="edu-font-mono edu-text-gold">{a.code}</span>
              </div>
            </div>

            {/* Badge và các nút action nằm cùng hàng */}
            <div className="edu-flex edu-items-center edu-gap-2 edu-shrink-0">
              <span
                className={`edu-px-2 edu-py-0-5 edu-rounded-full edu-text-10px edu-font-body edu-font-semibold ${
                  a.status === 'ACTIVE'
                    ? "edu-bg-green-100 edu-text-green-600"
                    : "edu-bg-red-100 edu-text-red-500"
                }`}
              >
                {a.status === 'ACTIVE' ? 'Đang mở' : 'Đã đóng'}
              </span>

              {a.isExam && (
                <span className="edu-px-2 edu-py-0-5 edu-rounded-full edu-text-10px edu-font-body edu-font-semibold edu-bg-blue-100 edu-text-blue-600">
                  Bài thi
                </span>
              )}

              <RowActions variant="icon" actions={[
                { label: copiedKey === a.id ? "Đã copy" : "Copy link bài tập", icon: copiedKey === a.id ? <IconCheckCircle className="edu-w-4 edu-h-4" /> : <Link2 className="edu-w-4 edu-h-4" />, onClick: () => copyLink(a), tone: "muted" },
                { label: "Xem bài tập", icon: <Eye className="edu-w-4 edu-h-4" />, onClick: () => navigate(`/dashboard/assignments/${a.id}`), tone: "muted" },
                { label: "Nhân bản sang lớp khác", icon: <Copy className="edu-w-4 edu-h-4" />, onClick: () => openDuplicate(a), tone: "muted" },
                ...(a.status === 'ACTIVE' ? [{ label: "Đóng bài tập", icon: <CircleX className="edu-w-4 edu-h-4" />, onClick: () => handleClose(a), tone: "red" }] : []),
                { label: "Xóa bài tập", icon: <Trash2 className="edu-w-4 edu-h-4" />, onClick: () => handleDelete(a), tone: "red" },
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
          <div className="edu-w-full edu-max-w-md edu-rounded-3xl edu-bg-white edu-p-5 edu-shadow-xl">
            <h3 className="edu-font-display edu-text-lg edu-text-ink">Nhân bản bài tập</h3>
            <p className="edu-mt-1-cc2c9a edu-text-sm edu-text-ink-60">
              “{dupTarget.title}” sẽ được giao lại nguyên vẹn (câu hỏi, mẫu đề, số lượt làm)
              cho các lớp chọn bên dưới, mã bài mới và báo cho học sinh/phụ huynh lớp đó.
            </p>
            <div className="edu-mt-4 edu-max-h-56 edu-space-y-1-5 edu-overflow-y-auto">
              {Object.entries(classes)
                .filter(([id]) => id !== dupTarget.classId)
                .map(([id, name]) => (
                  <label key={id} className="edu-flex edu-cursor-pointer edu-items-center edu-gap-2-5 edu-rounded-xl edu-border edu-border-ink-10 edu-px-3 edu-py-2 edu-text-sm edu-font-semibold edu-text-ink edu-hover-border-teal-50">
                    <Checkbox
                      checked={dupClassIds.includes(id)}
                      onChange={() => setDupClassIds((prev) => prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id])}
                    />
                    {name}
                  </label>
                ))}
              {Object.keys(classes).filter((id) => id !== dupTarget.classId).length === 0 && (
                <p className="edu-text-sm edu-text-ink-50">Chưa có lớp nào khác để nhân bản sang.</p>
              )}
            </div>
            <label className="edu-mt-4 edu-block edu-text-xs edu-font-extrabold edu-uppercase edu-tracking-wide edu-text-ink-50">
              Hạn nộp cho bản sao (để trống = không hạn)
            </label>
            <input
              type="datetime-local"
              value={dupDeadline}
              onChange={(e) => setDupDeadline(e.target.value)}
              className="edu-mt-1-5 edu-w-full edu-rounded-xl edu-border edu-border-ink-10 edu-px-3 edu-py-2 edu-text-sm edu-text-ink edu-outline-none edu-focus-border-teal"
            />
            <div className="edu-mt-5 edu-flex edu-justify-end edu-gap-2">
              <button
                type="button"
                onClick={() => setDupTarget(null)}
                disabled={dupBusy}
                className="edu-rounded-xl edu-px-4 edu-py-2 edu-text-sm edu-font-bold edu-text-ink-60 edu-hover-text-ink edu-disabled-opacity-50"
              >
                Huỷ
              </button>
              <PrimaryButton onClick={doDuplicate} disabled={dupBusy || !dupClassIds.length}>
                {dupBusy ? 'Đang nhân bản…' : `Nhân bản sang ${dupClassIds.length || ''} lớp`}
              </PrimaryButton>
            </div>
          </div>
        </Modal>
      )}

      <ConfirmModal {...confirmProps} />
    </div>
  );
}
