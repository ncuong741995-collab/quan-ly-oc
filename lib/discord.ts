export type DiscordEvent = 'created' | 'cancelled'

export function discordTarget(webhook: string) {
  let url: URL
  try {
    url = new URL(webhook)
  } catch {
    return null
  }
  if (url.origin !== 'https://discord.com' || url.username || url.password ||
      !/^\/api\/webhooks\/\d+\/[A-Za-z0-9_-]+$/.test(url.pathname)) return null

  // Discard supplied query parameters so notifications go to the configured channel.
  url.search = '?wait=true'
  url.hash = ''
  return url
}

export function discordMessage(event: DiscordEvent, orderCode: string, totalAmount: number) {
  const label = event === 'created' ? 'Đơn mới' : 'Đã hủy đơn'
  return {
    content: label + ' ' + orderCode + ' · ' + totalAmount.toLocaleString('vi-VN') + ' ₫',
    allowed_mentions: { parse: [] },
  }
}

export async function postDiscord(url: URL, message: ReturnType<typeof discordMessage>, fetcher = fetch) {
  const send = () => fetcher(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(message),
    signal: AbortSignal.timeout(4000),
    redirect: 'error',
  })
  const response = await send()
  if (response.status !== 429) return response
  const waitMs = Number(response.headers.get('Retry-After') ?? '1') * 1000
  if (!Number.isFinite(waitMs) || waitMs < 0 || waitMs > 2500) return response
  await response.body?.cancel().catch(() => {})
  await new Promise(resolve => setTimeout(resolve, waitMs))
  return send()
}
