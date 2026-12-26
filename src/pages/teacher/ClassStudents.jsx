import { useState, useEffect, useRef } from 'react';
import { classService } from '../../services/api.js';
import { navigate } from '../../lib/router.js';
import { CircleUserRound, Download, Hash, School, Search, UserMinus } from 'lucide-react';
import { ConfirmModal, EmptyState, IconBack, IconMail, IconUsers, Loader, SearchInput } from '../../components/ui';
import RangePagination from '../../components/RangePagination.jsx';
import { useConfirm } from '../../hooks/useConfirm.js';
import { useRangePager } from '../../hooks/useRangePager.js';
import { exportCsv } from '../../lib/exportCsv.js';
import { rangeForPage } from '../../lib/rangePagination.js';

// Lưới 3 cột ở desktop → 12 em/trang là 4 hàng gọn một màn hình;
// giáo viên cần xem nhiều hơn thì chọn 24/48 ở chân trang.
const PAGE_SIZE_OPTIONS = [12, 24, 48];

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
  const { askConfirm, confirmProps } = useConfirm();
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
          s.email || '',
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
    <div className="edu-space-y-6">
      {/* Header */}
      <div className="edu-flex edu-flex-wrap edu-items-center edu-gap-4">
        <button
          onClick={() => navigate('/dashboard/classes')}
          className="edu-flex edu-items-center edu-gap-1-5 edu-text-sm edu-font-body edu-text-ink-50 edu-hover-text-gold edu-transition"
        >
          <IconBack className="edu-w-4 edu-h-4" />
          Quay lại
        </button>
        <div className="edu-flex-1 edu-min-w-12rem">
          <h1 className="edu-font-display edu-text-2xl edu-text-ink edu-flex edu-items-center edu-gap-2">
            <IconUsers className="edu-w-6 edu-h-6 edu-text-gold" />
            {loadingClass ? 'Đang tải...' : cls ? `Học sinh — ${cls.name}` : 'Lớp học'}
          </h1>
          {cls?.schoolYear && (
            <p className="edu-text-xs edu-font-body edu-text-ink-40 edu-mt-0-5-f8e47d">{cls.schoolYear}</p>
          )}
        </div>
        <div className="edu-flex edu-items-center edu-gap-2 edu-px-3 edu-py-1-5 edu-rounded-xl edu-bg-gold-10 edu-text-gold edu-text-sm edu-font-mono">
          <Hash className="edu-w-3-5 edu-h-3-5" />
          {cls?.code ?? '—'}
        </div>
        <button
          type="button"
          onClick={handleExportCsv}
          disabled={!total || exporting}
          title="Xuất CSV"
          className="edu-w-9 edu-h-9 edu-rounded-lg edu-border edu-border-ink-15 edu-bg-paper edu-inline-flex edu-items-center edu-justify-center edu-text-ink-60 edu-hover-text-teal edu-disabled-opacity-40 edu-transition"
        >
          <Download className="edu-w-4 edu-h-4" />
        </button>
      </div>

      {/* Error */}
      {error && (
        <div className="edu-p-4 edu-rounded-xl edu-bg-red-50 edu-text-red-600 edu-text-sm edu-font-body">
          {error}
        </div>
      )}

      {/* Search — giữ ô tìm kiếm khi đang lọc để xoá từ khoá được */}
      {!initialLoading && (total > 0 || search) && (
        <SearchInput value={search} onChange={setSearch} placeholder="Tìm học sinh..." className="edu-max-w-sm" />
      )}

      {/* Content */}
      {initialLoading ? (
        <Loader label="Đang tải danh sách học sinh..." />
      ) : total === 0 && !debouncedSearch ? (
        <EmptyState icon={<School />} title="Lớp chưa có học sinh nào."
          subtitle={<>Học sinh tham gia bằng mã lớp: <span className="edu-font-mono edu-text-gold">{cls?.code}</span></>} />
      ) : total === 0 ? (
        <EmptyState icon={<Search />} title="Không tìm thấy học sinh phù hợp." />
      ) : (
        <div
          className={`edu-grid edu-grid-cols-1 edu-sm-grid-cols-2 edu-lg-grid-cols-3 edu-gap-4 edu-transition-opacity ${loadingStudents ? "edu-opacity-50 edu-pointer-events-none" : ''}`}
          aria-busy={loadingStudents}
        >
          {students.map((s, i) => (
            <div key={s.id || s.uid || i} className="note-card edu-p-4 edu-flex edu-items-center edu-gap-4">
              {/* Avatar */}
              <div className="edu-flex-shrink-0">
                {s.photoURL ? (
                  <img
                    src={s.photoURL}
                    alt={s.displayName || s.name || 'Học sinh'}
                    className="edu-w-10 edu-h-10 edu-rounded-full edu-object-cover edu-border-2 edu-border-gold-20"
                  />
                ) : (
                  <div className="edu-w-10 edu-h-10 edu-rounded-full edu-bg-gold-10 edu-flex edu-items-center edu-justify-center">
                    <CircleUserRound className="edu-w-6 edu-h-6 edu-text-gold-60" />
                  </div>
                )}
              </div>
              {/* Info */}
              <div className="edu-flex-1 edu-min-w-0-179d12">
                <p className="edu-font-body edu-font-semibold edu-text-ink edu-truncate">
                  {s.displayName || s.name || 'Chưa có tên'}
                </p>
                {s.email && (
                  <p className="edu-flex edu-items-center edu-gap-1 edu-text-xs edu-font-body edu-text-ink-40 edu-mt-0-5-f8e47d edu-truncate">
                    <IconMail className="edu-w-3 edu-h-3 edu-flex-shrink-0" />
                    {s.email}
                  </p>
                )}
              </div>
              {/* Gỡ khỏi lớp — server chỉ cho giáo viên của lớp hoặc admin */}
              <button
                onClick={() => handleRemoveStudent(s)}
                title="Gỡ khỏi lớp"
                aria-label={`Gỡ ${s.displayName || s.name || 'học sinh'} khỏi lớp`}
                className="edu-flex-shrink-0 edu-w-8 edu-h-8 edu-rounded-full edu-flex edu-items-center edu-justify-center edu-text-ink-30 edu-hover-text-red-500 edu-hover-bg-red-50 edu-transition"
              >
                <UserMinus className="edu-w-4 edu-h-4" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Phân trang + chọn số học sinh mỗi trang */}
      {!initialLoading && total > 0 && (
        <div className="edu-flex edu-flex-wrap edu-items-center edu-justify-between edu-gap-3">
          <label className="edu-flex edu-items-center edu-gap-2 edu-text-sm edu-font-body edu-text-ink-60">
            Hiển thị
            <select
              value={pageSize}
              onChange={handlePageSizeChange}
              aria-label="Số học sinh mỗi trang"
              className="edu-rounded-lg edu-border edu-border-ink-15 edu-bg-paper edu-px-2 edu-py-1-5 edu-text-sm edu-font-body edu-text-ink"
            >
              {PAGE_SIZE_OPTIONS.map((n) => (
                <option key={n} value={n}>{n} học sinh / trang</option>
              ))}
            </select>
          </label>
          <RangePagination {...pagerProps} disabled={loadingStudents} />
        </div>
      )}

      <ConfirmModal {...confirmProps} />
    </div>
  );
}
