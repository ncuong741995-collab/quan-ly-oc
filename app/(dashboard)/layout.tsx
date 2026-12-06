import { redirect } from 'next/navigation'
import { shopAccess } from '@/lib/insights/access'
import { Navigation } from '@/components/navigation'
import { RealtimeOrders } from '@/components/realtime-orders'
import './navigation.css'

export default async function DashboardLayout({ children }: {children: React.ReactNode}) {
  const access = await shopAccess()
  if (!access.ok) {
    if (access.status === 503) throw new Error(access.message)
    redirect('/login')
  }
  const { profile, claims } = access
  return <div className="app-shell"><a className="skip-link" href="#content">Đến nội dung</a>
    <Navigation name={profile.full_name || profile.username || claims.email || 'Tài khoản'} owner={profile.role === 'owner'}/>
    <main className="workspace" id="content">{children}</main><RealtimeOrders/></div>
}
