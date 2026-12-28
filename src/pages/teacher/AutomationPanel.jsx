// AutomationPanel.jsx — Cấu hình automation nhắc bài/báo cáo tuần/webhook
// + lịch sử chạy + hàng duyệt nội dung AI nháp (trang Quản lý AI, admin).
import { useCallback, useEffect, useState } from "react";
import { BellRing, Check, Play, RefreshCw, Save, Sparkles, X } from "lucide-react";
import { Button, EmptyState, Input, Select } from "../../components/ui";
import { apiFetch, systemService } from "../../services/api.js";
import { formatDateTimeVN } from "../../lib/formatVi.js";

const DAY_OPTIONS = [
  { value: "0", label: "Chủ nhật" }, { value: "1", label: "Thứ Hai" },
  { value: "2", label: "Thứ Ba" }, { value: "3", label: "Thứ Tư" },
  { value: "4", label: "Thứ Năm" }, { value: "5", label: "Thứ Sáu" },
  { value: "6", label: "Thứ Bảy" },
];
const KIND_LABEL = { deadline: "Nhắc sắp hạn", overdue: "Báo quá hạn", weekly: "Báo cáo tuần", all: "Tất cả" };
const DRAFT_KIND = { lesson: "Bài học", questions: "Bộ câu hỏi", game: "Game" };
const SKIPPED_LABEL = {
  disabled: "đang tắt trong cấu hình",
  "deadline-reminders-off": "nhắc hạn đang tắt ở Cài đặt thông báo",
  "not-due": "chưa tới mốc chạy",
};
const webhookText = (w) => (!w ? "" : w.ok ? " · webhook: OK" : ` · webhook: lỗi ${w.error || w.status || ""}`.trimEnd());

