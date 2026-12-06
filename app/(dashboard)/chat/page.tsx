import { redirect } from 'next/navigation'
import { shopAccess } from '@/lib/insights/access'
import { ChatRoom } from './room'
import '../insights.css'

export default async function ChatPage() {
  const access=await shopAccess()
  if(!access.ok) redirect('/login')
  const {data:{session}}=await access.db.auth.getSession()
  if(!session) redirect('/login')
  const claims=JSON.parse(Buffer.from(session.access_token.split('.')[1],'base64url').toString('utf8'))
  return <div className="ins-page"><header className="page-head"><div><h1>Trợ lý cửa hàng</h1><p className="muted">Tra cứu đơn hàng, tồn kho và doanh thu với Gemini.</p></div></header>
    <ChatRoom key={session.user.id+claims.session_id} storageKey={`chat:${session.user.id}:${claims.session_id}`}/></div>
}
