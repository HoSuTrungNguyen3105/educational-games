import { useState, useEffect, useRef } from 'react';
import { Button, Input, Select, BulkDeleteBar, Checkbox, ConfirmModal, EmptyState, IconBack, IconMail, IconUsers, Loader, Modal } from "../../components/ui";
import { classService, userService } from '../../services/api.js';
import { navigate } from '../../lib/router.js';
import { ArrowRightLeft, CircleUserRound, Download, Hash, School, Search, UserMinus } from 'lucide-react';
import RangePagination from '../../components/RangePagination.jsx';
import { useConfirm } from '../../hooks/useConfirm.js';
import { useRangePager } from '../../hooks/useRangePager.js';
import { useBulkSelection } from '../../lib/hooks.js';
import { exportCsv } from '../../lib/exportCsv.js';
import { rangeForPage } from '../../lib/rangePagination.js';

// Lưới 3 cột ở desktop → 12 em/trang là 4 hàng gọn một màn hình;
// giáo viên cần xem nhiều hơn thì chọn 24/48 ở chân trang.
const PAGE_SIZE_OPTIONS = [12, 24, 48];

// Email nội bộ do seed sinh (@…eduplay.local) không hiện/xuất CSV.
const visibleEmail = (email) => {
  const value = String(email || "").trim();
  return /@[^\s@]+\.local$/i.test(value) ? "" : value;
};

