/* eslint-disable react-hooks/set-state-in-effect -- tải danh sách phụ huynh theo bộ lọc */
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Ban, Check, Link2, Mail, Pencil, Phone, Plus, RefreshCw,
  Search, Trash2, Unlock, UserRound, Users,
} from "lucide-react";
import { parentApi } from "../../services/parentApi.js";
import { userService } from "../../services/api.js";
import {
  ConfirmModal, EmptyState, ErrorState, GhostButton, Loader,
  ManagementHeader, Modal, PrimaryButton,
} from "../../components/ui";
import { useConfirm } from "../../hooks/useConfirm.js";
import { gradeForAgeCode } from "../../lib/ageCodes.js";
import { usernameError, USERNAME_HINT, normalizeUsername } from "../../lib/username.js";
import { formatDateVN } from "../../lib/formatVi.js";

const RELATIONSHIPS = [
  { value: "father", label: "Cha" },
  { value: "mother", label: "Mẹ" },
  { value: "guardian", label: "Người giám hộ" },
  { value: "other", label: "Khác" },
];
const relationshipLabel = (value) => RELATIONSHIPS.find((r) => r.value === value)?.label || "Người giám hộ";
const FILTERS = [
  { value: "all", label: "Tất cả" },
  { value: "linked", label: "Đã liên kết" },
  { value: "unlinked", label: "Chưa liên kết" },
  { value: "active", label: "Đang hoạt động" },
  { value: "suspended", label: "Đang khoá" },
];
const inputCls = "w-full rounded-xl border border-ink/10 bg-white px-3 py-2.5 text-sm text-ink outline-none focus:border-teal";
const labelCls = "block text-xs font-bold text-ink/55 mb-1";

function childClassLabel(child) {
  const grade = gradeForAgeCode(child?.ageCode);
  const parts = [];
  if (grade) parts.push(`Lớp ${grade}`);
  if (child?.className) parts.push(`lớp ${child.className}`);
  if (child?.classCode && child.classCode !== child.className) parts.push(`mã ${child.classCode}`);
  return parts.join(" · ") || "Chưa xếp lớp";
}

function fmtDate(value) {
  return formatDateVN(value);
}

