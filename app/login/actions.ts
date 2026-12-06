'use server'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { accountAlias, usernameOf } from '@/lib/accounts'

export async function login(_state: string, form: FormData): Promise<string> {
  const username = usernameOf(form.get('username'))
  const password = String(form.get('password') || '')
  if (!username || !password) return 'Vui lòng kiểm tra tên tài khoản và mật khẩu.'
  const client = await createClient()
  const { data, error } = await client.auth.signInWithPassword({ email: accountAlias(username), password })
  if (error || !data.user) return error?.status === 429 ? 'Bạn thao tác quá nhanh. Vui lòng thử lại sau.' : 'Tên tài khoản hoặc mật khẩu chưa đúng.'
  const { data: profile, error: profileError } = await client.from('profiles').select('role').eq('id',data.user.id).maybeSingle()
  if (profileError || !profile) {
    await client.auth.signOut({ scope: 'local' })
    return profileError ? 'Chưa kết nối được sổ cửa hàng. Vui lòng liên hệ chủ shop.' : 'Tài khoản chưa có quyền vào cửa hàng. Liên hệ chủ shop để được hỗ trợ.'
  }
  redirect('/')
}

export async function logout() {
  const client = await createClient()
  const { error } = await client.auth.signOut({ scope: 'local' })
  if (error) throw new Error('Chưa đăng xuất được. Vui lòng thử lại.')
  redirect('/login')
}
