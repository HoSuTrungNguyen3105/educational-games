import { useCallback, useEffect, useState } from 'react'
import { Database, Dices, Download, KeyRound, Pencil, RefreshCw, Trash2 } from 'lucide-react'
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

  const load = useCallback(() => {
    setError(null);
    userService.list(pager.range, { q: debouncedQuery })
      .then((res) => { setUsers(res.items); setTotal(res.total); })
      .catch(e => setError(e.message));
    // pager.range suy ra từ page hiện tại — load chạy lại khi trang đổi.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pager.range.from, pager.range.to, debouncedQuery]);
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

  // Xuất CSV toàn bộ người dùng khớp từ khóa tìm kiếm hiện tại (không chỉ
  // trang đang xem) để giáo viên in danh sách lớp / lưu hồ sơ. File có BOM
  // UTF-8 để Excel đọc đúng tiếng Việt. Không xuất mật khẩu.
  const [exporting, setExporting] = useState(false);
  const exportCsv = async () => {
    setExporting(true);
    try {
      const res = await userService.list({ from: 1, to: 100000 }, { q: debouncedQuery });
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

      <ManagementTable
        viewKey="users"
        data={users}
        serverPager={pager.props}
        error={error && !users ? error : null}
        onRetry={load}
        emptyLabel={query ? "Không tìm thấy tài khoản nào khớp tìm kiếm." : "Chưa có tài khoản nào."}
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
            if (isAdmin || u.role !== "admin") actions.push({ label: "Xoá", icon: <Trash2 />, onClick: () => confirmRemove(u), tone: "red" });
          }
          return (
            <GridCard
              key={u.id}
              title={u.name}
              badge={{ label: getRoleLabel(u.role), tone }}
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
            <td className="px-5 py-3 font-body text-ink">{u.name}</td>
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
    </div>
  );
}
