import { useState } from 'react'
import { authService } from '../../../../services/api.js'

export function usePasswordForm({ showToast, onChanged }) {
  const [cur, setCur] = useState('')
  const [next, setNext] = useState('')
  const [again, setAgain] = useState('')
  const [msg, setMsg] = useState(null)
  const [busy, setBusy] = useState(false)

  const submit = async () => {
    setMsg(null)
    if (!cur) { setMsg({ type: 'er', text: 'Hãy nhập mật khẩu hiện tại.' }); return }
    if (next.length < 10 || !/[A-Za-zÀ-ỹ]/.test(next) || !/\d/.test(next)) { setMsg({ type: 'er', text: 'Mật khẩu mới cần ít nhất 10 ký tự, gồm chữ và số.' }); return }
    if (next !== again) { setMsg({ type: 'er', text: 'Mật khẩu nhập lại chưa khớp.' }); return }
    if (next === cur) { setMsg({ type: 'er', text: 'Mật khẩu mới cần khác mật khẩu hiện tại.' }); return }
    setBusy(true)
    try {
      await authService.changePassword(cur, next)
      setCur(''); setNext(''); setAgain('')
      setMsg({ type: 'ok', text: 'Đã đổi mật khẩu. Các máy khác phải đăng nhập lại; máy này vẫn dùng bình thường.' })
      showToast?.('Đã đổi mật khẩu')
      onChanged()
    } catch (e) {
      setMsg({ type: 'er', text: e.message || 'Không đổi được mật khẩu.' })
    } finally { setBusy(false) }
  }

  return { cur, setCur, next, setNext, again, setAgain, msg, setMsg, busy, submit }
}
