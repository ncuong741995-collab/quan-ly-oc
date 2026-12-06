'use server'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'

export async function login(_state: string, form: FormData): Promise<string> {
  const email = String(form.get('email') || '').trim()
  const password = String(form.get('password') || '')
  if (!email || !password) return 'Vui lòng nhập email và mật khẩu.'
  const client = await createClient()
  const { data, error } = await client.auth.signInWithPassword({ email, password })
  if (error || !data.user) return error?.status === 429 ? 'Bạn thao tác quá nhanh. Vui lòng thử lại sau.' : 'Đăng nhập thất bại. Hãy kiểm tra email và mật khẩu.'
  const { data: profile, error: profileError } = await client.from('profiles').select('role').eq('id',data.user.id).maybeSingle()
  if (profileError || !profile) {
    await client.auth.signOut({ scope: 'local' })
    return profileError ? 'Chưa kết nối được sổ cửa hàng. Vui lòng liên hệ chủ shop.' : 'Tài khoản này chưa được cấp quyền vào cửa hàng.'
  }
  redirect('/')
}

export async function logout() {
  const client = await createClient()
  const { error } = await client.auth.signOut({ scope: 'local' })
  if (error) throw new Error('Chưa đăng xuất được. Vui lòng thử lại.')
  redirect('/login')
}
