/* eslint-disable react-hooks/set-state-in-effect */
import { useState, useEffect, useCallback } from "react";
import { Megaphone, Send, History, Search, X, Trash2, CalendarClock, UserRound, GraduationCap, Users, BookOpen, School, Globe, Contact, Smartphone, Save, Bookmark, FilePenLine, Eye } from "lucide-react";
import { useUserSearch, ROLE_LABELS } from "../../hooks/useUserSearch.js";
import { classService } from "../../services/api.js";
import { adminNotifyApi } from "../../services/adminNotifyApi.js";
import { useUserAuthStore } from "../../stores/userAuth.store.js";
import { Loader, EmptyState, ErrorState, ConfirmModal, Button, Input, Select } from "../../components/ui";
import { formatDateTimeVN } from "../../lib/formatVi.js";

// Trung tâm gửi thông báo (Nguyên giao 2026-12-11): admin/giáo viên gửi
// thông báo tới học sinh/phụ huynh của một lớp hoặc toàn trường; lịch sử
// các lượt đã gửi nằm ngay dưới. Backend chặn phạm vi: giáo viên chỉ lớp
// mình phụ trách, toàn trường chỉ admin.

const AUDIENCES = [
  { id: "user", label: "Cá nhân (chọn từng người)", short: "Cá nhân", icon: UserRound, needsUser: true },
  { id: "class-students", label: "Học sinh của lớp", short: "Học sinh lớp", icon: BookOpen, needsClass: true },
  { id: "class-parents", label: "Phụ huynh của lớp", short: "Phụ huynh lớp", icon: Users, needsClass: true },
  { id: "all-students", label: "Tất cả học sinh", short: "Mọi học sinh", icon: GraduationCap, adminOnly: true },
  { id: "all-parents", label: "Tất cả phụ huynh", short: "Mọi phụ huynh", icon: Contact, adminOnly: true },
  { id: "all-teachers", label: "Tất cả giáo viên", short: "Mọi giáo viên", icon: School, adminOnly: true },
  { id: "everyone", label: "Toàn trường (HS + phụ huynh + GV)", short: "Toàn trường", icon: Globe, adminOnly: true },
];
const AUDIENCE_BY_ID = Object.fromEntries(AUDIENCES.map((a) => [a.id, a]));
const SCOPE_TEXT = {
  user: "Chỉ những người bạn đã chọn đích danh.",
  "class-students": "Học sinh đang thuộc lớp đã chọn.",
  "class-parents": "Phụ huynh đã liên kết với học sinh của lớp đã chọn — mỗi phụ huynh nhận một bản, kể cả khi có nhiều con trong lớp.",
  "all-students": "Mọi tài khoản học sinh trong hệ thống.",
  "all-parents": "Mọi tài khoản phụ huynh trong hệ thống.",
  "all-teachers": "Mọi tài khoản giáo viên trong hệ thống.",
  everyone: "Học sinh + phụ huynh + giáo viên (không gồm quản trị viên; người gửi ngoài nhóm nhận sẽ thấy một bản xem trước ở trang chủ).",
};
const ROLE_TEXT = { student: "học sinh", parent: "phụ huynh", teacher: "giáo viên", admin: "quản trị viên" };

const inputCls = "notification-center__field admin-bg-surface";
const labelCls = "notification-center__label";
const panelCls = "notification-center__panel admin-bg-surface";
const fmt = (d) => formatDateTimeVN(d);

