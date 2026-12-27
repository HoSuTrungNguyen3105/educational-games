// PermissionManagement.jsx — trang /dashboard/permissions "Quyền hạn" theo mẫu bảng HiWeb.
//
// Nguồn dữ liệu: GET /api/permissions (phân trang + keyword phía server, seed từ
// danh mục quyền trong config/roles.js). Admin tạo/cập nhật quyền tại đây;
// cấp/thu quyền cho vai trò làm tại trang "Vai trò" (/dashboard/roles).
//   · Bấm dòng mở modal chi tiết (?m=permDetail&perm=<slug> qua useModalParam).
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { permissionService } from "../../services/api.js";
import { navigate } from "../../lib/router.js";
import { useModalParam } from "../../hooks/useModalParam.js";
import { ErrorState, GridCard, IconClose, Loader, ManagementHeader, Modal, Select, tableWrapClass, useViewMode, ViewToggle, Button, Input } from "../../components/ui";
import RangePagination from "../../components/RangePagination.jsx";
import { rangeForPage } from "../../lib/rangePagination.js";
import { Download, Eye, Filter, Pencil, Plus } from "lucide-react";

const PER_PAGE = 10;

const EMPTY_FILTERS = { id: "", slug: "", name_vi: "", name_en: "", module: "all" };

