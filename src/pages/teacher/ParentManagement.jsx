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
const inputCls = "edu-w-full edu-rounded-xl edu-border edu-border-ink-10 edu-bg-white edu-px-3 edu-py-2-5 edu-text-sm edu-text-ink edu-outline-none edu-focus-border-teal";
const labelCls = "edu-block edu-text-xs edu-font-bold edu-text-ink-55 edu-mb-1";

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
    <div className="edu-space-y-4">
      <ManagementHeader
        title="Quản lý phụ huynh"
        subtitle="Quản trị xem tất cả phụ huynh và con đã liên kết. Phụ huynh chỉ xem đúng con đang liên kết với mình."
      >
        <GhostButton onClick={load} disabled={loading}><RefreshCw className="edu-h-4 edu-w-4" /> Làm mới</GhostButton>
        <PrimaryButton onClick={() => setCreateOpen(true)}><Plus className="edu-h-4 edu-w-4" /> Thêm phụ huynh</PrimaryButton>
      </ManagementHeader>

      <div className="edu-grid edu-grid-cols-2 edu-gap-3 edu-lg-grid-cols-4">
        {[
          ["Tổng phụ huynh", summary.parents ?? items.length],
          ["Đã liên kết con", summary.linkedParents ?? 0],
          ["Liên kết đang hoạt động", summary.activeLinks ?? 0],
          ["Liên kết tạm dừng", summary.pausedLinks ?? 0],
        ].map(([label, value]) => (
          <div key={label} className="note-card edu-p-4">
            <p className="edu-text-2xl edu-font-extrabold edu-text-ink">{value}</p>
            <p className="edu-mt-1-cc2c9a edu-text-xs edu-font-bold edu-text-ink-50">{label}</p>
          </div>
        ))}
      </div>

      <div className="edu-flex edu-flex-wrap edu-items-center edu-gap-2">
        <label className="edu-relative edu-min-w-220px edu-flex-1 edu-sm-max-w-sm">
          <Search className="edu-pointer-events-none edu-absolute edu-left-3 edu-top-1-2 edu-h-4 edu-w-4 edu-translate-y-1-2 edu-text-ink-35" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm phụ huynh, SĐT, con, lớp..."
            className={`${inputCls} edu-pl-9`}
          />
        </label>
        <div className="edu-flex edu-flex-wrap edu-gap-1-5">
          {FILTERS.map((f) => (
            <button
              key={f.value}
              type="button"
              onClick={() => setStatus(f.value)}
              className={`edu-rounded-full edu-px-3 edu-py-2 edu-text-xs edu-font-extrabold ${status === f.value ? "edu-bg-teal edu-text-white" : "edu-bg-white edu-text-ink-65 edu-border edu-border-ink-10"}`}
            >
              {f.label}
            </button>
          ))}
        </div>
        {loading && <span className="edu-text-xs edu-font-bold edu-text-ink-45">Đang tải...</span>}
      </div>

      {error && <p className="edu-rounded-xl edu-bg-red-50 edu-px-3 edu-py-2 edu-text-sm edu-font-semibold edu-text-red-600">{error}</p>}

      {items.length === 0 ? (
        <EmptyState
          icon={<Users className="edu-h-10 edu-w-10 edu-text-teal" />}
          title="Không có phụ huynh phù hợp"
          subtitle="Thử đổi từ khoá hoặc bộ lọc, hoặc thêm tài khoản phụ huynh mới."
        />
      ) : (
        <div className="edu-grid edu-gap-3 edu-xl-grid-cols-2">
          {items.map((parent) => (
            <article key={parent.id} className="note-card edu-min-w-0-179d12 edu-p-4 edu-sm-p-5">
              <div className="edu-flex edu-flex-wrap edu-items-start edu-gap-3">
                <span className="edu-grid edu-h-11 edu-w-11 edu-shrink-0 edu-place-items-center edu-rounded-full edu-bg-violet-100 edu-font-extrabold edu-text-violet-700">
                  {(parent.fullName || parent.name || "?").charAt(0).toUpperCase()}
                </span>
                <div className="edu-min-w-0-179d12 edu-flex-1">
                  <div className="edu-flex edu-flex-wrap edu-items-center edu-gap-2">
                    <h2 className="edu-font-extrabold edu-text-ink">{parent.fullName || parent.name}</h2>
                    <span className={`edu-rounded-full edu-px-2 edu-py-0-5 edu-text-11px edu-font-extrabold ${parent.status === "suspended" ? "edu-bg-rose-100 edu-text-rose-700" : "edu-bg-emerald-100 edu-text-emerald-700"}`}>
                      {parent.status === "suspended" ? "Đang khoá" : "Đang hoạt động"}
                    </span>
                  </div>
                  <p className="edu-mt-0-5-f8e47d edu-text-xs edu-font-semibold edu-text-ink-50">@{parent.username} · {parent.childrenCount || 0} con liên kết</p>
                  <div className="edu-mt-2-2c9310 edu-flex edu-flex-wrap edu-gap-x-4 edu-gap-y-1 edu-text-xs edu-text-ink-65">
                    <span className="edu-inline-flex edu-items-center edu-gap-1"><Phone className="edu-h-3-5 edu-w-3-5" />{parent.phone || "Chưa có SĐT"}</span>
                    <span className="edu-inline-flex edu-min-w-0-179d12 edu-items-center edu-gap-1"><Mail className="edu-h-3-5 edu-w-3-5 edu-shrink-0" /><span className="edu-truncate">{parent.email || "Chưa có email"}</span></span>
                  </div>
                </div>
                <div className="edu-flex edu-shrink-0 edu-flex-wrap edu-gap-1-5">
                  <GhostButton onClick={() => openEdit(parent)}><Pencil className="edu-h-4 edu-w-4" /> Sửa</GhostButton>
                  <GhostButton onClick={() => openLink(parent)}><Link2 className="edu-h-4 edu-w-4" /> Liên kết con</GhostButton>
                </div>
              </div>

              <div className="edu-mt-4 edu-space-y-2">
                {(parent.children || []).length === 0 ? (
                  <p className="edu-rounded-xl edu-bg-amber-50 edu-px-3 edu-py-2-5 edu-text-sm edu-font-semibold edu-text-amber-800">Chưa liên kết với học sinh nào.</p>
                ) : parent.children.map((child) => (
                  <div key={`${parent.id}-${child.id}`} className="edu-rounded-2xl edu-border edu-border-ink-10 edu-bg-white edu-p-3">
                    <div className="edu-flex edu-flex-wrap edu-items-start edu-gap-2">
                      <UserRound className="edu-mt-0-5-f8e47d edu-h-4 edu-w-4 edu-shrink-0 edu-text-teal" />
                      <div className="edu-min-w-0-179d12 edu-flex-1">
                        <p className="edu-font-bold edu-text-ink">{child.fullName || child.name} <span className="edu-text-xs edu-font-semibold edu-text-ink-45">@{child.username}</span></p>
                        <p className="edu-text-xs edu-text-ink-55">{childClassLabel(child)} · Liên kết {fmtDate(child.linkedAt)}</p>
                      </div>
                      <span className={`edu-rounded-full edu-px-2 edu-py-0-5 edu-text-11px edu-font-extrabold ${child.linkStatus === "paused" ? "edu-bg-amber-100 edu-text-amber-800" : "edu-bg-emerald-100 edu-text-emerald-700"}`}>
                        {child.linkStatus === "paused" ? "Tạm dừng" : "Đang liên kết"}
                      </span>
                    </div>
                    <div className="edu-mt-3 edu-flex edu-flex-wrap edu-items-center edu-gap-2">
                      <label className="edu-text-xs edu-font-bold edu-text-ink-55">Quan hệ</label>
                      <select
                        value={child.relationship || "guardian"}
                        disabled={busyKey === `rel-${parent.id}-${child.id}`}
                        onChange={(e) => run(
                          `rel-${parent.id}-${child.id}`,
                          () => parentApi.adminUpdateLink(parent.id, child.id, { relationship: e.target.value }),
                          "Đã cập nhật quan hệ",
                        )}
                        className="edu-rounded-lg edu-border edu-border-ink-10 edu-bg-white edu-px-2 edu-py-1-5 edu-text-xs edu-font-bold"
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
                        className="edu-inline-flex edu-items-center edu-gap-1 edu-rounded-lg edu-border edu-border-ink-10 edu-px-2-5 edu-py-1-5 edu-text-xs edu-font-extrabold edu-text-ink-70 edu-disabled-opacity-50"
                      >
                        {child.linkStatus === "paused" ? <Unlock className="edu-h-3-5 edu-w-3-5" /> : <Ban className="edu-h-3-5 edu-w-3-5" />}
                        {child.linkStatus === "paused" ? "Kích hoạt" : "Tạm dừng"}
                      </button>
                      <button
                        type="button"
                        disabled={!!busyKey}
                        onClick={() => unlink(parent, child)}
                        className="edu-inline-flex edu-items-center edu-gap-1 edu-rounded-lg edu-border edu-border-red-200 edu-px-2-5 edu-py-1-5 edu-text-xs edu-font-extrabold edu-text-red-600 edu-disabled-opacity-50"
                      >
                        <Trash2 className="edu-h-3-5 edu-w-3-5" /> Gỡ liên kết
                      </button>
                      <span className="edu-text-11px edu-font-semibold edu-text-ink-40">{relationshipLabel(child.relationship)}</span>
                    </div>
                  </div>
                ))}
              </div>

              {(parent.history || []).length > 0 && (
                <details className="edu-mt-3 edu-rounded-xl edu-bg-slate-50 edu-px-3 edu-py-2">
                  <summary className="edu-cursor-pointer edu-text-xs edu-font-extrabold edu-text-ink-60">Lịch sử liên kết gần nhất</summary>
                  <ul className="edu-mt-2-2c9310 edu-space-y-1 edu-text-xs edu-text-ink-60">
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
          <form onSubmit={saveEdit} className="edu-space-y-3">
            <h2 className="edu-text-lg edu-font-extrabold edu-text-ink">Sửa phụ huynh</h2>
            <div><label className={labelCls}>Tên đăng nhập ({USERNAME_HINT})</label><input required autoCapitalize="none" spellCheck={false} value={editForm.username} onChange={(e) => setEditForm({ ...editForm, username: e.target.value })} className={inputCls} /></div>
            <div><label className={labelCls}>Tên hiển thị</label><input required value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} className={inputCls} /></div>
            <div><label className={labelCls}>Họ tên đầy đủ</label><input value={editForm.fullName} onChange={(e) => setEditForm({ ...editForm, fullName: e.target.value })} className={inputCls} /></div>
            <div className="edu-grid edu-gap-3 edu-sm-grid-cols-2">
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
            <div className="edu-flex edu-justify-end edu-gap-2 edu-pt-1">
              <GhostButton type="button" onClick={() => setEditParent(null)}>Huỷ</GhostButton>
              <PrimaryButton type="submit" disabled={!!busyKey}><Check className="edu-h-4 edu-w-4" /> Lưu</PrimaryButton>
            </div>
          </form>
        </Modal>
      )}

      {createOpen && (
        <Modal onClose={() => setCreateOpen(false)}>
          <form onSubmit={createParent} className="edu-space-y-3">
            <h2 className="edu-text-lg edu-font-extrabold edu-text-ink">Thêm tài khoản phụ huynh</h2>
            <div className="edu-grid edu-gap-3 edu-sm-grid-cols-2">
              <div><label className={labelCls}>Tên đăng nhập ({USERNAME_HINT})</label><input required autoCapitalize="none" spellCheck={false} value={createForm.username} onChange={(e) => setCreateForm({ ...createForm, username: e.target.value })} className={inputCls} /></div>
              <div><label className={labelCls}>Mật khẩu (≥10 ký tự, chữ + số)</label><input required type="password" value={createForm.password} onChange={(e) => setCreateForm({ ...createForm, password: e.target.value })} className={inputCls} /></div>
              <div><label className={labelCls}>Tên hiển thị</label><input required value={createForm.name} onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })} className={inputCls} /></div>
              <div><label className={labelCls}>Họ tên đầy đủ</label><input value={createForm.fullName} onChange={(e) => setCreateForm({ ...createForm, fullName: e.target.value })} className={inputCls} /></div>
              <div><label className={labelCls}>Số điện thoại / Zalo</label><input value={createForm.phone} onChange={(e) => setCreateForm({ ...createForm, phone: e.target.value })} className={inputCls} /></div>
              <div><label className={labelCls}>Email</label><input type="email" value={createForm.email} onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })} className={inputCls} /></div>
            </div>
            <div className="edu-flex edu-justify-end edu-gap-2 edu-pt-1">
              <GhostButton type="button" onClick={() => setCreateOpen(false)}>Huỷ</GhostButton>
              <PrimaryButton type="submit" disabled={!!busyKey}><Plus className="edu-h-4 edu-w-4" /> Tạo phụ huynh</PrimaryButton>
            </div>
          </form>
        </Modal>
      )}

      {linkParent && (
        <Modal onClose={() => setLinkParent(null)} wide>
          <form onSubmit={saveLink} className="edu-space-y-3">
            <h2 className="edu-text-lg edu-font-extrabold edu-text-ink">Liên kết con cho {linkParent.fullName || linkParent.name}</h2>
            <div>
              <label className={labelCls}>Tìm học sinh theo tên, tên đăng nhập hoặc mã học sinh</label>
              <input value={studentQuery} onChange={(e) => setStudentQuery(e.target.value)} placeholder="Nhập tên học sinh..." className={inputCls} autoFocus />
            </div>
            <div className="edu-max-h-72 edu-space-y-1-5 edu-overflow-y-auto edu-pr-1">
              {studentsLoading ? <p className="edu-py-4 edu-text-center edu-text-sm edu-font-bold edu-text-ink-45">Đang tìm học sinh...</p>
                : students.length === 0 ? <p className="edu-py-4 edu-text-center edu-text-sm edu-text-ink-45">Chưa có học sinh phù hợp.</p>
                  : students.map((student) => (
                    <button
                      key={student.id}
                      type="button"
                      onClick={() => setSelectedStudent(student)}
                      className={`edu-flex edu-w-full edu-items-center edu-gap-3 edu-rounded-xl edu-border edu-px-3 edu-py-2-5 edu-text-left ${selectedStudent?.id === student.id ? "edu-border-teal edu-bg-teal-10" : "edu-border-ink-10 edu-bg-white"}`}
                    >
                      <span className="edu-min-w-0-179d12 edu-flex-1">
                        <span className="edu-block edu-truncate edu-font-bold edu-text-ink">{student.fullName || student.name}</span>
                        <span className="edu-block edu-text-xs edu-text-ink-50">@{student.username} · {childClassLabel(student)}</span>
                      </span>
                      {selectedStudent?.id === student.id && <Check className="edu-h-4 edu-w-4 edu-text-teal" />}
                    </button>
                  ))}
            </div>
            <div>
              <label className={labelCls}>Quan hệ với học sinh</label>
              <select value={relationship} onChange={(e) => setRelationship(e.target.value)} className={inputCls}>
                {RELATIONSHIPS.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
              </select>
            </div>
            <div className="edu-flex edu-justify-end edu-gap-2 edu-pt-1">
              <GhostButton type="button" onClick={() => setLinkParent(null)}>Huỷ</GhostButton>
              <PrimaryButton type="submit" disabled={!selectedStudent || !!busyKey}><Link2 className="edu-h-4 edu-w-4" /> Liên kết</PrimaryButton>
            </div>
          </form>
        </Modal>
      )}

      <ConfirmModal {...confirmProps} />
    </div>
  );
}