export default function NotificationCenterPage({ showToast, embedded = false }) {
  const user = useUserAuthStore((s) => s.user);
  const isAdmin = user?.role === "admin";
  const [classes, setClasses] = useState([]);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [form, setForm] = useState({ audience: "class-students", classId: "", title: "", message: "", link: "", scheduleAt: "", repeat: "none" });
  const [scheduled, setScheduled] = useState([]);
  const [busy, setBusy] = useState(false);
  const [recipients, setRecipients] = useState([]);
  const userSearch = useUserSearch();
  const [formError, setFormError] = useState("");
  const [selectedIds, setSelectedIds] = useState(() => new Set());
  const [deleting, setDeleting] = useState(false);
  const [pendingDeleteIds, setPendingDeleteIds] = useState([]);
  const [deleteError, setDeleteError] = useState("");
  const [tab, setTab] = useState("history");
  const [preview, setPreview] = useState(null);
  const [previewError, setPreviewError] = useState("");
  const [previewLoading, setPreviewLoading] = useState(false);
  const [drafts, setDrafts] = useState([]);
  const [savingDraft, setSavingDraft] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [cls, hist, sched, draftList] = await Promise.all([
        classService.list() /* không nuốt lỗi thành []: hiện lỗi thật + Thử lại */,
        adminNotifyApi.listBroadcasts(),
        adminNotifyApi.listScheduled().catch(() => []),
        adminNotifyApi.listDrafts().catch(() => []),
      ]);
      setDrafts(Array.isArray(draftList) ? draftList : []);
      setScheduled(Array.isArray(sched) ? sched : []);
      const list = Array.isArray(cls) ? cls : cls?.items || [];
      setClasses(list);
      setHistory(Array.isArray(hist) ? hist : []);
      setForm((f) => ({ ...f, classId: f.classId || list[0]?.id || "" }));
    } catch (e) {
      setError(e.message || "Không tải được dữ liệu.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);
  const audience = AUDIENCE_BY_ID[form.audience];

  // Xem trước số người nhận THẬT từ máy chủ theo đúng luật phạm vi
  // (giáo viên chọn lớp không phụ trách sẽ thấy lỗi ngay tại đây).
  useEffect(() => {
    const audienceMeta = AUDIENCE_BY_ID[form.audience];
    if (audienceMeta?.needsClass && !form.classId) { setPreview(null); setPreviewError(""); return undefined; }
    if (audienceMeta?.needsUser && recipients.length === 0) { setPreview(null); setPreviewError(""); return undefined; }
    let cancelled = false;
    const timer = setTimeout(async () => {
      setPreviewLoading(true);
      try {
        const result = await adminNotifyApi.previewBroadcast({
          audience: form.audience,
          classId: audienceMeta?.needsClass ? form.classId : undefined,
          recipientUserIds: audienceMeta?.needsUser ? recipients.map((u) => u.id) : undefined,
        });
        if (!cancelled) { setPreview(result); setPreviewError(""); }
      } catch (e) {
        if (!cancelled) { setPreview(null); setPreviewError(e.message || "Không xem trước được người nhận."); }
      } finally {
        if (!cancelled) setPreviewLoading(false);
      }
    }, 350);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [form.audience, form.classId, recipients]);

  async function saveDraft(kind) {
    setSavingDraft(kind);
    try {
      const item = await adminNotifyApi.saveDraft({
        kind,
        audience: form.audience,
        classId: audience?.needsClass ? form.classId : null,
        recipientUserIds: audience?.needsUser ? recipients.map((u) => u.id) : null,
        title: form.title,
        message: form.message,
        link: form.link,
      });
      setDrafts((list) => [item, ...list.filter((d) => d.id !== item.id)]);
      setTab(kind === "template" ? "templates" : "drafts");
      if (showToast) showToast(kind === "template" ? "Đã lưu mẫu thông báo" : "Đã lưu nháp", "success");
    } catch (e) {
      if (showToast) showToast(e.message || "Lưu nháp/mẫu thất bại", "error");
    } finally { setSavingDraft(""); }
  }

  function applyDraft(item) {
    setForm((f) => ({
      ...f,
      audience: item.audience || f.audience,
      classId: item.classId || f.classId,
      title: item.title || "",
      message: item.message || "",
      link: item.link || "",
      scheduleAt: "",
      repeat: "none",
    }));
    if (item.audience === "user" && Array.isArray(item.recipientUserIds)) {
      // Nháp cá nhân chỉ lưu id — người nhận cần chọn lại theo tên để
      // tránh gửi nhầm người đã đổi/xoá tài khoản.
      setRecipients([]);
      if (showToast) showToast("Đã nạp nội dung. Người nhận cá nhân cần chọn lại theo tên.", "info");
    } else if (showToast) {
      showToast(item.kind === "template" ? "Đã nạp mẫu vào biểu mẫu" : "Đã nạp nháp vào biểu mẫu", "success");
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function removeDraft(item) {
    try {
      await adminNotifyApi.deleteDraft(item.id);
      setDrafts((list) => list.filter((d) => d.id !== item.id));
      if (showToast) showToast("Đã xoá", "success");
    } catch (e) {
      if (showToast) showToast(e.message || "Xoá thất bại", "error");
    }
  }

  const setField = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const toggleSelected = (id) => setSelectedIds((prev) => {
    const next = new Set(prev);
    if (next.has(id)) next.delete(id); else next.add(id);
    return next;
  });
  const allSelected = history.length > 0 && history.every((h) => selectedIds.has(h.id));
  const toggleSelectAll = () => setSelectedIds(allSelected ? new Set() : new Set(history.map((h) => h.id)));

  function askDeleteBroadcasts(ids) {
    if (!ids.length || deleting) return;
    setDeleteError("");
    setPendingDeleteIds(ids);
  }

  async function deleteBroadcasts() {
    const ids = pendingDeleteIds;
    if (!ids.length || deleting) return;
    setDeleting(true);
    setDeleteError("");
    try {
      const result = await adminNotifyApi.deleteBroadcasts(ids);
      const deleted = result?.deletedBroadcasts ?? 0;
      if (!deleted) throw new Error("Máy chủ chưa xoá được thông báo nào. Hãy tải lại trang rồi thử lại.");
      setHistory((h) => h.filter((x) => !ids.includes(x.id)));
      setSelectedIds(new Set());
      setPendingDeleteIds([]);
      if (showToast) showToast(`Đã xoá ${deleted} thông báo`, "success");
    } catch (err) {
      const msg = err.message || "Xoá thông báo thất bại";
      setDeleteError(msg);
      if (showToast) showToast(msg, "error");
    } finally {
      setDeleting(false);
    }
  }

  async function cancelScheduled(item) {
    try {
      await adminNotifyApi.cancelScheduled(item.id);
      setScheduled((list) => list.filter((x) => x.id !== item.id));
      if (showToast) showToast("Đã huỷ lịch gửi", "success");
    } catch (err) {
      if (showToast) showToast(err.message || "Huỷ lịch gửi thất bại", "error");
    }
  }

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setFormError("");
    try {
      const payload = {
        audience: form.audience,
        classId: audience?.needsClass ? form.classId : undefined,
        recipientUserIds: audience?.needsUser ? recipients.map((u) => u.id) : undefined,
        title: form.title.trim(),
        message: form.message.trim(),
        link: form.link.trim() || undefined,
      };
      if (form.scheduleAt) {
        const item = await adminNotifyApi.scheduleBroadcast({
          ...payload,
          sendAt: new Date(form.scheduleAt).toISOString(),
          repeat: form.repeat,
        });
        if (showToast) showToast(`Đã hẹn gửi lúc ${fmt(item.sendAt)}${item.repeat === "weekly" ? " (lặp hằng tuần)" : ""}`, "success");
        setScheduled((list) => [...list, item].sort((a, b) => a.sendAt.localeCompare(b.sendAt)));
        setTab("scheduled");
      } else {
        const record = await adminNotifyApi.sendBroadcast(payload);
        if (showToast) showToast(`Đã gửi thông báo tới ${record.sentCount} người`, "success");
        setHistory((h) => [record, ...h]);
        setTab("history");
      }
      setForm((f) => ({ ...f, title: "", message: "", link: "", scheduleAt: "", repeat: "none" }));
      setRecipients([]);
      userSearch.reset();
    } catch (err) {
      setFormError(err.message || "Gửi thông báo thất bại.");
    } finally {
      setBusy(false);
    }
  }

  if (loading) return <div className="notification-center__layout admin-flex-row"><Loader label="Đang tải trung tâm thông báo..." /></div>;
  if (error) return <ErrorState subtitle={error} onRetry={load} />;

  const className = classes.find((c) => c.id === form.classId)?.name;
  const draftItems = drafts.filter((d) => d.kind !== "template");
  const templateItems = drafts.filter((d) => d.kind === "template");
  const totalRecipients = history.reduce((sum, h) => sum + (h.sentCount || 0), 0);
  const readKnown = history.filter((h) => h.readCount !== null && h.readCount !== undefined);
  const totalRead = readKnown.reduce((sum, h) => sum + h.readCount, 0);
  const totalDeliveredKnown = readKnown.reduce((sum, h) => sum + (h.deliveredCount || 0), 0);
  const target = audience?.needsUser
    ? `${recipients.length} người đã chọn`
    : audience?.needsClass ? `${audience.short} ${className || ""}` : audience?.short;

  return (
    <div className="notification-center__block">
      {!embedded && (
      <header className="notification-center__header admin-flex-row">
        <div className="notification-center__layout--2 admin-flex-row admin-white-text admin-bg-surface admin-accent-surface">
          <Megaphone className="notification-center__megaphone" />
        </div>
        <div>
          <h1 className="notification-center__title">Trung tâm thông báo</h1>
          <p className="notification-center__text">
            {isAdmin ? "Gửi tới hộp thư và điện thoại của mọi lớp hoặc toàn trường." : "Gửi tới hộp thư và điện thoại của lớp bạn phụ trách."}
          </p>
        </div>
      </header>
      )}

      <div className="notification-center__grid">
        {[
          ["Đã gửi", history.length, "lượt thông báo"],
          ["Người đã nhận", totalRecipients, "bản thông báo"],
          ["Đã đọc", totalDeliveredKnown ? `${totalRead}/${totalDeliveredKnown}` : "—", totalDeliveredKnown ? "bản có dữ liệu đọc" : "chưa có dữ liệu đọc"],
          ["Đang hẹn giờ", scheduled.length, "lịch chờ gửi"],
          ["Nháp / Mẫu", `${draftItems.length} / ${templateItems.length}`, "của riêng bạn"],
        ].map(([label, value, note]) => (
          <div key={label} className={`${panelCls} notification-center__block--2`}>
            <p className="notification-center__text--2">{label}</p>
            <p className="notification-center__text--3">{value}</p>
            <p className="notification-center__text--4">{note}</p>
          </div>
        ))}
      </div>

      <form onSubmit={submit} className="notification-center__form">
        <div className={`${panelCls} notification-center__block--3`}>
          <fieldset>
            <legend className={labelCls}>Gửi tới</legend>
            <div className="notification-center__grid--2">
              {AUDIENCES.filter((a) => isAdmin || !a.adminOnly).map((a) => {
                const Icon = a.icon;
                const active = form.audience === a.id;
                return (
                  <Button key={a.id} type="button" title={a.label} aria-pressed={active}
                    onClick={() => setForm({ ...form, audience: a.id })}
                    className={`notification-center__button admin-flex-row ${active ? "notification-center__button--2 admin-white-text admin-bg-surface admin-accent-surface" : "notification-center__button--3"}`}>
                    <Icon className="notification-center__icon" />
                    {a.short}
                  </Button>
                );
              })}
            </div>
          </fieldset>

          <p className="notification-center__badge admin-bg-surface admin-accent-surface">
            <b>Phạm vi nhận:</b> {SCOPE_TEXT[form.audience]}
            {!isAdmin && " Giáo viên chỉ gửi trong lớp mình phụ trách."}
          </p>

          {audience?.needsClass && (
            <div>
              <label className={labelCls}>Lớp</label>
              <Select variant="plain" eventChange value={form.classId} onChange={setField("classId")} className={inputCls}>
                {classes.length === 0 && <option value="">Chưa có lớp nào</option>}
                {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </Select>
            </div>
          )}

          {audience?.needsUser && (
            <div>
              <label className={labelCls}>Người nhận</label>
              <div className="notification-center__block--4 admin-relative">
                <Search className="notification-center__search" />
                <Input variant="plain" eventChange value={userSearch.query} onChange={(e) => userSearch.onQueryChange(e.target.value)}
                  placeholder="Nhập tên hoặc tên đăng nhập…" className={`${inputCls} notification-center__field--2`} />
              </div>
              {recipients.length > 0 && (
                <div className="notification-center__layout--3 admin-flex-row">
                  {recipients.map((u) => (
                    <span key={u.id} className="notification-center__badge--2 admin-bg-surface admin-accent-surface admin-pill">
                      {u.name || u.username} ({ROLE_LABELS[u.role] || u.role})
                      <Button type="button" aria-label={`Bỏ ${u.name || u.username}`} onClick={() => setRecipients(recipients.filter((x) => x.id !== u.id))}>
                        <X className="notification-center__x" />
                      </Button>
                    </span>
                  ))}
                </div>
              )}
              {userSearch.query.trim().length >= 2 && (
                <div className="notification-center__panel--2">
                  {userSearch.searching && <p className="notification-center__text--5">Đang tìm…</p>}
                  {!userSearch.searching && userSearch.results.length === 0 && (
                    <p className="notification-center__text--5">Không tìm thấy người nào khớp.</p>
                  )}
                  {userSearch.results.map((u) => {
                    const picked = recipients.some((x) => x.id === u.id);
                    return (
                      <Button key={u.id} type="button" disabled={picked}
                        onClick={() => { setRecipients([...recipients, u]); userSearch.reset(); }}
                        className="notification-center__button--4 admin-flex-row">
                        <span className="notification-center__text--6">{u.name || u.username}</span>
                        <span className="notification-center__text--7">@{u.username}, {ROLE_LABELS[u.role] || u.role}</span>
                        <span className="notification-center__text--8">{picked ? "Đã chọn" : "Chọn"}</span>
                      </Button>
                    );
                  })}
                </div>
              )}
              <p className="notification-center__text--9">
                {isAdmin ? "Gửi riêng cho từng học sinh, phụ huynh hoặc giáo viên đã chọn." : "Giáo viên gửi riêng cho học sinh lớp mình và phụ huynh của các em."}
              </p>
            </div>
          )}

          <div>
            <div className="notification-center__layout--4 admin-flex-row">
              <label className={labelCls}>Tiêu đề</label>
              <span className="notification-center__text--10">{form.title.length}/120</span>
            </div>
            <Input variant="plain" eventChange value={form.title} onChange={setField("title")} placeholder="Ví dụ: 📢 Thông báo nghỉ học ngày mai" maxLength={120} className={inputCls} required />
          </div>
          <div>
            <div className="notification-center__layout--4 admin-flex-row">
              <label className={labelCls}>Nội dung</label>
              <span className="notification-center__text--10">{form.message.length}/1000</span>
            </div>
            <Input type="textarea" variant="plain" eventChange value={form.message} onChange={setField("message")} placeholder="Nội dung thông báo gửi tới người nhận..." rows={5} maxLength={1000} className={`${inputCls} notification-center__textarea`} required />
          </div>
          <div>
            <label className={labelCls}>Link khi bấm vào thông báo (không bắt buộc)</label>
            <Input variant="plain" eventChange value={form.link} onChange={setField("link")} placeholder="Ví dụ: #/parent/assignments" className={inputCls} />
          </div>
          <div className="notification-center__grid--3">
            <div>
              <label className={labelCls}>Hẹn giờ gửi (để trống = gửi ngay)</label>
              <Input variant="plain" eventChange type="datetime-local" value={form.scheduleAt} onChange={setField("scheduleAt")} className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Lặp lại</label>
              <Select variant="plain" eventChange value={form.repeat} onChange={setField("repeat")} disabled={!form.scheduleAt} className={inputCls}>
                <option value="none">Không lặp</option>
                <option value="weekly">Hằng tuần (cùng giờ, cùng thứ)</option>
              </Select>
            </div>
          </div>
        </div>

        <aside className="notification-center__sidebar">
          <div className="notification-center__panel--3 admin-bg-surface">
            <div className="notification-center__panel--4 admin-gradient-surface admin-bg-surface">
              <p className="notification-center__text--11 admin-flex-row">
                <Smartphone className="notification-center__smartphone" /> Xem trước trên điện thoại
              </p>
              <div className="notification-center__panel--5 admin-bg-surface">
                <p className="notification-center__text--12">{form.title || "Tiêu đề thông báo"}</p>
                <p className="notification-center__text--13">{form.message || "Nội dung bạn nhập sẽ hiện ở đây."}</p>
              </div>
            </div>
          </div>
          <div className="notification-center__panel--6 admin-bg-surface">
            <p>Gửi tới: <b className="notification-center__text--14">{target}</b></p>
            {previewLoading ? (
              <p className="notification-center__text--7">Đang đếm người nhận...</p>
            ) : previewError ? (
              <p role="alert" className="notification-center__text--15">{previewError}</p>
            ) : preview ? (
              <>
                <p className="notification-center__text--16">
                  <b className="notification-center__text--17">{preview.recipientCount} người</b> sẽ nhận
                  {preview.byRole && Object.keys(preview.byRole).length > 0 && (
                    <> ({Object.entries(preview.byRole).map(([role, n]) => `${n} ${ROLE_TEXT[role] || role}`).join(", ")})</>
                  )}
                  {preview.capped && <> — đã chạm giới hạn {preview.maxRecipients}/lượt, tổng khớp {preview.totalMatched}</>}
                </p>
                <p className="notification-center__text--4">{preview.scopeLabel}{preview.className ? ` · Lớp ${preview.className}` : ""}</p>
                {preview.recipientCount === 0 && (
                  <p className="notification-center__text--18">Chưa có ai trong phạm vi này — gửi bây giờ sẽ không tới người nào.</p>
                )}
              </>
            ) : (
              <p className="notification-center__text--7">Chọn lớp/người nhận để xem số người sẽ nhận.</p>
            )}
          </div>
          {formError && <p role="alert" className="notification-center__badge--3 admin-border-danger admin-bg-surface admin-accent-surface">{formError}</p>}
          <Button type="submit"
            disabled={busy || (audience?.needsClass && !form.classId) || (audience?.needsUser && recipients.length === 0)}
            className="notification-center__button--5 admin-white-text admin-bg-surface admin-accent-surface">
            {form.scheduleAt ? <CalendarClock className="notification-center__calendar-clock" /> : <Send className="notification-center__send" />}
            {busy ? "Đang xử lý..." : form.scheduleAt ? "Hẹn giờ gửi" : "Gửi thông báo"}
          </Button>
          <div className="notification-center__grid--4">
            <Button type="button" disabled={!!savingDraft || (!form.title.trim() && !form.message.trim())}
              onClick={() => saveDraft("draft")}
              className="notification-center__button--6 admin-bg-surface">
              <Save className="notification-center__save" /> {savingDraft === "draft" ? "Đang lưu..." : "Lưu nháp"}
            </Button>
            <Button type="button" disabled={!!savingDraft || (!form.title.trim() && !form.message.trim())}
              onClick={() => saveDraft("template")}
              className="notification-center__button--6 admin-bg-surface">
              <Bookmark className="notification-center__bookmark" /> {savingDraft === "template" ? "Đang lưu..." : "Lưu làm mẫu"}
            </Button>
          </div>
        </aside>
      </form>

      <section className={panelCls}>
        <div className="notification-center__layout--5 admin-flex-row">
          {[["history", "Đã gửi", History, history.length], ["scheduled", "Đang hẹn giờ", CalendarClock, scheduled.length], ["drafts", "Nháp", FilePenLine, draftItems.length], ["templates", "Mẫu", Bookmark, templateItems.length]].map(([id, label, Icon, count]) => (
            <Button key={id} type="button" onClick={() => setTab(id)} aria-pressed={tab === id}
              className={`notification-center__button--7 admin-flex-row ${tab === id ? "notification-center__button--8" : "notification-center__button--9"}`}>
              <Icon className="notification-center__icon--2" /> {label}
              <span className="notification-center__badge--4 admin-bg-surface">{count}</span>
            </Button>
          ))}
          {tab === "history" && history.length > 0 && (
            <div className="notification-center__layout--6 admin-flex-row">
              <label className="notification-center__label--2">
                <Input variant="plain" eventChange type="checkbox" checked={allSelected} onChange={toggleSelectAll} className="notification-center__field--3" />
                Chọn tất cả
              </label>
              <Button type="button" disabled={selectedIds.size === 0 || deleting} onClick={() => askDeleteBroadcasts([...selectedIds])}
                className="notification-center__button--10 admin-bg-surface admin-accent-surface">
                <Trash2 className="notification-center__trash2" /> {deleting ? "Đang xoá..." : `Xoá đã chọn (${selectedIds.size})`}
              </Button>
            </div>
          )}
        </div>

        <div className="notification-center__block--5">
          {tab === "history" && history.length === 0 && (
            <EmptyState title="Chưa gửi thông báo nào" subtitle="Các lượt gửi sẽ hiện ở đây kèm số người đã nhận." />
          )}
          {tab === "history" && history.map((h) => {
            const Icon = AUDIENCE_BY_ID[h.audience]?.icon || Megaphone;
            return (
              <div key={h.id} className="notification-center__layout--7 admin-flex-row">
                <Input variant="plain" eventChange type="checkbox" aria-label={`Chọn thông báo ${h.title}`} checked={selectedIds.has(h.id)} onChange={() => toggleSelected(h.id)} className="notification-center__field--4" />
                <div className="notification-center__layout--8 admin-flex-row admin-bg-surface admin-accent-surface"><Icon className="notification-center__icon--2" /></div>
                <div className="notification-center__block--6 admin-flex-grow admin-min-width-zero">
                  <p className="notification-center__text--19">{h.title}</p>
                  <p className="notification-center__text--20">{h.message}</p>
                  <div className="notification-center__layout--9 admin-flex-row">
                    <span className="notification-center__text--21">{[AUDIENCE_BY_ID[h.audience]?.label || h.audience, h.className, h.recipientLabel].filter(Boolean).join(", ")}</span>
                    <span>{h.sentCount} người nhận</span>
                    {h.readCount !== null && h.readCount !== undefined
                      ? <span className="notification-center__text--22">Đã đọc {h.readCount}/{h.deliveredCount ?? h.sentCount}</span>
                      : <span>Lượt cũ — chưa có dữ liệu đã đọc</span>}
                    {(h.scopeLabel || SCOPE_TEXT[h.audience]) && <span>{h.scopeLabel || SCOPE_TEXT[h.audience]}</span>}
                    <span>{fmt(h.createdAt)}</span>
                    {h.fromName && <span>Người gửi: {h.fromName}</span>}
                  </div>
                </div>
                <Button type="button" aria-label={`Xoá thông báo ${h.title}`} disabled={deleting} onClick={() => askDeleteBroadcasts([h.id])}
                  className="notification-center__button--11">
                  <Trash2 className="notification-center__trash2--2" />
                </Button>
              </div>
            );
          })}

          {tab === "scheduled" && scheduled.length === 0 && (
            <EmptyState title="Chưa có lịch gửi" subtitle="Chọn giờ ở mục “Hẹn giờ gửi” để tạo lịch." />
          )}
          {tab === "scheduled" && scheduled.map((item) => (
            <div key={item.id} className="notification-center__layout--7 admin-flex-row">
              <div className="notification-center__layout--10 admin-flex-row admin-bg-surface admin-accent-surface"><CalendarClock className="notification-center__calendar-clock" /></div>
              <div className="notification-center__block--6 admin-flex-grow admin-min-width-zero">
                <p className="notification-center__text--19">{item.payload?.title}</p>
                <p className="notification-center__text--20">{item.payload?.message}</p>
                <div className="notification-center__layout--9 admin-flex-row">
                  <span className="notification-center__text--23">{AUDIENCE_BY_ID[item.payload?.audience]?.label || item.payload?.audience}</span>
                  {item.className && <span>Lớp {item.className}</span>}
                  {item.recipientLabel && <span>Người nhận: {item.recipientLabel}</span>}
                  {(item.scopeLabel || SCOPE_TEXT[item.payload?.audience]) && <span>{item.scopeLabel || SCOPE_TEXT[item.payload?.audience]}</span>}
                  <span>Gửi lúc {fmt(item.sendAt)}</span>
                  {item.repeat === "weekly" && <span>Lặp hằng tuần</span>}
                </div>
              </div>
              <Button type="button" onClick={() => cancelScheduled(item)} className="notification-center__button--12 admin-bg-surface admin-accent-surface">
                Huỷ lịch
              </Button>
            </div>
          ))}

          {(tab === "drafts" || tab === "templates") && (tab === "drafts" ? draftItems : templateItems).length === 0 && (
            <EmptyState
              title={tab === "drafts" ? "Chưa có nháp nào" : "Chưa có mẫu nào"}
              subtitle={tab === "drafts"
                ? "Soạn dở rồi bấm “Lưu nháp” — nháp chỉ mình bạn thấy."
                : "Bấm “Lưu làm mẫu” để dùng lại nội dung thường gửi."} />
          )}
          {(tab === "drafts" || tab === "templates") && (tab === "drafts" ? draftItems : templateItems).map((item) => (
            <div key={item.id} className="notification-center__layout--7 admin-flex-row">
              <div className="notification-center__layout--11 admin-flex-row admin-bg-surface admin-accent-surface">
                {item.kind === "template" ? <Bookmark className="notification-center__bookmark" /> : <FilePenLine className="notification-center__file-pen-line" />}
              </div>
              <div className="notification-center__block--6 admin-flex-grow admin-min-width-zero">
                <p className="notification-center__text--19">{item.title || item.name || "(Chưa có tiêu đề)"}</p>
                <p className="notification-center__text--24">{item.message}</p>
                <div className="notification-center__layout--9 admin-flex-row">
                  <span className="notification-center__text--25">{AUDIENCE_BY_ID[item.audience]?.label || item.audience}</span>
                  <span>{SCOPE_TEXT[item.audience] || ""}</span>
                  <span>Cập nhật {fmt(item.updatedAt || item.createdAt)}</span>
                </div>
              </div>
              <div className="notification-center__layout--12 admin-flex-row">
                <Button type="button" onClick={() => applyDraft(item)}
                  className="notification-center__button--13 admin-bg-surface admin-accent-surface">
                  <Eye className="notification-center__eye" /> Dùng
                </Button>
                <Button type="button" onClick={() => removeDraft(item)} aria-label="Xoá nháp/mẫu"
                  className="notification-center__button--14">
                  <Trash2 className="notification-center__trash2--2" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      </section>

      <ConfirmModal
        open={pendingDeleteIds.length > 0}
        title={pendingDeleteIds.length === 1 ? "Xoá thông báo" : `Xoá ${pendingDeleteIds.length} thông báo`}
        message={deleteError || (pendingDeleteIds.length === 1
          ? "Xoá thông báo này khỏi lịch sử và hộp thư người nhận?"
          : `Xoá ${pendingDeleteIds.length} thông báo đã chọn khỏi lịch sử và hộp thư người nhận?`)}
        confirmLabel={deleting ? "Đang xoá..." : "Xoá"}
        onConfirm={deleteBroadcasts}
        onClose={() => { if (!deleting) { setPendingDeleteIds([]); setDeleteError(""); } }}
      />
    </div>
  );
}