'use client'
import { useActionState } from 'react'
import { Button } from '@/components/ui/button'
import { maxPasswordBytes, minPasswordBytes, usernameHint, usernamePattern } from '@/lib/accounts'
import type { ActionResult } from '@/lib/operations'
import { createStaff, resetStaffPassword, setStaffActive } from './actions'

function Result({ state }: { state: ActionResult }) {
  if (state.error) return <p className="form-error" role="alert">{state.error}</p>
  if (state.saved) return <p role="status">{state.saved}</p>
  return null
}

export function StaffForm() {
  const [state, action, pending] = useActionState(createStaff, {})
  return <form action={action} className="panel grid" aria-label="Thêm nhân viên">
    <h2>Thêm nhân viên</h2>
    <label className="field">
      <span>Tên hiển thị</span>
      <input name="full_name" autoComplete="off" maxLength={80} required />
    </label>
    <label className="field">
      <span>Tên tài khoản</span>
      <input name="username" autoComplete="off" autoCapitalize="none" spellCheck={false} pattern={usernamePattern}
        minLength={3} maxLength={32} aria-describedby="staff-username-hint" required />
    </label>
    <small className="muted" id="staff-username-hint">{usernameHint}</small>
    <label className="field">
      <span>Mật khẩu ban đầu</span>
      <input name="password" type="password" autoComplete="new-password" minLength={minPasswordBytes} maxLength={maxPasswordBytes} required />
    </label>
    <Result state={state}/>
    <div><Button type="submit" disabled={pending}>{pending ? 'Đang thêm…' : 'Thêm tài khoản'}</Button></div>
  </form>
}

export function StaffControls({ id, name, active }: { id: string; name: string; active: boolean }) {
  const [status, statusAction, statusPending] = useActionState(setStaffActive.bind(null, id, !active), {})
  const [password, passwordAction, passwordPending] = useActionState(resetStaffPassword.bind(null, id), {})
  const statusLabel = active ? 'Khóa' : 'Mở khóa'
  return <div className="account-staff-tools">
    <form action={statusAction}>
      <Button type="submit" variant="secondary" disabled={statusPending} aria-label={statusLabel + ' tài khoản ' + name}>{statusLabel}</Button>
      <Result state={status}/>
    </form>
    <details>
      <summary>Đặt lại mật khẩu</summary>
      <form action={passwordAction} className="grid">
        <label className="field">
          <span>Mật khẩu mới cho {name}</span>
          <input type="password" name="password" autoComplete="new-password" minLength={minPasswordBytes} maxLength={maxPasswordBytes} required />
        </label>
        <div><Button type="submit" disabled={passwordPending}>{passwordPending ? 'Đang lưu…' : 'Lưu mật khẩu'}</Button></div>
        <Result state={password}/>
      </form>
    </details>
  </div>
}
