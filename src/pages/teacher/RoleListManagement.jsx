// RoleListManagement.jsx — trang /dashboard/roles "Vai trò" theo mẫu bảng HiWeb.
//
// Nguồn dữ liệu: GET /api/roles (phân trang + sort + keyword phía server),
// ghép với GET /api/permissions/roles (isBuiltIn + accountCount + permission_count).
//   · Thanh trên: tiêu đề, ô tìm, xuất CSV, xoá bộ lọc, bảng/lưới,
//     phân trang dạng khoảng "1-10 / 34" với mũi tên trước/sau.
//   · Dạng bảng: cột "Số quyền" là badge bấm vào mở MA TRẬN QUYỀN
//     (?m=rolePerms&role=…), cột "Tài khoản" = số user đang giữ vai trò.
//   · Dạng thẻ: giữ nguyên như cũ + thêm hành động "Quyền" mở ma trận quyền.
//   · Bấm dòng mở modal chi tiết (?m=roleDetail&role=… qua useModalParam).
//   · Thêm/Sửa/Xoá vai trò NGAY tại trang này: vai trò built-in khoá sửa/xoá;
//     cấp/bớt quyền chi tiết làm trong modal ma trận quyền rồi bấm Lưu.
//   · Trang "Ma trận quyền" (/dashboard/roles-matrix) đã gộp vào đây nên bị xoá.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { permissionService } from "../../services/api.js";
import { useModalParam } from "../../hooks/useModalParam.js";
import { ConfirmModal, ErrorState, FormModal, IconClose, Loader, ManagementHeader, Modal, Select, tableWrapClass, useViewMode, ViewToggle, Button, Input } from "../../components/ui";
import RangePagination from "../../components/RangePagination.jsx";
import { rangeAll, rangeForPage } from "../../lib/rangePagination.js";
import { Crown, Download, Filter, GraduationCap, KeyRound, Lock, Pencil, Plus, Shield, Trash2, Users } from "lucide-react";

const PER_PAGE = 10;

const EMPTY_FILTERS = { id: "", slug: "", name: "", total_permissions: "" };
const EMPTY_ROLE_FORM = { key: "", label: "", name_en: "", description: "", dashboardAccess: "false" };
const STATIC_BUILTIN_KEYS = ["admin", "teacher", "student"];

/** Icon theo vai trò — cùng bộ với trang Ma trận quyền trước đây. */
function roleIcon(key) {
  if (key === "admin") return Crown;
  if (key === "teacher") return GraduationCap;
  return Shield;
}

const iconBtn = "role-list__icon-button admin-muted-text";
const dangerBtn = `${iconBtn} role-list__danger-button`;
const toolIconBtn = "role-list__tool-icon-button admin-muted-text admin-paper-surface admin-bg-surface";

function StatTile({ title, value, hint }) {
  return (
    <div className="role-list__block note-card">
      <p className="role-list__text admin-muted-text">{title}</p>
      <p className="role-list__text--2">{value}</p>
      <p className="role-list__text--3 admin-muted-text">{hint}</p>
    </div>
  );
}

function TypeBadge({ builtin }) {
  return builtin ? (
    <span className="role-list__badge admin-muted-text admin-bg-surface admin-accent-surface admin-pill">
      <Lock className="role-list__lock" /> Hệ thống
    </span>
  ) : (
    <span className="role-list__badge--2 admin-bg-surface admin-accent-surface admin-pill">Tùy chỉnh</span>
  );
}

