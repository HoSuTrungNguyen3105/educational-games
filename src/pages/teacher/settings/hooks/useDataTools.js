import { useState } from 'react'
import { systemService } from '../../../../services/api.js'
import { fmtB } from '../utils.js'

export function useDataTools({ showToast, reloadLogs, onDeleted }) {
  const [backupBusy, setBackupBusy] = useState(false)
  const [dangerScope, setDangerScope] = useState(null)
  const [dangerText, setDangerText] = useState('')
  const [dangerBusy, setDangerBusy] = useState(false)
  const [trashRefresh, setTrashRefresh] = useState(0)
  const downloadBackup = async () => {
    setBackupBusy(true)
    try {
      const r = await systemService.backup()
      showToast?.(`Đã tải bản sao lưu ${r.name} (${fmtB(r.size)})`)
      reloadLogs()
    } catch (e) {
      showToast?.(e.message || 'Không sao lưu được dữ liệu', 'error')
    } finally { setBackupBusy(false) }
  }

  const runDangerDelete = async () => {
    if (!dangerScope || dangerText.trim() !== dangerScope.phrase) return
    setDangerBusy(true)
    try {
      const r = await systemService.deleteData(dangerScope.id, dangerText.trim())
      showToast?.(`Đã xoá ${r?.total ?? 0} bản ghi — ${dangerScope.title.toLowerCase()}${r?.trashCount ? `, ${r.trashCount} bản ghi trong thùng rác` : ''}`)
      setDangerScope(null); setDangerText('')
      setTrashRefresh((n) => n + 1)
      onDeleted(); reloadLogs()
    } catch (e) {
      showToast?.(e.message || 'Không xoá được dữ liệu', 'error')
    } finally { setDangerBusy(false) }
  }

  return { backupBusy, dangerScope, setDangerScope, dangerText, setDangerText, dangerBusy, downloadBackup, runDangerDelete, trashRefresh }
}
