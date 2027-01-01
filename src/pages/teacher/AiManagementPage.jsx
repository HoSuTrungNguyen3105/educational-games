// pages/teacher/AiManagementPage.jsx
//
// Trang "Quản lý AI" — CHỈ admin (route /dashboard/ai-manage, API
// /api/ai/model-settings chốt requireRoles("admin")): một nơi duy nhất để
// cấu hình toàn bộ AI của EduPlay thay vì rải rác trong Cài đặt:
//   1. Trạng thái: nhà cung cấp, model đang hiệu lực, credit Groq hôm nay.
//   2. Model THEO TÍNH NĂNG: AI Bạn Học / Tạo bài học / Tạo câu hỏi /
//      Tra cứu admin — mỗi tính năng một model riêng (system_config
//      ai.modelTutor/Lesson/Quiz/Admin), để trống = dùng model chung
//      (ai.model → GROQ_MODEL của env). Đổi là áp dụng ngay cho lượt gọi
//      kế tiếp, không cần deploy (aiModelConfig.getEffectiveGroqModelFor).
//   3. Hạn mức ngày của Groq free tier (ai.dailyTokenLimit/
//      ai.dailyRequestLimit) — sửa khi Groq đổi hạn mức hoặc đổi gói.
//   4. Tự động hoá n8n: địa chỉ n8n tự host (máy nhà qua Tailscale
//      Funnel), trạng thái kết nối, danh sách workflow + bật/tắt. API key
//      của n8n nằm ở biến môi trường N8N_API_KEY phía server — trang này
//      KHÔNG bao giờ thấy key.

import { useCallback, useEffect, useState } from "react";
import {
  Bot, Coins, Cpu, ExternalLink, GraduationCap, History, RefreshCw, Save, Sparkles, Workflow, Wrench,
} from "lucide-react";
import { EmptyState, Input, Loader, Select, Button } from "../../components/ui";
import { apiFetch, systemService } from "../../services/api.js";
import { getCreditStatus } from "../../services/aiApi.js";
import { navigate } from "../../lib/router.js";
import AutomationPanel from "./AutomationPanel.jsx";
import { formatDateTimeVN, formatNumberVN } from "../../lib/formatVi.js";

const PURPOSE_ROWS = [
  {
    key: "model", purpose: "global", icon: Cpu,
    label: "Model chung (mặc định)",
    desc: "Áp dụng cho mọi tính năng AI chưa đặt model riêng. Để trống = dùng model trong biến môi trường của server (GROQ_MODEL).",
    emptyLabel: "Mặc định của server (env)",
  },
  {
    key: "modelTutor", purpose: "tutor", icon: GraduationCap,
    label: "AI Bạn Học (học sinh)",
    desc: "Chat AI Bạn Học ở trang chủ + giải thích bài cho học sinh. Nên dùng model nhanh (20B) để phản hồi tức thì.",
    emptyLabel: "Dùng model chung",
  },
  {
    key: "modelLesson", purpose: "lesson", icon: Sparkles,
    label: "AI tạo bài học",
    desc: "AI Lesson Creator soạn bài học theo chủ đề. Nên dùng model lớn (120B) cho bài soạn sâu và đúng cấu trúc.",
    emptyLabel: "Dùng model chung",
  },
  {
    key: "modelQuiz", purpose: "quiz", icon: Bot,
    label: "AI tạo câu hỏi & bộ đề",
    desc: "Sinh câu hỏi trắc nghiệm/bộ đề trong Ngân hàng câu hỏi. Model lớn cho câu hỏi chuẩn định dạng JSON hơn.",
    emptyLabel: "Dùng model chung",
  },
  {
    key: "modelAdmin", purpose: "admin", icon: Wrench,
    label: "Tra cứu AI của admin",
    desc: "Quản trị hỏi AI trong khu quản trị (AI tự chọn công cụ) + phân tích học tập. Nên dùng model lớn để chọn công cụ chính xác.",
    emptyLabel: "Dùng model chung",
  },
  {
    key: "modelAssistant", purpose: "assistant", icon: Sparkles,
    label: "Trợ lí Sao Nhỏ (giao việc)",
    desc: "Chat + phân tích lệnh giao việc ở Trợ lí sáng. Bộ nhớ trợ lí (lịch sử chat, việc đã giao, tên) lưu trong hệ thống, đổi model không mất dữ liệu đang làm.",
    emptyLabel: "Dùng model chung",
  },
];

function fmtNum(n) {
  return typeof n === "number" && Number.isFinite(n) ? formatNumberVN(n) : "—";
}

