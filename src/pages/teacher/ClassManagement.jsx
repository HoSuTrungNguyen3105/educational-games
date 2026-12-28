import { useState, useEffect } from 'react';
import { Button, Input, BulkDeleteBar, Checkbox, ConfirmModal, EmptyState, FormModal, GridCard, GridToolbar, RowActions, IconAdd, IconCheck, IconClose, IconEdit, IconTrash, IconUsers, Loader, ManagementHeader, Modal, useViewMode } from "../../components/ui";
import { classService } from '../../services/api.js';
import { navigate } from '../../lib/router.js';
import { ArrowUpCircle, Copy, Download, FileSpreadsheet, KeyRound, QrCode, School } from 'lucide-react';
import { useBulkSelection, bulkInChunks } from '../../lib/hooks.js';
import { useConfirm } from '../../hooks/useConfirm.js';
import { useCopy } from '../../hooks/useCopy.js';
import { rangeForPage } from '../../lib/rangePagination.js';
import { useRangePager } from '../../hooks/useRangePager.js';

// Phân trang PHÍA SERVER theo mẫu trang /dashboard/permissions: danh
// sách nạp theo ?from=&to= kèm ?q= (server lọc trước khi cắt — xem
// routes/classes.js), cụm RangePagination dùng chung hiện qua prop
// rangePager của GridToolbar. Các caller khác của classService.list()
// (không truyền range/bộ lọc) giữ nguyên hành vi.
const PER_PAGE = 10;

// Form sửa lớp: admin sửa được mã lớp (backend kiểm trùng + chỉ admin đổi
// mã). Tham chiếu nội bộ dùng classId nên học sinh/giáo viên giữ nguyên;
// đổi mã chỉ làm mã cũ dùng để tham gia lớp hết hiệu lực, nên client hỏi
// xác nhận riêng khi mã thay đổi trước khi gửi.
const EDIT_FIELDS = [
  { name: 'name', label: 'Tên lớp', placeholder: 'VD: 2A5' },
  { name: 'code', label: 'Mã lớp (đổi mã thì mã cũ hết hiệu lực)', placeholder: 'VD: 2A5' },
  { name: 'schoolYear', label: 'Năm học', placeholder: 'VD: 2025-2026' },
  {
    name: 'status', label: 'Trạng thái', type: 'select',
    options: [
      { value: 'ACTIVE', label: 'Đang hoạt động' },
      { value: 'INACTIVE', label: 'Đã đóng' },
    ],
  },
];

