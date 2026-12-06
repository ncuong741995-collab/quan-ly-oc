'use client'
import { useActionState } from 'react'
import { changePassword } from './actions'
import { Button } from '@/components/ui/button'

export function PasswordForm() {
  const [state, action, pending] = useActionState(changePassword, {})
  return <form action={action} className="panel grid" style={{ maxWidth: 470 }}>
    <label className="field"><span>Mật khẩu hiện tại</span><input type="password" name="current" autoComplete="current-password" required /></label>
    <label className="field"><span>Mật khẩu mới</span><input type="password" name="password" autoComplete="new-password" minLength={12} maxLength={72} required /></label>
    <label className="field"><span>Xác nhận mật khẩu mới</span><input type="password" name="confirmation" autoComplete="new-password" required /></label>
    {state.error && <p className="form-error" role="alert">{state.error}</p>}
    {state.saved && <p role="status">Đã đổi mật khẩu.</p>}
    <div><Button type="submit" disabled={pending}>{pending ? 'Đang lưu…' : 'Đổi mật khẩu'}</Button></div>
  </form>
}