export default function AiManagementPage({ showToast }) {
  const [cfg, setCfg] = useState(null);
  const [settings, setSettings] = useState(null);
  const [credit, setCredit] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ model: "", modelTutor: "", modelLesson: "", modelQuiz: "", modelAdmin: "", modelAssistant: "", dailyTokenLimit: "", dailyRequestLimit: "" });

  const [n8nUrl, setN8nUrl] = useState("");
  const [n8nStatus, setN8nStatus] = useState(null);
  const [workflows, setWorkflows] = useState(null);
  const [n8nBusy, setN8nBusy] = useState(false);
  const [togglingId, setTogglingId] = useState(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [c, ms] = await Promise.all([
        systemService.getConfig(),
        apiFetch("/api/ai/model-settings"),
      ]);
      setCfg(c);
      setSettings(ms);
      setForm({
        model: c?.ai?.model || "",
        modelTutor: c?.ai?.modelTutor || "",
        modelLesson: c?.ai?.modelLesson || "",
        modelQuiz: c?.ai?.modelQuiz || "",
        modelAdmin: c?.ai?.modelAdmin || "",
        modelAssistant: c?.ai?.modelAssistant || "",
        dailyTokenLimit: String(c?.ai?.dailyTokenLimit ?? 200000),
        dailyRequestLimit: String(c?.ai?.dailyRequestLimit ?? 1000),
      });
      setN8nUrl(c?.automation?.n8nUrl || "");
      getCreditStatus().then(setCredit).catch(() => setCredit(null));
    } catch (e) {
      showToast?.(e?.message || "Không tải được cấu hình AI.", "error");
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  const loadN8n = useCallback(async () => {
    setN8nBusy(true);
    try {
      const st = await apiFetch("/api/automation/n8n/status");
      setN8nStatus(st);
      if (st?.configured && st?.reachable) {
        const list = await apiFetch("/api/automation/n8n/workflows");
        setWorkflows(Array.isArray(list) ? list : []);
      } else {
        setWorkflows(null);
      }
    } catch (e) {
      setN8nStatus({ configured: false, reachable: false, detail: e?.message || "Không đọc được trạng thái n8n." });
      setWorkflows(null);
    } finally {
      setN8nBusy(false);
    }
  }, []);

  useEffect(() => { loadAll(); }, [loadAll]);
  useEffect(() => { loadN8n(); }, [loadN8n]);

  const modelOptions = (emptyLabel) => [
    { value: "", label: emptyLabel },
    ...(settings?.options || []).map((m) => ({ value: m.id, label: `${m.label} — ${m.id}` })),
  ];

  const effectiveOf = (row) => {
    if (!settings) return "—";
    if (row.purpose === "global") return settings.global?.effective || settings.envDefault || "—";
    return settings.purposes?.[row.purpose]?.effective || settings.global?.effective || "—";
  };

  const saveAi = async () => {
    setSaving(true);
    try {
      const patch = {
        ai: {
          model: form.model,
          modelTutor: form.modelTutor,
          modelLesson: form.modelLesson,
          modelQuiz: form.modelQuiz,
          modelAdmin: form.modelAdmin,
          modelAssistant: form.modelAssistant,
          dailyTokenLimit: Math.max(1, Math.round(Number(form.dailyTokenLimit) || 200000)),
          dailyRequestLimit: Math.max(1, Math.round(Number(form.dailyRequestLimit) || 1000)),
        },
      };
      await systemService.saveConfig(patch);
      showToast?.("Đã lưu cấu hình AI — áp dụng ngay cho lượt gọi kế tiếp.", "success");
      const ms = await apiFetch("/api/ai/model-settings");
      setSettings(ms);
      const c = await systemService.getConfig();
      setCfg(c);
    } catch (e) {
      showToast?.(e?.message || "Lưu cấu hình AI thất bại.", "error");
    } finally {
      setSaving(false);
    }
  };

  const saveN8nUrl = async () => {
    setN8nBusy(true);
    try {
      const saved = await systemService.saveConfig({ automation: { n8nUrl: n8nUrl.trim() } });
      if (saved?.ignored?.length) showToast?.("Địa chỉ n8n không hợp lệ nên chưa được lưu.", "error");
      else showToast?.("Đã lưu địa chỉ n8n.", "success");
      await loadN8n();
    } catch (e) {
      showToast?.(e?.message || "Lưu địa chỉ n8n thất bại.", "error");
    } finally {
      setN8nBusy(false);
    }
  };

  const toggleWorkflow = async (wf) => {
    setTogglingId(wf.id);
    try {
      await apiFetch(`/api/automation/n8n/workflows/${encodeURIComponent(wf.id)}/toggle`, {
        method: "POST",
        body: { active: !wf.active },
      });
      setWorkflows((rows) => (rows || []).map((r) => (r.id === wf.id ? { ...r, active: !wf.active } : r)));
      showToast?.(`Đã ${wf.active ? "tắt" : "bật"} workflow "${wf.name}".`, "success");
    } catch (e) {
      showToast?.(e?.message || "Đổi trạng thái workflow thất bại.", "error");
    } finally {
      setTogglingId(null);
    }
  };

  if (loading && !cfg) return <Loader />;

  return (
    <div className="ai-management__block">
      <div>
        <h1 className="ai-management__title admin-flex-row"><Bot className="ai-management__bot" /> Quản lý AI</h1>
        <p className="ai-management__text">
          Cấu hình model cho từng tính năng AI và tự động hoá n8n. Mọi thay đổi áp dụng ngay, không cần deploy lại.
        </p>
      </div>

      {/* ── Trạng thái ─────────────────────────────────────────── */}
      <section className="ai-management__section admin-bg-surface">
        <h2 className="ai-management__section-title">Trạng thái AI</h2>
        <div className="ai-management__grid">
          <div className="ai-management__panel admin-bg-surface">
            <div className="ai-management__text--2">Nhà cung cấp</div>
            <div className="ai-management__block--2">Groq (gói miễn phí 24/7)</div>
            <div className="ai-management__text--3">
              Công tắc AI: {cfg?.ai?.enabled ? "đang BẬT" : "đang TẮT"} · Model chung hiệu lực: {settings?.global?.effective || "—"}
            </div>
          </div>
          <div className="ai-management__panel admin-bg-surface">
            <div className="ai-management__layout admin-flex-row"><Coins className="ai-management__coins" /> Credit hôm nay (ước tính)</div>
            {credit?.supported ? (
              <div className="ai-management__block--3">
                <div className="ai-management__block--4">Còn {fmtNum(credit.remainingTokensToday)} / {fmtNum(credit.limitTokensPerDay)} token</div>
                <div className="ai-management__text--3">Đã dùng {fmtNum(credit.usedRequestsToday)} / {fmtNum(credit.limitRequestsPerDay)} lượt gọi · Model đang đếm: {credit.model || "—"}</div>
              </div>
            ) : (
              <div className="ai-management__text--3">Không đọc được trạng thái credit.</div>
            )}
          </div>
          <div className="ai-management__panel admin-bg-surface">
            <div className="ai-management__text--2">Tra cứu nhanh</div>
            <div className="ai-management__layout--2 admin-flex-row">
              <Button variant="ghost" onClick={() => navigate("/dashboard/ai-studio")} className="ai-management__ghost-button">
                <Sparkles className="ai-management__sparkles" />AI Studio
              </Button>
              <Button variant="ghost" onClick={() => navigate("/dashboard/ai-history")} className="ai-management__ghost-button">
                <History className="ai-management__history" />Lịch sử hỏi AI
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* ── Model theo tính năng ───────────────────────────────── */}
      <section className="ai-management__section admin-bg-surface">
        <h2 className="ai-management__section-title--2">Model theo tính năng</h2>
        <p className="ai-management__text--4">
          Mỗi model Groq có bể hạn mức riêng (30 lượt/phút · 1.000 lượt/ngày · 200K token/ngày) — chia model theo tính năng cũng là cách nới hạn mức trong ngày.
        </p>
        <div className="ai-management__block--5">
          {PURPOSE_ROWS.map((row) => {
            const Icon = row.icon;
            const note = (settings?.options || []).find((m) => m.id === form[row.key])?.note;
            return (
              <div key={row.key} className="ai-management__grid--2">
                <div>
                  <div className="ai-management__layout--3 admin-flex-row"><Icon className="ai-management__icon" />{row.label}</div>
                  <p className="ai-management__text--5">{row.desc}</p>
                  <p className="ai-management__text--6">Đang hiệu lực: <span className="ai-management__text--7">{effectiveOf(row)}</span></p>
                  {note && <p className="ai-management__text--8">{note}</p>}
                </div>
                <Select
                  value={form[row.key]}
                  onChange={(v) => setForm((f) => ({ ...f, [row.key]: v }))}
                  options={modelOptions(row.emptyLabel)}
                />
              </div>
            );
          })}
        </div>

        <div className="ai-management__grid--3">
          <label className="ai-management__label">
            <span className="ai-management__text--9">Hạn mức token / ngày (mỗi model)</span>
            <Input type="number" value={form.dailyTokenLimit} onChange={(v) => setForm((f) => ({ ...f, dailyTokenLimit: v }))} />
          </label>
          <label className="ai-management__label">
            <span className="ai-management__text--9">Hạn mức lượt gọi / ngày (mỗi model)</span>
            <Input type="number" value={form.dailyRequestLimit} onChange={(v) => setForm((f) => ({ ...f, dailyRequestLimit: v }))} />
          </label>
        </div>

        <div className="ai-management__block--6">
          <Button variant="primary" onClick={saveAi} disabled={saving} className="ai-management__primary-button">
            <Save className="ai-management__save" />{saving ? "Đang lưu…" : "Lưu cấu hình AI"}
          </Button>
        </div>
      </section>

      <AutomationPanel showToast={showToast} />

      {/* ── Tự động hoá n8n ────────────────────────────────────── */}
      <section className="ai-management__section admin-bg-surface">
        <h2 className="ai-management__section-title--3 admin-flex-row"><Workflow className="ai-management__workflow" /> Tự động hoá n8n</h2>
        <p className="ai-management__text--4">
          n8n tự host trên máy nhà, truy cập qua Tailscale Funnel — cùng cách đã nối cho các web khác. Máy nhà tắt thì trạng thái "không kết nối được" là bình thường.
        </p>

        <div className="ai-management__grid--4">
          <label className="ai-management__label">
            <span className="ai-management__text--9">Địa chỉ n8n</span>
            <Input value={n8nUrl} onChange={setN8nUrl} placeholder="https://…ts.net" />
          </label>
          <div className="ai-management__layout--4 admin-flex-row">
            <Button variant="primary" onClick={saveN8nUrl} disabled={n8nBusy} className="ai-management__primary-button">
              <Save className="ai-management__save" />Lưu địa chỉ
            </Button>
            <Button variant="ghost" onClick={loadN8n} disabled={n8nBusy} className="ai-management__ghost-button--2">
              <RefreshCw className="ai-management__refresh-cw" />Kiểm tra lại
            </Button>
            {n8nUrl && (
              <a href={n8nUrl} target="_blank" rel="noreferrer" className="ai-management__link">
                <ExternalLink className="ai-management__external-link" />Mở n8n
              </a>
            )}
          </div>
        </div>

        <div className="ai-management__panel--2 admin-bg-surface">
          {n8nBusy && !n8nStatus ? (
            <span className="ai-management__text--2">Đang kiểm tra kết nối…</span>
          ) : n8nStatus ? (
            <>
              <span className={`ai-management__text--10 admin-pill ${n8nStatus.reachable ? "ai-management__text--11 admin-bg-surface admin-accent-surface" : "ai-management__text--12 admin-bg-surface admin-accent-surface"}`}>
                {n8nStatus.reachable ? "Đã kết nối" : n8nStatus.configured ? "Chưa kết nối được" : "Chưa cấu hình API key"}
              </span>
              <span className="ai-management__text--13">{n8nStatus.detail}</span>
            </>
          ) : (
            <span className="ai-management__text--2">Chưa kiểm tra.</span>
          )}
        </div>

        {workflows && workflows.length > 0 && (
          <div className="ai-management__panel--3">
            {workflows.map((wf) => (
              <div key={wf.id} className="ai-management__layout--5 admin-flex-row">
                <div className="ai-management__block--7 admin-flex-grow admin-min-width-zero">
                  <div className="ai-management__block--8">{wf.name}</div>
                  <div className="ai-management__text--8">ID {wf.id}{wf.updatedAt ? ` · Cập nhật ${formatDateTimeVN(wf.updatedAt)}` : ""}</div>
                </div>
                <span className={`ai-management__text--14 admin-pill ${wf.active ? "ai-management__text--11 admin-bg-surface admin-accent-surface" : "ai-management__text--15 admin-bg-surface"}`}>
                  {wf.active ? "Đang bật" : "Đang tắt"}
                </span>
                <Button variant="ghost"
                  onClick={() => toggleWorkflow(wf)}
                  disabled={togglingId === wf.id}
                  className="ai-management__ghost-button"
                >
                  {togglingId === wf.id ? "Đang đổi…" : wf.active ? "Tắt" : "Bật"}
                </Button>
              </div>
            ))}
          </div>
        )}
        {workflows && workflows.length === 0 && (
          <EmptyState title="n8n chưa có workflow nào" description="Tạo workflow đầu tiên trong n8n rồi quay lại bật nó tại đây." />
        )}

        <div className="ai-management__text--16">
          <p><span className="ai-management__text--7">Cách nối lần đầu:</span> trong n8n vào Settings → n8n API → Create API key, rồi đặt biến môi trường <code className="ai-management__panel--4 admin-bg-surface">N8N_API_KEY</code> cho service backend trên Render và deploy lại backend một lần. Sau đó trang này tự thấy workflow.</p>
          <p>Webhook từ EduPlay sang n8n thì dùng địa chỉ trên + đường dẫn webhook của workflow (ví dụ <code className="ai-management__panel--4 admin-bg-surface">/webhook/…</code>) — không cần API key cho chiều này.</p>
        </div>
      </section>
    </div>
  );
}
