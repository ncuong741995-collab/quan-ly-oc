'use client'
import { useActionState, useState } from 'react'
import { ArrowRight, Eye, EyeOff } from 'lucide-react'
import { login } from './actions'
import { Button } from '@/components/ui/button'

export function LoginForm() {
  const [error, action, pending] = useActionState(login, '')
  const [visible, show] = useState(false)
  return <form action={action} className="login-form">
    <label htmlFor="email">Email</label>
    <input id="email" name="email" type="email" placeholder="ban@cuahang.vn" autoComplete="username" required />
    <label htmlFor="password">Mật khẩu</label>
    <div className="password-field"><input id="password" name="password" type={visible ? 'text' : 'password'} placeholder="Nhập mật khẩu" autoComplete="current-password" required/>
    <button type="button" aria-label={visible ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'} aria-pressed={visible} onClick={() => show(!visible)}>{visible ? <EyeOff size={19}/> : <Eye size={19}/>}</button></div>
    {error && <p role="alert" className="form-error">{error}</p>}
    <Button type="submit" disabled={pending}>{pending ? 'Đang đăng nhập…' : 'Đăng nhập'}<ArrowRight size={17}/></Button>
  </form>
}