export default function ParentManagement({ showToast }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [busyKey, setBusyKey] = useState("");
  const [editParent, setEditParent] = useState(null);
  const [editForm, setEditForm] = useState({ username: "", name: "", fullName: "", phone: "", email: "", status: "active" });
  const [createOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState({ username: "", password: "", name: "", fullName: "", phone: "", email: "" });
  const [linkParent, setLinkParent] = useState(null);
  const [studentQuery, setStudentQuery] = useState("");
  const [students, setStudents] = useState([]);
  const [studentsLoading, setStudentsLoading] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [relationship, setRelationship] = useState("guardian");
  const { askConfirm, confirmProps } = useConfirm();

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setData(await parentApi.adminParents({ q: debouncedQuery, status }));
    } catch (e) {
      setError(e.message || "Không tải được danh sách phụ huynh.");
    } finally {
      setLoading(false);
    }
  }, [debouncedQuery, status]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(query.trim()), 350);
    return () => clearTimeout(t);
  }, [query]);

  useEffect(() => {
    if (!linkParent) return undefined;
    let alive = true;
    const t = setTimeout(async () => {
      setStudentsLoading(true);
      try {
        const rows = await parentApi.adminSearchStudents(studentQuery.trim(), 50);
        if (alive) setStudents(Array.isArray(rows) ? rows : []);
      } catch (e) {
        if (alive) showToast?.(e.message || "Không tìm được học sinh", "error");
      } finally {
        if (alive) setStudentsLoading(false);
      }
    }, 300);
    return () => { alive = false; clearTimeout(t); };
  }, [linkParent, studentQuery, showToast]);

  const summary = data?.summary || {};
  const items = useMemo(() => data?.items || [], [data]);

  async function run(key, action, success) {
    setBusyKey(key);
    try {
      await action();
      showToast?.(success, "success");
      await load();
      return true;
    } catch (e) {
      showToast?.(e.message || "Thao tác thất bại", "error");
      return false;
    } finally {
      setBusyKey("");
    }
  }

  function openEdit(parent) {
    setEditParent(parent);
    setEditForm({
      username: parent.username || "",
      name: parent.name || "",
      fullName: parent.fullName || parent.name || "",
      phone: parent.phone || "",
      email: parent.email || "",
      status: parent.status || "active",
    });
  }

  async function saveEdit(e) {
    e.preventDefault();
    if (!editParent) return;
    if (normalizeUsername(editForm.username) !== normalizeUsername(editParent.username)) {
      const unameErr = usernameError(editForm.username);
      if (unameErr) { showToast?.(unameErr, "error"); return; }
    }
    const ok = await run(`edit-${editParent.id}`, () => parentApi.adminUpdateParent(editParent.id, { ...editForm, username: normalizeUsername(editForm.username) }), "Đã cập nhật phụ huynh");
    if (ok) setEditParent(null);
  }

  async function createParent(e) {
    e.preventDefault();
    const unameErr = usernameError(createForm.username);
    if (unameErr) { showToast?.(unameErr, "error"); return; }
    if (createForm.password.length < 10 || !/[A-Za-zÀ-ỹ]/.test(createForm.password) || !/\d/.test(createForm.password)) {
      showToast?.("Mật khẩu phụ huynh phải có ít nhất 10 ký tự, gồm chữ và số", "error");
      return;
    }
    const ok = await run("create", () => userService.create({
      ...createForm, username: normalizeUsername(createForm.username),
      fullName: createForm.fullName || createForm.name,
      role: "parent",
    }), "Đã tạo tài khoản phụ huynh");
    if (ok) {
      setCreateOpen(false);
      setCreateForm({ username: "", password: "", name: "", fullName: "", phone: "", email: "" });
    }
  }

  function openLink(parent) {
    setLinkParent(parent);
    setStudentQuery("");
    setStudents([]);
    setSelectedStudent(null);
    setRelationship("guardian");
  }

  async function saveLink(e) {
    e.preventDefault();
    if (!linkParent || !selectedStudent) return;
    const ok = await run(
      `link-${linkParent.id}`,
      () => parentApi.adminLinkChild(linkParent.id, selectedStudent.id, relationship),
      `Đã liên kết ${linkParent.fullName || linkParent.name} với ${selectedStudent.name}`,
    );
    if (ok) setLinkParent(null);
  }

  function unlink(parent, child) {
    askConfirm({
      title: "Gỡ liên kết phụ huynh - học sinh",
      message: `Gỡ liên kết giữa ${parent.fullName || parent.name} và ${child.name}? Phụ huynh sẽ không còn xem được dữ liệu của học sinh này.`,
      confirmLabel: "Gỡ liên kết",
      danger: true,
      onConfirm: () => run(
        `unlink-${parent.id}-${child.id}`,
        () => parentApi.adminUnlinkChild(parent.id, child.id),
        "Đã gỡ liên kết",
      ),
    });
  }

  if (loading && !data) return <Loader label="Đang tải phụ huynh..." />;
  if (error && !data) return <ErrorState title="Không tải được phụ huynh" subtitle={error} onRetry={load} />;

  return (
    <div className="space-y-4">
      <ManagementHeader
        title="Quản lý phụ huynh"
        subtitle="Quản trị xem tất cả phụ huynh và con đã liên kết. Phụ huynh chỉ xem đúng con đang liên kết với mình."
      >
        <GhostButton onClick={load} disabled={loading}><RefreshCw className="h-4 w-4" /> Làm mới</GhostButton>
        <PrimaryButton onClick={() => setCreateOpen(true)}><Plus className="h-4 w-4" /> Thêm phụ huynh</PrimaryButton>
      </ManagementHeader>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          ["Tổng phụ huynh", summary.parents ?? items.length],
          ["Đã liên kết con", summary.linkedParents ?? 0],
          ["Liên kết đang hoạt động", summary.activeLinks ?? 0],
          ["Liên kết tạm dừng", summary.pausedLinks ?? 0],
        ].map(([label, value]) => (
          <div key={label} className="note-card p-4">
            <p className="text-2xl font-extrabold text-ink">{value}</p>
            <p className="mt-1 text-xs font-bold text-ink/50">{label}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <label className="relative min-w-[220px] flex-1 sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/35" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm phụ huynh, SĐT, con, lớp..."
            className={`${inputCls} pl-9`}
          />
        </label>
        <div className="flex flex-wrap gap-1.5">
          {FILTERS.map((f) => (
            <button
              key={f.value}
              type="button"
              onClick={() => setStatus(f.value)}
              className={`rounded-full px-3 py-2 text-xs font-extrabold ${status === f.value ? "bg-teal text-white" : "bg-white text-ink/65 border border-ink/10"}`}
            >
              {f.label}
            </button>
          ))}
        </div>
        {loading && <span className="text-xs font-bold text-ink/45">Đang tải...</span>}
      </div>

      {error && <p className="rounded-xl bg-red-50 px-3 py-2 text-sm font-semibold text-red-600">{error}</p>}

      {items.length === 0 ? (
        <EmptyState
          icon={<Users className="h-10 w-10 text-teal" />}
          title="Không có phụ huynh phù hợp"
          subtitle="Thử đổi từ khoá hoặc bộ lọc, hoặc thêm tài khoản phụ huynh mới."
        />
      ) : (
        <div className="grid gap-3 xl:grid-cols-2">
          {items.map((parent) => (
            <article key={parent.id} className="note-card min-w-0 p-4 sm:p-5">
              <div className="flex flex-wrap items-start gap-3">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-violet-100 font-extrabold text-violet-700">
                  {(parent.fullName || parent.name || "?").charAt(0).toUpperCase()}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-extrabold text-ink">{parent.fullName || parent.name}</h2>
                    <span className={`rounded-full px-2 py-0.5 text-[11px] font-extrabold ${parent.status === "suspended" ? "bg-rose-100 text-rose-700" : "bg-emerald-100 text-emerald-700"}`}>
                      {parent.status === "suspended" ? "Đang khoá" : "Đang hoạt động"}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs font-semibold text-ink/50">@{parent.username} · {parent.childrenCount || 0} con liên kết</p>
                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink/65">
                    <span className="inline-flex items-center gap-1"><Phone className="h-3.5 w-3.5" />{parent.phone || "Chưa có SĐT"}</span>
                    <span className="inline-flex min-w-0 items-center gap-1"><Mail className="h-3.5 w-3.5 shrink-0" /><span className="truncate">{parent.email || "Chưa có email"}</span></span>
                  </div>
                </div>
                <div className="flex shrink-0 flex-wrap gap-1.5">
                  <GhostButton onClick={() => openEdit(parent)}><Pencil className="h-4 w-4" /> Sửa</GhostButton>
                  <GhostButton onClick={() => openLink(parent)}><Link2 className="h-4 w-4" /> Liên kết con</GhostButton>
                </div>
              </div>

              <div className="mt-4 space-y-2">
                {(parent.children || []).length === 0 ? (
                  <p className="rounded-xl bg-amber-50 px-3 py-2.5 text-sm font-semibold text-amber-800">Chưa liên kết với học sinh nào.</p>
                ) : parent.children.map((child) => (
                  <div key={`${parent.id}-${child.id}`} className="rounded-2xl border border-ink/10 bg-white p-3">
                    <div className="flex flex-wrap items-start gap-2">
                      <UserRound className="mt-0.5 h-4 w-4 shrink-0 text-teal" />
                      <div className="min-w-0 flex-1">
                        <p className="font-bold text-ink">{child.fullName || child.name} <span className="text-xs font-semibold text-ink/45">@{child.username}</span></p>
                        <p className="text-xs text-ink/55">{childClassLabel(child)} · Liên kết {fmtDate(child.linkedAt)}</p>
                      </div>
                      <span className={`rounded-full px-2 py-0.5 text-[11px] font-extrabold ${child.linkStatus === "paused" ? "bg-amber-100 text-amber-800" : "bg-emerald-100 text-emerald-700"}`}>
                        {child.linkStatus === "paused" ? "Tạm dừng" : "Đang liên kết"}
                      </span>
                    </div>
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <label className="text-xs font-bold text-ink/55">Quan hệ</label>
                      <select
                        value={child.relationship || "guardian"}
                        disabled={busyKey === `rel-${parent.id}-${child.id}`}
                        onChange={(e) => run(
                          `rel-${parent.id}-${child.id}`,
                          () => parentApi.adminUpdateLink(parent.id, child.id, { relationship: e.target.value }),
                          "Đã cập nhật quan hệ",
                        )}
                        className="rounded-lg border border-ink/10 bg-white px-2 py-1.5 text-xs font-bold"
                      >
                        {RELATIONSHIPS.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
                      </select>
                      <button
                        type="button"
                        disabled={!!busyKey}
                        onClick={() => run(
                          `pause-${parent.id}-${child.id}`,
                          () => parentApi.adminUpdateLink(parent.id, child.id, { status: child.linkStatus === "paused" ? "active" : "paused" }),
                          child.linkStatus === "paused" ? "Đã kích hoạt liên kết" : "Đã tạm dừng liên kết",
                        )}
                        className="inline-flex items-center gap-1 rounded-lg border border-ink/10 px-2.5 py-1.5 text-xs font-extrabold text-ink/70 disabled:opacity-50"
                      >
                        {child.linkStatus === "paused" ? <Unlock className="h-3.5 w-3.5" /> : <Ban className="h-3.5 w-3.5" />}
                        {child.linkStatus === "paused" ? "Kích hoạt" : "Tạm dừng"}
                      </button>
                      <button
                        type="button"
                        disabled={!!busyKey}
                        onClick={() => unlink(parent, child)}
                        className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2.5 py-1.5 text-xs font-extrabold text-red-600 disabled:opacity-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" /> Gỡ liên kết
                      </button>
                      <span className="text-[11px] font-semibold text-ink/40">{relationshipLabel(child.relationship)}</span>
                    </div>
                  </div>
                ))}
              </div>

              {(parent.history || []).length > 0 && (
                <details className="mt-3 rounded-xl bg-slate-50 px-3 py-2">
                  <summary className="cursor-pointer text-xs font-extrabold text-ink/60">Lịch sử liên kết gần nhất</summary>
                  <ul className="mt-2 space-y-1 text-xs text-ink/60">
                    {parent.history.map((h) => (
                      <li key={h.id}>{fmtDate(h.at)} · {h.action === "link" ? "Liên kết" : h.action === "unlink" ? "Gỡ liên kết" : "Cập nhật"} {h.studentName || ""} · {relationshipLabel(h.relationship)} · {h.status === "paused" ? "Tạm dừng" : "Đang liên kết"}</li>
                    ))}
                  </ul>
                </details>
              )}
            </article>
          ))}
        </div>
      )}

      {editParent && (
        <Modal onClose={() => setEditParent(null)}>
          <form onSubmit={saveEdit} className="space-y-3">
            <h2 className="text-lg font-extrabold text-ink">Sửa phụ huynh</h2>
            <div><label className={labelCls}>Tên đăng nhập ({USERNAME_HINT})</label><input required autoCapitalize="none" spellCheck={false} value={editForm.username} onChange={(e) => setEditForm({ ...editForm, username: e.target.value })} className={inputCls} /></div>
            <div><label className={labelCls}>Tên hiển thị</label><input required value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} className={inputCls} /></div>
            <div><label className={labelCls}>Họ tên đầy đủ</label><input value={editForm.fullName} onChange={(e) => setEditForm({ ...editForm, fullName: e.target.value })} className={inputCls} /></div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div><label className={labelCls}>Số điện thoại / Zalo</label><input value={editForm.phone} onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })} className={inputCls} /></div>
              <div><label className={labelCls}>Email</label><input type="email" value={editForm.email} onChange={(e) => setEditForm({ ...editForm, email: e.target.value })} className={inputCls} /></div>
            </div>
            <div>
              <label className={labelCls}>Trạng thái tài khoản</label>
              <select value={editForm.status} onChange={(e) => setEditForm({ ...editForm, status: e.target.value })} className={inputCls}>
                <option value="active">Đang hoạt động</option>
                <option value="suspended">Khoá tài khoản</option>
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <GhostButton type="button" onClick={() => setEditParent(null)}>Huỷ</GhostButton>
              <PrimaryButton type="submit" disabled={!!busyKey}><Check className="h-4 w-4" /> Lưu</PrimaryButton>
            </div>
          </form>
        </Modal>
      )}

      {createOpen && (
        <Modal onClose={() => setCreateOpen(false)}>
          <form onSubmit={createParent} className="space-y-3">
            <h2 className="text-lg font-extrabold text-ink">Thêm tài khoản phụ huynh</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <div><label className={labelCls}>Tên đăng nhập ({USERNAME_HINT})</label><input required autoCapitalize="none" spellCheck={false} value={createForm.username} onChange={(e) => setCreateForm({ ...createForm, username: e.target.value })} className={inputCls} /></div>
              <div><label className={labelCls}>Mật khẩu (≥10 ký tự, chữ + số)</label><input required type="password" value={createForm.password} onChange={(e) => setCreateForm({ ...createForm, password: e.target.value })} className={inputCls} /></div>
              <div><label className={labelCls}>Tên hiển thị</label><input required value={createForm.name} onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })} className={inputCls} /></div>
              <div><label className={labelCls}>Họ tên đầy đủ</label><input value={createForm.fullName} onChange={(e) => setCreateForm({ ...createForm, fullName: e.target.value })} className={inputCls} /></div>
              <div><label className={labelCls}>Số điện thoại / Zalo</label><input value={createForm.phone} onChange={(e) => setCreateForm({ ...createForm, phone: e.target.value })} className={inputCls} /></div>
              <div><label className={labelCls}>Email</label><input type="email" value={createForm.email} onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })} className={inputCls} /></div>
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <GhostButton type="button" onClick={() => setCreateOpen(false)}>Huỷ</GhostButton>
              <PrimaryButton type="submit" disabled={!!busyKey}><Plus className="h-4 w-4" /> Tạo phụ huynh</PrimaryButton>
            </div>
          </form>
        </Modal>
      )}

      {linkParent && (
        <Modal onClose={() => setLinkParent(null)} wide>
          <form onSubmit={saveLink} className="space-y-3">
            <h2 className="text-lg font-extrabold text-ink">Liên kết con cho {linkParent.fullName || linkParent.name}</h2>
            <div>
              <label className={labelCls}>Tìm học sinh theo tên, tên đăng nhập hoặc mã học sinh</label>
              <input value={studentQuery} onChange={(e) => setStudentQuery(e.target.value)} placeholder="Nhập tên học sinh..." className={inputCls} autoFocus />
            </div>
            <div className="max-h-72 space-y-1.5 overflow-y-auto pr-1">
              {studentsLoading ? <p className="py-4 text-center text-sm font-bold text-ink/45">Đang tìm học sinh...</p>
                : students.length === 0 ? <p className="py-4 text-center text-sm text-ink/45">Chưa có học sinh phù hợp.</p>
                  : students.map((student) => (
                    <button
                      key={student.id}
                      type="button"
                      onClick={() => setSelectedStudent(student)}
                      className={`flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left ${selectedStudent?.id === student.id ? "border-teal bg-teal/10" : "border-ink/10 bg-white"}`}
                    >
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-bold text-ink">{student.fullName || student.name}</span>
                        <span className="block text-xs text-ink/50">@{student.username} · {childClassLabel(student)}</span>
                      </span>
                      {selectedStudent?.id === student.id && <Check className="h-4 w-4 text-teal" />}
                    </button>
                  ))}
            </div>
            <div>
              <label className={labelCls}>Quan hệ với học sinh</label>
              <select value={relationship} onChange={(e) => setRelationship(e.target.value)} className={inputCls}>
                {RELATIONSHIPS.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <GhostButton type="button" onClick={() => setLinkParent(null)}>Huỷ</GhostButton>
              <PrimaryButton type="submit" disabled={!selectedStudent || !!busyKey}><Link2 className="h-4 w-4" /> Liên kết</PrimaryButton>
            </div>
          </form>
        </Modal>
      )}

      <ConfirmModal {...confirmProps} />
    </div>
  );
}
