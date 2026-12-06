'use server'
import { createClient } from '@/lib/supabase/server'

type PasswordState = { error?: string; saved?: boolean }

export async function changePassword(_: PasswordState, form: FormData): Promise<PasswordState> {
  const current = String(form.get('current') || '')
  const password = String(form.get('password') || '')
  if (!current || password.length < 12 || password.length > 72 || password !== form.get('confirmation')) {
    return { error: 'Mật khẩu mới cần từ 12 đến 72 ký tự và khớp ô xác nhận.' }
  }

  const client = await createClient()
  const { data: { user } } = await client.auth.getUser()
  if (!user) return { error: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.' }
  const { error } = await client.auth.updateUser({ password, current_password: current })
  if (error) return { error: 'Chưa đổi được mật khẩu. Hãy kiểm tra mật khẩu hiện tại và thử lại.' }
  return { saved: true }
}