export default function PermissionManagement({ user, showToast }) {
  const isAdmin = user?.role === "admin";
  const canView = isAdmin || user?.role === "teacher";
  const modalParam = useModalParam();
  const [mode, setMode] = useViewMode("admin-permissions-list", "grid");

  const [rows, setRows] = useState(null);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);
  const [keyword, setKeyword] = useState("");
  const [debouncedKeyword, setDebouncedKeyword] = useState("");
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [error, setError] = useState(null);
  const [detail, setDetail] = useState(null);
  const [form, setForm] = useState(null); // null | { mode: "create"|"edit", id?, slug, name_vi, name_en, module }
  const [formError, setFormError] = useState("");
  const [savingForm, setSavingForm] = useState(false);

  const openCreate = () => {
    setFormError("");
    setForm({ mode: "create", slug: "", name_vi: "", name_en: "", module: "" });
  };
  const openEdit = (perm) => {
    setFormError("");
    setForm({
      mode: "edit", id: perm.id, slug: perm.slug || "",
      name_vi: perm.name_vi || "", name_en: perm.name_en || "", module: perm.module || "",
    });
  };
  const closeForm = () => { if (!savingForm) { setForm(null); setFormError(""); } };
  const setFormField = (key, value) => setForm((f) => (f ? { ...f, [key]: value } : f));

  const submitForm = async (e) => {
    e.preventDefault();
    if (!form || savingForm) return;
    const payload = {
      slug: form.slug.trim().toLowerCase(),
      name_vi: form.name_vi.trim(),
      name_en: form.name_en.trim(),
      module: form.module.trim().toLowerCase(),
    };
    if (form.mode === "create" && !/^[a-z][a-z0-9_-]*(\.[a-z][a-z0-9_-]*)*$/.test(payload.slug)) {
      setFormError("Slug không hợp lệ: chữ thường, số, _ - và dấu chấm (vd avatar_anos.view).");
      return;
    }
    if (!payload.name_vi || !payload.name_en) {
      setFormError("Tên Việt và Tên Anh là bắt buộc.");
      return;
    }
    if (!/^[a-z][a-z0-9_-]*$/.test(payload.module)) {
      setFormError("Mô-đun không hợp lệ: chữ thường, số, _ - (vd avatar_anos).");
      return;
    }
    setSavingForm(true);
    setFormError("");
    try {
      if (form.mode === "create") {
        const created = await permissionService.createPermission(payload);
        showToast?.(`Đã tạo quyền ${created?.slug || payload.slug}`, "success");
        setForm(null);
        setKeyword(created?.slug || payload.slug);
        setPage(1);
      } else {
        const updated = await permissionService.updatePermission(form.id, payload);
        showToast?.(`Đã cập nhật quyền ${updated?.slug || payload.slug}`, "success");
        setForm(null);
        setDetail((d) => (d && d.id === form.id ? { ...d, ...updated } : d));
        load();
      }
    } catch (err) {
      setFormError(err?.data?.msg || err?.message || "Không lưu được quyền hạn");
    } finally {
      setSavingForm(false);
    }
  };

  const load = useCallback(() => {
    setError(null);
    permissionService.permissionsPaged({ ...rangeForPage(page, PER_PAGE), keyword: debouncedKeyword })
      .then((res) => {
        setRows(res?.data || []);
        setPagination(res?.pagination || null);
      })
      .catch((e) => setError(e.message));
  }, [page, debouncedKeyword]);

  useEffect(() => {
    const t = setTimeout(load, 0);
    return () => clearTimeout(t);
  }, [load]);

  useEffect(() => {
    const t = setTimeout(() => {
      setPage(1);
      setDebouncedKeyword(keyword.trim());
    }, 350);
    return () => clearTimeout(t);
  }, [keyword]);

  const setFilter = (key, value) => setFilters((f) => ({ ...f, [key]: value }));

  const moduleOptions = useMemo(() => {
    const set = new Set((rows || []).map((r) => r.module).filter(Boolean));
    return [
      { value: "all", label: "Tất cả mô-đun" },
      ...[...set].sort((a, b) => a.localeCompare(b)).map((m) => ({ value: m, label: m })),
    ];
  }, [rows]);

  const filtered = useMemo(() => {
    return (rows || []).filter((r) => {
      if (filters.id && !String(r.id).includes(filters.id.trim())) return false;
      for (const key of ["slug", "name_vi", "name_en"]) {
        const q = filters[key].trim().toLowerCase();
        if (q && !String(r[key] || "").toLowerCase().includes(q)) return false;
      }
      if (filters.module !== "all" && r.module !== filters.module) return false;
      return true;
    });
  }, [rows, filters]);

  const totalItems = pagination?.total ?? 0;
  const totalPages = pagination?.total_pages ?? 1;
  const pageRange = rangeForPage(page, PER_PAGE);
  const fromRecord = totalItems === 0 ? 1 : pageRange.from;
  const toRecord = Math.min(pageRange.to, totalItems);
  const changeRange = (from) => setPage(Math.max(1, Math.min(totalPages, Math.ceil((Number(from) || 1) / PER_PAGE))));
  const prevPage = () => setPage((p) => Math.max(1, p - 1));
  const nextPage = () => setPage((p) => Math.min(totalPages, p + 1));

  // ── Modal chi tiết (?m=permDetail&perm=<slug>) ────────────────────────
  const openDetail = (perm) => {
    setDetail(perm);
    modalParam.open("permDetail", { perm: perm.slug });
  };
  const closeDetail = () => {
    setDetail(null);
    modalParam.close("permDetail");
  };

  const restoredRef = useRef(false);
  useEffect(() => {
    const t = setTimeout(async () => {
      if (restoredRef.current || rows === null || modalParam.modal !== "permDetail") return;
      restoredRef.current = true;
      const slug = modalParam.params.get("perm");
      if (!slug) return;
      const found = (rows || []).find((r) => r.slug === slug);
      if (found) { setDetail(found); return; }
      try {
        const res = await permissionService.permissionsPaged({ from: 1, to: 20, keyword: slug });
        const match = (res?.data || []).find((r) => r.slug === slug);
        if (match) setDetail(match);
      } catch { /* không chặn trang */ }
    }, 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows]);

  useEffect(() => {
    const t = setTimeout(() => {
      if (modalParam.modal !== "permDetail" && detail) setDetail(null);
    }, 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [modalParam.modal]);

  const exportCsv = () => {
    const head = ["ID", "Slug", "Tên Việt", "Tên Anh", "Mô-đun", "Ngày tạo", "Cập nhật"];
    const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const lines = filtered.map((r) => [r.id, r.slug, r.name_vi, r.name_en, r.module, r.created_at, r.updated_at].map(esc).join(","));
    const blob = new Blob(["\uFEFF" + [head.map(esc).join(","), ...lines].join("\r\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "permissions.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!canView) {
    return (
      <div>
        <ManagementHeader subtitle="Hệ thống" title="Quyền hạn" />
        <div className="permission__text admin-muted-text note-card">
          Trang này chỉ dành cho tài khoản <span className="permission__text--2">admin</span> / <span className="permission__text--2">teacher</span>.
        </div>
      </div>
    );
  }

  const filterActive = keyword || Object.entries(filters).some(([k, v]) => (k === "module" ? v !== "all" : v));
  const clearFilters = () => { setKeyword(""); setFilters(EMPTY_FILTERS); setPage(1); };
  const cellInput = "permission__cell-input admin-paper-surface admin-bg-surface";

  return (
    <div className="permission__block">
      <div className="edu-page-head-row">
        <ManagementHeader subtitle="Hệ thống" title="Quyền hạn" />
        <div className="edu-page-title__actions">
          {isAdmin && (
            <Button variant="primary" onClick={openCreate} className="permission__primary-button admin-flex-row">
              <Plus className="permission__plus" />
              Tạo Quyền hạn
            </Button>
          )}
          <Input variant="search" value={keyword} onChange={setKeyword} placeholder="Tìm quyền hạn" className="permission__search-input" />
          <Button
            type="button"
            onClick={exportCsv}
            disabled={!filtered.length}
            title="Xuất CSV"
            className="permission__button admin-muted-text admin-paper-surface admin-bg-surface"
          >
            <Download className="permission__download" />
          </Button>
          <Button
            type="button"
            onClick={clearFilters}
            disabled={!filterActive}
            title="Xoá bộ lọc"
            className="permission__button--2 admin-muted-text admin-paper-surface admin-bg-surface"
          >
            <Filter className="permission__filter" />
          </Button>
          <ViewToggle mode={mode} onChange={setMode} />
          <RangePagination
            fromRecord={fromRecord}
            toRecord={toRecord}
            totalItems={totalItems}
            onRangeChange={changeRange}
            onPrevPage={prevPage}
            onNextPage={nextPage}
            disabled={totalItems === 0}
          />
        </div>
      </div>

      {/* <p className="note-card p-3 text-xs leading-relaxed text-[#8A7C63] font-body">
        Danh mục quyền do <span className="font-semibold text-ink">hệ thống định nghĩa sẵn</span> — trang này
        chỉ để xem và tra cứu, không thêm/sửa/xóa quyền tại đây. Muốn cấp hoặc thu quyền cho từng vai trò,
        dùng trang{" "}
        <Button type="button" onClick={() => navigate("/dashboard/roles")} className="font-semibold text-teal hover:underline">
          Vai trò
        </Button>
        (mở "Ma trận quyền" từ cột Số quyền).
      </p> */}

      {error && rows === null ? (
        <ErrorState subtitle={error} onRetry={load} />
      ) : rows === null ? (
        <Loader label="Đang tải quyền hạn..." />
      ) : filtered.length === 0 ? (
        <div className="permission__text--3 admin-muted-text note-card">
          Không có quyền hạn nào khớp bộ lọc.
        </div>
      ) : (
        <>
          <div className={`permission__block--2 note-card ${tableWrapClass(mode)}`}>
            <table className="permission__table">
              <thead>
                <tr className="permission__table-row admin-muted-text">
                  <th className="permission__header-cell">ID</th>
                  <th className="permission__header-cell--2">Slug</th>
                  <th className="permission__header-cell--3">Tên Việt</th>
                  <th className="permission__header-cell--3">Tên Anh</th>
                  <th className="permission__header-cell--4">Mô-đun</th>
                  <th className="permission__header-cell--4">Ngày tạo</th>
                  <th className="permission__header-cell--4">Cập nhật</th>
                  {isAdmin && <th className="permission__header-cell--5">Thao tác</th>}
                </tr>
                <tr className="permission__table-row--2">
                  <td className="permission__cell">
                    <Input variant="plain" eventChange className={cellInput} placeholder="Tìm kiếm" value={filters.id} onChange={(e) => setFilter("id", e.target.value)} />
                  </td>
                  <td className="permission__cell--2">
                    <Input variant="plain" eventChange className={cellInput} placeholder="Tìm kiếm" value={filters.slug} onChange={(e) => setFilter("slug", e.target.value)} />
                  </td>
                  <td className="permission__cell--2">
                    <Input variant="plain" eventChange className={cellInput} placeholder="Tìm kiếm" value={filters.name_vi} onChange={(e) => setFilter("name_vi", e.target.value)} />
                  </td>
                  <td className="permission__cell--2">
                    <Input variant="plain" eventChange className={cellInput} placeholder="Tìm kiếm" value={filters.name_en} onChange={(e) => setFilter("name_en", e.target.value)} />
                  </td>
                  <td className="permission__cell--3">
                    <Select className={cellInput} value={filters.module} onChange={(v) => setFilter("module", v)} options={moduleOptions} />
                  </td>
                  <td className="permission__cell--3" />
                  <td className="permission__cell--3" />
                  {isAdmin && <td className="permission__cell--3" />}
                </tr>
              </thead>
              <tbody>
                {filtered.map((r) => (
                  <tr key={r.slug} className="permission__table-row--3" onClick={() => openDetail(r)}>
                    <td className="permission__cell--4">{r.id}</td>
                    <td className="permission__cell--5" title={r.slug}>{r.slug}</td>
                    <td className="permission__cell--6" title={r.name_vi}>{r.name_vi}</td>
                    <td className="permission__cell--7 admin-muted-text" title={r.name_en}>{r.name_en}</td>
                    <td className="permission__cell--8 admin-muted-text" title={r.module}>{r.module}</td>
                    <td className="permission__cell--9 admin-muted-text">{r.created_at}</td>
                    <td className="permission__cell--9 admin-muted-text">{r.updated_at}</td>
                    {isAdmin && (
                      <td className="permission__cell--10">
                        <Button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); openEdit(r); }}
                          className="permission__button--3 admin-paper-surface admin-bg-surface"
                        >
                          <Pencil className="permission__pencil" /> Cập nhật
                        </Button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className={`edu-management-grid ${mode === "list" ? "permission__block--3 is-hidden-on-desktop" : ""}`}>
            {filtered.map((r) => (
              <GridCard
                key={r.slug}
                title={r.name_vi}
                badge={{ label: r.module, tone: "blue" }}
                mono={r.slug}
                description={r.name_en || undefined}
                meta={`Cập nhật: ${r.updated_at}`}
                footerActions={[
                  { label: "Chi tiết", icon: <Eye />, onClick: () => openDetail(r), tone: "blue" },
                  ...(isAdmin ? [{ label: "Cập nhật", icon: <Pencil />, onClick: () => openEdit(r), tone: "green" }] : []),
                ]}
              />
            ))}
          </div>
        </>
      )}

      {detail && (
        <Modal onClose={closeDetail} contentStyle={{ maxWidth: "min(560px, 95vw)" }}>
          <div className="permission__layout admin-flex-row">
            <div>
              <h3 className="permission__subsection-title">{detail.name_vi}</h3>
              <p className="permission__text--4">{detail.slug}</p>
            </div>
            <Button type="button" onClick={closeDetail} title="Đóng" className="permission__button--4 admin-muted-text">
              <IconClose className="permission__icon-close" />
            </Button>
          </div>

          <div className="permission__grid">
            <div>
              <p className="permission__text--5 admin-muted-text">ID</p>
              <p className="permission__text--6">{detail.id}</p>
            </div>
            <div>
              <p className="permission__text--5 admin-muted-text">Mô-đun</p>
              <p className="permission__text--6">{detail.module}</p>
            </div>
            <div>
              <p className="permission__text--5 admin-muted-text">Tên Việt</p>
              <p className="permission__text--7">{detail.name_vi}</p>
            </div>
            <div>
              <p className="permission__text--5 admin-muted-text">Tên Anh</p>
              <p className="permission__text--7">{detail.name_en}</p>
            </div>
            <div>
              <p className="permission__text--5 admin-muted-text">Ngày tạo</p>
              <p className="permission__text--7">{detail.created_at}</p>
            </div>
            <div>
              <p className="permission__text--5 admin-muted-text">Cập nhật</p>
              <p className="permission__text--7">{detail.updated_at}</p>
            </div>
          </div>

          <div className="permission__layout--2 admin-flex-row">
            <Button variant="ghost" onClick={closeDetail}>Đóng</Button>
            {isAdmin && (
              <Button variant="primary" onClick={() => openEdit(detail)} className="permission__primary-button--2">
                <Pencil className="permission__pencil--2" /> Cập nhật
              </Button>
            )}
          </div>
        </Modal>
      )}

      {form && (
        <Modal onClose={closeForm} contentStyle={{ maxWidth: "min(560px, 95vw)" }}>
          <form onSubmit={submitForm}>
            <div className="permission__layout admin-flex-row">
              <div>
                <h3 className="permission__subsection-title">
                  {form.mode === "create" ? "Tạo Quyền hạn" : "Cập nhật Quyền hạn"}
                </h3>
                <p className="permission__text--8 admin-muted-text">
                  {form.mode === "create"
                    ? "Quyền mới vào catalog thật; cấp cho vai trò ở trang Vai trò."
                    : "Slug giữ nguyên để không mất quyền đã cấp cho vai trò."}
                </p>
              </div>
              <Button type="button" onClick={closeForm} title="Đóng" className="permission__button--4 admin-muted-text">
                <IconClose className="permission__icon-close" />
              </Button>
            </div>

            <div className="permission__grid--2">
              <label className="permission__label">
                Slug quyền *
                <Input variant="plain" eventChange
                  className={cellInput}
                  value={form.slug}
                  onChange={(e) => setFormField("slug", e.target.value)}
                  placeholder="avatar_anos.view"
                  disabled={form.mode === "edit"}
                  required
                />
              </label>
              <label className="permission__label">
                Tên Việt *
                <Input variant="plain" eventChange
                  className={cellInput}
                  value={form.name_vi}
                  onChange={(e) => setFormField("name_vi", e.target.value)}
                  placeholder="Avatar Anos - Xem"
                  required
                />
              </label>
              <label className="permission__label">
                Tên Anh *
                <Input variant="plain" eventChange
                  className={cellInput}
                  value={form.name_en}
                  onChange={(e) => setFormField("name_en", e.target.value)}
                  placeholder="Anos avatar - View"
                  required
                />
              </label>
              <label className="permission__label">
                Mô-đun *
                <Input variant="plain" eventChange
                  className={cellInput}
                  value={form.module}
                  onChange={(e) => setFormField("module", e.target.value)}
                  placeholder="avatar_anos"
                  list="permission-module-options"
                  required
                />
                <datalist id="permission-module-options">
                  {moduleOptions.filter((o) => o.value !== "all").map((o) => (
                    <option key={o.value} value={o.value} />
                  ))}
                </datalist>
              </label>
              {formError && (
                <p className="permission__badge admin-border-danger admin-bg-surface admin-accent-surface">{formError}</p>
              )}
            </div>

            <div className="permission__layout--2 admin-flex-row">
              <Button variant="ghost" type="button" onClick={closeForm}>Huỷ</Button>
              <Button variant="primary" type="submit" disabled={savingForm}>
                {savingForm ? "Đang lưu..." : form.mode === "create" ? "Tạo Quyền hạn" : "Cập nhật"}
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
