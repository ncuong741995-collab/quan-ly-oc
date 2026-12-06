import { redirect } from 'next/navigation'
import { shopAccess } from '@/lib/insights/access'
import { ChatRoom } from './room'
import '../insights.css'

export default async function ChatPage() {
  const access=await shopAccess()
  if(!access.ok) redirect('/login')
  const { sub, session_id } = access.claims
  const storageKey = `chat:${sub}:${session_id}`
  return <div className="ins-page"><header className="page-head"><div><h1>Trợ lý cửa hàng</h1><p className="muted">Tra cứu đơn hàng, tồn kho và doanh thu với Gemini.</p></div></header>
    <ChatRoom key={storageKey} storageKey={storageKey}/></div>
}
