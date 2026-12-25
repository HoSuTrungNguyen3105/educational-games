import { Sparkles } from 'lucide-react'
import { invalidateAiAvailability } from '../../../../hooks/useAiAvailability.js'
import { clampLowScoreThreshold } from '../../../../lib/aiThreshold.js'
import { PrimaryButton, ToggleSwitch, Input } from '../../../../components/ui'
import { stateOf } from '../utils.js'
import { Card, Pill } from '../components.jsx'

export default function AiSection({ canEdit, config, system }) {
  const { cfg, cfgLoading, cfgSaving, cfgError, patchCfg, saveConfig, saveToggle } = config
  const { status, statusLoading, loadStatus } = system
  const st = status?.services || {}

  /**
   * Bật/tắt Trợ lý AI. Server giữ cờ này ở system_config (ai.enabled) nên mọi thiết bị
   * dùng chung; TẮT là mọi tính năng AI báo "đang được cấu hình, chưa sử dụng được".
   */
  const saveAi = async () => {
    // Gửi kèm model đang chọn — server chỉ nhận đúng id trong danh sách cấu
    // hình sẵn (aiModelConfig), giá trị lạ bị đưa về mặc định của máy chủ.
    // Kèm ngưỡng điểm thấp: ô trống → null (chưa cấu hình, AI hỏi lại khi
    // được hỏi về điểm thấp); có số thì helper kẹp về 0–100 trước khi gửi.
    const ok = await saveConfig({
      ai: {
        enabled: Boolean(cfg?.ai?.enabled),
        model: cfg?.ai?.model || '',
        lowScoreThreshold: clampLowScoreThreshold(cfg?.ai?.lowScoreThreshold),
      },
    })
    if (ok) {
      // Widget AI cache 30 giây — xoá cache để trang đổi trạng thái ngay sau khi bật.
      invalidateAiAvailability()
      loadStatus(true)
    }
    return ok
  }
  return (
    <Card id="sec-ai" className="scroll-mt-24" title="Trợ lý AI" icon={Sparkles}
      hint="AI chạy qua nhà cung cấp Groq (đám mây, miễn phí) và chỉ Backend API gọi tới — trình duyệt không biết khóa truy cập của nó. Bật công tắc bên dưới thì các tính năng AI mới hoạt động; chọn model ngay trong thẻ này."
      actions={
        canEdit && (
          <PrimaryButton disabled={cfgSaving || !cfg} onClick={saveAi} className="!px-4 !py-2 text-sm rounded-lg">
            {cfgSaving ? 'Đang lưu…' : 'Lưu cấu hình AI'}
          </PrimaryButton>
        )
      }>
      <div className="flex items-start justify-between gap-4 pb-2.5 border-b border-ink/10">
        <div className="min-w-0">
          <div className="text-sm text-ink font-medium">Cho phép dùng tính năng AI</div>
          <div className="text-[11px] text-[#8A7C63] leading-snug max-w-xl">
            Đang tắt = học sinh và giáo viên thấy thông báo “Trợ lý AI đang được cấu hình, chưa sử dụng được”
            ở mọi tính năng, và Backend không gửi yêu cầu nào sang máy chủ AI. Tắt không ảnh hưởng việc học,
            chơi game hay chấm điểm.
          </div>
        </div>
        <ToggleSwitch checked={Boolean(cfg?.ai?.enabled)} disabled={!canEdit || cfgSaving || !cfg}
          onChange={(v) => saveToggle({
            patch: { ai: { enabled: v } },
            apply: () => patchCfg((c) => { c.ai = { ...(c.ai || {}), enabled: v }; return c }),
            rollback: () => patchCfg((c) => { c.ai = { ...(c.ai || {}), enabled: !v }; return c }),
            label: v ? 'Đã bật Trợ lý AI — áp dụng ngay' : 'Đã tắt Trợ lý AI — áp dụng ngay',
            onSaved: () => { invalidateAiAvailability(); loadStatus(true) },
          })} />
      </div>
      {!cfg && (
        <p className="text-sm text-[#8A7C63] mt-2">{cfgLoading ? 'Đang tải cấu hình…' : cfgError || 'Chưa đọc được cấu hình.'}</p>
      )}

      <div className="grid sm:grid-cols-2 gap-2 mt-3">
        <div className="rounded-lg border border-ink/10 bg-white/60 px-3 py-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm text-ink">Máy chủ AI</span>
            <Pill state={statusLoading && !st.ai ? 'loading' : stateOf(st.ai?.state)}>
              {statusLoading && !st.ai ? 'Đang kiểm tra' : st.ai?.label || 'Chưa kiểm tra'}
            </Pill>
          </div>
          <div className="text-[11px] text-[#8A7C63] mt-1 leading-snug">
            {st.ai?.error ? <span className="text-ticket">{st.ai.error}</span> : st.ai?.detail || '—'}
            {st.ai?.latencyMs ? ` · ${st.ai.latencyMs}ms` : ''}
          </div>
        </div>
        <div className="rounded-lg border border-ink/10 bg-white/60 px-3 py-2.5">
          <div className="text-sm text-ink">Model đang dùng</div>
          <div className="text-[11px] text-[#8A7C63] mt-1 leading-snug font-mono">
            {st.ai?.model || '—'}{st.ai?.provider ? ` · ${st.ai.provider}` : ''}
          </div>
          <div className="text-[10px] text-[#B7A987] mt-1 leading-snug">
            Model hiệu lực do máy chủ báo về — đổi ở mục “Chọn model AI” ngay bên dưới.
          </div>
        </div>
      </div>

      {/* Chọn model AI — chỉ áp dụng khi nhà cung cấp là Groq. Danh sách
          lấy từ cấu hình server trả về (cfg.ai.modelOptions), không chép
          cứng ở frontend. Chưa chọn model nào = dùng model mặc định của
          máy chủ (GROQ_MODEL). Bấm “Lưu cấu hình AI” ở đầu thẻ để áp dụng:
          backend đọc lựa chọn mới ngay ở lượt gọi kế tiếp. */}
      {st.ai?.provider === 'groq' && (
        <div className="mt-3">
          <div className="text-sm text-ink font-medium">Chọn model AI</div>
          <p className="text-[11px] text-[#8A7C63] leading-snug mt-0.5 max-w-xl">
            Mỗi model có hạn mức miễn phí riêng trong ngày — hết lượt ở model này thì đổi sang model khác là dùng tiếp được.
            Đổi xong bấm “Lưu cấu hình AI” ở đầu thẻ, model mới áp dụng ngay cho lượt hỏi tiếp theo, không cần khởi động lại máy chủ.
          </p>
          <div className="grid sm:grid-cols-3 gap-2 mt-2" role="radiogroup" aria-label="Chọn model AI">
            {(cfg?.ai?.modelOptions || []).map((m) => {
              const selected = (cfg?.ai?.model || cfg.ai.modelOptions[0]?.id) === m.id
              return (
                <button key={m.id} type="button" role="radio" aria-checked={selected}
                  disabled={!canEdit || cfgSaving}
                  onClick={() => patchCfg((c) => { c.ai = { ...(c.ai || {}), model: m.id }; return c })}
                  className={`text-left rounded-lg border px-3 py-2.5 transition ${selected ? 'border-gold bg-gold/10 ring-1 ring-gold/50' : 'border-ink/10 bg-white/60 hover:border-ink/25'} ${!canEdit || cfgSaving ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer'}`}>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm text-ink font-medium">{m.label}</span>
                    {selected && <span className="text-[10px] font-semibold text-gold-700 bg-gold/20 rounded px-1.5 py-0.5">Đang dùng</span>}
                  </div>
                  <div className="text-[10px] font-mono text-[#8A7C63] mt-0.5">{m.id}</div>
                  <div className="text-[11px] text-[#8A7C63] leading-snug mt-1">{m.note}</div>
                  <div className="text-[10px] text-[#B7A987] mt-1">{m.limits}</div>
                </button>
              )
            })}
          </div>
          {!(cfg?.ai?.modelOptions?.length) && (
            <p className="text-sm text-[#8A7C63] mt-2">{cfgLoading ? 'Đang tải danh sách model…' : 'Chưa đọc được danh sách model từ máy chủ.'}</p>
          )}
        </div>
      )}

      {/* Ngưỡng điểm thấp — khoá ai.lowScoreThreshold ở server (Backend
          của PR #74 đọc khi admin hỏi AI về "điểm thấp"). Ô trống = chưa
          cấu hình: AI hỏi lại ngưỡng thay vì tự đoán. Giá trị nhập được
          helper clampLowScoreThreshold chuẩn hoá (trống → null, số thì
          kẹp 0–100) ngay lúc gõ và một lần nữa trong saveAi trước khi
          gửi; server cũng tự kẹp lại khi lưu. */}
      <div className="mt-3">
        <div className="text-sm text-ink font-medium">Ngưỡng điểm thấp</div>
        <p className="text-[11px] text-[#8A7C63] leading-snug mt-0.5 max-w-xl">
          Học sinh có điểm kiểm tra dưới mức này được coi là điểm thấp khi bạn hỏi Trợ lý AI
          (chẳng hạn “học sinh nào có điểm kiểm tra thấp trong tháng này?”).
          Để trống nếu chưa muốn đặt — khi đó AI sẽ hỏi lại ngưỡng mỗi lần được hỏi về điểm thấp.
        </p>
        <div className="flex items-center gap-2 mt-2">
          <div className="w-28">
            <Input type="number" min={0} max={100} step={1}
              value={cfg?.ai?.lowScoreThreshold ?? ''}
              disabled={!canEdit || cfgSaving || !cfg}
              placeholder="Chưa đặt"
              onChange={(v) => patchCfg((c) => { c.ai = { ...(c.ai || {}), lowScoreThreshold: clampLowScoreThreshold(v) }; return c })} />
          </div>
          <span className="text-sm text-[#8A7C63]">điểm</span>
          {cfg && cfg?.ai?.lowScoreThreshold == null && (
            <span className="text-[11px] text-[#B7A987]">Chưa cấu hình</span>
          )}
        </div>
        <p className="text-[10px] text-[#B7A987] mt-1 leading-snug">
          Chỉ nhận số nguyên từ 0 đến 100 — gõ số ngoài khoảng sẽ tự đưa về biên gần nhất.
          Đặt xong bấm “Lưu cấu hình AI” ở đầu thẻ để áp dụng.
        </p>
      </div>

      <div className="mt-3 rounded-lg border border-ink/10 bg-white/60 px-3 py-2.5">
        <div className="text-[11px] font-mono text-[#8A7C63] mb-1.5">Bốn tính năng dùng chung công tắc này</div>
        <ul className="text-[12px] text-ink leading-snug space-y-1">
          <li>· Trợ lý giải thích câu hỏi trong game (AI Bạn Học)</li>
          <li>· Chat trợ lý học tập ở trang chủ và trang học</li>
          <li>· Sinh câu hỏi bằng AI khi tạo game (chỉ giáo viên/admin)</li>
          <li>· Phân tích kết quả học tập (học sinh xem của mình, giáo viên xem của lớp)</li>
        </ul>
      </div>

      <p className="text-[11px] text-[#8A7C63] mt-2.5 leading-snug bg-gold/10 border border-gold/25 rounded-md px-2.5 py-2">
        Điểm, tỉ lệ đúng và xếp hạng luôn do hệ thống tính — AI chỉ diễn giải, không quyết định kết quả.
        AI hiện chạy qua Groq trên đám mây nên dùng được mọi nơi, không phụ thuộc máy nội bộ nào.
      </p>
    </Card>
  )
}
