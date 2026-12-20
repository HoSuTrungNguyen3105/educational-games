import { useCallback, useEffect, useState } from 'react'
import { Ban, Database, Dices, Download, KeyRound, Pencil, RefreshCw, Trash2, Unlock, Upload } from 'lucide-react'
import { userService } from '../../services/api.js'
import { hasPermission, getRoleLabel, ROLES } from '../../config/roles.js'
import { BulkDeleteBar, Checkbox, GhostButton, GridCard, IconButton, ManagementHeader, ManagementTable, ConfirmModal, FormModal, Modal, PrimaryButton } from '../../components/ui'
import { useConfirm } from '../../hooks/useConfirm.js'
import { useBulkSelection, bulkInChunks } from '../../lib/hooks.js'
import { useRangePager } from '../../hooks/useRangePager.js'

// Phân trang PHÍA SERVER theo mẫu trang /dashboard/permissions: danh
// sách nạp theo ?from=&to= kèm ?q= (server lọc trước khi cắt — xem
// routes/users.js), cụm RangePagination dùng chung hiện qua prop
// serverPager của ManagementTable. Hệ quả: ô "chọn tất cả" của xóa hàng
// loạt áp cho TRANG ĐANG HIỂN THỊ (giống trang Ảnh ở PR #149); chọn ở
// nhiều trang rồi xóa một lần vẫn cộng dồn theo id như trước.
const PER_PAGE = 10

const RANDOM_FIRST_NAMES = ["An", "Bình", "Cúc", "Dũng", "Em", "Giang", "Hà", "Hiếu", "Iris", "Khanh", "Lan", "Minh", "Nga", "Oanh", "Phúc", "Quân", "Rạng", "Sơn", "Tâm", "Uyên", "Vân", "Xuân", "Yên", "Zoe"];
const RANDOM_LAST_NAMES = ["Nguyễn", "Trần", "Lê", "Phạm", "Hoàng", "Huỳnh", "Phan", "Vũ", "Võ", "Đặng", "Bùi", "Đỗ", "Hồ", "Ngô", "Dương", "Lý"];
const RANDOM_DOMAINS = ["gmail.com", "outlook.com", "yahoo.com", "hotmail.com", "student.edu.vn"];

function randomItem(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
function randomName() { return randomItem(RANDOM_LAST_NAMES) + " " + randomItem(RANDOM_FIRST_NAMES) + " " + randomItem(RANDOM_FIRST_NAMES); }
function randomEmail(name) {
  const slug = name.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]/g, "");
  const num = Math.floor(1000 + Math.random() * 9000);
  return slug + num + "@" + randomItem(RANDOM_DOMAINS);
}

const rolePillCls = (role) =>
  role === "admin" ? "bg-pink/15 text-pink border-pink/30"
    : role === "teacher" ? "bg-ticket/15 text-ticket border-ticket/30"
      : "bg-teal/15 text-teal border-teal/30";

// Chip lọc vai trò (Nguyên giao 21/12/2026: lọc hs/gv/ph; thêm Quản trị
// cho đủ nhóm vì trang có cả tài khoản admin). Lọc ở server qua ?role=
// (routes/users.js) kết hợp ?q= tìm kiếm, trước khi cắt phân trang.
const ROLE_FILTERS = [
  { key: "all", label: "Tất cả" },
  { key: "student", label: "Học sinh" },
  { key: "teacher", label: "Giáo viên" },
  { key: "parent", label: "Phụ huynh" },
  { key: "admin", label: "Quản trị" },
];

// ── Nhập CSV: đọc file ở client (Excel lưu dạng CSV), khớp cột theo tên
// tiêu đề tiếng Việt/Anh, gửi mảng dòng lên server tạo tài khoản.
const CSV_COLUMNS = {
  name: ["họ tên", "ho ten", "họ và tên", "name", "tên"],
  username: ["tên đăng nhập", "ten dang nhap", "username", "tài khoản"],
  email: ["email"],
  password: ["mật khẩu", "mat khau", "password"],
  role: ["vai trò", "vai tro", "role"],
  classCode: ["lớp", "lop", "mã lớp", "ma lop", "class", "classcode"],
  gender: ["giới tính", "gioi tinh", "gender"],
};
const ROLE_ALIASES = { "học sinh": "student", "hoc sinh": "student", "giáo viên": "teacher", "giao vien": "teacher", "phụ huynh": "parent", "phu huynh": "parent", "quản trị": "admin", "quan tri": "admin" };

function parseCsv(text) {
  const clean = text.replace(/^\uFEFF/, "");
  const firstLine = clean.split(/\r?\n/)[0] || "";
  const delim = (firstLine.match(/;/g) || []).length > (firstLine.match(/,/g) || []).length ? ";" : ",";
  const rows = [];
  let row = [], cell = "", quoted = false;
  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    if (quoted) {
      if (ch === '"') { if (clean[i + 1] === '"') { cell += '"'; i++; } else quoted = false; }
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === delim) { row.push(cell); cell = ""; }
    else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && clean[i + 1] === "\n") i++;
      row.push(cell); cell = "";
      if (row.some((c) => c.trim())) rows.push(row);
      row = [];
    } else cell += ch;
  }
  row.push(cell);
  if (row.some((c) => c.trim())) rows.push(row);
  if (rows.length < 2) return [];
  const headers = rows[0].map((h) => h.trim().toLowerCase());
  const colIndex = {};
  for (const [field, aliases] of Object.entries(CSV_COLUMNS)) {
    const idx = headers.findIndex((h) => aliases.includes(h));
    if (idx >= 0) colIndex[field] = idx;
  }
  if (colIndex.name === undefined) return null;
  return rows.slice(1).map((r) => {
    const out = {};
    for (const [field, idx] of Object.entries(colIndex)) out[field] = (r[idx] || "").trim();
    if (out.role) out.role = ROLE_ALIASES[out.role.toLowerCase()] || out.role.toLowerCase();
    return out;
  }).filter((r) => r.name);
}