export default function ClassStudents({ classId }) {
  const [cls, setCls] = useState(null);
  const [students, setStudents] = useState([]);
  const [total, setTotal] = useState(0);
  const [loadingClass, setLoadingClass] = useState(true);
  const [loadingStudents, setLoadingStudents] = useState(true);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [pageSize, setPageSize] = useState(PAGE_SIZE_OPTIONS[0]);
  const [reloadKey, setReloadKey] = useState(0);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState('');
  const [moveTarget, setMoveTarget] = useState(null);
  const [moveClasses, setMoveClasses] = useState(null);
  const [moveClassId, setMoveClassId] = useState('');
  const [moveError, setMoveError] = useState('');
  const [moving, setMoving] = useState(false);
  const { askConfirm, confirmProps } = useConfirm();
  const sel = useBulkSelection();
  const [bulkRemoving, setBulkRemoving] = useState(false);
  const pager = useRangePager(total, pageSize);
  const requestRef = useRef(0);

  // Đổi lớp → xoá tìm kiếm, về trang 1 (chỉnh ngay trong render theo
  // pattern React khuyến nghị, như usePagedList) và nạp lại thông tin lớp.
  const [prevClassId, setPrevClassId] = useState(classId);
  if (prevClassId !== classId) {
    setPrevClassId(classId);
    setSearch('');
    setDebouncedSearch('');
    pager.setPage(1);
    setLoadingClass(true);
    setLoadingStudents(true);
  }
  useEffect(() => {
    if (!classId) return;
    classService.get(classId)
      .then((clsData) => setCls(clsData))
      .catch((e) => {
        setError('Không thể tải dữ liệu lớp học.');
        console.error(e);
      })
      .finally(() => setLoadingClass(false));
  }, [classId]);

  // Gõ tìm kiếm: chờ 350ms rồi về trang 1 với từ khoá mới (mẫu Permissions).
  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(search.trim());
      pager.setPage(1);
      setLoadingStudents(true);
    }, 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  // Phân trang PHÍA SERVER: server lọc ?q= trên toàn bộ sĩ số thật rồi mới
  // cắt from/to. Bản cũ xin rangeAll() (trần 10 bản ghi) nên lớp đông hơn
  // 10 em bị cắt mất phần còn lại và không có cách chuyển trang.
  useEffect(() => {
    if (!classId) return;
    const requestId = ++requestRef.current;
    classService.getStudents(
      classId,
      rangeForPage(pager.page, pageSize),
      { q: debouncedSearch },
    )
      .then((res) => {
        if (requestRef.current !== requestId) return;
        setStudents(res.items || []);
        setTotal(res.total ?? res.items?.length ?? 0);
        setError('');
      })
      .catch((e) => {
        if (requestRef.current !== requestId) return;
        setError('Không thể tải danh sách học sinh.');
        console.error(e);
      })
      .finally(() => {
        if (requestRef.current === requestId) setLoadingStudents(false);
      });
  }, [classId, pager.page, pageSize, debouncedSearch, reloadKey]);

  function handlePageSizeChange(e) {
    setPageSize(Number(e.target.value) || PAGE_SIZE_OPTIONS[0]);
    pager.setPage(1);
    setLoadingStudents(true);
  }

  // Bọc callback chuyển trang để bật trạng thái tải ngay khi bấm
  // (effect nạp dữ liệu không setState đồng bộ — luật react-hooks).
  const pagerProps = {
    ...pager.props,
    onPrevPage: () => { setLoadingStudents(true); pager.props.onPrevPage(); },
    onNextPage: () => { setLoadingStudents(true); pager.props.onNextPage(); },
    onRangeChange: (from, to, flag) => { setLoadingStudents(true); pager.props.onRangeChange(from, to, flag); },
  };

  function handleRemoveStudent(s) {
    const name = s.displayName || s.name || 'học sinh này';
    askConfirm({
      title: 'Gỡ học sinh khỏi lớp',
      message: `Gỡ ${name} khỏi lớp ${cls?.name || ''}? Tài khoản và bài đã nộp của học sinh vẫn được giữ nguyên.`,
      confirmLabel: 'Gỡ khỏi lớp',
      onConfirm: async () => {
        try {
          await classService.removeStudent(classId, s.id);
          // Gỡ em cuối cùng của trang > 1 → lùi một trang; còn lại nạp lại
          // trang hiện tại để em ở trang sau dồn lên, tổng số cập nhật đúng.
          setLoadingStudents(true);
          if (students.length === 1 && pager.page > 1) pager.setPage(pager.page - 1);
          else setReloadKey((k) => k + 1);
        } catch (e) {
          setError(e?.message || 'Không gỡ được học sinh khỏi lớp.');
          console.error(e);
        }
      },
    });
  }

  // Gỡ hàng loạt học sinh khỏi lớp: MỘT request { ids: [...] } tới
  // DELETE /classes/:id/students/bulk (backend đã có, frontend chưa nối).
  async function handleBulkRemove() {
    if (!sel.count || bulkRemoving) return;
    setBulkRemoving(true);
    try {
      await classService.bulkRemoveStudents(classId, sel.selected);
      sel.clear();
      setLoadingStudents(true);
      setReloadKey((k) => k + 1);
    } catch (e) {
      setError(e?.message || 'Không gỡ được các học sinh đã chọn khỏi lớp.');
    } finally { setBulkRemoving(false); }
  }

  async function openMove(s) {
    setMoveTarget(s);
    // Mặc định chọn LỚP HIỆN TẠI: trước đây mặc định '' (Chưa xếp lớp)
    // và nút Đổi lớp bật ngay khi tải xong nên bấm nhầm là gỡ em khỏi lớp.
    setMoveClassId(String(classId));
    setMoveClasses(null);
    setMoveError('');
    try {
      const list = await classService.list();
      const classes = Array.isArray(list) ? list : [];
      // Lớp hiện tại luôn có mặt để làm lựa chọn mặc định, kể cả khi
      // danh sách API không trả nó (vd lớp đã lưu trữ).
      if (!classes.some((c) => String(c.id) === String(classId))) {
        classes.unshift({ id: classId, name: cls?.name || 'Lớp hiện tại', code: cls?.code, studentCount: cls?.studentCount });
      }
      setMoveClasses(classes);
    } catch (e) {
      // Lỗi tải: giữ moveClasses = null để select + nút Đổi lớp khoá,
      // hiện lỗi ngay trong modal kèm nút thử lại.
      setMoveError(e?.message || 'Không tải được danh sách lớp.');
    }
  }

  // Chỉ được xác nhận khi đã tải xong, không lỗi, và lựa chọn KHÁC lớp
  // hiện tại (chọn lớp khác, hoặc chủ động chọn Chưa xếp lớp = '').
  const moveChanged = String(moveClassId) !== String(classId);
  const canMove = Boolean(moveClasses) && !moveError && !moving && moveChanged;

  async function handleMoveClass() {
    if (!moveTarget || !canMove) return;
    setMoving(true);
    try {
      await userService.update(moveTarget.id, { classId: moveClassId || null });
      setMoveTarget(null);
      setLoadingStudents(true);
      if (students.length === 1 && pager.page > 1) pager.setPage(pager.page - 1);
      else setReloadKey((k) => k + 1);
    } catch (e) {
      setError(e?.message || 'Không đổi được lớp cho học sinh.');
    } finally {
      setMoving(false);
    }
  }

  async function handleExportCsv() {
    if (!total || exporting) return;
    setExporting(true);
    try {
      // Xuất toàn bộ học sinh khớp tìm kiếm, không chỉ trang đang xem.
      const res = await classService.getStudents(
        classId,
        { from: 1, to: total },
        { q: debouncedSearch },
      );
      exportCsv(
        'class-students.csv',
        ['Tên', 'Username', 'Email', 'Vai trò', 'Coin', 'Sao', 'XP'],
        (res.items || []).map((s) => [
          s.displayName || s.name || '',
          s.username || '',
          visibleEmail(s.email),
          s.role || '',
          s.coins ?? '',
          s.stars ?? '',
          s.xp ?? '',
        ]),
      );
    } catch (e) {
      setError(e?.message || 'Không xuất được CSV.');
      console.error(e);
    } finally {
      setExporting(false);
    }
  }

  const initialLoading = loadingClass || (loadingStudents && students.length === 0 && total === 0 && !debouncedSearch);

  return (
    <div className="class-students__block">
      {/* Header */}
      <div className="class-students__layout admin-flex-row">
        <Button
          onClick={() => navigate('/dashboard/classes')}
          className="class-students__button admin-muted-text admin-flex-row"
        >
          <IconBack className="class-students__icon-back" />
          Quay lại
        </Button>
        <div className="class-students__block--2 admin-flex-grow">
          <h1 className="class-students__title admin-flex-row">
            <IconUsers className="class-students__icon-users" />
            {loadingClass ? 'Đang tải...' : cls ? `Học sinh — ${cls.name}` : 'Lớp học'}
          </h1>
          {cls?.schoolYear && (
            <p className="class-students__text admin-muted-text">{cls.schoolYear}</p>
          )}
        </div>
        <div className="class-students__layout--2 admin-flex-row admin-bg-surface admin-accent-surface">
          <Hash className="class-students__hash" />
          {cls?.code ?? '—'}
        </div>
        <Button
          type="button"
          onClick={handleExportCsv}
          disabled={!total || exporting}
          title="Xuất CSV"
          className="class-students__button--2 admin-muted-text admin-paper-surface admin-bg-surface"
        >
          <Download className="class-students__download" />
        </Button>
      </div>

      {/* Error */}
      {error && (
        <div className="class-students__panel admin-bg-surface admin-accent-surface">
          {error}
        </div>
      )}

      {/* Search — giữ ô tìm kiếm khi đang lọc để xoá từ khoá được */}
      {!initialLoading && (total > 0 || search) && (
        <Input variant="search" value={search} onChange={setSearch} placeholder="Tìm học sinh..." className="class-students__search-input" />
      )}

      <BulkDeleteBar count={sel.count} itemLabel="học sinh" deleting={bulkRemoving}
        deleteLabel="Gỡ đã chọn khỏi lớp"
        confirmTitle={`Gỡ ${sel.count} học sinh khỏi lớp`}
        confirmMessage={`Gỡ ${sel.count} học sinh đã chọn khỏi lớp ${cls?.name || ''}? Tài khoản và bài đã nộp của các em vẫn được giữ nguyên.`}
        onDeleteSelected={handleBulkRemove} onClear={sel.clear} />

      {/* Content */}
      {initialLoading ? (
        <Loader label="Đang tải danh sách học sinh..." />
      ) : total === 0 && !debouncedSearch ? (
        <EmptyState icon={<School />} title="Lớp chưa có học sinh nào."
          subtitle={<>Học sinh tham gia bằng mã lớp: <span className="class-students__empty-state">{cls?.code}</span></>} />
      ) : total === 0 ? (
        <EmptyState icon={<Search />} title="Không tìm thấy học sinh phù hợp." />
      ) : (
        <div
          className={`class-students__grid ${loadingStudents ? "class-students__block--3" : ''}`}
          aria-busy={loadingStudents}
        >
          {students.map((s, i) => (
            <div key={s.id || s.uid || i} className="class-students__layout--3 admin-flex-row note-card">
              <Checkbox checked={sel.isSelected(s.id)} onChange={() => sel.toggle(s.id)}
                label="Chọn" />
              {/* Avatar */}
              <div className="class-students__block--4">
                {s.photoURL ? (
                  <img
                    src={s.photoURL}
                    alt={s.displayName || s.name || 'Học sinh'}
                    className="class-students__image admin-outline-button admin-pill"
                  />
                ) : (
                  <div className="class-students__layout--4 admin-flex-row admin-bg-surface admin-accent-surface admin-pill">
                    <CircleUserRound className="class-students__circle-user-round" />
                  </div>
                )}
              </div>
              {/* Info */}
              <div className="class-students__block--5 admin-flex-grow admin-min-width-zero">
                <p className="class-students__text--2">
                  {s.displayName || s.name || 'Chưa có tên'}
                </p>
                {visibleEmail(s.email) && (
                  <p className="class-students__text--3 admin-muted-text admin-flex-row">
                    <IconMail className="class-students__icon-mail" />
                    {visibleEmail(s.email)}
                  </p>
                )}
              </div>
              <Button
                onClick={() => openMove(s)}
                title="Đổi lớp"
                aria-label={`Đổi lớp cho ${s.displayName || s.name || 'học sinh'}`}
                className="class-students__move-button admin-muted-text admin-flex-row admin-pill"
              >
                <ArrowRightLeft className="class-students__move-icon" /> Đổi lớp
              </Button>
              {/* Gỡ khỏi lớp — server chỉ cho giáo viên của lớp hoặc admin */}
              <Button
                onClick={() => handleRemoveStudent(s)}
                title="Gỡ khỏi lớp"
                aria-label={`Gỡ ${s.displayName || s.name || 'học sinh'} khỏi lớp`}
                className="class-students__button--3 admin-muted-text admin-flex-row admin-pill"
              >
                <UserMinus className="class-students__user-minus" />
              </Button>
            </div>
          ))}
        </div>
      )}

      {/* Phân trang + chọn số học sinh mỗi trang */}
      {!initialLoading && total > 0 && (
        <div className="class-students__layout--5 admin-flex-row">
          <label className="class-students__label admin-muted-text admin-flex-row">
            Hiển thị
            <Select variant="plain" eventChange
              value={pageSize}
              onChange={handlePageSizeChange}
              aria-label="Số học sinh mỗi trang"
              className="class-students__select admin-paper-surface admin-bg-surface"
            >
              {PAGE_SIZE_OPTIONS.map((n) => (
                <option key={n} value={n}>{n} học sinh / trang</option>
              ))}
            </Select>
          </label>
          <RangePagination {...pagerProps} disabled={loadingStudents} />
        </div>
      )}

      {moveTarget && (
        <Modal onClose={() => !moving && setMoveTarget(null)}>
          <div className="class-students__move-modal">
            <h2 className="class-students__move-title">Đổi lớp cho {moveTarget.displayName || moveTarget.name}</h2>
            <p className="class-students__move-text admin-muted-text">
              Lớp hiện tại: {cls?.name || '—'}. Chọn lớp mới hoặc để chưa xếp lớp.
            </p>
            <Select variant="plain" eventChange value={moveClassId} disabled={!moveClasses || moving}
              onChange={(e) => setMoveClassId(e.target.value)} aria-label="Lớp mới"
              className="class-students__move-select admin-paper-surface admin-bg-surface">
              {!moveClasses && (
                <option value={classId}>{moveError ? `${cls?.name || 'Lớp hiện tại'} (lớp hiện tại)` : 'Đang tải danh sách lớp…'}</option>
              )}
              {moveClasses && <option value="">Chưa xếp lớp</option>}
              {(moveClasses || []).map((c) => (
                <option key={c.id} value={c.id}>{c.name}{String(c.id) === String(classId) ? ' (lớp hiện tại)' : ''}{c.code && c.code !== c.name ? ` · ${c.code}` : ''}{typeof c.studentCount === 'number' ? ` · ${c.studentCount} HS` : ''}</option>
              ))}
            </Select>
            {moveError && (
              <p className="class-students__move-text admin-muted-text" role="alert">
                {moveError} Chưa đổi lớp được — bấm Thử lại hoặc Huỷ.
              </p>
            )}
            <div className="class-students__move-actions admin-flex-row">
              <Button variant="ghost" type="button" disabled={moving} onClick={() => setMoveTarget(null)}>Huỷ</Button>
              {moveError && (
                <Button variant="ghost" type="button" disabled={moving} onClick={() => openMove(moveTarget)}>Thử lại</Button>
              )}
              <Button variant="primary" type="button" disabled={!canMove} onClick={handleMoveClass}>
                {moving ? 'Đang đổi…' : 'Đổi lớp'}
              </Button>
            </div>
          </div>
        </Modal>
      )}
      <ConfirmModal {...confirmProps} />
    </div>
  );
}
