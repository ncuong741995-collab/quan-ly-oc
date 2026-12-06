import 'server-only'
import { createClient } from '@/lib/supabase/server'

export async function notifyOrder(id: string, event: 'created'|'cancelled') {
  const webhook = process.env.DISCORD_WEBHOOK_URL
  if (!webhook) return
  try {
    const url = new URL(webhook)
    if (url.origin !== 'https://discord.com' || !/^\/api\/webhooks\/\d+\/[A-Za-z0-9_-]+$/.test(url.pathname)) {
      console.error('Webhook Discord không hợp lệ.')
      return
    }
    const db = await createClient()
    const { data } = await db.from('orders').select('order_code,total_amount').eq('id',id).single()
    if (!data) return
    const text = (event === 'created' ? 'Đơn mới ' : 'Đã hủy đơn ') + data.order_code + ' · ' + Number(data.total_amount).toLocaleString('vi-VN') + ' ₫'
    const response = await fetch(url, {
      method:'POST', headers:{'Content-Type':'application/json'},
      body:JSON.stringify({content:text, allowed_mentions:{parse:[]}}),
      signal:AbortSignal.timeout(4000),
      redirect:'error',
    })
    if (!response.ok) console.error('Gửi thông báo Discord thất bại', response.status)
  } catch { console.error('Không thể kết nối dịch vụ thông báo đơn hàng.') }
}
