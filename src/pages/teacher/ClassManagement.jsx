import { useState, useEffect } from 'react';
import { classService } from '../../services/api.js';
import { navigate } from '../../lib/router.js';
import { ArrowUpCircle, Copy, Download, FileSpreadsheet, KeyRound, School } from 'lucide-react';
import { BulkDeleteBar, Checkbox, ConfirmModal, EmptyState, FormModal, GridCard, GridToolbar, IconAdd, IconCheck, IconClose, IconEdit, IconTrash, IconUsers, Loader, Modal, PrimaryButton, useViewMode } from '../../components/ui';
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

// Form sửa lớp: KHÔNG cho sửa `code` — mã lớp là khoá để học sinh tham gia
// lớp (route /join tra lớp theo code), sửa mã sẽ làm mã cũ đang phát cho học
// sinh mất hiệu lực. Field code chỉ hiện read-only để đối chiếu; payload gửi
// lên cũng không kèm code. (Form TẠO lớp vẫn nhập code như cũ — đó là lúc
// đặt mã lần đầu, khác với sửa.)
const EDIT_FIELDS = [
  { name: 'name', label: 'Tên lớp', placeholder: 'VD: 10A1' },
  { name: 'code', label: 'Mã lớp (không sửa được)', disabled: true },
  { name: 'schoolYear', label: 'Năm học', placeholder: 'VD: 2025-2026' },
  {
    name: 'status', label: 'Trạng thái', type: 'select',
    options: [
      { value: 'ACTIVE', label: 'Đang hoạt động' },
      { value: 'INACTIVE', label: 'Đã đóng' },
    ],
  },
];

