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
import {
  ErrorState,
  GhostButton,
  GridCard,
  IconClose,
  Loader,
  ManagementHeader,
  Modal,
  PrimaryButton,
  SearchInput,
  Select,
  tableWrapClass,
  useViewMode,
  ViewToggle,
} from "../../components/ui";
import RangePagination from "../../components/RangePagination.jsx";
import { rangeForPage } from "../../lib/rangePagination.js";
import { Download, Eye, Filter, Pencil, Plus, Wand2 } from "lucide-react";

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
  const [seeding, setSeeding] = useState(false);
  const [form, setForm] = useState(null); // null | { mode: "create"|"edit", id?, slug, name_vi, name_en, module }
  const [formError, setFormError] = useState("");
  const [savingForm, setSavingForm] = useState(false);

  // POST /api/permissions/all — seed các quyền `<module>_all` còn thiếu.
  const seedAll = async () => {
    setSeeding(true);
    try {
      const res = await permissionService.createAllPermissions();
      showToast?.(`Đã có ${res?.seeded ?? 0}/${res?.total ?? 0} quyền toàn truy cập (_all)`, "success");
      load();
    } catch (e) {
      showToast?.(e.message || "Không tạo được quyền _all", "error");
    } finally {
      setSeeding(false);
    }
  };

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
        <div className="note-card p-6 text-sm text-[#8A7C63] font-body">
          Trang này chỉ dành cho tài khoản <span className="font-mono text-ink">admin</span> / <span className="font-mono text-ink">teacher</span>.
        </div>
      </div>
    );
  }

  const filterActive = keyword || Object.entries(filters).some(([k, v]) => (k === "module" ? v !== "all" : v));
  const clearFilters = () => { setKeyword(""); setFilters(EMPTY_FILTERS); setPage(1); };
  const cellInput = "w-full rounded-lg border border-ink/15 bg-paper px-2.5 py-1.5 text-xs font-body outline-none focus:border-teal";

  return (
    <div className="space-y-4">
      <div className="edu-page-head-row">
        <ManagementHeader subtitle="Hệ thống" title="Quyền hạn" />
        <div className="edu-page-title__actions">
          {isAdmin && (
            <PrimaryButton onClick={openCreate} className="!px-4 !py-2 text-sm flex items-center gap-1.5">
              <Plus className="w-4 h-4" />
              Tạo Quyền hạn
            </PrimaryButton>
          )}
          <SearchInput value={keyword} onChange={setKeyword} placeholder="Tìm quyền hạn" className="w-48" />
          {/* {isAdmin && (
            <PrimaryButton onClick={seedAll} disabled={seeding} className="!px-4 !py-2 text-sm flex items-center gap-1.5" title="Tạo các quyền <module>_all (toàn quyền, chỉ admin tổng có)">
              <Wand2 className="w-4 h-4" />
              {seeding ? "Đang tạo..." : "Tạo quyền _all"}
            </PrimaryButton>
          )} */}
          <button
            type="button"
            onClick={exportCsv}
            disabled={!filtered.length}
            title="Xuất CSV"
            className="w-9 h-9 rounded-lg border border-ink/15 bg-paper inline-flex items-center justify-center text-ink/60 hover:text-teal disabled:opacity-40 transition"
          >
            <Download className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={clearFilters}
            disabled={!filterActive}
            title="Xoá bộ lọc"
            className="w-9 h-9 rounded-lg border border-ink/15 bg-paper inline-flex items-center justify-center text-ink/60 hover:text-ticket disabled:opacity-40 transition"
          >
            <Filter className="w-4 h-4" />
          </button>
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
        <button type="button" onClick={() => navigate("/dashboard/roles")} className="font-semibold text-teal hover:underline">
          Vai trò
        </button>
        (mở "Ma trận quyền" từ cột Số quyền).
      </p> */}

      {error && rows === null ? (
        <ErrorState subtitle={error} onRetry={load} />
      ) : rows === null ? (
        <Loader label="Đang tải quyền hạn..." />
      ) : filtered.length === 0 ? (
        <div className="note-card py-14 text-center text-sm text-[#8A7C63] font-body">
          Không có quyền hạn nào khớp bộ lọc.
        </div>
      ) : (
        <>
          <div className={`note-card overflow-x-auto ${tableWrapClass(mode)}`}>
            <table className="w-full min-w-[1060px]">
              <thead>
                <tr className="text-left text-[#8A7C63] font-mono text-[11px] uppercase border-b border-ink/10">
                  <th className="py-2.5 pl-4 pr-3 font-medium w-20">ID</th>
                  <th className="py-2.5 pr-3 font-medium w-56">Slug</th>
                  <th className="py-2.5 pr-3 font-medium">Tên Việt</th>
                  <th className="py-2.5 pr-3 font-medium">Tên Anh</th>
                  <th className="py-2.5 px-3 font-medium w-40">Mô-đun</th>
                  <th className="py-2.5 px-3 font-medium w-40">Ngày tạo</th>
                  <th className="py-2.5 px-3 font-medium w-40">Cập nhật</th>
                  {isAdmin && <th className="py-2.5 px-3 font-medium w-28">Thao tác</th>}
                </tr>
                <tr className="border-b border-ink/10">
                  <td className="py-2 pl-4 pr-3">
                    <input className={cellInput} placeholder="Tìm kiếm" value={filters.id} onChange={(e) => setFilter("id", e.target.value)} />
                  </td>
                  <td className="py-2 pr-3">
                    <input className={cellInput} placeholder="Tìm kiếm" value={filters.slug} onChange={(e) => setFilter("slug", e.target.value)} />
                  </td>
                  <td className="py-2 pr-3">
                    <input className={cellInput} placeholder="Tìm kiếm" value={filters.name_vi} onChange={(e) => setFilter("name_vi", e.target.value)} />
                  </td>
                  <td className="py-2 pr-3">
                    <input className={cellInput} placeholder="Tìm kiếm" value={filters.name_en} onChange={(e) => setFilter("name_en", e.target.value)} />
                  </td>
                  <td className="py-2 px-3">
                    <Select className={cellInput} value={filters.module} onChange={(v) => setFilter("module", v)} options={moduleOptions} />
                  </td>
                  <td className="py-2 px-3" />
                  <td className="py-2 px-3" />
                  {isAdmin && <td className="py-2 px-3" />}
                </tr>
              </thead>
              <tbody>
                {filtered.map((r) => (
                  <tr key={r.slug} className="border-b border-ink/5 last:border-0 hover:bg-ink/[0.02] cursor-pointer" onClick={() => openDetail(r)}>
                    <td className="py-3 pl-4 pr-3 text-xs font-mono text-ink">{r.id}</td>
                    <td className="py-3 pr-3 text-xs font-mono text-teal truncate" title={r.slug}>{r.slug}</td>
                    <td className="py-3 pr-3 text-sm font-body text-ink max-w-[240px] truncate" title={r.name_vi}>{r.name_vi}</td>
                    <td className="py-3 pr-3 text-sm font-body text-ink/70 max-w-[240px] truncate" title={r.name_en}>{r.name_en}</td>
                    <td className="py-3 px-3 text-xs font-mono text-ink/60 truncate" title={r.module}>{r.module}</td>
                    <td className="py-3 px-3 text-xs text-[#8A7C63] font-body whitespace-nowrap">{r.created_at}</td>
                    <td className="py-3 px-3 text-xs text-[#8A7C63] font-body whitespace-nowrap">{r.updated_at}</td>
                    {isAdmin && (
                      <td className="py-3 px-3">
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); openEdit(r); }}
                          className="inline-flex items-center gap-1 rounded-lg border border-ink/15 bg-paper px-2.5 py-1.5 text-xs font-semibold text-teal hover:border-teal transition"
                        >
                          <Pencil className="w-3.5 h-3.5" /> Cập nhật
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className={`edu-grid ${mode === "list" ? "md:hidden" : ""}`}>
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
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="font-display text-xl text-ink">{detail.name_vi}</h3>
              <p className="text-xs font-mono text-teal mt-0.5">{detail.slug}</p>
            </div>
            <button type="button" onClick={closeDetail} title="Đóng" className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-ink/45 hover:text-ticket hover:bg-ticket/10 transition">
              <IconClose className="w-5 h-5" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-x-6 gap-y-4 mt-4">
            <div>
              <p className="text-[11px] font-mono uppercase text-[#8A7C63]">ID</p>
              <p className="text-sm font-mono text-ink mt-0.5">{detail.id}</p>
            </div>
            <div>
              <p className="text-[11px] font-mono uppercase text-[#8A7C63]">Mô-đun</p>
              <p className="text-sm font-mono text-ink mt-0.5">{detail.module}</p>
            </div>
            <div>
              <p className="text-[11px] font-mono uppercase text-[#8A7C63]">Tên Việt</p>
              <p className="text-sm font-body text-ink mt-0.5">{detail.name_vi}</p>
            </div>
            <div>
              <p className="text-[11px] font-mono uppercase text-[#8A7C63]">Tên Anh</p>
              <p className="text-sm font-body text-ink mt-0.5">{detail.name_en}</p>
            </div>
            <div>
              <p className="text-[11px] font-mono uppercase text-[#8A7C63]">Ngày tạo</p>
              <p className="text-sm font-body text-ink mt-0.5">{detail.created_at}</p>
            </div>
            <div>
              <p className="text-[11px] font-mono uppercase text-[#8A7C63]">Cập nhật</p>
              <p className="text-sm font-body text-ink mt-0.5">{detail.updated_at}</p>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 mt-5">
            <GhostButton onClick={closeDetail}>Đóng</GhostButton>
            {isAdmin && (
              <PrimaryButton onClick={() => openEdit(detail)} className="inline-flex items-center gap-1.5">
                <Pencil className="w-4 h-4" /> Cập nhật
              </PrimaryButton>
            )}
          </div>
        </Modal>
      )}

      {form && (
        <Modal onClose={closeForm} contentStyle={{ maxWidth: "min(560px, 95vw)" }}>
          <form onSubmit={submitForm}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-display text-xl text-ink">
                  {form.mode === "create" ? "Tạo Quyền hạn" : "Cập nhật Quyền hạn"}
                </h3>
                <p className="text-xs text-[#8A7C63] font-body mt-0.5">
                  {form.mode === "create"
                    ? "Quyền mới vào catalog thật; cấp cho vai trò ở trang Vai trò."
                    : "Slug giữ nguyên để không mất quyền đã cấp cho vai trò."}
                </p>
              </div>
              <button type="button" onClick={closeForm} title="Đóng" className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-ink/45 hover:text-ticket hover:bg-ticket/10 transition">
                <IconClose className="w-5 h-5" />
              </button>
            </div>

            <div className="grid gap-3 mt-4">
              <label className="grid gap-1 text-xs font-semibold text-ink">
                Slug quyền *
                <input
                  className={cellInput}
                  value={form.slug}
                  onChange={(e) => setFormField("slug", e.target.value)}
                  placeholder="avatar_anos.view"
                  disabled={form.mode === "edit"}
                  required
                />
              </label>
              <label className="grid gap-1 text-xs font-semibold text-ink">
                Tên Việt *
                <input
                  className={cellInput}
                  value={form.name_vi}
                  onChange={(e) => setFormField("name_vi", e.target.value)}
                  placeholder="Avatar Anos - Xem"
                  required
                />
              </label>
              <label className="grid gap-1 text-xs font-semibold text-ink">
                Tên Anh *
                <input
                  className={cellInput}
                  value={form.name_en}
                  onChange={(e) => setFormField("name_en", e.target.value)}
                  placeholder="Anos avatar - View"
                  required
                />
              </label>
              <label className="grid gap-1 text-xs font-semibold text-ink">
                Mô-đun *
                <input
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
                <p className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs font-semibold text-red-600">{formError}</p>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 mt-5">
              <GhostButton type="button" onClick={closeForm}>Huỷ</GhostButton>
              <PrimaryButton type="submit" disabled={savingForm}>
                {savingForm ? "Đang lưu..." : form.mode === "create" ? "Tạo Quyền hạn" : "Cập nhật"}
              </PrimaryButton>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