export default function UserManagement({ user, showToast }) {
  const [users, setUsers] = useState(null);
  const [total, setTotal] = useState(0);
  const [error, setError] = useState(null);
  const [form, setForm] = useState({ username: "", password: "", name: "", email: "", role: "student" });
  const [saving, setSaving] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [confirm, setConfirm] = useState({ open: false, item: null });
  const [resetTarget, setResetTarget] = useState(null);
  const [resetPwd, setResetPwd] = useState("");
  const [resetSaving, setResetSaving] = useState(false);
  const [resetError, setResetError] = useState("");
  const [roleTarget, setRoleTarget] = useState(null);
  const [roleSaving, setRoleSaving] = useState(false);
  const [roleError, setRoleError] = useState("");
  const [editTarget, setEditTarget] = useState(null);
  const [editForm, setEditForm] = useState({ name: "", email: "" });
  const [editSaving, setEditSaving] = useState(false);
  const [editError, setEditError] = useState("");
  const isAdmin = hasPermission(user?.role, "users.manage");
  // Xóa HÀNG LOẠT chỉ dành cho role admin đúng nghĩa (API /users/bulk chặn
  // teacher) — checkbox + thanh BulkDeleteBar chỉ hiện với admin.
  const canBulk = user?.role === "admin";
  const sel = useBulkSelection();
  const [bulkDeleting, setBulkDeleting] = useState(false);
  // Seed học sinh mẫu: API chỉ cho admin (giống seed bài học) nên nút cũng
  // chỉ hiện với admin.
  const canSeed = user?.role === "admin";
  const [seeding, setSeeding] = useState(false);
  const [cleaning, setCleaning] = useState(false);
  const { askConfirm, confirmProps } = useConfirm();

  const ROLE_OPTIONS = Object.entries(ROLES).map(([value, r]) => ({ value, label: r.label }));

  const FIELDS = [
    { name: "username", label: "Tên đăng nhập" },
    { name: "password", label: "Mật khẩu (≥ 6 ký tự)", type: "password" },
    { name: "name", label: "Họ tên" },
    { name: "email", label: "Email", type: "email" },
    {
      name: "role", label: "Vai trò", type: "select", options: [
        ...ROLE_OPTIONS,
      ]
    },
  ];

  const pager = useRangePager(total, PER_PAGE);
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [roleCounts, setRoleCounts] = useState(null);

  const load = useCallback(() => {
    setError(null);
    userService.list(pager.range, { q: debouncedQuery, role: roleFilter })
      .then((res) => {
        setUsers(res.items); setTotal(res.total);
        if (res.pagination?.roleCounts) setRoleCounts(res.pagination.roleCounts);
      })
      .catch(e => setError(e.message));
    // pager.range suy ra từ page hiện tại — load chạy lại khi trang đổi.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pager.range.from, pager.range.to, debouncedQuery, roleFilter]);

  // Đổi chip lọc vai trò: về trang 1 (tổng kết quả đổi theo nhóm).
  const pickRoleFilter = (key) => { setRoleFilter(key); pager.setPage(1); };
  useEffect(() => { load(); }, [load]);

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

  // Seed học sinh mẫu từ file seed trong code vào DB (chỉ admin; server
  // idempotent theo tên đăng nhập nên bấm lại không nhân bản).
  const askSeedStudents = () => {
    askConfirm({
      title: "Seed học sinh mẫu",
      message: "Nạp 90 học sinh mẫu (30 em/lớp, mật khẩu 123456) vào 3 lớp 11N2, 12A1 và 10a5? Tài khoản đã có sẽ được bỏ qua, không ghi đè.",
      confirmLabel: "Seed ngay",
      onConfirm: async () => {
        setSeeding(true);
        try {
          const r = await userService.seedStudents();
          const errCount = r?.errors?.length ?? 0;
          showToast(
            `Đã seed học sinh mẫu: thêm mới ${r?.created ?? 0} học sinh, bỏ qua ${r?.skipped ?? 0} tài khoản đã có${errCount ? `, ${errCount} lỗi` : ""}`,
            errCount ? "info" : "success",
          );
          load();
        } catch (e) {
          showToast(e?.message || "Seed học sinh mẫu thất bại", "error");
        } finally { setSeeding(false); }
      },
    });
  };

  // Xóa dữ liệu mẫu của bản seed đầu: 5 lớp mẫu + 25 học sinh hsmau01–25.
  // Server khoá chặt phạm vi (chỉ đúng mã lớp mẫu + đúng tên đăng nhập mẫu
  // đang không ở lớp thật) nên user cũ và học sinh 3 lớp hiện tại không bị đụng.
  const askCleanupSample = () => {
    askConfirm({
      title: "Xóa lớp mẫu + học sinh mẫu",
      message: "Xóa 5 lớp mẫu (Lớp 1A–5A (mẫu)) và 25 học sinh mẫu hsmau01–hsmau25 của lần seed trước? Học sinh ở 3 lớp hiện tại (11N2, 12A1, 10a5) và các user cũ không bị xóa.",
      confirmLabel: "Xóa ngay",
      onConfirm: async () => {
        setCleaning(true);
        try {
          const r = await userService.cleanupSampleStudents();
          const keptCount = r?.kept?.length ?? 0;
          showToast(
            `Đã xóa ${r?.deletedStudents ?? 0} học sinh mẫu và ${r?.deletedClasses ?? 0} lớp mẫu${keptCount ? `, giữ ${keptCount} tài khoản đang ở lớp thật` : ""}`,
            "success",
          );
          load();
        } catch (e) {
          showToast(e?.message || "Xóa dữ liệu mẫu thất bại", "error");
        } finally { setCleaning(false); }
      },
    });
  };

  // Xuất CSV toàn bộ người dùng khớp tìm kiếm + lọc vai trò hiện tại (không chỉ
  // trang đang xem) để giáo viên in danh sách lớp / lưu hồ sơ. File có BOM
  // UTF-8 để Excel đọc đúng tiếng Việt. Không xuất mật khẩu.
  const [exporting, setExporting] = useState(false);
  const exportCsv = async () => {
    setExporting(true);
    try {
      const res = await userService.list({ from: 1, to: 100000 }, { q: debouncedQuery, role: roleFilter });
      const rows = res?.items || [];
      if (!rows.length) { showToast("Không có người dùng nào để xuất", "info"); return; }
      const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
      const header = ["Họ tên", "Tên đăng nhập", "Vai trò", "Lớp", "Mã học sinh", "Giới tính", "Email", "Ngày tạo"];
      const lines = rows.map((u) => [
        u.name, u.username, getRoleLabel(u.role), u.className || "",
        u.studentCode || "", u.gender === "boy" ? "Nam" : u.gender === "girl" ? "Nữ" : "",
        u.email || "", u.createdAt ? new Date(u.createdAt).toLocaleDateString("vi-VN") : "",
      ].map(esc).join(","));
      const blob = new Blob(["\uFEFF" + [header.map(esc).join(","), ...lines].join("\r\n")], { type: "text/csv;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `danh-sach-nguoi-dung-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      showToast(`Đã xuất ${rows.length} người dùng ra CSV`, "success");
    } catch (e) {
      showToast(e?.message || "Xuất CSV thất bại", "error");
    } finally { setExporting(false); }
  };

  // Nhập CSV hàng loạt (chỉ admin): chọn file → xem trước số dòng → nhập →
  // hiện bảng tài khoản vừa tạo kèm mật khẩu để phát cho học sinh.
  const [importOpen, setImportOpen] = useState(false);
  const [importRows, setImportRows] = useState(null);
  const [importFileName, setImportFileName] = useState("");
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState(null);
  const [importError, setImportError] = useState("");
  const onImportFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setImportError(""); setImportResult(null);
    try {
      const rows = parseCsv(await file.text());
      if (rows === null) { setImportError("File thiếu cột Họ tên. Tải file mẫu để xem đúng định dạng."); return; }
      if (!rows.length) { setImportError("File không có dòng dữ liệu nào."); return; }
      setImportRows(rows);
      setImportFileName(file.name);
    } catch {
      setImportError("Không đọc được file. Hãy lưu Excel dạng CSV (UTF-8) rồi thử lại.");
    }
  };
  const doImport = async () => {
    if (!importRows?.length) return;
    setImporting(true); setImportError("");
    try {
      const r = await userService.importUsers(importRows, "123456");
      setImportResult(r);
      setImportRows(null);
      load();
    } catch (err) {
      setImportError(err.message || "Nhập CSV thất bại");
    } finally { setImporting(false); }
  };
  const downloadImportTemplate = () => {
    const csv = "\uFEFFHọ tên,Tên đăng nhập,Email,Mật khẩu,Vai trò,Lớp,Giới tính\r\nNguyễn Văn An,,,,Học sinh,11N2,Nam\r\nTrần Thị Bình,,,,Học sinh,11N2,Nữ\r\n";
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url; a.download = "mau-nhap-hoc-sinh.csv"; a.click();
    URL.revokeObjectURL(url);
  };
  const copyImportResult = () => {
    const lines = (importResult?.created || []).map((u) => `${u.name}\t${u.username}\t${u.password}\t${u.className || ""}`);
    navigator.clipboard?.writeText(lines.join("\n")).then(
      () => showToast("Đã sao chép danh sách tài khoản", "success"),
      () => showToast("Không sao chép được, hãy chọn và copy thủ công", "error"),
    );
  };

  // Khoá/mở tài khoản tạm thời.
  const askToggleSuspend = (u) => {
    const suspended = !u.suspendedAt;
    askConfirm({
      title: suspended ? "Khoá tài khoản" : "Mở khoá tài khoản",
      message: suspended
        ? `Khoá tạm thời "${u.name}" (${u.username})? Tài khoản sẽ không đăng nhập được và bị đăng xuất khỏi mọi thiết bị. Dữ liệu vẫn giữ nguyên, mở khoá là dùng lại bình thường.`
        : `Mở khoá cho "${u.name}" (${u.username}) để đăng nhập lại bình thường?`,
      confirmLabel: suspended ? "Khoá ngay" : "Mở khoá",
      onConfirm: async () => {
        try {
          await userService.setSuspended(u.id, suspended);
          showToast(suspended ? `Đã khoá ${u.username}` : `Đã mở khoá ${u.username}`, "success");
          load();
        } catch (err) {
          showToast(err.message || "Thao tác thất bại", "error");
        }
      },
    });
  };

  const openCreate = () => { setForm({ username: "", password: "", name: "", email: "", role: "student" }); setError(null); setModalOpen(true); };
  const closeModal = () => { setModalOpen(false); setError(null); };
  const onChange = (name, val) => { setForm(f => ({ ...f, [name]: val })); setError(null); };

  const handleRandomFill = () => {
    const name = randomName();
    const email = randomEmail(name);
    const username = email.split("@")[0];
    setForm(f => ({ ...f, name, email, username }));
  };

  const submit = async () => {
    if (!form.username.trim() || !form.password || !form.name.trim()) {
      setError("Vui lòng điền đầy đủ tên đăng nhập, mật khẩu và họ tên");
      return;
    }
    setSaving(true); setError(null);
    try {
      await userService.create(form);
      showToast("Đã tạo tài khoản mới");
      closeModal(); load();
    } catch (err) {
      setError(err.message || "Không thể tạo tài khoản");
    } finally {
      setSaving(false);
    }
  };

  // API users/bulk giới hạn 100 id/lần → chia lô 100 qua helper dùng chung.
  // Id không xóa được (admin, chính mình, không tồn tại) server trả ở `failed`.
  const doBulkRemove = async () => {
    if (!sel.count) return;
    setBulkDeleting(true);
    try {
      const r = await bulkInChunks(sel.selected, (ids) => userService.bulkRemove(ids), 100);
      const okCount = r.deleted.length;
      const failCount = r.failed.length;
      if (failCount) {
        showToast(`Đã xóa ${okCount} tài khoản, ${failCount} không xóa được (tài khoản admin, chính bạn hoặc không tồn tại)`, okCount ? "info" : "error");
      } else {
        showToast(`Đã xóa ${okCount} tài khoản`);
      }
      sel.clear(); load();
    } catch (err) { showToast(err.message || "Không thể xóa hàng loạt", "error"); }
    finally { setBulkDeleting(false); }
  };

  // Đổi vai trò HÀNG LOẠT qua PATCH /users/bulk (chỉ admin; cố ý KHÔNG
  // có lựa chọn Quản trị để tránh phong admin hàng loạt nhầm tay).
  const doBulkRole = (role, label) => async () => {
    if (!sel.count) return;
    setBulkDeleting(true);
    try {
      const r = await bulkInChunks(sel.selected, (ids) => userService.bulkUpdate(ids, { role }), 100);
      if (r.failed.length) {
        showToast(`Đã đổi ${r.updated.length} tài khoản sang ${label}, ${r.failed.length} không đổi được`, r.updated.length ? "info" : "error");
      } else {
        showToast(`Đã đổi ${r.updated.length} tài khoản sang vai trò ${label}`);
      }
      sel.clear(); load();
    } catch (err) { showToast(err.message || "Không thể đổi vai trò hàng loạt", "error"); }
    finally { setBulkDeleting(false); }
  };

  const confirmRemove = (u) => setConfirm({ open: true, item: u });
  const doRemove = async () => {
    try {
      await userService.remove(confirm.item.id);
      showToast("Đã xóa tài khoản");
      setConfirm({ open: false, item: null }); load();
    } catch (err) { showToast(err.message || "Không thể xóa", "error"); }
  };

  const openReset = (u) => { setResetTarget(u); setResetPwd(""); setResetError(""); };
  const closeReset = () => { setResetTarget(null); setResetPwd(""); setResetError(""); };
  const doReset = async () => {
    if (!resetPwd.trim()) { setResetError("Vui lòng nhập mật khẩu mới"); return; }
    if (resetPwd.length < 6) { setResetError("Mật khẩu phải có ít nhất 6 ký tự"); return; }
    setResetSaving(true); setResetError("");
    try {
      await userService.resetPassword(resetTarget.id, resetPwd);
      showToast("Đã đổi mật khẩu thành công");
      closeReset();
    } catch (err) {
      setResetError(err.message || "Không thể đổi mật khẩu");
    } finally {
      setResetSaving(false);
    }
  };

  const openRoleChange = (u) => { setRoleTarget({ ...u, newRole: u.role }); setRoleError(""); };
  const closeRoleChange = () => { setRoleTarget(null); setRoleError(""); };
  const doRoleChange = async () => {
    if (!roleTarget || roleTarget.newRole === roleTarget.role) { closeRoleChange(); return; }
    setRoleSaving(true); setRoleError("");
    try {
      await userService.updateRole(roleTarget.id, roleTarget.newRole);
      showToast(`Đã đổi vai trò thành ${getRoleLabel(roleTarget.newRole)}`);
      closeRoleChange(); load();
    } catch (err) {
      setRoleError(err.message || "Không thể đổi vai trò");
    } finally {
      setRoleSaving(false);
    }
  };

  const openEdit = (u) => {
    setEditTarget(u);
    setEditForm({ name: u.name || "", email: u.email || "" });
    setEditError("");
  };
  const closeEdit = () => { setEditTarget(null); setEditError(""); };
  const doEdit = async () => {
    if (!editForm.name.trim()) { setEditError("Họ tên không được để trống"); return; }
    setEditSaving(true); setEditError("");
    try {
      await userService.update(editTarget.id, { name: editForm.name, email: editForm.email });
      showToast("Đã cập nhật thông tin");
      closeEdit(); load();
    } catch (err) {
      setEditError(err.message || "Không thể cập nhật");
    } finally {
      setEditSaving(false);
    }
  };

  const handleRandomEdit = () => {
    const name = randomName();
    const email = randomEmail(name);
    setEditForm({ name, email });
  };

  return (
    <div>
      <ManagementHeader subtitle="Quản lý tài khoản" title="Người dùng">
        {canSeed && (
          <PrimaryButton className="inline-flex items-center gap-2" onClick={askSeedStudents} disabled={seeding}>
            <Database className="w-4 h-4" /> {seeding ? "Đang seed…" : "Seed học sinh mẫu"}
          </PrimaryButton>
        )}
        {canSeed && (
          <GhostButton className="inline-flex items-center gap-2 !px-4 !py-2.5 text-sm" onClick={askCleanupSample} disabled={cleaning}>
            <Trash2 className="w-4 h-4" /> {cleaning ? "Đang xóa…" : "Xóa lớp mẫu + học sinh mẫu"}
          </GhostButton>
        )}
        {canSeed && (
          <GhostButton className="inline-flex items-center gap-2 !px-4 !py-2.5 text-sm" onClick={() => { setImportOpen(true); setImportResult(null); setImportRows(null); setImportError(""); }}>
            <Upload className="w-4 h-4" /> Nhập CSV
          </GhostButton>
        )}
        <GhostButton className="inline-flex items-center gap-2 !px-4 !py-2.5 text-sm" onClick={exportCsv} disabled={exporting}>
          <Download className="w-4 h-4" /> {exporting ? "Đang xuất…" : "Xuất CSV"}
        </GhostButton>
      </ManagementHeader>

      {canBulk && (
        <div className="mb-4">
          <BulkDeleteBar count={sel.count} itemLabel="tài khoản" deleting={bulkDeleting}
            onDeleteSelected={doBulkRemove} onClear={sel.clear}
            actions={canBulk ? [
              { key: "role-student", label: "Sang Học sinh", onAction: doBulkRole("student", "Học sinh") },
              { key: "role-teacher", label: "Sang Giáo viên", onAction: doBulkRole("teacher", "Giáo viên") },
              { key: "role-parent", label: "Sang Phụ huynh", onAction: doBulkRole("parent", "Phụ huynh") },
            ] : []} />
        </div>
      )}

      <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap mb-4" role="tablist" aria-label="Lọc theo vai trò">
        {ROLE_FILTERS.map((f) => {
          const active = roleFilter === f.key;
          const count = roleCounts?.[f.key];
          return (
            <button key={f.key} type="button" role="tab" aria-selected={active}
              onClick={() => pickRoleFilter(f.key)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm font-semibold transition ${active
                ? "bg-teal text-white border-teal shadow-sm"
                : "bg-white/70 text-ink/70 border-ink/15 hover:border-teal/50 hover:text-teal"}`}>
              {f.label}
              {typeof count === "number" && (
                <span className={`text-[11px] font-bold px-1.5 py-0.5 rounded-full ${active ? "bg-white/25 text-white" : "bg-ink/5 text-ink/50"}`}>{count}</span>
              )}
            </button>
          );
        })}
      </div>

      <ManagementTable
        viewKey="users"
        data={users}
        serverPager={pager.props}
        error={error && !users ? error : null}
        onRetry={load}
        emptyLabel={query || roleFilter !== "all" ? "Không tìm thấy tài khoản nào khớp bộ lọc." : "Chưa có tài khoản nào."}
        onCreate={openCreate}
        search={{ value: query, onChange: setQuery, placeholder: "Tìm người dùng" }}
        headers={[...(canBulk ? [<Checkbox key="sel-all" checked={sel.allSelected((users ?? []).map((u) => u.id))} onChange={() => sel.toggleAll((users ?? []).map((u) => u.id))} />] : []), "Họ tên", "Mật khẩu", "Tên đăng nhập", "Email", "Lớp", "Vai trò", "Ngày tạo", ""]}
        renderGridCard={(u) => {
          const isSelf = u.username === (user && user.username);
          const tone = u.role === "admin" ? "gold" : u.role === "teacher" ? "blue" : "mint";
          const actions = [];
          if (!isSelf) {
            if (isAdmin && u.id !== "user-001") actions.push({ label: "Sửa", icon: <Pencil />, onClick: () => openEdit(u), tone: "blue" });
            if (isAdmin && u.id !== "user-001") actions.push({ label: "Vai trò", icon: <RefreshCw />, onClick: () => openRoleChange(u), tone: "muted" });
            actions.push({ label: "Mật khẩu", icon: <KeyRound />, onClick: () => openReset(u), tone: "muted" });
            if (u.id !== "user-001") actions.push({ label: u.suspendedAt ? "Mở khoá" : "Khoá", icon: u.suspendedAt ? <Unlock /> : <Ban />, onClick: () => askToggleSuspend(u), tone: u.suspendedAt ? "blue" : "red" });
            if (isAdmin || u.role !== "admin") actions.push({ label: "Xoá", icon: <Trash2 />, onClick: () => confirmRemove(u), tone: "red" });
          }
          return (
            <GridCard
              key={u.id}
              title={u.name}
              badge={{ label: u.suspendedAt ? `${getRoleLabel(u.role)} · Đã khoá` : getRoleLabel(u.role), tone: u.suspendedAt ? "red" : tone }}
              mono={u.username}
              description={u.email || undefined}
              media={(
                <div className="w-9 h-9 rounded-full bg-ink/10 text-ink flex items-center justify-center font-display text-sm shrink-0">
                  {(u.name || u.username || "?").charAt(0).toUpperCase()}
                </div>
              )}
              meta={[
                u.className ? `Lớp: ${u.className}${u.classCode ? ` (${u.classCode})` : ""}` : null,
                u.createdAt ? new Date(u.createdAt).toLocaleDateString("vi-VN") : null,
              ].filter(Boolean).join(" · ") || undefined}
              extra={canBulk ? <Checkbox checked={sel.isSelected(u.id)} onChange={() => sel.toggle(u.id)} label="Chọn để xóa" /> : undefined}
              footerActions={actions}
            />
          );
        }}
        renderRow={(u) => (
          <tr key={u.id} className="border-b border-ink/5 last:border-0">
            {canBulk && (
              <td className="px-5 py-3">
                <Checkbox checked={sel.isSelected(u.id)} onChange={() => sel.toggle(u.id)} />
              </td>
            )}
            <td className="px-5 py-3 font-body text-ink">{u.name}
              {u.suspendedAt && <span className="ml-2 text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-red-50 text-red-600 border border-red-200">Đã khoá</span>}
            </td>
            <td className="px-5 py-3">
              {u.generatedPassword ? (
                <code
                  className="inline-block rounded-lg bg-amber-50 border border-amber-200 px-2 py-1 text-xs font-mono text-amber-800"
                  title="Mật khẩu ngẫu nhiên được tạo tự động khi đăng ký"
                >
                  {u.generatedPassword}
                </code>
              ) : (
                <span className="text-[#8A7C63] text-xs">—</span>
              )}
            </td>
            <td className="px-5 py-3 font-mono text-[#8A7C63]">{u.username}</td>
            <td className="px-5 py-3 font-mono text-[#8A7C63] text-sm">{u.email || "—"}</td>
            <td className="px-5 py-3 text-sm">
              {u.className ? (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200 text-[11px] font-semibold">
                  {u.className}
                  {u.classCode && <span className="font-mono opacity-60">({u.classCode})</span>}
                </span>
              ) : (
                <span className="text-[#8A7C63] text-xs">—</span>
              )}
            </td>
            <td className="px-5 py-3">
              <span className={`text-[11px] font-mono uppercase px-2.5 py-1 rounded-full border ${rolePillCls(u.role)}`}>
                {getRoleLabel(u.role)}
              </span>
            </td>
            <td className="px-5 py-3 font-mono text-[#8A7C63] text-xs">
              {u.createdAt ? new Date(u.createdAt).toLocaleDateString("vi-VN") : "—"}
            </td>
            <td className="px-5 py-3 text-right">
              {u.username !== (user && user.username) && (
                <div className="flex items-center justify-end gap-1">
                  {isAdmin && u.id !== "user-001" && (
                    <IconButton title="Chỉnh sửa" onClick={() => openEdit(u)}><Pencil /></IconButton>
                  )}
                  {isAdmin && u.id !== "user-001" && (
                    <IconButton title="Đổi vai trò" onClick={() => openRoleChange(u)}><RefreshCw /></IconButton>
                  )}
                  <IconButton title="Đổi mật khẩu" onClick={() => openReset(u)}><KeyRound /></IconButton>
                  {u.id !== "user-001" && (
                    <IconButton title={u.suspendedAt ? "Mở khoá tài khoản" : "Khoá tài khoản tạm thời"} tone={u.suspendedAt ? undefined : "danger"} onClick={() => askToggleSuspend(u)}>{u.suspendedAt ? <Unlock /> : <Ban />}</IconButton>
                  )}
                  {(isAdmin || u.role !== "admin") && (
                    <IconButton title="Xóa tài khoản" tone="danger" onClick={() => confirmRemove(u)}><Trash2 /></IconButton>
                  )}
                </div>
              )}
            </td>
          </tr>
        )}
      />

      <FormModal open={modalOpen} title="Tài khoản mới" fields={FIELDS} values={form} onChange={onChange}
        onSubmit={submit} onClose={closeModal} error={error} saving={saving} savingLabel="Đang tạo..."
        extraButtons={
          <button type="button" onClick={handleRandomFill}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-ink/10 text-xs font-mono text-[#8A7C63] hover:bg-ink/5 transition mr-2">
            <Dices className="w-3.5 h-3.5" /> Random
          </button>
        } />

      <ConfirmModal open={confirm.open} title="Xóa tài khoản"
        message={confirm.item ? `Xóa "${confirm.item.name}" (${confirm.item.username})?` : ""}
        onConfirm={doRemove} onClose={() => setConfirm({ open: false, item: null })} />

      <ConfirmModal {...confirmProps} />

      {resetTarget && (
        <Modal onClose={closeReset}>
          <div className="note-card p-6 w-full max-w-sm mx-auto anim-pop bg-paper2">
            <h3 className="font-display text-lg text-ink mb-1">Đổi mật khẩu</h3>
            <p className="text-sm text-[#8A7C63] mb-4">
              Đặt lại mật khẩu cho <span className="font-semibold text-ink">{resetTarget.name}</span> ({resetTarget.username})
            </p>
            <label className="block text-sm font-semibold text-ink mb-1">Mật khẩu mới</label>
            <input
              type="password"
              value={resetPwd}
              onChange={(e) => { setResetPwd(e.target.value); setResetError(""); }}
              onKeyDown={(e) => { if (e.key === "Enter") doReset(); }}
              placeholder="Nhập mật khẩu mới (≥ 6 ký tự)"
              className="w-full note-card px-4 py-2.5 border-ink/10 focus:border-ticket rounded-2xl text-sm font-mono outline-none"
              autoFocus
            />
            {resetError && <p className="text-xs text-red-500 mt-2">{resetError}</p>}
            <div className="flex gap-3 mt-5">
              <button onClick={closeReset}
                className="flex-1 px-4 py-2.5 rounded-2xl border border-ink/10 text-sm text-[#8A7C63] hover:bg-ink/5 transition">
                Hủy
              </button>
              <button onClick={doReset} disabled={resetSaving}
                className="flex-1 px-4 py-2.5 rounded-2xl bg-gradient-to-r from-purple-500 to-violet-500 text-white text-sm font-semibold shadow hover:shadow-md transition disabled:opacity-50">
                {resetSaving ? "Đang lưu..." : "Đổi mật khẩu"}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {roleTarget && (
        <Modal onClose={closeRoleChange}>
          <div className="note-card max-w-sm mx-auto anim-pop bg-paper2" style={{ border: "none" }}>
            <h3 className="font-display text-lg text-ink mb-1">Đổi vai trò</h3>
            <p className="text-sm text-[#8A7C63] mb-4">
              Thay đổi vai trò cho <span className="font-semibold text-ink">{roleTarget.name}</span> ({roleTarget.username})
            </p>
            <label className="block text-sm font-semibold text-ink mb-1">Vai trò mới</label>
            <select
              value={roleTarget.newRole}
              onChange={(e) => { setRoleTarget(r => ({ ...r, newRole: e.target.value })); setRoleError(""); }}
              className="w-full note-card px-4 py-2.5 border-ink/10 focus:border-ticket rounded-2xl text-sm font-mono outline-none"
            >
              {ROLE_OPTIONS.map(o => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
            {roleError && <p className="text-xs text-red-500 mt-2">{roleError}</p>}
            <div className="flex gap-3 mt-5">
              <button onClick={closeRoleChange}
                className="flex-1 px-4 py-2.5 rounded-2xl border border-ink/10 text-sm text-[#8A7C63] hover:bg-ink/5 transition">
                Hủy
              </button>
              <button onClick={doRoleChange} disabled={roleSaving || roleTarget.newRole === roleTarget.role}
                className="flex-1 px-4 py-2.5 rounded-2xl bg-gradient-to-r from-purple-500 to-violet-500 text-white text-sm font-semibold shadow hover:shadow-md transition disabled:opacity-50">
                {roleSaving ? "Đang lưu..." : "Lưu vai trò"}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {editTarget && (
        <Modal onClose={closeEdit}>
          <div className="note-card p-6 w-full max-w-sm mx-auto anim-pop bg-paper2">
            <h3 className="font-display text-lg text-ink mb-1">Chỉnh sửa thông tin</h3>
            <p className="text-sm text-[#8A7C63] mb-4">
              Cập nhật cho <span className="font-semibold text-ink">{editTarget.username}</span>
            </p>
            <div className="space-y-3">
              <div>
                <label className="block text-sm font-semibold text-ink mb-1">Họ tên</label>
                <input
                  type="text"
                  value={editForm.name}
                  onChange={(e) => { setEditForm(f => ({ ...f, name: e.target.value })); setEditError(""); }}
                  className="w-full note-card px-4 py-2.5 border-ink/10 focus:border-ticket rounded-2xl text-sm font-mono outline-none"
                  autoFocus
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-ink mb-1">Email</label>
                <input
                  type="email"
                  value={editForm.email}
                  onChange={(e) => { setEditForm(f => ({ ...f, email: e.target.value })); setEditError(""); }}
                  className="w-full note-card px-4 py-2.5 border-ink/10 focus:border-ticket rounded-2xl text-sm font-mono outline-none"
                />
              </div>
            </div>
            {editError && <p className="text-xs text-red-500 mt-2">{editError}</p>}
            <div className="flex gap-3 mt-5">
              <button type="button" onClick={handleRandomEdit}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-2xl border border-ink/10 text-sm text-[#8A7C63] hover:bg-ink/5 transition">
                <Dices className="w-4 h-4" /> Random
              </button>
              <div className="flex-1" />
              <button onClick={closeEdit}
                className="px-4 py-2.5 rounded-2xl border border-ink/10 text-sm text-[#8A7C63] hover:bg-ink/5 transition">
                Hủy
              </button>
              <button onClick={doEdit} disabled={editSaving}
                className="px-4 py-2.5 rounded-2xl bg-gradient-to-r from-purple-500 to-violet-500 text-white text-sm font-semibold shadow hover:shadow-md transition disabled:opacity-50">
                {editSaving ? "Đang lưu..." : "Lưu"}
              </button>
            </div>
          </div>
        </Modal>
      )}
      {importOpen && (
        <Modal onClose={() => setImportOpen(false)}>
          <div className="note-card p-6 w-full max-w-2xl mx-auto anim-pop bg-paper2 max-h-[85vh] overflow-y-auto">
            <h3 className="font-display text-lg text-ink mb-1">Nhập người dùng từ CSV</h3>
            <p className="text-sm text-[#8A7C63] mb-4">
              File CSV (Excel: Lưu dạng CSV UTF-8) có cột <b>Họ tên</b> bắt buộc; các cột Tên đăng nhập, Email,
              Mật khẩu, Vai trò, Lớp, Giới tính tuỳ chọn. Để trống tên đăng nhập sẽ tự sinh từ họ tên,
              mật khẩu trống mặc định <b>123456</b>, lớp khớp theo mã hoặc tên lớp.
            </p>
            {!importResult && (
              <div className="flex flex-wrap items-center gap-3 mb-4">
                <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-gradient-to-r from-purple-500 to-violet-500 text-white text-sm font-semibold cursor-pointer">
                  <Upload className="w-4 h-4" /> Chọn file CSV
                  <input type="file" accept=".csv,text/csv" className="hidden" onChange={onImportFile} />
                </label>
                <button onClick={downloadImportTemplate} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl border border-ink/10 text-sm text-[#8A7C63] hover:bg-ink/5 transition">
                  <Download className="w-4 h-4" /> Tải file mẫu
                </button>
                {importRows && <span className="text-sm text-ink">{importFileName}: <b>{importRows.length} dòng</b> sẵn sàng nhập</span>}
              </div>
            )}
            {importRows && !importResult && (
              <div className="max-h-48 overflow-y-auto border border-ink/10 rounded-2xl mb-4">
                <table className="w-full text-sm">
                  <thead><tr className="text-left text-[#8A7C63] border-b border-ink/10">
                    <th className="px-3 py-2">Họ tên</th><th className="px-3 py-2">Tên đăng nhập</th><th className="px-3 py-2">Lớp</th><th className="px-3 py-2">Vai trò</th>
                  </tr></thead>
                  <tbody>
                    {importRows.slice(0, 50).map((r, i) => (
                      <tr key={i} className="border-b border-ink/5 last:border-0">
                        <td className="px-3 py-1.5">{r.name}</td>
                        <td className="px-3 py-1.5 font-mono text-xs">{r.username || "(tự sinh)"}</td>
                        <td className="px-3 py-1.5">{r.classCode || "—"}</td>
                        <td className="px-3 py-1.5">{getRoleLabel(r.role || "student")}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {importRows.length > 50 && <p className="px-3 py-2 text-xs text-[#8A7C63]">…và {importRows.length - 50} dòng nữa</p>}
              </div>
            )}
            {importResult && (
              <div className="mb-4">
                <p className="text-sm text-ink mb-2">Đã tạo <b>{importResult.created.length}/{importResult.total}</b> tài khoản{importResult.errors.length ? `, ${importResult.errors.length} dòng lỗi/cảnh báo` : ""}.</p>
                {importResult.created.length > 0 && (
                  <>
                    <div className="max-h-56 overflow-y-auto border border-ink/10 rounded-2xl mb-2">
                      <table className="w-full text-sm">
                        <thead><tr className="text-left text-[#8A7C63] border-b border-ink/10">
                          <th className="px-3 py-2">Họ tên</th><th className="px-3 py-2">Tên đăng nhập</th><th className="px-3 py-2">Mật khẩu</th><th className="px-3 py-2">Lớp</th>
                        </tr></thead>
                        <tbody>
                          {importResult.created.map((u, i) => (
                            <tr key={i} className="border-b border-ink/5 last:border-0">
                              <td className="px-3 py-1.5">{u.name}</td>
                              <td className="px-3 py-1.5 font-mono text-xs">{u.username}</td>
                              <td className="px-3 py-1.5 font-mono text-xs">{u.password}</td>
                              <td className="px-3 py-1.5">{u.className || "—"}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <button onClick={copyImportResult} className="text-sm font-semibold text-ticket hover:underline">Sao chép danh sách tài khoản</button>
                  </>
                )}
                {importResult.errors.length > 0 && (
                  <ul className="mt-3 space-y-1 text-sm text-red-600 max-h-32 overflow-y-auto">
                    {importResult.errors.map((e, i) => <li key={i}>Dòng {e.line}{e.name ? ` (${e.name})` : ""}: {e.message}</li>)}
                  </ul>
                )}
              </div>
            )}
            {importError && <p className="text-sm text-red-500 mb-3">{importError}</p>}
            <div className="flex gap-3">
              <button onClick={() => setImportOpen(false)} className="flex-1 px-4 py-2.5 rounded-2xl border border-ink/10 text-sm text-[#8A7C63] hover:bg-ink/5 transition">Đóng</button>
              {!importResult && (
                <button onClick={doImport} disabled={importing || !importRows?.length} className="flex-1 px-4 py-2.5 rounded-2xl bg-gradient-to-r from-purple-500 to-violet-500 text-white text-sm font-semibold shadow disabled:opacity-50">
                  {importing ? "Đang nhập..." : `Nhập ${importRows?.length || 0} tài khoản`}
                </button>
              )}
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