export default function ClassManagement({ showToast } = {}) {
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

  async function handleEditSubmit() {
    if (!editingCls) return;
    if (!editForm.name.trim()) { setEditError('Vui lòng nhập tên lớp'); return; }
    setEditError('');
    setEditSaving(true);
    try {
      // Chỉ gửi field được sửa — tuyệt đối không gửi code (xem EDIT_FIELDS).
      await classService.update(editingCls.id, {
        name: editForm.name.trim(),
        schoolYear: editForm.schoolYear.trim(),
        status: editForm.status,
      });
      setEditingCls(null);
      showToast?.('Đã cập nhật lớp học!', 'success');
      await loadClasses();
    } catch (err) { setEditError(err.message || 'Lỗi cập nhật lớp'); }
    finally { setEditSaving(false); }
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

  const inputCls = "w-full px-3 py-2 rounded-xl border border-ink/10 bg-paper2 text-ink font-body focus:outline-none focus:ring-2 focus:ring-gold/40";

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-[#8A7C63] text-sm font-mono">Quản lý lớp học</p>
          <h1 className="font-display text-3xl text-ink">Lớp học</h1>
        </div>
        <PrimaryButton onClick={() => setShowCreate(true)} className="!bg-gold hover:!bg-gold/80 !px-4 !py-2 !text-sm flex items-center gap-2">
          <IconAdd className="w-4 h-4" /> Tạo lớp
        </PrimaryButton>
      </div>

      {showCreate && (
        <Modal
          onClose={() => setShowCreate(false)}
          unstyled
          overlayClassName="bg-black/40 p-4"
          contentClassName="bg-paper rounded-2xl shadow-xl w-full max-w-md p-6 anim-pop"
        >
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-lg text-ink">Tạo lớp mới</h2>
            <button onClick={() => setShowCreate(false)}><IconClose className="w-5 h-5 text-ink/40" /></button>
          </div>
          {formError && <p className="text-sm text-red-500 mb-3">{formError}</p>}
          <form onSubmit={handleCreate} className="space-y-4">
            <div>
              <label className="block text-sm font-body text-ink/60 mb-1">Tên lớp</label>
              <input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })}
                className={inputCls} placeholder="VD: 10A1" required />
            </div>
            <div>
              <label className="block text-sm font-body text-ink/60 mb-1">Mã lớp (6 chữ số)</label>
              <input value={form.code} onChange={e => setForm({ ...form, code: e.target.value })}
                className={inputCls} placeholder="VD: 123456" required />
            </div>
            <div>
              <label className="block text-sm font-body text-ink/60 mb-1">Năm học</label>
              <input value={form.schoolYear} onChange={e => setForm({ ...form, schoolYear: e.target.value })}
                className={inputCls} placeholder="VD: 2025-2026" />
            </div>
            <PrimaryButton type="submit" disabled={saving} className="!bg-gold hover:!bg-gold/80 w-full !py-2.5 !text-sm">
              {saving ? 'Đang tạo...' : 'Tạo lớp'}
            </PrimaryButton>
          </form>
        </Modal>
      )}

      {error && !classes && (
        <div className="p-4 rounded-xl bg-red-50 text-red-600 text-sm font-body flex items-center justify-between">
          <span>{error}</span>
          <button onClick={loadClasses} className="font-semibold hover:underline">Thử lại</button>
        </div>
      )}
      {!error && !classes && <Loader label="Đang tải danh sách lớp..." />}
      {!error && classes && total === 0 && !debouncedQuery && (
        <EmptyState icon={<School />} title="Chưa có lớp nào"
          subtitle="Tạo lớp đầu tiên để bắt đầu quản lý học sinh."
          action={<PrimaryButton onClick={() => setShowCreate(true)} className="!bg-gold hover:!bg-gold/80 !px-4 !py-2 !text-sm">+ Tạo lớp</PrimaryButton>} />
      )}
      {!error && classes && (total > 0 || debouncedQuery) && (
        <div className="space-y-4">
          <GridToolbar
            search={{ value: query, onChange: setQuery, placeholder: "Tìm kiếm" }}
            mode={mode}
            onModeChange={setMode}
            rangePager={pager.props}
          />
          <BulkDeleteBar count={sel.count} itemLabel="lớp" deleting={bulkDeleting}
            onDeleteSelected={doBulkRemove} onClear={sel.clear} />
          {classes.length > 0 && (
            <label className="flex items-center gap-2 text-sm font-body text-ink/70 cursor-pointer">
              <Checkbox checked={sel.allSelected(classes.map((c) => c.id))} onChange={() => sel.toggleAll(classes.map((c) => c.id))} />
              Chọn tất cả lớp ở trang này
            </label>
          )}
          {classes.length === 0 ? (
            <div className="note-card edu-empty">Không tìm thấy lớp nào khớp tìm kiếm.</div>
          ) : mode === "grid" ? (
            <div className="edu-grid">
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
                    <div className="flex items-center gap-2">
                      <Checkbox checked={sel.isSelected(cls.id)} onChange={() => sel.toggle(cls.id)} label="Chọn để xóa" />
                      <button onClick={() => copy(cls.code, cls.code)}
                      className="self-start flex items-center gap-1 px-2 py-1 rounded-lg bg-gold/10 text-gold text-xs font-mono hover:bg-gold/20 transition">
                      {copiedKey === cls.code ? <IconCheck className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                        {copiedKey === cls.code ? "Đã sao chép mã" : "Sao chép mã"}
                      </button>
                    </div>
                  )}
                  footerActions={[
                    { label: "Sửa", icon: <IconEdit />, onClick: () => openEdit(cls), tone: "muted" },
                    { label: "Xem học sinh", icon: <IconUsers />, onClick: () => navigate(`/dashboard/classes/${cls.id}/students`), tone: "blue" },
                    { label: "Đặt lại mật khẩu", icon: <KeyRound className="w-4 h-4" />, onClick: () => openReset(cls), tone: "muted" },
                    { label: "Báo cáo Excel", icon: <FileSpreadsheet className="w-4 h-4" />, onClick: () => downloadReport(cls), tone: "muted" },
                    { label: "Chuyển năm học", icon: <ArrowUpCircle className="w-4 h-4" />, onClick: () => openPromote(cls), tone: "blue" },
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
                      <td className="font-semibold">{cls.name}</td>
                      <td>
                        <button onClick={() => copy(cls.code, cls.code)}
                          className="inline-flex items-center gap-1 font-mono text-[#8A7C63] hover:text-gold transition">
                          {cls.code}
                          {copiedKey === cls.code ? <IconCheck className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                        </button>
                      </td>
                      <td>{cls.schoolYear || "—"}</td>
                      <td>{cls.studentCount != null ? cls.studentCount : "—"}</td>
                      <td>{cls.teacherName || "—"}</td>
                      <td>{cls.status === 'INACTIVE' ? 'Đã đóng' : 'Đang hoạt động'}</td>
                      <td>
                        <div className="flex items-center justify-end gap-3">
                          <button onClick={() => openEdit(cls)}
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink/60 hover:underline">
                            <IconEdit className="w-4 h-4" /> Sửa
                          </button>
                          <button onClick={() => navigate(`/dashboard/classes/${cls.id}/students`)}
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2271b1] hover:underline">
                            <IconUsers className="w-4 h-4" /> Xem học sinh
                          </button>
                          <button onClick={() => openReset(cls)}
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink/60 hover:underline">
                            <KeyRound className="w-4 h-4" /> Đặt lại mật khẩu
                          </button>
                          <button onClick={() => downloadReport(cls)}
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink/60 hover:underline">
                            <FileSpreadsheet className="w-4 h-4" /> Báo cáo Excel
                          </button>
                          <button onClick={() => openPromote(cls)}
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2271b1] hover:underline">
                            <ArrowUpCircle className="w-4 h-4" /> Chuyển năm học
                          </button>
                          <button onClick={() => handleDelete(cls)} className="text-ink/30 hover:text-red-500 transition" title="Xóa lớp">
                            <IconTrash className="w-4 h-4" />
                          </button>
                        </div>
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
        fields={EDIT_FIELDS}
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
          <div className="p-5 space-y-4">
            <h2 className="font-display text-xl text-ink">Chuyển năm học — lớp {promoteCls.name}</h2>
            <p className="text-sm text-ink/60">
              Toàn bộ {promoteCls.studentCount ?? ''} học sinh của lớp {promoteCls.name} sẽ chuyển sang lớp mới,
              giáo viên phụ trách giữ nguyên. Lớp cũ được lưu trữ (ẩn khỏi danh sách, mã lớp cũ không vào được nữa).
            </p>
            {promoteError && <p className="text-sm text-red-500">{promoteError}</p>}
            <div className="space-y-3">
              <div>
                <label className="block text-sm font-body text-ink/60 mb-1">Tên lớp mới</label>
                <input value={promoteForm.name} onChange={(e) => setPromoteForm({ ...promoteForm, name: e.target.value })}
                  className={inputCls} placeholder="VD: 12N2" />
              </div>
              <div>
                <label className="block text-sm font-body text-ink/60 mb-1">Mã lớp mới</label>
                <input value={promoteForm.code} onChange={(e) => setPromoteForm({ ...promoteForm, code: e.target.value })}
                  className={inputCls} placeholder="VD: 12N2" />
              </div>
              <div>
                <label className="block text-sm font-body text-ink/60 mb-1">Năm học mới</label>
                <input value={promoteForm.schoolYear} onChange={(e) => setPromoteForm({ ...promoteForm, schoolYear: e.target.value })}
                  className={inputCls} placeholder="VD: 2026-2027" />
              </div>
              <label className="flex items-center gap-2 text-sm font-body text-ink/70 cursor-pointer">
                <Checkbox checked={promoteForm.archiveOld} onChange={() => setPromoteForm({ ...promoteForm, archiveOld: !promoteForm.archiveOld })} />
                Lưu trữ lớp cũ sau khi chuyển
              </label>
            </div>
            <div className="flex gap-3">
              <button onClick={() => setPromoteCls(null)} disabled={promoting}
                className="flex-1 px-4 py-2.5 rounded-2xl border border-ink/10 text-sm text-ink/60 hover:bg-ink/5 transition">Hủy</button>
              <button onClick={handlePromote} disabled={promoting}
                className="flex-1 px-4 py-2.5 rounded-2xl bg-gold text-white text-sm font-semibold shadow disabled:opacity-50">
                {promoting ? 'Đang chuyển…' : 'Chuyển năm học'}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {resetCls && (
        <Modal onClose={() => !resetting && setResetCls(null)} wide>
          <div className="p-5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-xl text-ink">Đặt lại mật khẩu lớp {resetCls.name}</h2>
                <p className="text-sm text-[#8A7C63] mt-1">
                  {resetResult
                    ? `Đã đặt lại cho ${resetResult.count} học sinh. Lưu lại danh sách này để phát cho các em — mật khẩu cũng xem được ở cột Mật khẩu trang Người dùng.`
                    : `Toàn bộ học sinh của lớp${resetCls.studentCount != null ? ` (${resetCls.studentCount} em)` : ''} sẽ có mật khẩu mới, mật khẩu cũ hết hiệu lực ngay.`}
                </p>
              </div>
              <button onClick={() => !resetting && setResetCls(null)} aria-label="Đóng"><IconClose className="w-5 h-5 text-ink/40" /></button>
            </div>

            {!resetResult ? (
              <>
                <div className="space-y-2">
                  <label className="flex items-start gap-2.5 rounded-2xl border border-ink/10 p-3 cursor-pointer hover:bg-ink/[0.02]">
                    <input type="radio" name="reset-mode" className="mt-1" checked={resetMode === 'random'} onChange={() => setResetMode('random')} />
                    <span>
                      <span className="block text-sm font-semibold text-ink">Mật khẩu riêng từng em (tự sinh)</span>
                      <span className="block text-xs text-[#8A7C63]">Mỗi em một mật khẩu 6 chữ số khác nhau, dễ gõ, an toàn hơn mật khẩu chung.</span>
                    </span>
                  </label>
                  <label className="flex items-start gap-2.5 rounded-2xl border border-ink/10 p-3 cursor-pointer hover:bg-ink/[0.02]">
                    <input type="radio" name="reset-mode" className="mt-1" checked={resetMode === 'shared'} onChange={() => setResetMode('shared')} />
                    <span>
                      <span className="block text-sm font-semibold text-ink">Mật khẩu chung cho cả lớp</span>
                      <span className="block text-xs text-[#8A7C63]">Cả lớp dùng một mật khẩu do thầy/cô đặt, đọc một lần cho cả lớp.</span>
                    </span>
                  </label>
                </div>
                {resetMode === 'shared' && (
                  <input
                    value={resetPassword}
                    onChange={(e) => { setResetPassword(e.target.value); setResetError(''); }}
                    placeholder="Mật khẩu chung (ít nhất 6 ký tự), vd: lop11n2"
                    className={inputCls}
                    autoFocus
                  />
                )}
                {resetError && <p className="text-sm text-red-600">{resetError}</p>}
                <div className="flex justify-end gap-2">
                  <button onClick={() => setResetCls(null)} disabled={resetting}
                    className="px-4 py-2 rounded-xl border border-ink/15 text-sm font-semibold text-ink/70 hover:bg-ink/5 transition">
                    Hủy
                  </button>
                  <PrimaryButton onClick={handleResetSubmit} disabled={resetting} className="!px-4 !py-2 !text-sm">
                    {resetting ? 'Đang đặt lại…' : 'Đặt lại mật khẩu'}
                  </PrimaryButton>
                </div>
              </>
            ) : (
              <>
                <div className="max-h-72 overflow-y-auto rounded-2xl border border-ink/10">
                  <table className="w-full text-sm">
                    <thead className="bg-ink/[0.03] sticky top-0">
                      <tr>
                        <th className="text-left px-3 py-2 font-semibold text-ink/70">Họ tên</th>
                        <th className="text-left px-3 py-2 font-semibold text-ink/70">Tên đăng nhập</th>
                        <th className="text-left px-3 py-2 font-semibold text-ink/70">Mật khẩu mới</th>
                      </tr>
                    </thead>
                    <tbody>
                      {resetResult.students.map((s) => (
                        <tr key={s.username} className="border-t border-ink/5">
                          <td className="px-3 py-1.5">{s.name}</td>
                          <td className="px-3 py-1.5 font-mono text-xs">{s.username}</td>
                          <td className="px-3 py-1.5 font-mono font-semibold">{s.password}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="flex flex-wrap justify-end gap-2">
                  <button
                    onClick={() => copy(resetResult.students.map((s) => `${s.name}\t${s.username}\t${s.password}`).join('\n'), 'reset-list')}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-ink/15 text-sm font-semibold text-ink/70 hover:bg-ink/5 transition">
                    {copiedKey === 'reset-list' ? <IconCheck className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                    {copiedKey === 'reset-list' ? 'Đã sao chép' : 'Sao chép danh sách'}
                  </button>
                  <button onClick={downloadResetCsv}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-ink/15 text-sm font-semibold text-ink/70 hover:bg-ink/5 transition">
                    <Download className="w-4 h-4" /> Tải CSV
                  </button>
                  <PrimaryButton onClick={() => setResetCls(null)} className="!px-4 !py-2 !text-sm">Xong</PrimaryButton>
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