export default function AutomationPanel({ showToast }) {
  const [form, setForm] = useState(null);
  const [runs, setRuns] = useState([]);
  const [drafts, setDrafts] = useState([]);
  const [busy, setBusy] = useState("");
  const [rejectReasons, setRejectReasons] = useState({});
  const [gen, setGen] = useState({ kind: "questions", subject: "", grade: "3", topic: "", difficulty: "medium", count: "5", source: "groq" });

  const load = useCallback(async () => {
    try {
      const [c, r, d] = await Promise.all([
        systemService.getConfig(),
        apiFetch("/api/automation/runs").catch(() => []),
        apiFetch("/api/ai-drafts").catch(() => []),
      ]);
      const a = c?.automation || {};
      setForm({
        deadlineEnabled: a.deadlineEnabled !== false,
        overdueEnabled: a.overdueEnabled !== false,
        weeklyReportEnabled: a.weeklyReportEnabled !== false,
        weeklyReportDay: String(a.weeklyReportDay ?? 0),
        weeklyReportHour: String(a.weeklyReportHour ?? 19),
        dueSoonHours: String(a.dueSoonHours ?? 24),
        cooldownHours: String(a.cooldownHours ?? 24),
        webhookEnabled: a.webhookEnabled === true,
        webhookUrl: a.webhookUrl || "",
      });
      setRuns(Array.isArray(r) ? r : r?.items || []);
      setDrafts(Array.isArray(d) ? d : d?.items || []);
    } catch (e) {
      showToast?.(e?.message || "Không tải được cấu hình tự động hoá.", "error");
    }
  }, [showToast]);

  useEffect(() => { load(); }, [load]);
  if (!form) return null;
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const save = async () => {
    setBusy("save");
    try {
      const saved = await systemService.saveConfig({ automation: {
        deadlineEnabled: form.deadlineEnabled,
        overdueEnabled: form.overdueEnabled,
        weeklyReportEnabled: form.weeklyReportEnabled,
        weeklyReportDay: Number(form.weeklyReportDay),
        weeklyReportHour: Number(form.weeklyReportHour),
        dueSoonHours: Number(form.dueSoonHours),
        cooldownHours: Number(form.cooldownHours),
        webhookEnabled: form.webhookEnabled,
        webhookUrl: form.webhookUrl.trim(),
      } });
      if (saved?.ignored?.length) showToast?.(`Đã lưu, nhưng ${saved.ignored.length} mục bị bỏ qua (giá trị không hợp lệ).`, "error");
      else showToast?.("Đã lưu cấu hình tự động hoá.", "success");
    } catch (e) { showToast?.(e?.message || "Lưu thất bại.", "error"); }
    finally { setBusy(""); }
  };

  const runNow = async (kind) => {
    setBusy(kind);
    try {
      const r = await apiFetch(`/api/automation/run/${kind}`, { method: "POST", body: {} });
      showToast?.(`Đã chạy ${KIND_LABEL[kind] || kind}: gửi ${r?.sent ?? 0}, bỏ qua ${r?.skipped ?? 0}, lỗi ${r?.errors ?? 0}.`, "success");
      await load();
    } catch (e) { showToast?.(e?.message || "Chạy automation thất bại.", "error"); }
    finally { setBusy(""); }
  };

  const testWebhook = async () => {
    setBusy("webhook");
    try {
      const r = await apiFetch("/api/automation/webhook/test", { method: "POST", body: {} });
      showToast?.(r?.ok ? "Webhook n8n phản hồi tốt." : `Webhook chưa tốt: ${r?.error || r?.detail || r?.status || "không rõ"}`, r?.ok ? "success" : "error");
    } catch (e) { showToast?.(e?.message || "Test webhook thất bại.", "error"); }
    finally { setBusy(""); }
  };

  const generate = async () => {
    setBusy("gen");
    try {
      await apiFetch("/api/ai-drafts/generate", { method: "POST", body: {
        kind: gen.kind, subject: gen.subject, grade: Number(gen.grade),
        topic: gen.topic, difficulty: gen.difficulty, count: Number(gen.count), source: gen.source,
      } });
      showToast?.("AI đã tạo bản nháp — chờ duyệt ở danh sách dưới, chưa xuất bản.", "success");
      await load();
    } catch (e) { showToast?.(e?.message || "AI tạo nháp thất bại.", "error"); }
    finally { setBusy(""); }
  };

  const decide = async (draft, action) => {
    const reason = (rejectReasons[draft.id] || "").trim();
    if (action === "reject" && !reason) {
      showToast?.("Nhập lý do từ chối ở ô bên cạnh trước đã.", "error");
      return;
    }
    setBusy(draft.id);
    try {
      await apiFetch(`/api/ai-drafts/${encodeURIComponent(draft.id)}/${action}`, { method: "POST", body: { reason } });
      showToast?.(action === "approve" ? "Đã duyệt và xuất bản." : "Đã từ chối bản nháp.", "success");
      await load();
    } catch (e) { showToast?.(e?.message || "Thao tác thất bại.", "error"); }
    finally { setBusy(""); }
  };

  const toggle = (key, label, desc) => (
    <label className="ai-management__label">
      <span className="ai-management__layout--3 admin-flex-row">
        <Input variant="plain" eventChange type="checkbox" checked={form[key]}
          onChange={(e) => set(key, e.target.checked)} />
        <span className="ai-management__text--9">{label}</span>
      </span>
      <span className="ai-management__text--5">{desc}</span>
    </label>
  );

  return (
    <>
      <section className="ai-management__section admin-bg-surface">
        <h2 className="ai-management__section-title--3 admin-flex-row">
          <BellRing className="ai-management__workflow" /> Tự động nhắc bài &amp; báo cáo tuần
        </h2>
        <p className="ai-management__text--4">
          Bài sắp hạn nhắc học sinh + phụ huynh đã liên kết; quá hạn báo giáo viên phụ trách và phụ huynh.
          Chống gửi trùng theo cooldown, server restart không spam. Báo cáo tuần gửi phụ huynh (điểm, bài nộp, nhiệm vụ, điểm yếu).
        </p>
        <div className="ai-management__grid--3">
          {toggle("deadlineEnabled", "Nhắc bài sắp hạn", "Học sinh chưa nộp + phụ huynh liên kết.")}
          {toggle("overdueEnabled", "Báo bài quá hạn", "Giáo viên phụ trách + phụ huynh + học sinh.")}
          {toggle("weeklyReportEnabled", "Báo cáo tuần tự động", "Gửi phụ huynh theo ngày/giờ bên dưới (giờ Việt Nam).")}
          <label className="ai-management__label">
            <span className="ai-management__text--9">Nhắc trước hạn (giờ)</span>
            <Input type="number" value={form.dueSoonHours} onChange={(v) => set("dueSoonHours", v)} />
          </label>
          <label className="ai-management__label">
            <span className="ai-management__text--9">Cooldown chống trùng (giờ)</span>
            <Input type="number" value={form.cooldownHours} onChange={(v) => set("cooldownHours", v)} />
          </label>
          <label className="ai-management__label">
            <span className="ai-management__text--9">Ngày gửi báo cáo tuần</span>
            <Select value={form.weeklyReportDay} onChange={(v) => set("weeklyReportDay", v)} options={DAY_OPTIONS} />
          </label>
          <label className="ai-management__label">
            <span className="ai-management__text--9">Giờ gửi báo cáo (0–23)</span>
            <Input type="number" value={form.weeklyReportHour} onChange={(v) => set("weeklyReportHour", v)} />
          </label>
          {toggle("webhookEnabled", "Gửi sự kiện sang n8n (webhook)", "Tuỳ chọn — lỗi webhook không làm hỏng automation nội bộ. Ký HMAC bằng biến môi trường AUTOMATION_WEBHOOK_SECRET.")}
          <label className="ai-management__label">
            <span className="ai-management__text--9">Địa chỉ webhook n8n</span>
            <Input value={form.webhookUrl} onChange={(v) => set("webhookUrl", v)} placeholder="https://…/webhook/eduplay" />
          </label>
        </div>
        <div className="ai-management__layout--4 admin-flex-row">
          <Button variant="primary" onClick={save} disabled={!!busy} className="ai-management__primary-button">
            <Save className="ai-management__save" />{busy === "save" ? "Đang lưu…" : "Lưu tự động hoá"}
          </Button>
          {["deadline", "overdue", "weekly"].map((k) => (
            <Button key={k} variant="ghost" onClick={() => runNow(k)} disabled={!!busy} className="ai-management__ghost-button">
              <Play className="ai-management__sparkles" />{busy === k ? "Đang chạy…" : `Chạy thử: ${KIND_LABEL[k]}`}
            </Button>
          ))}
          <Button variant="ghost" onClick={testWebhook} disabled={!!busy} className="ai-management__ghost-button">
            <RefreshCw className="ai-management__refresh-cw" />Test webhook
          </Button>
        </div>
        <h3 className="ai-management__section-title--2">Lịch sử chạy gần đây</h3>
        {runs.length ? (
          <div className="ai-management__panel--3">
            {runs.slice(0, 10).map((r) => (
              <div key={r.id} className="ai-management__layout--5 admin-flex-row">
                <div className="ai-management__block--7 admin-flex-grow admin-min-width-zero">
                  <div className="ai-management__block--8">{KIND_LABEL[r.kind] || r.kind} · {r.trigger === "manual" ? "chạy tay" : "tự động"}</div>
                  <div className="ai-management__text--8">
                    {r.startedAt ? formatDateTimeVN(r.startedAt) : ""} · gửi {r.sent ?? 0} · bỏ qua {r.skipped ?? 0} (đã gửi trước/cooldown) · lỗi {r.errors ?? 0}
                    {r.skippedReason ? ` · ${SKIPPED_LABEL[r.skippedReason] || r.skippedReason}` : ""}
                    {r.error ? ` · ${r.error}` : ""}
                    {webhookText(r.webhook)}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : <EmptyState title="Chưa có lượt chạy nào" description="Automation quét mỗi 10 phút, hoặc bấm Chạy thử ở trên." />}
      </section>

      <section className="ai-management__section admin-bg-surface">
        <h2 className="ai-management__section-title--3 admin-flex-row">
          <Sparkles className="ai-management__workflow" /> AI tạo nội dung nháp — duyệt trước khi xuất bản
        </h2>
        <p className="ai-management__text--4">
          AI (Groq trực tiếp hoặc webhook n8n) soạn bài học / bộ câu hỏi / game ở trạng thái nháp chờ duyệt.
          Hệ thống kiểm tra đáp án, điểm và trùng lặp; chỉ khi giáo viên/admin bấm Duyệt mới xuất bản.
        </p>
        <div className="ai-management__grid--3">
          <label className="ai-management__label"><span className="ai-management__text--9">Loại nội dung</span>
            <Select value={gen.kind} onChange={(v) => setGen({ ...gen, kind: v })} options={[
              { value: "lesson", label: "Bài học" }, { value: "questions", label: "Bộ câu hỏi" }, { value: "game", label: "Game học tập" },
            ]} /></label>
          <label className="ai-management__label"><span className="ai-management__text--9">Môn học</span>
            <Input value={gen.subject} onChange={(v) => setGen({ ...gen, subject: v })} placeholder="Toán, Tiếng Việt…" /></label>
          <label className="ai-management__label"><span className="ai-management__text--9">Lớp</span>
            <Input type="number" value={gen.grade} onChange={(v) => setGen({ ...gen, grade: v })} /></label>
          <label className="ai-management__label"><span className="ai-management__text--9">Chủ đề</span>
            <Input value={gen.topic} onChange={(v) => setGen({ ...gen, topic: v })} placeholder="Phép cộng trong phạm vi 100" /></label>
          <label className="ai-management__label"><span className="ai-management__text--9">Độ khó</span>
            <Select value={gen.difficulty} onChange={(v) => setGen({ ...gen, difficulty: v })} options={[
              { value: "easy", label: "Dễ" }, { value: "medium", label: "Trung bình" }, { value: "hard", label: "Khó" },
            ]} /></label>
          <label className="ai-management__label"><span className="ai-management__text--9">Số câu (câu hỏi/game)</span>
            <Input type="number" value={gen.count} onChange={(v) => setGen({ ...gen, count: v })} /></label>
          <label className="ai-management__label"><span className="ai-management__text--9">Nguồn tạo</span>
            <Select value={gen.source} onChange={(v) => setGen({ ...gen, source: v })} options={[
              { value: "groq", label: "Groq trực tiếp" }, { value: "n8n", label: "Webhook n8n" },
            ]} /></label>
        </div>
        <div className="ai-management__layout--4 admin-flex-row">
          <Button variant="primary" onClick={generate} disabled={!!busy} className="ai-management__primary-button">
            <Sparkles className="ai-management__sparkles" />{busy === "gen" ? "AI đang soạn…" : "Tạo bản nháp"}
          </Button>
          <Button variant="ghost" onClick={load} disabled={!!busy} className="ai-management__ghost-button">
            <RefreshCw className="ai-management__refresh-cw" />Tải lại hàng duyệt
          </Button>
        </div>
        <h3 className="ai-management__section-title--2">Hàng chờ duyệt</h3>
        {drafts.length ? (
          <div className="ai-management__panel--3">
            {drafts.map((d) => (
              <div key={d.id} className="ai-management__layout--5 admin-flex-row">
                <div className="ai-management__block--7 admin-flex-grow admin-min-width-zero">
                  <div className="ai-management__block--8">{DRAFT_KIND[d.kind] || d.kind}: {d.title || "(chưa có tiêu đề)"}</div>
                  <div className="ai-management__text--8">
                    {d.status === "pending" ? "Chờ duyệt" : d.status === "approved" ? "Đã duyệt/xuất bản" : `Đã từ chối${d.rejectReason ? `: ${d.rejectReason}` : ""}`}
                    {d.createdAt ? ` · ${formatDateTimeVN(d.createdAt)}` : ""}
                    {d.validation?.warnings?.length ? ` · Cảnh báo: ${d.validation.warnings.join("; ")}` : ""}
                  </div>
                </div>
                {d.status === "pending" && (
                  <>
                    <Button variant="primary" onClick={() => decide(d, "approve")} disabled={!!busy} className="ai-management__primary-button">
                      <Check className="ai-management__sparkles" />Duyệt &amp; xuất bản
                    </Button>
                    <Input value={rejectReasons[d.id] || ""} onChange={(v) => setRejectReasons((r) => ({ ...r, [d.id]: v }))} placeholder="Lý do từ chối (nếu từ chối)" />
                    <Button variant="ghost" onClick={() => decide(d, "reject")} disabled={!!busy} className="ai-management__ghost-button">
                      <X className="ai-management__sparkles" />Từ chối
                    </Button>
                  </>
                )}
              </div>
            ))}
          </div>
        ) : <EmptyState title="Chưa có bản nháp AI nào" description="Tạo bản nháp ở trên, nội dung sẽ nằm đây chờ duyệt." />}
      </section>
    </>
  );
}
