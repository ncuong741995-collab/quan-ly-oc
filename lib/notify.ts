import 'server-only'
import { createAdminClient } from '@/lib/supabase/admin'
import { discordMessage, discordTarget, postDiscord, type DiscordEvent } from '@/lib/discord'

export async function notifyOrder(id: string, event: DiscordEvent) {
  const webhook = process.env.DISCORD_WEBHOOK_URL
  if (!webhook) return
  try {
    const url = discordTarget(webhook)
    if (!url) {
      console.error('Webhook Discord không hợp lệ.')
      return
    }
    const db = createAdminClient()
    const { data, error } = await db.rpc('claim_discord_notification', {p_order_id:id,p_event:event}).maybeSingle()
    if (error) throw error
    if (!data) return
    const order = data as { order_code: string; total_amount: number }
    const response = await postDiscord(url, discordMessage(event, order.order_code, Number(order.total_amount)))
    if (response.status >= 400 && response.status < 500) {
      const { error: releaseError } = await db.rpc('release_discord_notification', {p_order_id:id,p_event:event})
      if (releaseError) console.error('Không thể mở lại lượt gửi Discord.')
    }
    if (!response.ok) console.error('Gửi thông báo Discord thất bại', response.status)
    await response.body?.cancel().catch(() => {})
  } catch { console.error('Không thể kết nối dịch vụ thông báo đơn hàng.') }
}
