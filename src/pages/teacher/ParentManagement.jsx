/* eslint-disable react-hooks/set-state-in-effect -- tải danh sách phụ huynh theo bộ lọc */
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Ban, Check, Eye, Link2, Mail, Pencil, Phone, Plus, RefreshCw,
  Search, Trash2, Unlock, UserRound, Users,
} from "lucide-react";
import { parentApi } from "../../services/parentApi.js";
import { hubService, userService } from "../../services/api.js";
import { ConfirmModal, EmptyState, ErrorState, Loader, ManagementHeader, Modal, Button, Input, Select } from "../../components/ui";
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
const inputCls = "parent__field admin-bg-surface";
const labelCls = "parent__label admin-muted-text";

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
  const [preview, setPreview] = useState(null);
  const [fontScales, setFontScales] = useState({});
  const [previewLoading, setPreviewLoading] = useState(false);
  const { askConfirm, confirmProps } = useConfirm();

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const next = await parentApi.adminParents({ q: debouncedQuery, status });
      setData(next);
      const list = next?.items || next?.parents || (Array.isArray(next) ? next : []);
      const entries = await Promise.all(list.map(async (parent) => {
        try { const r = await hubService.adminParentPrefs(parent.id); return [parent.id, String(r?.prefs?.fontScale ?? 1.15)]; }
        catch { return [parent.id, "1.15"]; }
      }));
      setFontScales(Object.fromEntries(entries));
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

  async function openPreview(parent) {
    setPreview({ parent, data: null });
    setPreviewLoading(true);
    try {
      const data = await parentApi.adminPreviewParent(parent.id);
      setPreview({ parent, data });
    } catch (e) {
      showToast?.(e.message || "Không tải được bản xem trước", "error");
      setPreview(null);
    } finally {
      setPreviewLoading(false);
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
    <div className="parent__block">
      <ManagementHeader
        title="Quản lý phụ huynh"
        subtitle="Quản trị xem tất cả phụ huynh và con đã liên kết. Phụ huynh chỉ xem đúng con đang liên kết với mình."
      >
        <Button variant="ghost" onClick={load} disabled={loading}><RefreshCw className="parent__refresh-cw" /> Làm mới</Button>
        <Button variant="primary" onClick={() => setCreateOpen(true)}><Plus className="parent__plus" /> Thêm phụ huynh</Button>
      </ManagementHeader>

      <div className="parent__grid">
        {[
          ["Tổng phụ huynh", summary.parents ?? items.length],
          ["Đã liên kết con", summary.linkedParents ?? 0],
          ["Liên kết đang hoạt động", summary.activeLinks ?? 0],
          ["Liên kết tạm dừng", summary.pausedLinks ?? 0],
        ].map(([label, value]) => (
          <div key={label} className="parent__block--2 note-card">
            <p className="parent__text">{value}</p>
            <p className="parent__text--2 admin-muted-text">{label}</p>
          </div>
        ))}
      </div>

      <div className="parent__layout admin-flex-row">
        <label className="parent__label--2 admin-flex-grow admin-relative">
          <Search className="parent__search admin-muted-text" />
          <Input variant="plain" eventChange
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm phụ huynh, SĐT, con, lớp..."
            className={`${inputCls} parent__field--2`}
          />
        </label>
        <div className="parent__layout--2 admin-flex-row">
          {FILTERS.map((f) => (
            <Button
              key={f.value}
              type="button"
              onClick={() => setStatus(f.value)}
              className={`parent__button admin-pill ${status === f.value ? "parent__button--2 admin-white-text admin-bg-surface admin-accent-surface" : "parent__button--3 admin-muted-text admin-bg-surface"}`}
            >
              {f.label}
            </Button>
          ))}
        </div>
        {loading && <span className="parent__text--3 admin-muted-text">Đang tải...</span>}
      </div>

      {error && <p className="parent__badge admin-bg-surface admin-accent-surface">{error}</p>}

      {items.length === 0 ? (
        <EmptyState
          icon={<Users className="parent__empty-state" />}
          title="Không có phụ huynh phù hợp"
          subtitle="Thử đổi từ khoá hoặc bộ lọc, hoặc thêm tài khoản phụ huynh mới."
        />
      ) : (
        <div className="parent__grid--2">
          {items.map((parent) => (
            <article key={parent.id} className="parent__card admin-min-width-zero note-card">
              <div className="parent__layout--3 admin-flex-row">
                <span className="parent__badge--2 admin-bg-surface admin-accent-surface admin-pill">
                  {(parent.fullName || parent.name || "?").charAt(0).toUpperCase()}
                </span>
                <div className="parent__block--3 admin-flex-grow admin-min-width-zero">
                  <div className="parent__layout admin-flex-row">
                    <h2 className="parent__section-title">{parent.fullName || parent.name}</h2>
                    <span className={`parent__text--4 admin-pill ${parent.status === "suspended" ? "parent__text--5 admin-bg-surface admin-accent-surface" : "parent__text--6 admin-bg-surface admin-accent-surface"}`}>
                      {parent.status === "suspended" ? "Đang khoá" : "Đang hoạt động"}
                    </span>
                  </div>
                  <p className="parent__text--7 admin-muted-text">@{parent.username} · {parent.childrenCount || 0} con liên kết</p>
                  <div className="parent__layout--4 admin-muted-text admin-flex-row">
                    <span className="parent__text--8"><Phone className="parent__phone" />{parent.phone || "Chưa có SĐT"}</span>
                    <span className="parent__text--9 admin-min-width-zero"><Mail className="parent__mail" /><span className="parent__text--10">{parent.email || "Chưa có email"}</span></span>
                  </div>
                </div>
                <div className="parent__layout--5 admin-flex-row">
                  <Button variant="ghost" onClick={() => openPreview(parent)}><Eye className="parent__pencil" /> Xem trước</Button>
                  <Button variant="ghost" onClick={() => openEdit(parent)}><Pencil className="parent__pencil" /> Sửa</Button>
                  <Button variant="ghost" onClick={() => openLink(parent)}><Link2 className="parent__link2" /> Liên kết con</Button>
                  <Select variant="plain" eventChange aria-label={`Cỡ chữ của ${parent.name}`} value={fontScales[parent.id] || "1.15"}
                    onChange={async (e) => { try { await hubService.saveAdminParentPrefs(parent.id, { fontScale: Number(e.target.value) }); setFontScales((prev) => ({ ...prev, [parent.id]: e.target.value })); showToast?.(`Đã đặt cỡ chữ cho ${parent.name}`, "success"); } catch (err) { showToast?.(err.message || "Lưu cỡ chữ thất bại", "error"); } }}>
                    <option value="1">Chữ thường</option><option value="1.15">Chữ lớn</option>
                    <option value="1.3">Chữ rất lớn</option><option value="1.45">Chữ cực lớn</option>
                  </Select>
                </div>
              </div>

              <div className="parent__block--4">
                {(parent.children || []).length === 0 ? (
                  <p className="parent__badge--3 admin-bg-surface admin-accent-surface">Chưa liên kết với học sinh nào.</p>
                ) : parent.children.map((child) => (
                  <div key={`${parent.id}-${child.id}`} className="parent__panel admin-bg-surface">
                    <div className="parent__layout--6 admin-flex-row">
                      <UserRound className="parent__user-round" />
                      <div className="parent__block--3 admin-flex-grow admin-min-width-zero">
                        <p className="parent__text--11">{child.fullName || child.name} <span className="parent__text--12 admin-muted-text">@{child.username}</span></p>
                        <p className="parent__text--13 admin-muted-text">{childClassLabel(child)} · Liên kết {fmtDate(child.linkedAt)}</p>
                      </div>
                      <span className={`parent__text--4 admin-pill ${child.linkStatus === "paused" ? "parent__text--14 admin-bg-surface admin-accent-surface" : "parent__text--6 admin-bg-surface admin-accent-surface"}`}>
                        {child.linkStatus === "paused" ? "Tạm dừng" : "Đang liên kết"}
                      </span>
                    </div>
                    <div className="parent__layout--7 admin-flex-row">
                      <label className="parent__label--3 admin-muted-text">Quan hệ</label>
                      <Select variant="plain" eventChange
                        value={child.relationship || "guardian"}
                        disabled={busyKey === `rel-${parent.id}-${child.id}`}
                        onChange={(e) => run(
                          `rel-${parent.id}-${child.id}`,
                          () => parentApi.adminUpdateLink(parent.id, child.id, { relationship: e.target.value }),
                          "Đã cập nhật quan hệ",
                        )}
                        className="parent__select admin-bg-surface"
                      >
                        {RELATIONSHIPS.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
                      </Select>
                      <Button
                        type="button"
                        disabled={!!busyKey}
                        onClick={() => run(
                          `pause-${parent.id}-${child.id}`,
                          () => parentApi.adminUpdateLink(parent.id, child.id, { status: child.linkStatus === "paused" ? "active" : "paused" }),
                          child.linkStatus === "paused" ? "Đã kích hoạt liên kết" : "Đã tạm dừng liên kết",
                        )}
                        className="parent__button--4 admin-muted-text"
                      >
                        {child.linkStatus === "paused" ? <Unlock className="parent__unlock" /> : <Ban className="parent__ban" />}
                        {child.linkStatus === "paused" ? "Kích hoạt" : "Tạm dừng"}
                      </Button>
                      <Button
                        type="button"
                        disabled={!!busyKey}
                        onClick={() => unlink(parent, child)}
                        className="parent__button--5 admin-border-danger"
                      >
                        <Trash2 className="parent__trash2" /> Gỡ liên kết
                      </Button>
                      <span className="parent__text--15 admin-muted-text">{relationshipLabel(child.relationship)}</span>
                    </div>
                  </div>
                ))}
              </div>

              {(parent.history || []).length > 0 && (
                <details className="parent__panel--2 admin-bg-surface">
                  <summary className="parent__text--16 admin-muted-text">Lịch sử liên kết gần nhất</summary>
                  <ul className="parent__list admin-muted-text">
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

      {preview && (
        <Modal onClose={() => setPreview(null)} wide>
          <div className="parent-preview__modal">
            <h2 className="parent-preview__title">Xem trước khu phụ huynh — {preview.parent.fullName || preview.parent.name}</h2>
            <p className="parent-preview__note admin-muted-text">
              Chỉ đọc đúng dữ liệu phụ huynh này thấy với con đã liên kết. Admin không nhắc bài, nộp bài hay sửa thay phụ huynh ở đây.
            </p>
            {previewLoading || !preview.data ? (
              <Loader label="Đang tải bản xem trước..." />
            ) : preview.data.children.length === 0 ? (
              <p className="parent-preview__note">Phụ huynh chưa liên kết con đang hoạt động nào.</p>
            ) : preview.data.children.map(({ child, assignments, dailyTasks, completedCount, totalCount }) => (
              <section key={child.id} className="parent-preview__child">
                <p className="parent-preview__child-name">{child.fullName || child.name} · {childClassLabel(child)}</p>
                <div className="parent-preview__row"><span>Nhiệm vụ ngày</span><b>{completedCount}/{totalCount} đã hoàn thành</b></div>
                {dailyTasks.map((t) => (
                  <div key={t.id} className="parent-preview__row">
                    <span>{t.name}{t.rarity === "rare" ? " " : ""}{t.rarity === "rare" && <span className="parent-preview__badge">HIẾM</span>}</span>
                    <span>{t.progress}/{t.target}</span>
                  </div>
                ))}
                <div className="parent-preview__row"><span>Bài tập đã giao</span><b>{assignments.length} bài</b></div>
                {assignments.map((a) => (
                  <div key={a.id} className="parent-preview__row">
                    <span>{a.title}</span>
                    <span>{a.submission ? "Đã nộp" : a.overdue ? "Quá hạn, chưa nộp" : "Chưa nộp"}</span>
                  </div>
                ))}
              </section>
            ))}
            <div className="parent__layout--8 admin-flex-row">
              <Button variant="ghost" type="button" onClick={() => setPreview(null)}>Đóng</Button>
            </div>
          </div>
        </Modal>
      )}

      {editParent && (
        <Modal onClose={() => setEditParent(null)}>
          <form onSubmit={saveEdit} className="parent__form">
            <h2 className="parent__section-title--2">Sửa phụ huynh</h2>
            <div><label className={labelCls}>Tên đăng nhập ({USERNAME_HINT})</label><Input variant="plain" eventChange required autoCapitalize="none" spellCheck={false} value={editForm.username} onChange={(e) => setEditForm({ ...editForm, username: e.target.value })} className={inputCls} /></div>
            <div><label className={labelCls}>Tên hiển thị</label><Input variant="plain" eventChange required value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} className={inputCls} /></div>
            <div><label className={labelCls}>Họ tên đầy đủ</label><Input variant="plain" eventChange value={editForm.fullName} onChange={(e) => setEditForm({ ...editForm, fullName: e.target.value })} className={inputCls} /></div>
            <div className="parent__grid--3">
              <div><label className={labelCls}>Số điện thoại / Zalo</label><Input variant="plain" eventChange value={editForm.phone} onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })} className={inputCls} /></div>
              <div><label className={labelCls}>Email</label><Input variant="plain" eventChange type="email" value={editForm.email} onChange={(e) => setEditForm({ ...editForm, email: e.target.value })} className={inputCls} /></div>
            </div>
            <div>
              <label className={labelCls}>Trạng thái tài khoản</label>
              <Select variant="plain" eventChange value={editForm.status} onChange={(e) => setEditForm({ ...editForm, status: e.target.value })} className={inputCls}>
                <option value="active">Đang hoạt động</option>
                <option value="suspended">Khoá tài khoản</option>
              </Select>
            </div>
            <div className="parent__layout--8 admin-flex-row">
              <Button variant="ghost" type="button" onClick={() => setEditParent(null)}>Huỷ</Button>
              <Button variant="primary" type="submit" disabled={!!busyKey}><Check className="parent__check" /> Lưu</Button>
            </div>
          </form>
        </Modal>
      )}

      {createOpen && (
        <Modal onClose={() => setCreateOpen(false)}>
          <form onSubmit={createParent} className="parent__form">
            <h2 className="parent__section-title--2">Thêm tài khoản phụ huynh</h2>
            <div className="parent__grid--3">
              <div><label className={labelCls}>Tên đăng nhập ({USERNAME_HINT})</label><Input variant="plain" eventChange required autoCapitalize="none" spellCheck={false} value={createForm.username} onChange={(e) => setCreateForm({ ...createForm, username: e.target.value })} className={inputCls} /></div>
              <div><label className={labelCls}>Mật khẩu (≥10 ký tự, chữ + số)</label><Input variant="plain" eventChange required type="password" value={createForm.password} onChange={(e) => setCreateForm({ ...createForm, password: e.target.value })} className={inputCls} /></div>
              <div><label className={labelCls}>Tên hiển thị</label><Input variant="plain" eventChange required value={createForm.name} onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })} className={inputCls} /></div>
              <div><label className={labelCls}>Họ tên đầy đủ</label><Input variant="plain" eventChange value={createForm.fullName} onChange={(e) => setCreateForm({ ...createForm, fullName: e.target.value })} className={inputCls} /></div>
              <div><label className={labelCls}>Số điện thoại / Zalo</label><Input variant="plain" eventChange value={createForm.phone} onChange={(e) => setCreateForm({ ...createForm, phone: e.target.value })} className={inputCls} /></div>
              <div><label className={labelCls}>Email</label><Input variant="plain" eventChange type="email" value={createForm.email} onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })} className={inputCls} /></div>
            </div>
            <div className="parent__layout--8 admin-flex-row">
              <Button variant="ghost" type="button" onClick={() => setCreateOpen(false)}>Huỷ</Button>
              <Button variant="primary" type="submit" disabled={!!busyKey}><Plus className="parent__plus" /> Tạo phụ huynh</Button>
            </div>
          </form>
        </Modal>
      )}

      {linkParent && (
        <Modal onClose={() => setLinkParent(null)} wide>
          <form onSubmit={saveLink} className="parent__form">
            <h2 className="parent__section-title--2">Liên kết con cho {linkParent.fullName || linkParent.name}</h2>
            <div>
              <label className={labelCls}>Tìm học sinh theo tên, tên đăng nhập hoặc mã học sinh</label>
              <Input variant="plain" eventChange value={studentQuery} onChange={(e) => setStudentQuery(e.target.value)} placeholder="Nhập tên học sinh..." className={inputCls} autoFocus />
            </div>
            <div className="parent__block--5">
              {studentsLoading ? <p className="parent__text--17 admin-muted-text">Đang tìm học sinh...</p>
                : students.length === 0 ? <p className="parent__text--18 admin-muted-text">Chưa có học sinh phù hợp.</p>
                  : students.map((student) => (
                    <Button
                      key={student.id}
                      type="button"
                      onClick={() => setSelectedStudent(student)}
                      className={`parent__button--6 admin-flex-row ${selectedStudent?.id === student.id ? "parent__button--7 admin-bg-surface admin-accent-surface" : "parent__button--8 admin-bg-surface"}`}
                    >
                      <span className="parent__text--19 admin-flex-grow admin-min-width-zero">
                        <span className="parent__text--20">{student.fullName || student.name}</span>
                        <span className="parent__text--21 admin-muted-text">@{student.username} · {childClassLabel(student)}</span>
                      </span>
                      {selectedStudent?.id === student.id && <Check className="parent__check--2" />}
                    </Button>
                  ))}
            </div>
            <div>
              <label className={labelCls}>Quan hệ với học sinh</label>
              <Select variant="plain" eventChange value={relationship} onChange={(e) => setRelationship(e.target.value)} className={inputCls}>
                {RELATIONSHIPS.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
              </Select>
            </div>
            <div className="parent__layout--8 admin-flex-row">
              <Button variant="ghost" type="button" onClick={() => setLinkParent(null)}>Huỷ</Button>
              <Button variant="primary" type="submit" disabled={!selectedStudent || !!busyKey}><Link2 className="parent__link2" /> Liên kết</Button>
            </div>
          </form>
        </Modal>
      )}

      <ConfirmModal {...confirmProps} />
    </div>
  );
}
