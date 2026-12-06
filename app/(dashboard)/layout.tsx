import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { Navigation } from '@/components/navigation'
import { RealtimeOrders } from '@/components/realtime-orders'

export default async function DashboardLayout({ children }: {children: React.ReactNode}) {
  const client = await createClient()
  const { data: { user } } = await client.auth.getUser()
  if (!user) redirect('/login')
  const { data: profile, error } = await client.from('profiles').select('full_name,role').eq('id',user.id).maybeSingle()
  if (error) throw new Error('Chưa thể tải quyền truy cập cửa hàng.')
  if (!profile) redirect('/login')
  return <div className="app-shell"><a className="skip-link" href="#content">Đến nội dung</a>
    <Navigation name={profile.full_name || user.email || 'Tài khoản'} owner={profile.role === 'owner'}/>
    <main className="workspace" id="content">{children}</main><RealtimeOrders/></div>
}
