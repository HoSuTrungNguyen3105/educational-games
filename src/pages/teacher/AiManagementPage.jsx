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
import { EmptyState, GhostButton, Input, Loader, PrimaryButton, Select } from "../../components/ui";
import { apiFetch, systemService } from "../../services/api.js";
import { getCreditStatus } from "../../services/aiApi.js";
import { navigate } from "../../lib/router.js";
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
  const [form, setForm] = useState({ model: "", modelTutor: "", modelLesson: "", modelQuiz: "", modelAdmin: "", dailyTokenLimit: "", dailyRequestLimit: "" });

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
      await systemService.saveConfig({ automation: { n8nUrl: n8nUrl.trim() } });
      showToast?.("Đã lưu địa chỉ n8n.", "success");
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
    <div className="edu-space-y-6">
      <div>
        <h1 className="edu-text-xl edu-font-bold edu-flex edu-items-center edu-gap-2"><Bot className="edu-w-6 edu-h-6 edu-text-indigo-500" /> Quản lý AI</h1>
        <p className="edu-text-sm edu-text-slate-500 edu-mt-1-cc2c9a">
          Cấu hình model cho từng tính năng AI và tự động hoá n8n. Mọi thay đổi áp dụng ngay, không cần deploy lại.
        </p>
      </div>

      {/* ── Trạng thái ─────────────────────────────────────────── */}
      <section className="edu-bg-white edu-rounded-2xl edu-border edu-border-slate-200 edu-p-5">
        <h2 className="edu-font-semibold edu-mb-3">Trạng thái AI</h2>
        <div className="edu-grid edu-sm-grid-cols-3 edu-gap-3 edu-text-sm">
          <div className="edu-rounded-xl edu-bg-slate-50 edu-p-3">
            <div className="edu-text-slate-500">Nhà cung cấp</div>
            <div className="edu-font-semibold edu-mt-0-5-f8e47d">Groq (gói miễn phí 24/7)</div>
            <div className="edu-text-slate-500 edu-mt-0-5-f8e47d">
              Công tắc AI: {cfg?.ai?.enabled ? "đang BẬT" : "đang TẮT"} · Model chung hiệu lực: {settings?.global?.effective || "—"}
            </div>
          </div>
          <div className="edu-rounded-xl edu-bg-slate-50 edu-p-3">
            <div className="edu-text-slate-500 edu-flex edu-items-center edu-gap-1"><Coins className="edu-w-4 edu-h-4" /> Credit hôm nay (ước tính)</div>
            {credit?.supported ? (
              <div className="edu-mt-0-5-f8e47d">
                <div className="edu-font-semibold">Còn {fmtNum(credit.remainingTokensToday)} / {fmtNum(credit.limitTokensPerDay)} token</div>
                <div className="edu-text-slate-500 edu-mt-0-5-f8e47d">Đã dùng {fmtNum(credit.usedRequestsToday)} / {fmtNum(credit.limitRequestsPerDay)} lượt gọi · Model đang đếm: {credit.model || "—"}</div>
              </div>
            ) : (
              <div className="edu-text-slate-500 edu-mt-0-5-f8e47d">Không đọc được trạng thái credit.</div>
            )}
          </div>
          <div className="edu-rounded-xl edu-bg-slate-50 edu-p-3">
            <div className="edu-text-slate-500">Tra cứu nhanh</div>
            <div className="edu-flex edu-flex-wrap edu-gap-2 edu-mt-1-5">
              <GhostButton onClick={() => navigate("/dashboard/ai-studio")} className="edu-imp-px-3 edu-imp-py-1-5 edu-text-sm edu-rounded-lg">
                <Sparkles className="edu-w-4 edu-h-4 edu-mr-1-5" />AI Studio
              </GhostButton>
              <GhostButton onClick={() => navigate("/dashboard/ai-history")} className="edu-imp-px-3 edu-imp-py-1-5 edu-text-sm edu-rounded-lg">
                <History className="edu-w-4 edu-h-4 edu-mr-1-5" />Lịch sử hỏi AI
              </GhostButton>
            </div>
          </div>
        </div>
      </section>

      {/* ── Model theo tính năng ───────────────────────────────── */}
      <section className="edu-bg-white edu-rounded-2xl edu-border edu-border-slate-200 edu-p-5">
        <h2 className="edu-font-semibold edu-mb-1">Model theo tính năng</h2>
        <p className="edu-text-sm edu-text-slate-500 edu-mb-4">
          Mỗi model Groq có bể hạn mức riêng (30 lượt/phút · 1.000 lượt/ngày · 200K token/ngày) — chia model theo tính năng cũng là cách nới hạn mức trong ngày.
        </p>
        <div className="edu-space-y-4">
          {PURPOSE_ROWS.map((row) => {
            const Icon = row.icon;
            const note = (settings?.options || []).find((m) => m.id === form[row.key])?.note;
            return (
              <div key={row.key} className="edu-grid edu-md-grid-cols-1fr-320px edu-gap-3 edu-items-start edu-rounded-xl edu-border edu-border-slate-100 edu-p-3">
                <div>
                  <div className="edu-font-medium edu-flex edu-items-center edu-gap-2"><Icon className="edu-w-4 edu-h-4 edu-text-indigo-500" />{row.label}</div>
                  <p className="edu-text-sm edu-text-slate-500 edu-mt-0-5-f8e47d">{row.desc}</p>
                  <p className="edu-text-xs edu-text-slate-400 edu-mt-1-cc2c9a">Đang hiệu lực: <span className="edu-font-medium edu-text-slate-600">{effectiveOf(row)}</span></p>
                  {note && <p className="edu-text-xs edu-text-slate-400">{note}</p>}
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

        <div className="edu-grid edu-sm-grid-cols-2 edu-gap-3 edu-mt-5">
          <label className="edu-block">
            <span className="edu-text-sm edu-font-medium">Hạn mức token / ngày (mỗi model)</span>
            <Input type="number" value={form.dailyTokenLimit} onChange={(v) => setForm((f) => ({ ...f, dailyTokenLimit: v }))} />
          </label>
          <label className="edu-block">
            <span className="edu-text-sm edu-font-medium">Hạn mức lượt gọi / ngày (mỗi model)</span>
            <Input type="number" value={form.dailyRequestLimit} onChange={(v) => setForm((f) => ({ ...f, dailyRequestLimit: v }))} />
          </label>
        </div>

        <div className="edu-mt-5">
          <PrimaryButton onClick={saveAi} disabled={saving} className="edu-imp-px-4 edu-imp-py-2 edu-text-sm edu-rounded-lg">
            <Save className="edu-w-4 edu-h-4 edu-mr-1-5" />{saving ? "Đang lưu…" : "Lưu cấu hình AI"}
          </PrimaryButton>
        </div>
      </section>

      {/* ── Tự động hoá n8n ────────────────────────────────────── */}
      <section className="edu-bg-white edu-rounded-2xl edu-border edu-border-slate-200 edu-p-5">
        <h2 className="edu-font-semibold edu-mb-1 edu-flex edu-items-center edu-gap-2"><Workflow className="edu-w-5 edu-h-5 edu-text-indigo-500" /> Tự động hoá n8n</h2>
        <p className="edu-text-sm edu-text-slate-500 edu-mb-4">
          n8n tự host trên máy nhà, truy cập qua Tailscale Funnel — cùng cách đã nối cho các web khác. Máy nhà tắt thì trạng thái "không kết nối được" là bình thường.
        </p>

        <div className="edu-grid edu-md-grid-cols-1fr-auto edu-gap-3 edu-items-end">
          <label className="edu-block">
            <span className="edu-text-sm edu-font-medium">Địa chỉ n8n</span>
            <Input value={n8nUrl} onChange={setN8nUrl} placeholder="https://…ts.net" />
          </label>
          <div className="edu-flex edu-gap-2">
            <PrimaryButton onClick={saveN8nUrl} disabled={n8nBusy} className="edu-imp-px-4 edu-imp-py-2 edu-text-sm edu-rounded-lg">
              <Save className="edu-w-4 edu-h-4 edu-mr-1-5" />Lưu địa chỉ
            </PrimaryButton>
            <GhostButton onClick={loadN8n} disabled={n8nBusy} className="edu-imp-px-3 edu-imp-py-2 edu-text-sm edu-rounded-lg">
              <RefreshCw className="edu-w-4 edu-h-4 edu-mr-1-5" />Kiểm tra lại
            </GhostButton>
            {n8nUrl && (
              <a href={n8nUrl} target="_blank" rel="noreferrer" className="edu-inline-flex edu-items-center edu-px-3 edu-py-2 edu-text-sm edu-rounded-lg edu-border edu-border-slate-200 edu-hover-bg-slate-50">
                <ExternalLink className="edu-w-4 edu-h-4 edu-mr-1-5" />Mở n8n
              </a>
            )}
          </div>
        </div>

        <div className="edu-mt-4 edu-rounded-xl edu-bg-slate-50 edu-p-3 edu-text-sm">
          {n8nBusy && !n8nStatus ? (
            <span className="edu-text-slate-500">Đang kiểm tra kết nối…</span>
          ) : n8nStatus ? (
            <>
              <span className={`edu-inline-block edu-px-2 edu-py-0-5 edu-rounded-full edu-text-xs edu-font-semibold edu-mr-2 ${n8nStatus.reachable ? "edu-bg-emerald-100 edu-text-emerald-700" : "edu-bg-amber-100 edu-text-amber-700"}`}>
                {n8nStatus.reachable ? "Đã kết nối" : n8nStatus.configured ? "Chưa kết nối được" : "Chưa cấu hình API key"}
              </span>
              <span className="edu-text-slate-600">{n8nStatus.detail}</span>
            </>
          ) : (
            <span className="edu-text-slate-500">Chưa kiểm tra.</span>
          )}
        </div>

        {workflows && workflows.length > 0 && (
          <div className="edu-mt-4 edu-divide-y edu-divide-slate-100 edu-border edu-border-slate-100 edu-rounded-xl">
            {workflows.map((wf) => (
              <div key={wf.id} className="edu-flex edu-items-center edu-gap-3 edu-p-3">
                <div className="edu-flex-1 edu-min-w-0-179d12">
                  <div className="edu-font-medium edu-truncate">{wf.name}</div>
                  <div className="edu-text-xs edu-text-slate-400">ID {wf.id}{wf.updatedAt ? ` · Cập nhật ${formatDateTimeVN(wf.updatedAt)}` : ""}</div>
                </div>
                <span className={`edu-px-2 edu-py-0-5 edu-rounded-full edu-text-xs edu-font-semibold ${wf.active ? "edu-bg-emerald-100 edu-text-emerald-700" : "edu-bg-slate-100 edu-text-slate-500"}`}>
                  {wf.active ? "Đang bật" : "Đang tắt"}
                </span>
                <GhostButton
                  onClick={() => toggleWorkflow(wf)}
                  disabled={togglingId === wf.id}
                  className="edu-imp-px-3 edu-imp-py-1-5 edu-text-sm edu-rounded-lg"
                >
                  {togglingId === wf.id ? "Đang đổi…" : wf.active ? "Tắt" : "Bật"}
                </GhostButton>
              </div>
            ))}
          </div>
        )}
        {workflows && workflows.length === 0 && (
          <EmptyState title="n8n chưa có workflow nào" description="Tạo workflow đầu tiên trong n8n rồi quay lại bật nó tại đây." />
        )}

        <div className="edu-mt-4 edu-text-sm edu-text-slate-500 edu-space-y-1">
          <p><span className="edu-font-medium edu-text-slate-600">Cách nối lần đầu:</span> trong n8n vào Settings → n8n API → Create API key, rồi đặt biến môi trường <code className="edu-bg-slate-100 edu-px-1 edu-rounded">N8N_API_KEY</code> cho service backend trên Render và deploy lại backend một lần. Sau đó trang này tự thấy workflow.</p>
          <p>Webhook từ EduPlay sang n8n thì dùng địa chỉ trên + đường dẫn webhook của workflow (ví dụ <code className="edu-bg-slate-100 edu-px-1 edu-rounded">/webhook/…</code>) — không cần API key cho chiều này.</p>
        </div>
      </section>
    </div>
  );
}
