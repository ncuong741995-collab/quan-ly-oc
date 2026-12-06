'use client'
import { useActionState } from 'react'
import { changePassword } from './actions'
import { Button } from '@/components/ui/button'
import { maxPasswordBytes, minPasswordBytes } from '@/lib/accounts'

export function PasswordForm() {
  const [state, action, pending] = useActionState(changePassword, {})
  return <form action={action} className="panel grid">
    <h2>Đổi mật khẩu</h2>
    <label className="field"><span>Mật khẩu hiện tại</span><input type="password" name="current" autoComplete="current-password" required /></label>
    <label className="field"><span>Mật khẩu mới</span><input type="password" name="password" autoComplete="new-password" minLength={minPasswordBytes} maxLength={maxPasswordBytes} required /></label>
    <label className="field"><span>Xác nhận mật khẩu mới</span><input type="password" name="confirmation" autoComplete="new-password" required /></label>
    {state.error && <p className="form-error" role="alert">{state.error}</p>}
    {state.saved && <p role="status">{state.saved}</p>}
    <div><Button type="submit" disabled={pending}>{pending ? 'Đang lưu…' : 'Đổi mật khẩu'}</Button></div>
  </form>
}
