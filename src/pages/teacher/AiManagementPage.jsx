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
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold flex items-center gap-2"><Bot className="w-6 h-6 text-indigo-500" /> Quản lý AI</h1>
        <p className="text-sm text-slate-500 mt-1">
          Cấu hình model cho từng tính năng AI và tự động hoá n8n. Mọi thay đổi áp dụng ngay, không cần deploy lại.
        </p>
      </div>

      {/* ── Trạng thái ─────────────────────────────────────────── */}
      <section className="bg-white rounded-2xl border border-slate-200 p-5">
        <h2 className="font-semibold mb-3">Trạng thái AI</h2>
        <div className="grid sm:grid-cols-3 gap-3 text-sm">
          <div className="rounded-xl bg-slate-50 p-3">
            <div className="text-slate-500">Nhà cung cấp</div>
            <div className="font-semibold mt-0.5">Groq (gói miễn phí 24/7)</div>
            <div className="text-slate-500 mt-0.5">
              Công tắc AI: {cfg?.ai?.enabled ? "đang BẬT" : "đang TẮT"} · Model chung hiệu lực: {settings?.global?.effective || "—"}
            </div>
          </div>
          <div className="rounded-xl bg-slate-50 p-3">
            <div className="text-slate-500 flex items-center gap-1"><Coins className="w-4 h-4" /> Credit hôm nay (ước tính)</div>
            {credit?.supported ? (
              <div className="mt-0.5">
                <div className="font-semibold">Còn {fmtNum(credit.remainingTokensToday)} / {fmtNum(credit.limitTokensPerDay)} token</div>
                <div className="text-slate-500 mt-0.5">Đã dùng {fmtNum(credit.usedRequestsToday)} / {fmtNum(credit.limitRequestsPerDay)} lượt gọi · Model đang đếm: {credit.model || "—"}</div>
              </div>
            ) : (
              <div className="text-slate-500 mt-0.5">Không đọc được trạng thái credit.</div>
            )}
          </div>
          <div className="rounded-xl bg-slate-50 p-3">
            <div className="text-slate-500">Tra cứu nhanh</div>
            <div className="flex flex-wrap gap-2 mt-1.5">
              <GhostButton onClick={() => navigate("/dashboard/ai-studio")} className="!px-3 !py-1.5 text-sm rounded-lg">
                <Sparkles className="w-4 h-4 mr-1.5" />AI Studio
              </GhostButton>
              <GhostButton onClick={() => navigate("/dashboard/ai-history")} className="!px-3 !py-1.5 text-sm rounded-lg">
                <History className="w-4 h-4 mr-1.5" />Lịch sử hỏi AI
              </GhostButton>
            </div>
          </div>
        </div>
      </section>

      {/* ── Model theo tính năng ───────────────────────────────── */}
      <section className="bg-white rounded-2xl border border-slate-200 p-5">
        <h2 className="font-semibold mb-1">Model theo tính năng</h2>
        <p className="text-sm text-slate-500 mb-4">
          Mỗi model Groq có bể hạn mức riêng (30 lượt/phút · 1.000 lượt/ngày · 200K token/ngày) — chia model theo tính năng cũng là cách nới hạn mức trong ngày.
        </p>
        <div className="space-y-4">
          {PURPOSE_ROWS.map((row) => {
            const Icon = row.icon;
            const note = (settings?.options || []).find((m) => m.id === form[row.key])?.note;
            return (
              <div key={row.key} className="grid md:grid-cols-[1fr_320px] gap-3 items-start rounded-xl border border-slate-100 p-3">
                <div>
                  <div className="font-medium flex items-center gap-2"><Icon className="w-4 h-4 text-indigo-500" />{row.label}</div>
                  <p className="text-sm text-slate-500 mt-0.5">{row.desc}</p>
                  <p className="text-xs text-slate-400 mt-1">Đang hiệu lực: <span className="font-medium text-slate-600">{effectiveOf(row)}</span></p>
                  {note && <p className="text-xs text-slate-400">{note}</p>}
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

        <div className="grid sm:grid-cols-2 gap-3 mt-5">
          <label className="block">
            <span className="text-sm font-medium">Hạn mức token / ngày (mỗi model)</span>
            <Input type="number" value={form.dailyTokenLimit} onChange={(v) => setForm((f) => ({ ...f, dailyTokenLimit: v }))} />
          </label>
          <label className="block">
            <span className="text-sm font-medium">Hạn mức lượt gọi / ngày (mỗi model)</span>
            <Input type="number" value={form.dailyRequestLimit} onChange={(v) => setForm((f) => ({ ...f, dailyRequestLimit: v }))} />
          </label>
        </div>

        <div className="mt-5">
          <PrimaryButton onClick={saveAi} disabled={saving} className="!px-4 !py-2 text-sm rounded-lg">
            <Save className="w-4 h-4 mr-1.5" />{saving ? "Đang lưu…" : "Lưu cấu hình AI"}
          </PrimaryButton>
        </div>
      </section>

      {/* ── Tự động hoá n8n ────────────────────────────────────── */}
      <section className="bg-white rounded-2xl border border-slate-200 p-5">
        <h2 className="font-semibold mb-1 flex items-center gap-2"><Workflow className="w-5 h-5 text-indigo-500" /> Tự động hoá n8n</h2>
        <p className="text-sm text-slate-500 mb-4">
          n8n tự host trên máy nhà, truy cập qua Tailscale Funnel — cùng cách đã nối cho các web khác. Máy nhà tắt thì trạng thái "không kết nối được" là bình thường.
        </p>

        <div className="grid md:grid-cols-[1fr_auto] gap-3 items-end">
          <label className="block">
            <span className="text-sm font-medium">Địa chỉ n8n</span>
            <Input value={n8nUrl} onChange={setN8nUrl} placeholder="https://…ts.net" />
          </label>
          <div className="flex gap-2">
            <PrimaryButton onClick={saveN8nUrl} disabled={n8nBusy} className="!px-4 !py-2 text-sm rounded-lg">
              <Save className="w-4 h-4 mr-1.5" />Lưu địa chỉ
            </PrimaryButton>
            <GhostButton onClick={loadN8n} disabled={n8nBusy} className="!px-3 !py-2 text-sm rounded-lg">
              <RefreshCw className="w-4 h-4 mr-1.5" />Kiểm tra lại
            </GhostButton>
            {n8nUrl && (
              <a href={n8nUrl} target="_blank" rel="noreferrer" className="inline-flex items-center px-3 py-2 text-sm rounded-lg border border-slate-200 hover:bg-slate-50">
                <ExternalLink className="w-4 h-4 mr-1.5" />Mở n8n
              </a>
            )}
          </div>
        </div>

        <div className="mt-4 rounded-xl bg-slate-50 p-3 text-sm">
          {n8nBusy && !n8nStatus ? (
            <span className="text-slate-500">Đang kiểm tra kết nối…</span>
          ) : n8nStatus ? (
            <>
              <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-semibold mr-2 ${n8nStatus.reachable ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"}`}>
                {n8nStatus.reachable ? "Đã kết nối" : n8nStatus.configured ? "Chưa kết nối được" : "Chưa cấu hình API key"}
              </span>
              <span className="text-slate-600">{n8nStatus.detail}</span>
            </>
          ) : (
            <span className="text-slate-500">Chưa kiểm tra.</span>
          )}
        </div>

        {workflows && workflows.length > 0 && (
          <div className="mt-4 divide-y divide-slate-100 border border-slate-100 rounded-xl">
            {workflows.map((wf) => (
              <div key={wf.id} className="flex items-center gap-3 p-3">
                <div className="flex-1 min-w-0">
                  <div className="font-medium truncate">{wf.name}</div>
                  <div className="text-xs text-slate-400">ID {wf.id}{wf.updatedAt ? ` · Cập nhật ${formatDateTimeVN(wf.updatedAt)}` : ""}</div>
                </div>
                <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${wf.active ? "bg-emerald-100 text-emerald-700" : "bg-slate-100 text-slate-500"}`}>
                  {wf.active ? "Đang bật" : "Đang tắt"}
                </span>
                <GhostButton
                  onClick={() => toggleWorkflow(wf)}
                  disabled={togglingId === wf.id}
                  className="!px-3 !py-1.5 text-sm rounded-lg"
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

        <div className="mt-4 text-sm text-slate-500 space-y-1">
          <p><span className="font-medium text-slate-600">Cách nối lần đầu:</span> trong n8n vào Settings → n8n API → Create API key, rồi đặt biến môi trường <code className="bg-slate-100 px-1 rounded">N8N_API_KEY</code> cho service backend trên Render và deploy lại backend một lần. Sau đó trang này tự thấy workflow.</p>
          <p>Webhook từ EduPlay sang n8n thì dùng địa chỉ trên + đường dẫn webhook của workflow (ví dụ <code className="bg-slate-100 px-1 rounded">/webhook/…</code>) — không cần API key cho chiều này.</p>
        </div>
      </section>
    </div>
  );
}
