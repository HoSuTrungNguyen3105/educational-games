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
    <Card id="sec-ai" className="ai-section__card" title="Trợ lý AI" icon={Sparkles}
      hint="AI chạy qua nhà cung cấp Groq (đám mây, miễn phí) và chỉ Backend API gọi tới — trình duyệt không biết khóa truy cập của nó. Bật công tắc bên dưới thì các tính năng AI mới hoạt động; chọn model ngay trong thẻ này."
      actions={
        canEdit && (
          <PrimaryButton disabled={cfgSaving || !cfg} onClick={saveAi} className="ai-section__card--2">
            {cfgSaving ? 'Đang lưu…' : 'Lưu cấu hình AI'}
          </PrimaryButton>
        )
      }>
      <div className="ai-section__layout admin-flex-row">
        <div className="ai-section__block admin-min-width-zero">
          <div className="ai-section__text">Cho phép dùng tính năng AI</div>
          <div className="ai-section__text--2 admin-muted-text">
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
        <p className="ai-section__text--3 admin-muted-text">{cfgLoading ? 'Đang tải cấu hình…' : cfgError || 'Chưa đọc được cấu hình.'}</p>
      )}

      <div className="ai-section__grid">
        <div className="ai-section__panel admin-bg-surface">
          <div className="ai-section__layout--2 admin-flex-row">
            <span className="ai-section__text--4">Máy chủ AI</span>
            <Pill state={statusLoading && !st.ai ? 'loading' : stateOf(st.ai?.state)}>
              {statusLoading && !st.ai ? 'Đang kiểm tra' : st.ai?.label || 'Chưa kiểm tra'}
            </Pill>
          </div>
          <div className="ai-section__text--5 admin-muted-text">
            {st.ai?.error ? <span className="ai-section__text--6">{st.ai.error}</span> : st.ai?.detail || '—'}
            {st.ai?.latencyMs ? ` · ${st.ai.latencyMs}ms` : ''}
          </div>
        </div>
        <div className="ai-section__panel admin-bg-surface">
          <div className="ai-section__text--4">Model đang dùng</div>
          <div className="ai-section__text--7 admin-muted-text">
            {st.ai?.model || '—'}{st.ai?.provider ? ` · ${st.ai.provider}` : ''}
          </div>
          <div className="ai-section__text--8 admin-muted-text">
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
        <div className="ai-section__block--2">
          <div className="ai-section__text">Chọn model AI</div>
          <p className="ai-section__text--9 admin-muted-text">
            Mỗi model có hạn mức miễn phí riêng trong ngày — hết lượt ở model này thì đổi sang model khác là dùng tiếp được.
            Đổi xong bấm “Lưu cấu hình AI” ở đầu thẻ, model mới áp dụng ngay cho lượt hỏi tiếp theo, không cần khởi động lại máy chủ.
          </p>
          <div className="ai-section__grid--2" role="radiogroup" aria-label="Chọn model AI">
            {(cfg?.ai?.modelOptions || []).map((m) => {
              const selected = (cfg?.ai?.model || cfg.ai.modelOptions[0]?.id) === m.id
              return (
                <button key={m.id} type="button" role="radio" aria-checked={selected}
                  disabled={!canEdit || cfgSaving}
                  onClick={() => patchCfg((c) => { c.ai = { ...(c.ai || {}), model: m.id }; return c })}
                  className={`ai-section__button ${selected ? "ai-section__button--2 admin-bg-surface admin-accent-surface" : "ai-section__button--3 admin-bg-surface"} ${!canEdit || cfgSaving ? "ai-section__button--4" : "ai-section__button--5"}`}>
                  <div className="ai-section__layout--2 admin-flex-row">
                    <span className="ai-section__text">{m.label}</span>
                    {selected && <span className="ai-section__badge admin-bg-surface admin-accent-surface">Đang dùng</span>}
                  </div>
                  <div className="ai-section__text--10 admin-muted-text">{m.id}</div>
                  <div className="ai-section__text--11 admin-muted-text">{m.note}</div>
                  <div className="ai-section__text--12 admin-muted-text">{m.limits}</div>
                </button>
              )
            })}
          </div>
          {!(cfg?.ai?.modelOptions?.length) && (
            <p className="ai-section__text--3 admin-muted-text">{cfgLoading ? 'Đang tải danh sách model…' : 'Chưa đọc được danh sách model từ máy chủ.'}</p>
          )}
        </div>
      )}

      {/* Ngưỡng điểm thấp — khoá ai.lowScoreThreshold ở server (Backend
          của PR #74 đọc khi admin hỏi AI về "điểm thấp"). Ô trống = chưa
          cấu hình: AI hỏi lại ngưỡng thay vì tự đoán. Giá trị nhập được
          helper clampLowScoreThreshold chuẩn hoá (trống → null, số thì
          kẹp 0–100) ngay lúc gõ và một lần nữa trong saveAi trước khi
          gửi; server cũng tự kẹp lại khi lưu. */}
      <div className="ai-section__block--2">
        <div className="ai-section__text">Ngưỡng điểm thấp</div>
        <p className="ai-section__text--9 admin-muted-text">
          Học sinh có điểm kiểm tra dưới mức này được coi là điểm thấp khi bạn hỏi Trợ lý AI
          (chẳng hạn “học sinh nào có điểm kiểm tra thấp trong tháng này?”).
          Để trống nếu chưa muốn đặt — khi đó AI sẽ hỏi lại ngưỡng mỗi lần được hỏi về điểm thấp.
        </p>
        <div className="ai-section__layout--3 admin-flex-row">
          <div className="ai-section__block--3">
            <Input type="number" min={0} max={100} step={1}
              value={cfg?.ai?.lowScoreThreshold ?? ''}
              disabled={!canEdit || cfgSaving || !cfg}
              placeholder="Chưa đặt"
              onChange={(v) => patchCfg((c) => { c.ai = { ...(c.ai || {}), lowScoreThreshold: clampLowScoreThreshold(v) }; return c })} />
          </div>
          <span className="ai-section__text--13 admin-muted-text">điểm</span>
          {cfg && cfg?.ai?.lowScoreThreshold == null && (
            <span className="ai-section__text--14 admin-muted-text">Chưa cấu hình</span>
          )}
        </div>
        <p className="ai-section__text--8 admin-muted-text">
          Chỉ nhận số nguyên từ 0 đến 100 — gõ số ngoài khoảng sẽ tự đưa về biên gần nhất.
          Đặt xong bấm “Lưu cấu hình AI” ở đầu thẻ để áp dụng.
        </p>
      </div>

      <div className="ai-section__panel--2 admin-bg-surface">
        <div className="ai-section__text--15 admin-muted-text">Bốn tính năng dùng chung công tắc này</div>
        <ul className="ai-section__list">
          <li>· Trợ lý giải thích câu hỏi trong game (AI Bạn Học)</li>
          <li>· Chat trợ lý học tập ở trang chủ và trang học</li>
          <li>· Sinh câu hỏi bằng AI khi tạo game (chỉ giáo viên/admin)</li>
          <li>· Phân tích kết quả học tập (học sinh xem của mình, giáo viên xem của lớp)</li>
        </ul>
      </div>

      <p className="ai-section__badge--2 admin-muted-text admin-bg-surface admin-accent-surface">
        Điểm, tỉ lệ đúng và xếp hạng luôn do hệ thống tính — AI chỉ diễn giải, không quyết định kết quả.
        AI hiện chạy qua Groq trên đám mây nên dùng được mọi nơi, không phụ thuộc máy nội bộ nào.
      </p>
    </Card>
  )
}
