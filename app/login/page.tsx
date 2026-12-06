import Image from 'next/image'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { Brand } from '@/components/brand'
import { LoginForm } from './form'

export const metadata = { title: 'Đăng nhập' }
export default async function LoginPage() {
  const client = await createClient()
  const { data: identity } = await client.auth.getClaims()
  if (identity?.claims.sub) {
    const { data } = await client.from('profiles').select('id').eq('id', identity.claims.sub).maybeSingle()
    if (data) redirect('/')
  }
  return <main className="login-shell">
    <section className="login-left"><header><Brand/></header>
    <div className="login-content"><h1>Đăng nhập</h1><p>Vào sổ quản lý cửa hàng ốc mượn hồn của bạn.</p><LoginForm/></div>
    </section>
    <div className="login-photo"><Image src="/oc-muon-hon.webp" alt="Ốc mượn hồn mang vỏ xoắn trên nền đá" fill priority sizes="(max-width: 760px) 100vw, 50vw"/></div>
  </main>
}
