import { useCallback, useEffect, useRef, useState } from 'react'
import { Button, Input, Select, BulkDeleteBar, Checkbox, GridCard, RowActions, ManagementHeader, ManagementTable, ConfirmModal, FormModal, Modal } from "../../components/ui";
import { Ban, Dices, Download, KeyRound, Pencil, RefreshCw, Trash2, Unlock, Upload } from 'lucide-react'
import { userService, classService } from '../../services/api.js'
import { hasPermission, getRoleLabel, ROLES } from '../../config/roles.js'
import { useConfirm } from '../../hooks/useConfirm.js'
import { useBulkSelection, bulkInChunks } from '../../lib/hooks.js'
import { useRangePager } from '../../hooks/useRangePager.js'
import { usernameError, USERNAME_HINT, normalizeUsername } from '../../lib/username.js'
import { formatDateVN } from "../../lib/formatVi.js";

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

// Email nội bộ do seed sinh (@…eduplay.local) không phải hộp thư thật —
// ẩn khỏi bảng/thẻ/CSV; form sửa vẫn giữ giá trị để không xoá âm thầm.
const visibleEmail = (email) => {
  const value = String(email || "").trim();
  return /@[^\s@]+\.local$/i.test(value) ? "" : value;
};

const rolePillCls = (role) =>
  role === "admin" ? "user__role-pill admin-bg-surface admin-accent-surface"
    : role === "teacher" ? "user__role-pill--2 admin-border-ticket admin-bg-surface admin-accent-surface"
      : "user__role-pill--3 admin-bg-surface admin-accent-surface";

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
  fullName: ["họ tên đầy đủ", "ho ten day du", "fullname", "full name"],
  phone: ["số điện thoại", "so dien thoai", "điện thoại", "dien thoai", "phone", "sđt", "sdt", "zalo"],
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
  const [form, setForm] = useState({ username: "", password: "", name: "", fullName: "", phone: "", email: "", role: "student" });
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
  const [editForm, setEditForm] = useState({ name: "", fullName: "", phone: "", email: "", classId: "" });
  const [editClasses, setEditClasses] = useState(null);
  const [editClassesError, setEditClassesError] = useState("");
  const [editSaving, setEditSaving] = useState(false);
  const [editError, setEditError] = useState("");
  const isAdmin = hasPermission(user?.role, "users.manage");
  // Xóa HÀNG LOẠT chỉ dành cho role admin đúng nghĩa (API /users/bulk chặn
  // teacher) — checkbox + thanh BulkDeleteBar chỉ hiện với admin.
  const canBulk = user?.role === "admin";
  const sel = useBulkSelection();
  const [bulkDeleting, setBulkDeleting] = useState(false);
  // Nhập CSV chỉ admin (API chặn teacher).
  const canImport = user?.role === "admin";
  const { askConfirm, confirmProps } = useConfirm();

  const ROLE_OPTIONS = Object.entries(ROLES).map(([value, r]) => ({ value, label: r.label }));

  const FIELDS = [
    { name: "username", label: `Tên đăng nhập (${USERNAME_HINT})` },
    { name: "password", label: "Mật khẩu (học sinh ≥6; người lớn ≥10 ký tự, chữ + số)", type: "password" },
    { name: "name", label: "Tên hiển thị" },
    { name: "fullName", label: "Họ tên đầy đủ" },
    { name: "phone", label: "Số điện thoại / Zalo", type: "tel" },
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
  // Đang nạp lại (lọc/tìm/đổi trang): ẩn danh sách cũ ngay, hiện trạng
  // thái tải. requestSeq chặn response của lượt lọc cũ về sau ghi đè
  // kết quả của lượt lọc mới hơn.
  const [loading, setLoading] = useState(true);
  const requestSeq = useRef(0);
  const inFlight = useRef(0);

  const load = useCallback(() => {
    const seq = ++requestSeq.current;
    inFlight.current = seq;
    setLoading(true);
    setError(null);
    userService.list(pager.range, { q: debouncedQuery, role: roleFilter })
      .then((res) => {
        if (seq !== requestSeq.current) return;
        setUsers(res.items); setTotal(res.total);
        if (res.pagination?.roleCounts) setRoleCounts(res.pagination.roleCounts);
      })
      .catch(e => { if (seq === requestSeq.current) setError(e.message); })
      .finally(() => { if (seq === requestSeq.current) { inFlight.current = 0; setLoading(false); } });
    // pager.range suy ra từ page hiện tại — load chạy lại khi trang đổi.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pager.range.from, pager.range.to, debouncedQuery, roleFilter]);

  // Đổi chip lọc vai trò: về trang 1 (tổng kết quả đổi theo nhóm) và bật
  // trạng thái tải ngay trong cùng nhịp bấm, không chờ effect.
  const pickRoleFilter = (key) => {
    if (key === roleFilter) return;
    setLoading(true);
    setRoleFilter(key);
    pager.setPage(1);
  };
  useEffect(() => { load(); }, [load]);

  // Gõ tìm kiếm: bật trạng thái tải ngay khi chữ đổi (list cũ ẩn), chờ
  // 350ms rồi về trang 1 với từ khoá mới (mẫu Permissions).
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (query.trim() !== debouncedQuery) setLoading(true);
    else if (!inFlight.current) setLoading(false);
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
      const header = ["Họ tên đầy đủ", "Tên hiển thị", "Số điện thoại", "Tên đăng nhập", "Vai trò", "Lớp", "Mã học sinh", "Giới tính", "Email", "Ngày tạo"];
      const lines = rows.map((u) => [
        u.fullName || u.name, u.name, u.phone || "", u.username, getRoleLabel(u.role), u.className || "",
        u.studentCode || "", u.gender === "boy" ? "Nam" : u.gender === "girl" ? "Nữ" : "",
        visibleEmail(u.email), u.createdAt ? formatDateVN(u.createdAt) : "",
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
    const csv = "\uFEFFHọ tên,Họ tên đầy đủ,Số điện thoại,Tên đăng nhập,Email,Mật khẩu,Vai trò,Lớp,Giới tính\r\nNguyễn Văn An,Nguyễn Văn An,0901234567,,,,Học sinh,3N2,Nam\r\nTrần Thị Bình,Trần Thị Bình,,,,,Học sinh,3N2,Nữ\r\n";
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

  const openCreate = () => { setForm({ username: "", password: "", name: "", fullName: "", phone: "", email: "", role: "student" }); setError(null); setModalOpen(true); };
  const closeModal = () => { setModalOpen(false); setError(null); };
  const onChange = (name, val) => { setForm(f => ({ ...f, [name]: val })); setError(null); };

  const handleRandomFill = () => {
    const name = randomName();
    const email = randomEmail(name);
    const username = email.split("@")[0];
    setForm(f => ({ ...f, name, fullName: name, email, username }));
  };

  const submit = async () => {
    if (!form.username.trim() || !form.password || !form.name.trim()) {
      setError("Vui lòng điền đầy đủ tên đăng nhập, mật khẩu và họ tên");
      return;
    }
    const unameErr = usernameError(form.username);
    if (unameErr) { setError(unameErr); return; }
    setSaving(true); setError(null);
    try {
      await userService.create({ ...form, username: normalizeUsername(form.username), fullName: form.fullName.trim() || form.name.trim(), phone: form.phone.trim() || undefined });
      showToast("Đã tạo tài khoản mới");
      closeModal(); load();
    } catch (err) {
      setError(err.message || "Không thể tạo tài khoản");
    } finally {
      setSaving(false);
    }
  };

  // Một request { ids: [...] } duy nhất qua helper dùng chung.
  // Id không xóa được (admin, chính mình, không tồn tại) server trả ở `failed`.
  const doBulkRemove = async () => {
    if (!sel.count) return;
    setBulkDeleting(true);
    try {
      const r = await bulkInChunks(sel.selected, (ids) => userService.bulkRemove(ids));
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
      const r = await bulkInChunks(sel.selected, (ids) => userService.bulkUpdate(ids, { role }));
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
    const adultReset = resetTarget?.role && resetTarget.role !== "student";
    if (adultReset ? (resetPwd.length < 10 || !/[A-Za-zÀ-ỹ]/.test(resetPwd) || !/\d/.test(resetPwd)) : resetPwd.length < 6) {
      setResetError(adultReset ? "Mật khẩu người lớn phải có ít nhất 10 ký tự, gồm chữ và số" : "Mật khẩu phải có ít nhất 6 ký tự");
      return;
    }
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
    setEditForm({ username: u.username || "", name: u.name || "", fullName: u.fullName || u.name || "", phone: u.phone || "", email: u.email || "", classId: u.classId || "" });
    setEditError("");
    if (u.role === "student") {
      setEditClasses(null); setEditClassesError("");
      classService.list().then((rows) => setEditClasses(Array.isArray(rows) ? rows : rows?.items || []))
        .catch(() => setEditClassesError("Không tải được danh sách lớp, thử đóng và mở lại."));
    }
  };
  const closeEdit = () => { setEditTarget(null); setEditError(""); };
  const doEdit = async () => {
    if (!editForm.name.trim()) { setEditError("Họ tên không được để trống"); return; }
    // Chỉ kiểm luật chuẩn khi đổi tên đăng nhập — giữ nguyên tên cũ
    // (kể cả tên cũ có dấu) thì không chặn sửa thông tin khác.
    if (normalizeUsername(editForm.username) !== normalizeUsername(editTarget.username)) {
      const unameErr = usernameError(editForm.username);
      if (unameErr) { setEditError(unameErr); return; }
    }
    setEditSaving(true); setEditError("");
    try {
      await userService.update(editTarget.id, { username: normalizeUsername(editForm.username), name: editForm.name, fullName: editForm.fullName.trim() || editForm.name.trim(), phone: editForm.phone.trim(), email: editForm.email, ...(editTarget.role === "student" ? { classId: editForm.classId || null } : {}) });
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
    setEditForm(f => ({ ...f, name, fullName: name, email }));
  };

  return (
    <div>
      <ManagementHeader subtitle="Quản lý tài khoản" title="Người dùng">
        {canImport && (
          <Button variant="ghost" className="user__ghost-button" onClick={() => { setImportOpen(true); setImportResult(null); setImportRows(null); setImportError(""); }}>
            <Upload className="user__upload" /> Nhập CSV
          </Button>
        )}
        <Button variant="ghost" className="user__ghost-button" onClick={exportCsv} disabled={exporting}>
          <Download className="user__download" /> {exporting ? "Đang xuất…" : "Xuất CSV"}
        </Button>
      </ManagementHeader>

      {canBulk && (
        <div className="user__block">
          <BulkDeleteBar count={sel.count} itemLabel="tài khoản" deleting={bulkDeleting}
            onDeleteSelected={doBulkRemove} onClear={sel.clear}
            actions={canBulk ? [
              { key: "role-student", label: "Sang Học sinh", onAction: doBulkRole("student", "Học sinh") },
              { key: "role-teacher", label: "Sang Giáo viên", onAction: doBulkRole("teacher", "Giáo viên") },
              { key: "role-parent", label: "Sang Phụ huynh", onAction: doBulkRole("parent", "Phụ huynh") },
            ] : []} />
        </div>
      )}

      <div className="user__layout admin-flex-row" role="tablist" aria-label="Lọc theo vai trò" aria-busy={loading}>
        {ROLE_FILTERS.map((f) => {
          const active = roleFilter === f.key;
          const count = roleCounts?.[f.key];
          return (
            <Button key={f.key} type="button" role="tab" aria-selected={active}
              onClick={() => pickRoleFilter(f.key)}
              className={`user__button admin-pill ${active
                ? "user__button--2 admin-flat-shadow admin-white-text admin-bg-surface admin-accent-surface"
                : "user__button--3 admin-muted-text admin-bg-surface"}`}>
              {f.label}
              {typeof count === "number" && (
                <span className={`user__text admin-pill ${active ? "user__text--2 admin-white-text admin-bg-surface" : "user__text--3 admin-muted-text admin-bg-surface admin-accent-surface"}`}>{count}</span>
              )}
            </Button>
          );
        })}
      </div>

      <ManagementTable
        viewKey="users"
        data={users}
        serverPager={pager.props}
        loading={loading}
        loadingLabel="Đang tải danh sách người dùng..."
        error={error && !users ? error : null}
        onRetry={load}
        emptyLabel={query || roleFilter !== "all" ? "Không tìm thấy tài khoản nào khớp bộ lọc." : "Chưa có tài khoản nào."}
        onCreate={openCreate}
        search={{ value: query, onChange: setQuery, placeholder: "Tìm người dùng" }}
        headers={[...(canBulk ? [<Checkbox key="sel-all" checked={sel.allSelected((users ?? []).map((u) => u.id))} onChange={() => sel.toggleAll((users ?? []).map((u) => u.id))} />] : []), "Họ tên", "Tên đăng nhập", "Email", "Lớp", "Vai trò", "Ngày tạo", ""]}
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
              title={u.fullName || u.name}
              badge={{ label: u.suspendedAt ? `${getRoleLabel(u.role)} · Đã khoá` : getRoleLabel(u.role), tone: u.suspendedAt ? "red" : tone }}
              mono={u.username}
              description={[u.phone, visibleEmail(u.email)].filter(Boolean).join(" · ") || undefined}
              media={(
                <div className="user__management-table admin-flex-row admin-bg-surface admin-accent-surface admin-pill">
                  {(u.name || u.username || "?").charAt(0).toUpperCase()}
                </div>
              )}
              meta={[
                u.className ? `Lớp: ${u.className}${u.classCode ? ` (${u.classCode})` : ""}` : null,
                u.createdAt ? formatDateVN(u.createdAt) : null,
              ].filter(Boolean).join(" · ") || undefined}
              extra={canBulk ? <Checkbox checked={sel.isSelected(u.id)} onChange={() => sel.toggle(u.id)} label="Chọn để xóa" /> : undefined}
              footerActions={actions}
            />
          );
        }}
        renderRow={(u) => (
          <tr key={u.id} className="user__management-table--2">
            {canBulk && (
              <td className="user__management-table--3">
                <Checkbox checked={sel.isSelected(u.id)} onChange={() => sel.toggle(u.id)} />
              </td>
            )}
            <td className="user__management-table--4">{u.fullName || u.name}
              {u.phone && <span className="user__management-table--5 admin-muted-text">{u.phone}</span>}
              {u.suspendedAt && <span className="user__management-table--6 admin-border-danger admin-bg-surface admin-accent-surface admin-pill">Đã khoá</span>}
            </td>
            <td className="user__management-table--9 admin-muted-text">{u.username}</td>
            <td className="user__management-table--10 admin-muted-text">{visibleEmail(u.email) || "—"}</td>
            <td className="user__management-table--11">
              {u.className ? (
                <span className="user__management-table--12 admin-bg-surface admin-accent-surface admin-pill">
                  {u.className}
                  {u.classCode && <span className="user__management-table--13">({u.classCode})</span>}
                </span>
              ) : (
                <span className="user__management-table--8 admin-muted-text">—</span>
              )}
            </td>
            <td className="user__management-table--3">
              <span className={`user__management-table--14 admin-pill ${rolePillCls(u.role)}`}>
                {getRoleLabel(u.role)}
              </span>
            </td>
            <td className="user__management-table--15 admin-muted-text">
              {u.createdAt ? formatDateVN(u.createdAt) : "—"}
            </td>
            <td className="user__management-table--16">
              {u.username !== (user && user.username) && (
                <RowActions variant="icon" actions={[
                  ...(isAdmin && u.id !== "user-001" ? [{ label: "Chỉnh sửa", icon: <Pencil />, onClick: () => openEdit(u), tone: "muted" }] : []),
                  ...(isAdmin && u.id !== "user-001" ? [{ label: "Đổi vai trò", icon: <RefreshCw />, onClick: () => openRoleChange(u), tone: "muted" }] : []),
                  { label: "Đổi mật khẩu", icon: <KeyRound />, onClick: () => openReset(u), tone: "muted" },
                  ...(u.id !== "user-001" ? [{ label: u.suspendedAt ? "Mở khoá tài khoản" : "Khoá tài khoản tạm thời", icon: u.suspendedAt ? <Unlock /> : <Ban />, onClick: () => askToggleSuspend(u), tone: u.suspendedAt ? "blue" : "red" }] : []),
                  ...((isAdmin || u.role !== "admin") ? [{ label: "Xóa tài khoản", icon: <Trash2 />, onClick: () => confirmRemove(u), tone: "red" }] : []),
                ]} />
              )}
            </td>
          </tr>
        )}
      />

      <FormModal open={modalOpen} title="Tài khoản mới" fields={FIELDS} values={form} onChange={onChange}
        onSubmit={submit} onClose={closeModal} error={error} saving={saving} savingLabel="Đang tạo..."
        extraButtons={
          <Button type="button" onClick={handleRandomFill}
            className="user__form-modal admin-muted-text">
            <Dices className="user__form-modal--2" /> Ngẫu nhiên
          </Button>
        } />

      <ConfirmModal open={confirm.open} title="Xóa tài khoản"
        message={confirm.item ? `Xóa "${confirm.item.name}" (${confirm.item.username})?` : ""}
        onConfirm={doRemove} onClose={() => setConfirm({ open: false, item: null })} />

      <ConfirmModal {...confirmProps} />

      {resetTarget && (
        <Modal onClose={closeReset}>
          <div className="user__panel admin-panel-surface admin-bg-surface anim-pop">
            <h3 className="user__subsection-title">Đổi mật khẩu</h3>
            <p className="user__text--4 admin-muted-text">
              Đặt lại mật khẩu cho <span className="user__text--5">{resetTarget.name}</span> ({resetTarget.username})
            </p>
            <label className="user__label">Mật khẩu mới</label>
            <Input variant="plain" eventChange
              type="password"
              value={resetPwd}
              onChange={(e) => { setResetPwd(e.target.value); setResetError(""); }}
              onKeyDown={(e) => { if (e.key === "Enter") doReset(); }}
              placeholder="Mật khẩu mới (học sinh ≥6; người lớn ≥10, chữ + số)"
              className="user__field"
              autoFocus
            />
            {resetError && <p className="user__text--6">{resetError}</p>}
            <div className="user__layout--2 admin-flex-row">
              <Button onClick={closeReset}
                className="user__button--4 admin-muted-text admin-flex-grow">
                Hủy
              </Button>
              <Button onClick={doReset} disabled={resetSaving}
                className="user__button--5 admin-gradient-surface admin-flat-shadow admin-flex-grow admin-white-text admin-bg-surface">
                {resetSaving ? "Đang lưu..." : "Đổi mật khẩu"}
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {roleTarget && (
        <Modal onClose={closeRoleChange}>
          <div className="user__panel--2 admin-panel-surface admin-bg-surface anim-pop">
            <h3 className="user__subsection-title">Đổi vai trò</h3>
            <p className="user__text--4 admin-muted-text">
              Thay đổi vai trò cho <span className="user__text--5">{roleTarget.name}</span> ({roleTarget.username})
            </p>
            <label className="user__label">Vai trò mới</label>
            <Select variant="plain" eventChange
              value={roleTarget.newRole}
              onChange={(e) => { setRoleTarget(r => ({ ...r, newRole: e.target.value })); setRoleError(""); }}
              className="user__select"
            >
              {ROLE_OPTIONS.map(o => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </Select>
            {roleError && <p className="user__text--6">{roleError}</p>}
            <div className="user__layout--2 admin-flex-row">
              <Button onClick={closeRoleChange}
                className="user__button--4 admin-muted-text admin-flex-grow">
                Hủy
              </Button>
              <Button onClick={doRoleChange} disabled={roleSaving || roleTarget.newRole === roleTarget.role}
                className="user__button--5 admin-gradient-surface admin-flat-shadow admin-flex-grow admin-white-text admin-bg-surface">
                {roleSaving ? "Đang lưu..." : "Lưu vai trò"}
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {editTarget && (
        <Modal onClose={closeEdit}>
          <div className="user__panel admin-panel-surface admin-bg-surface anim-pop">
            <h3 className="user__subsection-title">Chỉnh sửa thông tin</h3>
            <p className="user__text--4 admin-muted-text">
              Cập nhật cho <span className="user__text--5">{editTarget.username}</span>
            </p>
            <div className="user__block--2">
              <div>
                <label className="user__label">Tên đăng nhập ({USERNAME_HINT})</label>
                <Input variant="plain" eventChange
                  type="text"
                  value={editForm.username}
                  onChange={(e) => { setEditForm(f => ({ ...f, username: e.target.value })); setEditError(""); }}
                  className="user__field"
                  autoComplete="username"
                  autoCapitalize="none"
                  spellCheck={false}
                />
              </div>
              <div>
                <label className="user__label">Tên hiển thị</label>
                <Input variant="plain" eventChange
                  type="text"
                  value={editForm.name}
                  onChange={(e) => { setEditForm(f => ({ ...f, name: e.target.value })); setEditError(""); }}
                  className="user__field"
                  autoFocus
                />
              </div>
              <div>
                <label className="user__label">Họ tên đầy đủ</label>
                <Input variant="plain" eventChange type="text" value={editForm.fullName} onChange={(e) => { setEditForm(f => ({ ...f, fullName: e.target.value })); setEditError(""); }} className="user__field" autoComplete="name" />
              </div>
              <div>
                <label className="user__label">Số điện thoại / Zalo</label>
                <Input variant="plain" eventChange type="tel" value={editForm.phone} onChange={(e) => { setEditForm(f => ({ ...f, phone: e.target.value })); setEditError(""); }} className="user__field" autoComplete="tel" placeholder="0901234567" />
              </div>
              <div>
                <label className="user__label">Email</label>
                <Input variant="plain" eventChange
                  type="email"
                  value={editForm.email}
                  onChange={(e) => { setEditForm(f => ({ ...f, email: e.target.value })); setEditError(""); }}
                  className="user__field"
                />
              </div>
              {editTarget.role === "student" && (
                <div>
                  <label className="user__label">Lớp học</label>
                  <Select variant="plain" eventChange value={editForm.classId || ""} disabled={!editClasses}
                    onChange={(e) => { setEditForm(f => ({ ...f, classId: e.target.value })); setEditError(""); }}
                    className="user__select">
                    <option value="">Chưa xếp lớp</option>
                    {(editClasses || []).map(c => <option key={c.id} value={c.id}>{c.name}{c.code && c.code !== c.name ? ` · ${c.code}` : ""}{c.studentCount != null ? ` · ${c.studentCount} học sinh` : ""}</option>)}
                  </Select>
                  {!editClasses && !editClassesError && <p className="user__text--4 admin-muted-text">Đang tải danh sách lớp…</p>}
                  {editClassesError && <p className="user__text--6">{editClassesError}</p>}
                </div>
              )}
            </div>
            {editError && <p className="user__text--6">{editError}</p>}
            <div className="user__layout--2 admin-flex-row">
              <Button type="button" onClick={handleRandomEdit}
                className="user__button--6 admin-muted-text">
                <Dices className="user__dices" /> Ngẫu nhiên
              </Button>
              <div className="user__block--3 admin-flex-grow" />
              <Button onClick={closeEdit}
                className="user__button--7 admin-muted-text">
                Hủy
              </Button>
              <Button onClick={doEdit} disabled={editSaving || (editTarget.role === "student" && !editClasses)}
                className="user__button--8 admin-gradient-surface admin-flat-shadow admin-white-text admin-bg-surface">
                {editSaving ? "Đang lưu..." : "Lưu"}
              </Button>
            </div>
          </div>
        </Modal>
      )}
      {importOpen && (
        <Modal onClose={() => setImportOpen(false)}>
          <div className="user__panel--3 admin-panel-surface admin-bg-surface anim-pop">
            <h3 className="user__subsection-title">Nhập người dùng từ CSV</h3>
            <p className="user__text--4 admin-muted-text">
              Nhập file Excel (.xlsx) có xem trước trùng/lỗi từng dòng ở mục{" "}
              <a href="#/dashboard/class-access">Mã QR &amp; nhập Excel</a> — giáo viên cũng nhập được học sinh vào lớp của mình ở đó.
            </p>
            <p className="user__text--4 admin-muted-text">
              File CSV (Excel: Lưu dạng CSV UTF-8) có cột <b>Họ tên</b> bắt buộc; các cột Tên đăng nhập, Email,
              Họ tên đầy đủ, Số điện thoại, Mật khẩu, Vai trò, Lớp, Giới tính tuỳ chọn. Để trống tên đăng nhập sẽ tự sinh từ họ tên,
              mật khẩu trống mặc định <b>123456</b>, lớp khớp theo mã hoặc tên lớp.
            </p>
            {!importResult && (
              <div className="user__layout--3 admin-flex-row">
                <label className="user__label--2 admin-gradient-surface admin-white-text admin-bg-surface">
                  <Upload className="user__upload" /> Chọn file CSV
                  <Input variant="plain" eventChange type="file" accept=".csv,text/csv" className="user__field--2" onChange={onImportFile} />
                </label>
                <Button onClick={downloadImportTemplate} className="user__button--9 admin-muted-text">
                  <Download className="user__download" /> Tải file mẫu
                </Button>
                {importRows && <span className="user__text--7">{importFileName}: <b>{importRows.length} dòng</b> sẵn sàng nhập</span>}
              </div>
            )}
            {importRows && !importResult && (
              <div className="user__panel--4">
                <table className="user__table">
                  <thead><tr className="user__table-row admin-muted-text">
                    <th className="user__header-cell">Họ tên</th><th className="user__header-cell">Tên đăng nhập</th><th className="user__header-cell">Lớp</th><th className="user__header-cell">Vai trò</th>
                  </tr></thead>
                  <tbody>
                    {importRows.slice(0, 50).map((r, i) => (
                      <tr key={i} className="user__table-row--2">
                        <td className="user__cell">{r.name}</td>
                        <td className="user__cell--2">{r.username || "(tự sinh)"}</td>
                        <td className="user__cell">{r.classCode || "—"}</td>
                        <td className="user__cell">{getRoleLabel(r.role || "student")}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {importRows.length > 50 && <p className="user__text--8 admin-muted-text">…và {importRows.length - 50} dòng nữa</p>}
              </div>
            )}
            {importResult && (
              <div className="user__block">
                <p className="user__text--9">Đã tạo <b>{importResult.created.length}/{importResult.total}</b> tài khoản{importResult.errors.length ? `, ${importResult.errors.length} dòng lỗi/cảnh báo` : ""}.</p>
                {importResult.created.length > 0 && (
                  <>
                    <div className="user__panel--5">
                      <table className="user__table">
                        <thead><tr className="user__table-row admin-muted-text">
                          <th className="user__header-cell">Họ tên</th><th className="user__header-cell">Tên đăng nhập</th><th className="user__header-cell">Mật khẩu</th><th className="user__header-cell">Lớp</th>
                        </tr></thead>
                        <tbody>
                          {importResult.created.map((u, i) => (
                            <tr key={i} className="user__table-row--2">
                              <td className="user__cell">{u.name}</td>
                              <td className="user__cell--2">{u.username}</td>
                              <td className="user__cell--2">{u.password}</td>
                              <td className="user__cell">{u.className || "—"}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <Button onClick={copyImportResult} className="user__button--10">Sao chép danh sách tài khoản</Button>
                  </>
                )}
                {importResult.errors.length > 0 && (
                  <ul className="user__list">
                    {importResult.errors.map((e, i) => <li key={i}>Dòng {e.line}{e.name ? ` (${e.name})` : ""}: {e.message}</li>)}
                  </ul>
                )}
              </div>
            )}
            {importError && <p className="user__text--10">{importError}</p>}
            <div className="user__layout--4 admin-flex-row">
              <Button onClick={() => setImportOpen(false)} className="user__button--4 admin-muted-text admin-flex-grow">Đóng</Button>
              {!importResult && (
                <Button onClick={doImport} disabled={importing || !importRows?.length} className="user__button--11 admin-gradient-surface admin-flat-shadow admin-flex-grow admin-white-text admin-bg-surface">
                  {importing ? "Đang nhập..." : `Nhập ${importRows?.length || 0} tài khoản`}
                </Button>
              )}
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