export default function RoleListManagement({ user, showToast }) {
  const isAdmin = user?.role === "admin";
  const modalParam = useModalParam();
  const [mode, setMode] = useViewMode("admin-roles-list", "grid");

  const [rows, setRows] = useState(null);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);
  const [keyword, setKeyword] = useState("");
  const [debouncedKeyword, setDebouncedKeyword] = useState("");
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [error, setError] = useState(null);
  const [detail, setDetail] = useState(null);

  // ── Ma trận quyền (?m=rolePerms&role=…) — gộp từ trang /dashboard/roles-matrix
  // Từ đợt refactor Role & Permission: danh mục lấy từ Permission Catalog
  // (GET /api/permissions/catalog), quyền đã gán lấy từ
  // GET /api/rolePermissions?role_id=…, lưu = PUT đồng bộ toàn bộ.
  const [roleMap, setRoleMap] = useState(null); // key → vai trò (GET /permissions/roles)
  const [catalog, setCatalog] = useState(null);
  const [permRoleRef, setPermRoleRef] = useState(null); // id số (seq) hoặc slug của vai trò đang sửa quyền
  const [permOpen, setPermOpen] = useState(false);
  const [permRole, setPermRole] = useState(null);
  const [permLoading, setPermLoading] = useState(false);
  const [permSaving, setPermSaving] = useState(false);
  const [permError, setPermError] = useState("");
  const [permSearch, setPermSearch] = useState("");
  const [permModule, setPermModule] = useState("all");
  // Mặc định "all": ở chế độ "Đã cấp" việc BỎ tick làm dòng biến mất ngay tại
  // chỗ, trông như checkbox không hoạt động.
  const [permStatus, setPermStatus] = useState("all");
  const [granted, setGranted] = useState(() => new Set());
  const [savedGranted, setSavedGranted] = useState(() => new Set());
  const permRestoredRef = useRef(false);

  // ── Thêm / Sửa / Xoá vai trò tại chỗ ──────────────────────────────────
  // Danh sách phân trang (GET /roles) không trả isBuiltIn → tra thêm qua
  // listRoles (cùng nguồn trang Ma trận quyền trước đây dùng) để biết vai trò
  // hệ thống, đồng thời lấy accountCount / permission_count cho bảng.
  const [builtinMap, setBuiltinMap] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null); // row đang sửa (null = thêm mới)
  const [form, setForm] = useState(EMPTY_ROLE_FORM);
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  useEffect(() => {
    const t = setTimeout(() => {
      Promise.all([
        permissionService.listRoles(rangeAll()),
        permissionService.catalogAll(),
      ])
        .then(([rs, cat]) => {
          const list = rs || [];
          setRoleMap(Object.fromEntries(list.map((r) => [r.key, r])));
          setBuiltinMap(Object.fromEntries(list.map((r) => [r.key, !!r.isBuiltIn])));
          setCatalog(cat || []);
        })
        .catch(() => {
          setRoleMap({});
          setBuiltinMap({});
          setCatalog([]);
        });
    }, 0);
    return () => clearTimeout(t);
  }, []);

  const isBuiltin = useCallback((row) => {
    if (!row) return false;
    if (builtinMap && Object.prototype.hasOwnProperty.call(builtinMap, row.slug)) return !!builtinMap[row.slug];
    return STATIC_BUILTIN_KEYS.includes(row.slug);
  }, [builtinMap]);

  const setField = (name, value) => setForm((f) => ({ ...f, [name]: value }));

  const openCreate = () => {
    setEditing(null);
    setForm({ ...EMPTY_ROLE_FORM });
    setFormError("");
    setFormOpen(true);
  };

  const openEdit = async (row) => {
    if (isBuiltin(row)) return;
    setFormError("");
    try {
      // Row phân trang thiếu description/dashboardAccess → lấy chi tiết thật.
      const d = await permissionService.getRole(row.slug);
      setEditing(row);
      setForm({
        key: row.slug,
        label: d?.label || row.name_vi || "",
        name_en: d?.name_en || row.name_en || "",
        description: d?.description || "",
        dashboardAccess: d?.dashboardAccess ? "true" : "false",
      });
      setFormOpen(true);
    } catch (e) {
      showToast?.(e.message || "Không tải được chi tiết vai trò", "error");
    }
  };

  const submitForm = async () => {
    if (!form.label.trim()) { setFormError("Vui lòng nhập tên vai trò"); return; }
    if (!editing && !form.key.trim()) { setFormError("Vui lòng nhập mã vai trò (key)"); return; }
    setSaving(true);
    setFormError("");
    try {
      const payload = {
        label: form.label.trim(),
        name_en: form.name_en.trim() || form.label.trim(),
        description: form.description.trim(),
        dashboardAccess: form.dashboardAccess === "true",
      };
      if (editing) {
        await permissionService.updateRole(editing.slug, payload);
        showToast?.("Đã cập nhật vai trò", "success");
      } else {
        await permissionService.createRole({ key: form.key.trim(), ...payload });
        showToast?.("Đã tạo vai trò", "success");
      }
      setFormOpen(false);
      setEditing(null);
      load();
    } catch (e) {
      setFormError(e.message || "Không lưu được vai trò");
    } finally {
      setSaving(false);
    }
  };

  const doDelete = async () => {
    if (!deleteTarget) return;
    try {
      await permissionService.deleteRole(deleteTarget.slug);
      showToast?.("Đã xóa vai trò", "success");
      if (detail?.slug === deleteTarget.slug) { setDetail(null); modalParam.close("roleDetail"); }
      setDeleteTarget(null);
      load();
    } catch (e) {
      showToast?.(e.message || "Không xóa được vai trò", "error");
      setDeleteTarget(null);
    }
  };

  // ── Ma trận quyền (gộp từ trang /dashboard/roles-matrix) ───────────────
  const canEditPermissions = isAdmin && permRole?.key !== "admin";

  const openPermissions = async (row) => {
    const key = row?.key || row?.slug;
    if (!key) return;
    permRestoredRef.current = true; // mở bằng nút → không mở lại từ URL nữa
    setPermOpen(true);
    setPermRole({ key, name_vi: row.name_vi, name_en: row.name_en, label: row.label || row.name_vi });
    // role_id cho API rolePermissions: ưu tiên id số của dòng (GET /api/roles),
    // thiếu thì dùng slug (server resolve cả hai).
    setPermRoleRef(row.id ?? key);
    setPermLoading(true);
    setPermError("");
    setPermSearch("");
    setPermModule("all");
    setPermStatus("all");
    setGranted(new Set());
    setSavedGranted(new Set());
    modalParam.open("rolePerms", { role: key });
    try {
      // Vào thẳng link khi effect chính chưa tải xong danh mục → tải bù ngay.
      let nextCatalog = catalog;
      if (!nextCatalog) {
        nextCatalog = await permissionService.catalogAll();
        setCatalog(nextCatalog || []);
      }
      const [detailRole, assigned] = await Promise.all([
        permissionService.getRole(key),
        permissionService.listRolePermissions(row.id ?? key),
      ]);
      setPermRole(detailRole);
      const ids = (assigned || []).map((p) => p.permission_id);
      setGranted(new Set(ids));
      setSavedGranted(new Set(ids));
    } catch (e) {
      setPermError(e.message || "Không tải được quyền của vai trò");
    } finally {
      setPermLoading(false);
    }
  };

  const closePermissions = () => {
    setPermOpen(false);
    modalParam.close("rolePerms");
  };

  const togglePermission = (permission) => {
    if (!canEditPermissions || permission.is_base) return;
    setGranted((prev) => {
      const next = new Set(prev);
      if (next.has(permission.id)) next.delete(permission.id);
      else next.add(permission.id);
      return next;
    });
  };

  const moduleOptions = useMemo(() => {
    const map = new Map();
    for (const permission of catalog || []) {
      if (permission.module) map.set(permission.module, permission.module_vi || permission.module);
    }
    return [
      { value: "all", label: "Tất cả mô-đun" },
      ...[...map.entries()]
        .sort((a, b) => a[1].localeCompare(b[1], "vi"))
        .map(([value, label]) => ({ value, label })),
    ];
  }, [catalog]);

  const filteredPermissions = useMemo(() => {
    const q = permSearch.trim().toLowerCase();
    return (catalog || []).filter((permission) => {
      const isGranted = granted.has(permission.id);
      if (permStatus === "granted" && !isGranted) return false;
      if (permStatus === "not_granted" && isGranted) return false;
      if (permModule !== "all" && permission.module !== permModule) return false;
      if (!q) return true;
      return [permission.slug, permission.name_vi, permission.name_en, permission.module]
        .some((value) => String(value || "").toLowerCase().includes(q));
    });
  }, [catalog, granted, permModule, permSearch, permStatus]);

  const grantedCount = useMemo(
    () => (catalog || []).filter((permission) => granted.has(permission.id)).length,
    [catalog, granted]
  );

  const addedCount = [...granted].filter((id) => !savedGranted.has(id)).length;
  const removedCount = [...savedGranted].filter((id) => !granted.has(id)).length;

  // Gom quyền đang hiển thị theo mô-đun để dễ đọc.
  const permGroups = useMemo(() => {
    const map = new Map();
    for (const p of filteredPermissions) {
      const key = p.module || "";
      if (!map.has(key)) map.set(key, { key, label: p.module_vi || p.module || "Khác", items: [] });
      map.get(key).items.push(p);
    }
    return [...map.values()];
  }, [filteredPermissions]);

  // Bật/tắt mọi quyền ĐANG HIỂN THỊ của một mô-đun (quyền mặc định giữ nguyên).
  const toggleGroup = (items, on) => {
    if (!canEditPermissions) return;
    setGranted((prev) => {
      const next = new Set(prev);
      items.filter((p) => !p.is_base).forEach((p) => (on ? next.add(p.id) : next.delete(p.id)));
      return next;
    });
  };

  const savePermissions = async () => {
    // Chưa tải được danh mục quyền (API lỗi) mà bấm Lưu sẽ đồng bộ về rỗng →
    // xoá sạch quyền của vai trò, nên chặn ngay từ đầu.
    if (!permRole || !catalog?.length || permLoading || permError) {
      showToast?.("Chưa tải được danh mục quyền — không lưu được, thử lại sau", "error");
      return;
    }
    // Đồng bộ toàn bộ qua API Role Permissions: gửi đúng tập id đang tick
    // (quyền cơ bản luôn nằm trong tập — server cũng giữ chúng bắt buộc).
    const permissionIds = (catalog || [])
      .filter((permission) => granted.has(permission.id))
      .map((permission) => permission.id);
    setPermSaving(true);
    try {
      await permissionService.syncRolePermissions(permRoleRef ?? permRole.key, permissionIds);
      closePermissions();
      showToast?.("Đã cập nhật quyền", "success");
      load(); // cột "Số quyền" trên bảng / thẻ tải lại theo
    } catch (e) {
      showToast?.(e.message || "Lỗi cập nhật quyền", "error");
    } finally {
      setPermSaving(false);
    }
  };

  const roleFormFields = [
    { name: "key", label: "Mã vai trò (key)", placeholder: "vd: monitor", disabled: !!editing },
    { name: "label", label: "Tên Việt" },
    { name: "name_en", label: "Tên Anh" },
    { name: "description", label: "Mô tả", type: "textarea", full: true },
    {
      name: "dashboardAccess", label: "Truy cập dashboard", type: "select",
      options: [{ value: "false", label: "Không" }, { value: "true", label: "Có" }],
    },
  ];

  const load = useCallback(() => {
    setError(null);
    // Phân trang bằng đoạn bản ghi ?from=&to= (hợp đồng rangeList phía
    // server, helper dùng chung rangeForPage): client chỉ gửi from/to.
    const { from, to } = rangeForPage(page, PER_PAGE);
    permissionService.rolesPaged({ from, to, keyword: debouncedKeyword })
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

  // Ô tìm phía server: gõ dừng 350ms mới gọi API và quay về trang 1.
  useEffect(() => {
    const t = setTimeout(() => {
      setPage(1);
      setDebouncedKeyword(keyword.trim());
    }, 350);
    return () => clearTimeout(t);
  }, [keyword]);

  const setFilter = (key, value) => setFilters((f) => ({ ...f, [key]: value }));

  const filtered = useMemo(() => {
    return (rows || []).filter((r) => {
      if (filters.id && !String(r.id).includes(filters.id.trim())) return false;
      if (filters.slug && !String(r.slug || "").toLowerCase().includes(filters.slug.trim().toLowerCase())) return false;
      // Cột "Tên vai trò" gộp VI+EN (theo Ma trận quyền) → một ô lọc cho cả hai.
      const name = filters.name.trim().toLowerCase();
      if (name && ![r.name_vi, r.name_en].some((v) => String(v || "").toLowerCase().includes(name))) return false;
      if (filters.total_permissions && !String(r.total_permissions ?? "").includes(filters.total_permissions.trim())) return false;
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

  // ── Modal chi tiết (?m=roleDetail&role=<slug>) ────────────────────────
  const openDetail = (role) => {
    setDetail(role);
    modalParam.open("roleDetail", { role: role.slug });
  };
  const closeDetail = () => {
    setDetail(null);
    modalParam.close("roleDetail");
  };

  // Reload / dán link có params → mở lại modal; nếu role không nằm ở trang
  // hiện tại thì tìm qua keyword (server lọc theo slug/label).
  const restoredRef = useRef(false);
  useEffect(() => {
    const t = setTimeout(async () => {
      if (restoredRef.current || rows === null || modalParam.modal !== "roleDetail") return;
      restoredRef.current = true;
      const slug = modalParam.params.get("role");
      if (!slug) return;
      const found = (rows || []).find((r) => r.slug === slug);
      if (found) { setDetail(found); return; }
      try {
        const res = await permissionService.rolesPaged({ from: 1, to: 20, keyword: slug });
        const match = (res?.data || []).find((r) => r.slug === slug);
        if (match) setDetail(match);
      } catch { /* để nguyên, không chặn trang */ }
    }, 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows]);

  useEffect(() => {
    const t = setTimeout(() => {
      if (modalParam.modal !== "roleDetail" && detail) setDetail(null);
    }, 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [modalParam.modal]);

  // Vào thẳng link ?m=rolePerms&role=… (reload / dán link chia sẻ) → mở modal
  // ma trận quyền của vai trò đó. Vai trò không nằm ở trang hiện tại thì lấy
  // từ danh sách đầy đủ (GET /permissions/roles) hoặc dựng tối thiểu theo key.
  useEffect(() => {
    const t = setTimeout(() => {
      if (permRestoredRef.current || rows === null || modalParam.modal !== "rolePerms") return;
      permRestoredRef.current = true;
      const slug = modalParam.params.get("role");
      if (!slug) return;
      const found = (rows || []).find((r) => r.slug === slug)
        || (roleMap ? Object.values(roleMap).find((r) => r.key === slug) : null)
        || { key: slug, slug, name_vi: slug, name_en: "" };
      openPermissions(found);
    }, 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows, roleMap]);

  // Nút Back của trình duyệt làm mất params → đóng modal ma trận quyền.
  useEffect(() => {
    const t = setTimeout(() => {
      if (modalParam.modal !== "rolePerms" && permOpen) setPermOpen(false);
    }, 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [modalParam.modal]);

  const exportCsv = () => {
    const head = ["ID", "Mã vai trò", "Tên Việt", "Tên Anh", "Số quyền", "Ngày tạo", "Cập nhật"];
    const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const lines = filtered.map((r) => [r.id, r.slug, r.name_vi, r.name_en, r.total_permissions, r.created_at, r.updated_at].map(esc).join(","));
    const blob = new Blob(["\uFEFF" + [head.map(esc).join(","), ...lines].join("\r\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "roles.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!isAdmin) {
    return (
      <div>
        <ManagementHeader subtitle="Hệ thống" title="Vai trò" />
        <div className="role-list__text--4 admin-muted-text note-card">
          Chỉ tài khoản <span className="role-list__text--5">admin</span> mới xem được trang này.
        </div>
      </div>
    );
  }

  const filterActive = keyword || Object.values(filters).some((v) => v);
  const clearFilters = () => { setKeyword(""); setFilters(EMPTY_FILTERS); setPage(1); };
  const cellInput = "role-list__cell-input admin-paper-surface admin-bg-surface";

  const roleList = roleMap ? Object.values(roleMap) : null;
  const builtinCount = roleList ? roleList.filter((r) => r.isBuiltIn).length : "—";
  const accountTotal = roleList ? roleList.reduce((n, r) => n + (r.accountCount || 0), 0) : "—";

  // Dùng chung cho dòng bảng và thẻ.
  const view = (r) => ({
    Icon: roleIcon(r.slug),
    builtin: isBuiltin(r),
    permCount: r.total_permissions ?? roleMap?.[r.slug]?.permission_count ?? 0,
    accounts: roleMap?.[r.slug]?.accountCount ?? 0,
  });
  const stop = (fn) => (e) => { e.stopPropagation(); fn(); };
  const rowActions = (r, builtin) => !builtin && (
    <>
      <Button type="button" onClick={stop(() => openEdit(r))} title="Sửa vai trò" aria-label="Sửa vai trò" className={iconBtn}><Pencil className="role-list__pencil" /></Button>
      <Button type="button" onClick={stop(() => setDeleteTarget(r))} title="Xóa vai trò" aria-label="Xóa vai trò" className={dangerBtn}><Trash2 className="role-list__trash2" /></Button>
    </>
  );
  const permButton = (r) => (
    <Button type="button" onClick={stop(() => openPermissions(r))}
      className="role-list__button admin-bg-surface admin-accent-surface">
      <KeyRound className="role-list__key-round" /> Phân quyền
    </Button>
  );

  return (
    <div className="role-list__block--2">
      <div className="edu-page-head-row">
        <ManagementHeader subtitle="Hệ thống" title="Vai trò" />
        <div className="edu-page-title__actions">
          <Button variant="primary" onClick={openCreate} className="role-list__primary-button admin-flex-row">
            <Plus className="role-list__plus" /> Thêm vai trò
          </Button>
        </div>
      </div>
      <p className="role-list__text--6 admin-muted-text">
        Mỗi vai trò là một nhóm quyền gán cho tài khoản. Bấm <strong className="role-list__emphasis">Phân quyền</strong> để chọn vai trò đó được làm gì.
        Vai trò <strong className="role-list__emphasis">Hệ thống</strong> không thể sửa tên hoặc xóa.
      </p>

      <div className="role-list__grid">
        <StatTile title="Vai trò" value={pagination?.total ?? "—"} hint={debouncedKeyword ? "khớp từ khóa" : "tổng số"} />
        <StatTile title="Vai trò hệ thống" value={builtinCount} hint="được bảo vệ" />
        <StatTile title="Tài khoản" value={accountTotal} hint="lượt giữ vai trò" />
        <StatTile title="Quyền hạn" value={catalog ? catalog.length : "—"} hint="trong danh mục" />
      </div>

      <div className="role-list__layout admin-flex-row note-card">
        <Input variant="search" value={keyword} onChange={setKeyword} placeholder="Tìm vai trò" className="role-list__search-input admin-flex-grow" />
        <Button type="button" onClick={clearFilters} disabled={!filterActive} title="Xoá bộ lọc" aria-label="Xoá bộ lọc" className={toolIconBtn}>
          <Filter className="role-list__filter" />
        </Button>
        <Button type="button" onClick={exportCsv} disabled={!filtered.length} title="Xuất CSV (trang đang xem)" aria-label="Xuất CSV" className={toolIconBtn}>
          <Download className="role-list__download" />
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

      {error && rows === null ? (
        <ErrorState subtitle={error} onRetry={load} />
      ) : rows === null ? (
        <Loader label="Đang tải vai trò..." />
      ) : (
        <>
          {/* Bảng vẫn hiện khi lọc ra rỗng, để còn sửa được ô lọc */}
          <div className={`role-list__block--3 note-card ${tableWrapClass(mode)}`}>
            <table className="role-list__table">
              <thead>
                <tr className="role-list__table-row admin-muted-text">
                  <th className="role-list__header-cell">ID</th>
                  <th className="role-list__header-cell--2">Tên vai trò</th>
                  <th className="role-list__header-cell--3">Mã vai trò</th>
                  <th className="role-list__header-cell--4">Số quyền</th>
                  <th className="role-list__header-cell--4">Tài khoản</th>
                  <th className="role-list__header-cell--5">Cập nhật</th>
                  <th className="role-list__header-cell--6">Thao tác</th>
                </tr>
                <tr className="role-list__table-row--2 admin-bg-surface admin-accent-surface">
                  {[["id", "ID"], ["name", "Lọc theo tên"], ["slug", "Lọc theo mã"], ["total_permissions", "Lọc số"]].map(([k, ph], i) => (
                    <td key={k} className={`role-list__cell ${i ? "role-list__cell--2" : "role-list__cell--3"}`}>
                      <Input variant="plain" eventChange className={cellInput} placeholder={ph} aria-label={ph} value={filters[k]} onChange={(e) => setFilter(k, e.target.value)} />
                    </td>
                  ))}
                  <td colSpan={3} className="role-list__cell--4 admin-muted-text">Các ô này lọc trong trang đang xem</td>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 && (
                  <tr><td colSpan={7} className="role-list__cell--5 admin-muted-text">Không có vai trò nào khớp bộ lọc.</td></tr>
                )}
                {filtered.map((r) => {
                  const { Icon, builtin, permCount, accounts } = view(r);
                  return (
                    <tr key={r.slug} className="role-list__table-row--3" onClick={() => openDetail(r)}>
                      <td className="role-list__cell--6 admin-muted-text">{r.id}</td>
                      <td className="role-list__cell--7">
                        <div className="role-list__layout--2 admin-flex-row">
                          <span className="role-list__badge--3 admin-flex-row admin-bg-surface admin-accent-surface"><Icon className="role-list__icon" /></span>
                          <div className="role-list__block--4 admin-min-width-zero">
                            <p className="role-list__text--7 admin-flex-row">{r.name_vi} <TypeBadge builtin={builtin} /></p>
                            <p className="role-list__text--8 admin-muted-text">{r.name_en || "—"}</p>
                          </div>
                        </div>
                      </td>
                      <td className="role-list__cell--8 admin-muted-text">{r.slug}</td>
                      <td className="role-list__cell--9">{permCount}</td>
                      <td className="role-list__cell--10 admin-muted-text">{accounts}</td>
                      <td className="role-list__cell--11 admin-muted-text" title={`Tạo: ${r.created_at}`}>{r.updated_at}</td>
                      <td className="role-list__cell--12">
                        <div className="role-list__layout--3 admin-flex-row">{permButton(r)}{rowActions(r, builtin)}</div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className={`edu-management-grid ${mode === "list" ? "role-list__block--5 is-hidden-on-desktop" : ""}`}>
            {filtered.length === 0 && (
              <div className={`role-list__text--9 admin-muted-text note-card ${mode === "list" ? "" : "role-list__block--6"}`}>Không có vai trò nào khớp bộ lọc.</div>
            )}
            {filtered.map((r) => {
              const { Icon, builtin, permCount, accounts } = view(r);
              return (
                <article key={r.slug} onClick={() => openDetail(r)} className="role-list__card admin-flex-row note-card">
                  <div className="role-list__layout--4 admin-flex-row">
                    <span className="role-list__badge--4 admin-flex-row admin-bg-surface admin-accent-surface"><Icon className="role-list__icon--2" /></span>
                    <div className="role-list__block--7 admin-flex-grow admin-min-width-zero">
                      <Button type="button" onClick={stop(() => openDetail(r))} className="role-list__button--2">{r.name_vi}</Button>
                      <p className="role-list__text--10 admin-muted-text">{r.slug}</p>
                    </div>
                    <TypeBadge builtin={builtin} />
                  </div>
                  <p className="role-list__text--11 admin-muted-text">{r.name_en || "—"}</p>
                  <div className="role-list__grid--2">
                    <div className="role-list__panel admin-bg-surface admin-accent-surface">
                      <p className="role-list__text--12">{permCount}</p>
                      <p className="role-list__text--13 admin-muted-text"><KeyRound className="role-list__key-round--2" /> quyền</p>
                    </div>
                    <div className="role-list__panel admin-bg-surface admin-accent-surface">
                      <p className="role-list__text--12">{accounts}</p>
                      <p className="role-list__text--13 admin-muted-text"><Users className="role-list__users" /> tài khoản</p>
                    </div>
                  </div>
                  <p className="role-list__text--3 admin-muted-text">Cập nhật: {r.updated_at}</p>
                  <div className="role-list__layout--5 admin-flex-row">
                    {permButton(r)}<span className="role-list__text--14 admin-flex-grow" />{rowActions(r, builtin)}
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}

      {detail && (
        <Modal onClose={closeDetail} contentStyle={{ maxWidth: "min(560px, 95vw)" }}>
          <div className="role-list__layout--6 admin-flex-row">
            <div>
              <h3 className="role-list__subsection-title">{detail.name_vi}</h3>
              <p className="role-list__text--15">{detail.slug}</p>
            </div>
            <Button type="button" onClick={closeDetail} title="Đóng" className="role-list__button--3 admin-muted-text">
              <IconClose className="role-list__icon-close" />
            </Button>
          </div>

          <div className="role-list__grid--3">
            <div>
              <p className="role-list__text--16 admin-muted-text">ID</p>
              <p className="role-list__text--17">{detail.id}</p>
            </div>
            <div>
              <p className="role-list__text--16 admin-muted-text">Số quyền</p>
              <p className="role-list__text--17">{detail.total_permissions}</p>
            </div>
            <div>
              <p className="role-list__text--16 admin-muted-text">Tên Việt</p>
              <p className="role-list__text--18">{detail.name_vi}</p>
            </div>
            <div>
              <p className="role-list__text--16 admin-muted-text">Tên Anh</p>
              <p className="role-list__text--18">{detail.name_en}</p>
            </div>
            <div>
              <p className="role-list__text--16 admin-muted-text">Ngày tạo</p>
              <p className="role-list__text--18">{detail.created_at}</p>
            </div>
            <div>
              <p className="role-list__text--16 admin-muted-text">Cập nhật</p>
              <p className="role-list__text--18">{detail.updated_at}</p>
            </div>
          </div>

          <div className="role-list__layout--7 admin-flex-row">
            <Button variant="ghost" onClick={closeDetail}>Đóng</Button>
            {!isBuiltin(detail) && (
              <>
                <Button variant="ghost" onClick={() => { closeDetail(); openEdit(detail); }} className="role-list__ghost-button admin-flex-row">
                  <Pencil className="role-list__pencil" /> Sửa
                </Button>
                <Button variant="ghost" onClick={() => setDeleteTarget(detail)} className="role-list__ghost-button--2 admin-flex-row">
                  <Trash2 className="role-list__trash2" /> Xóa
                </Button>
              </>
            )}
            <Button variant="primary" onClick={() => { closeDetail(); openPermissions(detail); }} className="role-list__primary-button--2 admin-flex-row">
              <KeyRound className="role-list__key-round--3" />
              Phân quyền
            </Button>
          </div>
        </Modal>
      )}

      {/* ── Ma trận quyền (?m=rolePerms&role=…) — gộp từ /dashboard/roles-matrix ── */}
      {permOpen && (
        <Modal onClose={closePermissions} wide contentStyle={{ maxWidth: "min(880px, 95vw)" }}>
          <div className="role-list__layout--6 admin-flex-row">
            <div className="role-list__block--4 admin-min-width-zero">
              <h3 className="role-list__subsection-title">Phân quyền: {permRole?.name_vi || permRole?.label || permRole?.key || "—"}</h3>
              <p className="role-list__text--19 admin-muted-text">
                <span className="role-list__text--20">{permRole?.key}</span>
                {" · "}
                {canEditPermissions ? "Tick quyền cần cấp rồi bấm Lưu." : "Chỉ xem, không chỉnh sửa được vai trò này."}
              </p>
            </div>
            <Button type="button" onClick={closePermissions} className={dangerBtn} title="Đóng" aria-label="Đóng">
              <IconClose className="role-list__icon-close" />
            </Button>
          </div>

          <div className="role-list__block--8">
            <div className="role-list__layout--8 admin-muted-text admin-flex-row">
              <span>Đã cấp <strong className="role-list__emphasis">{grantedCount}</strong> / {(catalog || []).length} quyền</span>
              <span>
                {addedCount > 0 && <span className="role-list__text--21">+{addedCount} thêm </span>}
                {removedCount > 0 && <span className="role-list__text--22">−{removedCount} bớt</span>}
              </span>
            </div>
            <div className="role-list__panel--2 admin-bg-surface admin-accent-surface admin-pill">
              <div className="role-list__panel--3 admin-bg-surface admin-accent-surface" style={{ width: `${catalog?.length ? (grantedCount / catalog.length) * 100 : 0}%` }} />
            </div>
          </div>

          <div className="role-list__grid--4">
            <Input variant="search" value={permSearch} onChange={setPermSearch} placeholder="Tìm quyền hạn..." />
            <Select
              value={permStatus}
              onChange={setPermStatus}
              options={[
                { value: "all", label: "Tất cả" },
                { value: "granted", label: "Đã cấp" },
                { value: "not_granted", label: "Chưa cấp" },
              ]}
            />
            <Select value={permModule} onChange={setPermModule} options={moduleOptions} />
          </div>

          {permLoading ? (
            <Loader label="Đang tải quyền..." />
          ) : permError ? (
            <div className="role-list__text--23">{permError}</div>
          ) : (
            <div className="role-list__block--9">
              {permGroups.length === 0 && (
                <p className="role-list__text--24 admin-muted-text">Không có quyền phù hợp bộ lọc.</p>
              )}
              {permGroups.map((g) => {
                const editable = g.items.filter((p) => !p.is_base);
                const allOn = editable.length > 0 && editable.every((p) => granted.has(p.id));
                return (
                    <section key={g.key} className="role-list__section">
                      <header className="role-list__header admin-panel-surface admin-flex-row admin-bg-surface">
                        <h4 className="role-list__heading">
                          {g.label}
                          <span className="role-list__text--25 admin-muted-text">{g.items.filter((p) => granted.has(p.id)).length}/{g.items.length}</span>
                        </h4>
                        {canEditPermissions && editable.length > 0 && (
                          <Button type="button" disabled={permSaving} onClick={() => toggleGroup(g.items, !allOn)}
                            className="role-list__button--4">
                            {allOn ? "Bỏ chọn" : "Chọn tất cả"}
                          </Button>
                        )}
                      </header>
                      <div className="role-list__grid--5">
                        {g.items.map((permission) => {
                          const checked = granted.has(permission.id);
                          const locked = !canEditPermissions || permission.is_base || permSaving;
                          return (
                            <label key={permission.slug}
                              className={`role-list__label admin-flex-row ${checked ? "role-list__label--2 admin-bg-surface admin-accent-surface" : "role-list__label--3"} ${locked ? "role-list__label--4" : "role-list__label--5"}`}>
                              <Input variant="plain" eventChange type="checkbox" checked={checked} disabled={locked} onChange={() => togglePermission(permission)}
                                className="role-list__field" />
                              <span className="role-list__text--26 admin-min-width-zero">
                                <span className="role-list__text--27">
                                  {permission.name_vi}
                                  {permission.is_base && <span className="role-list__text--28 admin-muted-text">mặc định</span>}
                                </span>
                                <span className="role-list__text--29 admin-muted-text">{permission.name_en}</span>
                                <span className="role-list__text--30 admin-muted-text">{permission.slug}</span>
                              </span>
                            </label>
                          );
                        })}
                      </div>
                    </section>
                );
              })}
            </div>
          )}

          <div className="role-list__layout--9 admin-flex-row">
            <p className="role-list__text--3 admin-muted-text">
              Quyền có nhãn <span className="role-list__text--31">mặc định</span> luôn được cấp cho mọi vai trò.
            </p>
            <div className="role-list__layout--10 admin-flex-row">
              <Button variant="ghost" onClick={closePermissions}>Đóng</Button>
              {canEditPermissions && (
                <Button variant="primary" onClick={savePermissions} disabled={permSaving || permLoading || !!permError}>
                  {permSaving ? "Đang lưu..." : "Lưu"}
                </Button>
              )}
            </div>
          </div>
        </Modal>
      )}

      <FormModal
        open={formOpen}
        title="vai trò"
        fields={roleFormFields}
        values={form}
        onChange={setField}
        onSubmit={submitForm}
        onClose={() => { setFormOpen(false); setEditing(null); }}
        error={formError}
        saving={saving}
        editId={editing?.slug}
        wide
      />

      <ConfirmModal
        open={!!deleteTarget}
        title="Xóa vai trò"
        message={deleteTarget ? `Xóa vai trò "${deleteTarget.name_vi}" (${deleteTarget.slug})? Vai trò đang có tài khoản sử dụng sẽ không xóa được.` : ""}
        confirmLabel="Xóa vai trò"
        onConfirm={doDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}