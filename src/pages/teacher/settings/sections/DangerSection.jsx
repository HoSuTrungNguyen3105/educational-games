import { Trash2, TriangleAlert, Loader2, Download } from 'lucide-react'
import { PrimaryButton, ConfirmModal, Input } from '../../../../components/ui'
import { label, DANGER_SCOPES } from '../constants.js'
import { Card } from '../components.jsx'

export default function DangerSection({ isAdmin, tools }) {
  const { backupBusy, dangerScope, setDangerScope, dangerText, setDangerText, dangerBusy, downloadBackup, runDangerDelete } = tools
  return (
    <>
      <Card id="sec-danger" className="scroll-mt-24 border-l-4 border-l-red-400" title="Vùng nguy hiểm" icon={TriangleAlert}
        hint="Sao lưu trước khi xoá. Mọi thao tác ở đây chỉ tài khoản admin thực hiện được, phải gõ đúng cụm xác nhận và đều ghi nhật ký. Xoá xong không hoàn tác được.">
        {!isAdmin ? (
          <p className="text-sm text-[#8A7C63]">Chỉ tài khoản <b>admin</b> mới sao lưu hoặc xoá dữ liệu tại đây.</p>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-teal/25 bg-teal/5 p-3">
              <div className="min-w-0">
                <div className="text-sm font-semibold text-ink">Sao lưu toàn bộ dữ liệu</div>
                <p className="text-[11px] text-[#8A7C63] leading-snug">Tải file JSON gồm mọi collection dữ liệu. Không gồm mật khẩu, phiên đăng nhập, token hay khóa bí mật.</p>
              </div>
              <PrimaryButton onClick={downloadBackup} disabled={backupBusy || dangerBusy} className="!px-4 !py-2 text-sm rounded-lg shrink-0">
                {backupBusy ? <Loader2 className="w-4 h-4 mr-1.5 animate-spin" /> : <Download className="w-4 h-4 mr-1.5" />}
                {backupBusy ? 'Đang sao lưu…' : 'Tải bản sao lưu'}
              </PrimaryButton>
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              {DANGER_SCOPES.map((scope) => (
                <div key={scope.id} className="rounded-xl border border-red-200 bg-red-50/40 p-3 flex flex-col gap-2">
                  <div className="text-sm font-semibold text-red-700">{scope.title}</div>
                  <p className="text-[11px] text-[#8A7C63] leading-snug flex-1">{scope.desc}</p>
                  <button onClick={() => { setDangerScope(scope); setDangerText('') }} disabled={dangerBusy || backupBusy}
                    className="self-start px-3 py-1.5 rounded-lg border-2 border-red-300 text-red-600 text-xs font-semibold hover:bg-red-50 disabled:opacity-40 transition">
                    <Trash2 className="w-3.5 h-3.5 inline mr-1" />{scope.title}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </Card>
      <ConfirmModal open={Boolean(dangerScope)} title={dangerScope?.title || ''}
        message={dangerScope ? `${dangerScope.desc} Thao tác không thể hoàn tác. Hãy tải bản sao lưu trước nếu còn cần dữ liệu.` : ''}
        confirmLabel={dangerScope?.title || 'Xóa'} danger busy={dangerBusy}
        confirmDisabled={!dangerScope || dangerText.trim() !== dangerScope.phrase}
        onConfirm={runDangerDelete}
        onClose={() => { if (!dangerBusy) { setDangerScope(null); setDangerText('') } }}>
        {dangerScope && (
          <label className="block mb-4">
            <span className={label}>Gõ đúng <b className="text-red-600">{dangerScope.phrase}</b> để xác nhận</span>
            <Input value={dangerText} onChange={setDangerText} placeholder={dangerScope.phrase} autoComplete="off" />
          </label>
        )}
      </ConfirmModal>
    </>
  )
}