export default function ClassManagement({ user, showToast } = {}) {
  const isAdmin = user?.role === 'admin';
  const [classes, setClasses] = useState(null);
  const [total, setTotal] = useState(0);
  const [error, setError] = useState(null);
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ name: '', code: '', schoolYear: '' });
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [editingCls, setEditingCls] = useState(null);
  const [editForm, setEditForm] = useState({ name: '', code: '', schoolYear: '', status: 'ACTIVE' });
  const [editError, setEditError] = useState('');
  const [editSaving, setEditSaving] = useState(false);
  const { askConfirm, confirmProps } = useConfirm();

  // Chọn nhiều để xóa hàng loạt (endpoint DELETE /classes/bulk).
  const sel = useBulkSelection();
  const [bulkDeleting, setBulkDeleting] = useState(false);
  const doBulkRemove = async () => {
    if (!sel.count) return;
    setBulkDeleting(true);
    try {
      const r = await bulkInChunks(sel.selected, (ids) => classService.bulkRemove(ids));
      const parts = [];
      if (r.deleted.length) parts.push(`Đã xóa ${r.deleted.length} lớp`);
      if (r.failed.length) parts.push(`${r.failed.length} không xóa được`);
      showToast?.(parts.join("; ") || "Không có gì thay đổi", r.failed.length && !r.deleted.length ? "error" : undefined);
      sel.clear(); await loadClasses();
    } catch (err) { showToast?.(err.message || "Không thể xóa hàng loạt", "error"); }
    finally { setBulkDeleting(false); }
  };
  const [copiedKey, copy] = useCopy();
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [mode, setMode] = useViewMode('classes');
  const pager = useRangePager(total, PER_PAGE);

  useEffect(() => { loadClasses(); }, [pager.page, debouncedQuery]); // eslint-disable-line react-hooks/exhaustive-deps

  // Gõ tìm kiếm: chờ 350ms rồi về trang 1 với từ khoá mới (mẫu Permissions).
  useEffect(() => {
    const t = setTimeout(() => {
      pager.setPage(1);
      setDebouncedQuery(query.trim());
    }, 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query]);

  // Xoá làm tổng co lại: trang vượt quá trang cuối thì lùi về.
  useEffect(() => {
    if (total > 0 && pager.page > pager.totalPages) pager.setPage(pager.totalPages);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [total]);

  async function loadClasses(pageOverride) {
    setError(null);
    try {
      const range = pageOverride ? rangeForPage(pageOverride, PER_PAGE) : pager.range;
      const res = await classService.list(range, { q: debouncedQuery });
      setClasses(res.items);
      setTotal(res.total);
    } catch (e) { setError(e.message || 'Lỗi tải danh sách lớp'); }
  }

  async function handleCreate(e) {
    e.preventDefault();
    setFormError('');
    setSaving(true);
    try {
      await classService.create(form);
      setForm({ name: '', code: '', schoolYear: '' });
      setShowCreate(false);
      // Lớp mới nằm ở đầu danh sách: về trang 1 và nạp lại đoạn đầu.
      pager.setPage(1);
      await loadClasses(1);
    } catch (err) { setFormError(err.message); }
    finally { setSaving(false); }
  }

  function openEdit(cls) {
    setEditingCls(cls);
    setEditForm({
      name: cls.name || '',
      code: cls.code || '',
      schoolYear: cls.schoolYear || '',
      status: cls.status || 'ACTIVE',
    });
    setEditError('');
  }

  const setEditField = (name, value) => setEditForm(prev => ({ ...prev, [name]: value }));

  async function saveEdit() {
    setEditError('');
    setEditSaving(true);
    try {
      await classService.update(editingCls.id, {
        name: editForm.name.trim(),
        code: editForm.code.trim().toUpperCase(),
        schoolYear: editForm.schoolYear.trim(),
        status: editForm.status,
      });
      setEditingCls(null);
      showToast?.('Đã cập nhật lớp học!', 'success');
      await loadClasses();
    } catch (err) { setEditError(err.message || 'Lỗi cập nhật lớp'); }
    finally { setEditSaving(false); }
  }

  function handleEditSubmit() {
    if (!editingCls) return;
    if (!editForm.name.trim()) { setEditError('Vui lòng nhập tên lớp'); return; }
    const nextCode = editForm.code.trim().toUpperCase();
    if (!/^[A-Z0-9][A-Z0-9_-]{1,19}$/.test(nextCode)) {
      setEditError('Mã lớp phải gồm 2–20 ký tự chữ/số, dấu gạch ngang hoặc gạch dưới');
      return;
    }
    if (nextCode !== String(editingCls.code || '').trim().toUpperCase()) {
      askConfirm({
        title: 'Đổi mã lớp',
        message: `Đổi mã lớp ${editingCls.name} từ “${editingCls.code}” thành “${nextCode}”? Học sinh và giáo viên trong lớp giữ nguyên, nhưng mã cũ sẽ không dùng để tham gia lớp được nữa.`,
        confirmLabel: 'Đổi mã',
        danger: false,
        onConfirm: saveEdit,
      });
      return;
    }
    saveEdit();
  }

  // Đặt lại mật khẩu theo lớp (Nguyên yêu cầu 18/12/2026): modal chọn chế
  // độ chung/riêng, xong hiện danh sách mật khẩu mới để sao chép/tải CSV
  // phát cho học sinh. Mật khẩu cũng hiện ở cột Mật khẩu trang Người dùng.
  const [resetCls, setResetCls] = useState(null);
  const [resetMode, setResetMode] = useState('random');
  const [resetPassword, setResetPassword] = useState('');
  const [resetError, setResetError] = useState('');
  const [resetting, setResetting] = useState(false);
  const [resetResult, setResetResult] = useState(null);

  function openReset(cls) {
    setResetCls(cls);
    setResetMode('random');
    setResetPassword('');
    setResetError('');
    setResetResult(null);
  }

  async function handleResetSubmit() {
    if (!resetCls) return;
    if (resetMode === 'shared' && resetPassword.trim().length < 6) {
      setResetError('Mật khẩu chung phải có ít nhất 6 ký tự');
      return;
    }
    setResetError('');
    setResetting(true);
    try {
      const r = await classService.resetStudentPasswords(resetCls.id, {
        mode: resetMode,
        ...(resetMode === 'shared' ? { password: resetPassword.trim() } : {}),
      });
      setResetResult(r);
      showToast?.(`Đã đặt lại mật khẩu cho ${r?.count ?? 0} học sinh lớp ${resetCls.name}`, 'success');
    } catch (err) {
      setResetError(err.message || 'Đặt lại mật khẩu thất bại');
    } finally { setResetting(false); }
  }

  function downloadResetCsv() {
    if (!resetResult?.students?.length) return;
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const lines = resetResult.students.map((s) => [s.name, s.username, s.password].map(esc).join(','));
    const blob = new Blob(['\uFEFF' + [['Họ tên', 'Tên đăng nhập', 'Mật khẩu mới'].map(esc).join(','), ...lines].join('\r\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mat-khau-lop-${resetCls?.code || resetCls?.name || ''}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  // Chuyển năm học hàng loạt: lớp mới + chuyển toàn bộ học sinh + lưu trữ
  // lớp cũ (ẩn khỏi danh sách). Báo cáo lớp: tải CSV mở bằng Excel gồm
  // điểm bài tập + điểm danh từng học sinh.
  const [promoteCls, setPromoteCls] = useState(null);
  const [promoteForm, setPromoteForm] = useState({ name: '', code: '', schoolYear: '', archiveOld: true });
  const [promoteError, setPromoteError] = useState('');
  const [promoting, setPromoting] = useState(false);
  function openPromote(cls) {
    setPromoteCls(cls);
    setPromoteForm({ name: '', code: '', schoolYear: '', archiveOld: true });
    setPromoteError('');
  }
  async function handlePromote() {
    if (!promoteForm.name.trim() || !promoteForm.code.trim()) {
      setPromoteError('Nhập tên lớp mới và mã lớp mới');
      return;
    }
    setPromoting(true); setPromoteError('');
    try {
      const r = await classService.promote(promoteCls.id, {
        name: promoteForm.name.trim(),
        code: promoteForm.code.trim(),
        schoolYear: promoteForm.schoolYear.trim() || undefined,
        archiveOld: promoteForm.archiveOld,
      });
      showToast?.(`Đã chuyển ${r?.movedStudents ?? 0} học sinh sang lớp ${r?.toClass?.name || promoteForm.name}`, 'success');
      setPromoteCls(null);
      await loadClasses();
    } catch (err) {
      setPromoteError(err.message || 'Chuyển năm học thất bại');
    } finally { setPromoting(false); }
  }
  async function downloadReport(cls) {
    try {
      const r = await classService.report(cls.id);
      const rows = r?.rows || [];
      if (!rows.length) { showToast?.('Lớp chưa có học sinh để xuất báo cáo', 'info'); return; }
      const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
      const header = ['Họ tên', 'Tên đăng nhập', 'Mã học sinh', 'Bài tập đã giao', 'Bài đã nộp', 'Điểm trung bình', 'Có mặt', 'Vắng', 'Đi muộn', 'Xu'];
      const lines = rows.map((x) => [x.name, x.username, x.studentCode, x.assignmentsTotal, x.assignmentsSubmitted,
        x.averageScore ?? '', x.present, x.absent, x.late, x.coins].map(esc).join(','));
      const blob = new Blob(['\uFEFF' + [header.map(esc).join(','), ...lines].join('\r\n')], { type: 'text/csv;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `bao-cao-lop-${cls.code || cls.name}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      showToast?.(`Đã xuất báo cáo lớp ${cls.name} (${rows.length} học sinh)`, 'success');
    } catch (err) {
      showToast?.(err.message || 'Xuất báo cáo thất bại', 'error');
    }
  }

  function handleDelete(cls) {
    askConfirm({
      title: 'Xóa lớp học',
      message: `Xóa lớp "${cls.name}"? Học sinh trong lớp sẽ không bị xóa.`,
      onConfirm: async () => {
        try {
          await classService.delete_(cls.id);
          await loadClasses();
        } catch { /* ignore */ }
      },
    });
  }

  const inputCls = "class__field admin-panel-surface admin-bg-surface";

  return (
    <div className="class__block">
      <ManagementHeader subtitle="Quản lý lớp học" title="Lớp học">
        <Button variant="primary" onClick={() => setShowCreate(true)} className="class__primary-button admin-flex-row">
          <IconAdd className="class__icon-add" /> Tạo lớp
        </Button>
      </ManagementHeader>

      {showCreate && (
        <Modal
          onClose={() => setShowCreate(false)}
          unstyled
          overlayClassName="class__modal admin-bg-surface admin-accent-surface"
          contentClassName="class__modal--2 admin-paper-surface admin-flat-shadow admin-bg-surface anim-pop"
        >
          <div className="class__layout admin-flex-row">
            <h2 className="class__section-title">Tạo lớp mới</h2>
            <Button onClick={() => setShowCreate(false)}><IconClose className="class__icon-close admin-muted-text" /></Button>
          </div>
          {formError && <p className="class__text">{formError}</p>}
          <form onSubmit={handleCreate} className="class__form">
            <div>
              <label className="class__label admin-muted-text">Tên lớp</label>
              <Input variant="plain" eventChange value={form.name} onChange={e => setForm({ ...form, name: e.target.value })}
                className={inputCls} placeholder="VD: 2A5" required />
            </div>
            <div>
              <label className="class__label admin-muted-text">Mã lớp</label>
              <Input variant="plain" eventChange value={form.code} onChange={e => setForm({ ...form, code: e.target.value })}
                className={inputCls} placeholder="VD: 2A5" required />
            </div>
            <div>
              <label className="class__label admin-muted-text">Năm học</label>
              <Input variant="plain" eventChange value={form.schoolYear} onChange={e => setForm({ ...form, schoolYear: e.target.value })}
                className={inputCls} placeholder="VD: 2025-2026" />
            </div>
            <Button variant="primary" type="submit" disabled={saving} className="class__primary-button--2">
              {saving ? 'Đang tạo...' : 'Tạo lớp'}
            </Button>
          </form>
        </Modal>
      )}

      {error && !classes && (
        <div className="class__layout--2 admin-flex-row admin-bg-surface admin-accent-surface">
          <span>{error}</span>
          <Button onClick={loadClasses} className="class__button">Thử lại</Button>
        </div>
      )}
      {!error && !classes && <Loader label="Đang tải danh sách lớp..." />}
      {!error && classes && total === 0 && !debouncedQuery && (
        <EmptyState icon={<School />} title="Chưa có lớp nào"
          subtitle="Tạo lớp đầu tiên để bắt đầu quản lý học sinh."
          action={<Button variant="primary" onClick={() => setShowCreate(true)} className="class__empty-state">+ Tạo lớp</Button>} />
      )}
      {!error && classes && (total > 0 || debouncedQuery) && (
        <div className="class__block--2">
          <GridToolbar
            search={{ value: query, onChange: setQuery, placeholder: "Tìm kiếm" }}
            mode={mode}
            onModeChange={setMode}
            rangePager={pager.props}
          />
          <BulkDeleteBar count={sel.count} itemLabel="lớp" deleting={bulkDeleting}
            onDeleteSelected={doBulkRemove} onClear={sel.clear} />
          {classes.length > 0 && (
            <label className="class__label--2 admin-muted-text admin-flex-row">
              <Checkbox checked={sel.allSelected(classes.map((c) => c.id))} onChange={() => sel.toggleAll(classes.map((c) => c.id))} />
              Chọn tất cả lớp ở trang này
            </label>
          )}
          {classes.length === 0 ? (
            <div className="note-card edu-empty">Không tìm thấy lớp nào khớp tìm kiếm.</div>
          ) : mode === "grid" ? (
            <div className="edu-management-grid">
              {classes.map(cls => (
                <GridCard
                  key={cls.id}
                  title={cls.name}
                  mono={cls.code}
                  meta={[
                    cls.schoolYear ? `Năm học: ${cls.schoolYear}` : null,
                    cls.studentCount != null ? `Sĩ số: ${cls.studentCount}` : null,
                    cls.teacherName ? `GV: ${cls.teacherName}` : null,
                    cls.status === 'INACTIVE' ? 'Đã đóng' : null,
                  ].filter(Boolean).join(' · ') || undefined}
                  extra={(
                    <div className="class__grid-card admin-flex-row">
                      <Checkbox checked={sel.isSelected(cls.id)} onChange={() => sel.toggle(cls.id)} label="Chọn để xóa" />
                      <Button onClick={() => copy(cls.code, cls.code)}
                      className="class__grid-card--2 admin-flex-row admin-bg-surface admin-accent-surface">
                      {copiedKey === cls.code ? <IconCheck className="class__grid-card--3" /> : <Copy className="class__grid-card--3" />}
                        {copiedKey === cls.code ? "Đã sao chép mã" : "Sao chép mã"}
                      </Button>
                    </div>
                  )}
                  footerActions={[
                    { label: "Sửa", icon: <IconEdit />, onClick: () => openEdit(cls), tone: "muted" },
                    { label: "Xem học sinh", icon: <IconUsers />, onClick: () => navigate(`/dashboard/classes/${cls.id}/students`), tone: "blue" },
                    { label: "Mã QR / Nhập Excel", icon: <QrCode className="class__grid-card--4" />, onClick: () => navigate(`/dashboard/class-access?classId=${cls.id}`), tone: "blue" },
                    { label: "Đặt lại mật khẩu", icon: <KeyRound className="class__grid-card--4" />, onClick: () => openReset(cls), tone: "muted" },
                    { label: "Báo cáo Excel", icon: <FileSpreadsheet className="class__grid-card--4" />, onClick: () => downloadReport(cls), tone: "muted" },
                    { label: "Chuyển năm học", icon: <ArrowUpCircle className="class__grid-card--4" />, onClick: () => openPromote(cls), tone: "blue" },
                    { label: "Xoá", icon: <IconTrash />, onClick: () => handleDelete(cls), tone: "red" },
                  ]}
                />
              ))}
            </div>
          ) : (
            <div className="edu-table-wrap">
              <table>
                <thead>
                  <tr>
                    <th></th>
                    <th>Tên lớp</th>
                    <th>Mã lớp</th>
                    <th>Năm học</th>
                    <th>Sĩ số</th>
                    <th>GV phụ trách</th>
                    <th>Trạng thái</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {classes.map(cls => (
                    <tr key={cls.id}>
                      <td>
                        <Checkbox checked={sel.isSelected(cls.id)} onChange={() => sel.toggle(cls.id)} />
                      </td>
                      <td className="class__cell">{cls.name}</td>
                      <td>
                        <Button onClick={() => copy(cls.code, cls.code)}
                          className="class__button--2 admin-muted-text">
                          {cls.code}
                          {copiedKey === cls.code ? <IconCheck className="class__icon-check" /> : <Copy className="class__copy" />}
                        </Button>
                      </td>
                      <td>{cls.schoolYear || "—"}</td>
                      <td>{cls.studentCount != null ? cls.studentCount : "—"}</td>
                      <td>{cls.teacherName || "—"}</td>
                      <td>{cls.status === 'INACTIVE' ? 'Đã đóng' : 'Đang hoạt động'}</td>
                      <td>
                        <RowActions variant="row" actions={[
                          { label: "Sửa", icon: <IconEdit className="class__row-actions" />, onClick: () => openEdit(cls), tone: "muted" },
                          { label: "Xem học sinh", icon: <IconUsers className="class__row-actions" />, onClick: () => navigate(`/dashboard/classes/${cls.id}/students`), tone: "blue" },
                          { label: "Mã QR / Nhập Excel", icon: <QrCode className="class__row-actions" />, onClick: () => navigate(`/dashboard/class-access?classId=${cls.id}`), tone: "blue" },
                          { label: "Đặt lại mật khẩu", icon: <KeyRound className="class__row-actions" />, onClick: () => openReset(cls), tone: "muted" },
                          { label: "Báo cáo Excel", icon: <FileSpreadsheet className="class__row-actions" />, onClick: () => downloadReport(cls), tone: "muted" },
                          { label: "Chuyển năm học", icon: <ArrowUpCircle className="class__row-actions" />, onClick: () => openPromote(cls), tone: "blue" },
                          { label: "Xoá", icon: <IconTrash className="class__row-actions" />, onClick: () => handleDelete(cls), tone: "red" },
                        ]} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      <FormModal
        open={!!editingCls}
        title="lớp"
        fields={EDIT_FIELDS.map((field) => field.name === 'code' && !isAdmin ? { ...field, label: 'Mã lớp (chỉ quản trị viên sửa được)', disabled: true } : field)}
        values={editForm}
        onChange={setEditField}
        onSubmit={handleEditSubmit}
        onClose={() => setEditingCls(null)}
        error={editError}
        saving={editSaving}
        editId={editingCls?.id}
      />

      {promoteCls && (
        <Modal onClose={() => !promoting && setPromoteCls(null)}>
          <div className="class__block--3">
            <h2 className="class__section-title--2">Chuyển năm học — lớp {promoteCls.name}</h2>
            <p className="class__text--2 admin-muted-text">
              Toàn bộ {promoteCls.studentCount ?? ''} học sinh của lớp {promoteCls.name} sẽ chuyển sang lớp mới,
              giáo viên phụ trách giữ nguyên. Lớp cũ được lưu trữ (ẩn khỏi danh sách, mã lớp cũ không vào được nữa).
            </p>
            {promoteError && <p className="class__text--3">{promoteError}</p>}
            <div className="class__block--4">
              <div>
                <label className="class__label admin-muted-text">Tên lớp mới</label>
                <Input variant="plain" eventChange value={promoteForm.name} onChange={(e) => setPromoteForm({ ...promoteForm, name: e.target.value })}
                  className={inputCls} placeholder="VD: 3N2" />
              </div>
              <div>
                <label className="class__label admin-muted-text">Mã lớp mới</label>
                <Input variant="plain" eventChange value={promoteForm.code} onChange={(e) => setPromoteForm({ ...promoteForm, code: e.target.value })}
                  className={inputCls} placeholder="VD: 3N2" />
              </div>
              <div>
                <label className="class__label admin-muted-text">Năm học mới</label>
                <Input variant="plain" eventChange value={promoteForm.schoolYear} onChange={(e) => setPromoteForm({ ...promoteForm, schoolYear: e.target.value })}
                  className={inputCls} placeholder="VD: 2026-2027" />
              </div>
              <label className="class__label--2 admin-muted-text admin-flex-row">
                <Checkbox checked={promoteForm.archiveOld} onChange={() => setPromoteForm({ ...promoteForm, archiveOld: !promoteForm.archiveOld })} />
                Lưu trữ lớp cũ sau khi chuyển
              </label>
            </div>
            <div className="class__layout--3 admin-flex-row">
              <Button onClick={() => setPromoteCls(null)} disabled={promoting}
                className="class__button--3 admin-muted-text admin-flex-grow">Hủy</Button>
              <Button onClick={handlePromote} disabled={promoting}
                className="class__button--4 admin-flat-shadow admin-flex-grow admin-white-text admin-bg-surface admin-accent-surface">
                {promoting ? 'Đang chuyển…' : 'Chuyển năm học'}
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {resetCls && (
        <Modal onClose={() => !resetting && setResetCls(null)} wide>
          <div className="class__block--3">
            <div className="class__layout--4 admin-flex-row">
              <div>
                <h2 className="class__section-title--2">Đặt lại mật khẩu lớp {resetCls.name}</h2>
                <p className="class__text--4 admin-muted-text">
                  {resetResult
                    ? `Đã đặt lại cho ${resetResult.count} học sinh. Lưu lại danh sách này để phát cho các em — mật khẩu cũng xem được ở cột Mật khẩu trang Người dùng.`
                    : `Toàn bộ học sinh của lớp${resetCls.studentCount != null ? ` (${resetCls.studentCount} em)` : ''} sẽ có mật khẩu mới, mật khẩu cũ hết hiệu lực ngay.`}
                </p>
              </div>
              <Button onClick={() => !resetting && setResetCls(null)} aria-label="Đóng"><IconClose className="class__icon-close admin-muted-text" /></Button>
            </div>

            {!resetResult ? (
              <>
                <div className="class__block--5">
                  <label className="class__label--3 admin-flex-row">
                    <Input variant="plain" eventChange type="radio" name="reset-mode" className="class__field--2" checked={resetMode === 'random'} onChange={() => setResetMode('random')} />
                    <span>
                      <span className="class__text--5">Mật khẩu riêng từng em (tự sinh)</span>
                      <span className="class__text--6 admin-muted-text">Mỗi em một mật khẩu 6 chữ số khác nhau, dễ gõ, an toàn hơn mật khẩu chung.</span>
                    </span>
                  </label>
                  <label className="class__label--3 admin-flex-row">
                    <Input variant="plain" eventChange type="radio" name="reset-mode" className="class__field--2" checked={resetMode === 'shared'} onChange={() => setResetMode('shared')} />
                    <span>
                      <span className="class__text--5">Mật khẩu chung cho cả lớp</span>
                      <span className="class__text--6 admin-muted-text">Cả lớp dùng một mật khẩu do thầy/cô đặt, đọc một lần cho cả lớp.</span>
                    </span>
                  </label>
                </div>
                {resetMode === 'shared' && (
                  <Input variant="plain" eventChange
                    value={resetPassword}
                    onChange={(e) => { setResetPassword(e.target.value); setResetError(''); }}
                    placeholder="Mật khẩu chung (ít nhất 6 ký tự), vd: lop3n2"
                    className={inputCls}
                    autoFocus
                  />
                )}
                {resetError && <p className="class__text--7">{resetError}</p>}
                <div className="class__layout--5 admin-flex-row">
                  <Button onClick={() => setResetCls(null)} disabled={resetting}
                    className="class__button--5 admin-muted-text">
                    Hủy
                  </Button>
                  <Button variant="primary" onClick={handleResetSubmit} disabled={resetting} className="class__primary-button--3">
                    {resetting ? 'Đang đặt lại…' : 'Đặt lại mật khẩu'}
                  </Button>
                </div>
              </>
            ) : (
              <>
                <div className="class__panel">
                  <table className="class__table">
                    <thead className="class__table-head admin-bg-surface admin-accent-surface">
                      <tr>
                        <th className="class__header-cell admin-muted-text">Họ tên</th>
                        <th className="class__header-cell admin-muted-text">Tên đăng nhập</th>
                        <th className="class__header-cell admin-muted-text">Mật khẩu mới</th>
                      </tr>
                    </thead>
                    <tbody>
                      {resetResult.students.map((s) => (
                        <tr key={s.username} className="class__table-row">
                          <td className="class__cell--2">{s.name}</td>
                          <td className="class__cell--3">{s.username}</td>
                          <td className="class__cell--4">{s.password}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="class__layout--6 admin-flex-row">
                  <Button
                    onClick={() => copy(resetResult.students.map((s) => `${s.name}\t${s.username}\t${s.password}`).join('\n'), 'reset-list')}
                    className="class__button--6 admin-muted-text">
                    {copiedKey === 'reset-list' ? <IconCheck className="class__icon-check--2" /> : <Copy className="class__copy--2" />}
                    {copiedKey === 'reset-list' ? 'Đã sao chép' : 'Sao chép danh sách'}
                  </Button>
                  <Button onClick={downloadResetCsv}
                    className="class__button--6 admin-muted-text">
                    <Download className="class__download" /> Tải CSV
                  </Button>
                  <Button variant="primary" onClick={() => setResetCls(null)} className="class__primary-button--3">Xong</Button>
                </div>
              </>
            )}
          </div>
        </Modal>
      )}

      <ConfirmModal {...confirmProps} />
    </div>
  );
}
