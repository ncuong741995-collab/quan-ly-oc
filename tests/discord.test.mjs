import { test } from 'node:test'
import assert from 'node:assert/strict'
import { discordMessage, discordTarget, postDiscord } from '../lib/discord.ts'

test('Discord receives only order details with mentions disabled', () => {
  const url = discordTarget('https://discord.com/api/webhooks/123/test-token?thread_id=456')
  assert.equal(url.search, '?wait=true')
  const body = discordMessage('created', 'OM-0612-100', 25000)
  assert.match(body.content, /^Đơn mới OM-0612-100/)
  assert.deepEqual(body.allowed_mentions, { parse: [] })
  assert.match(discordMessage('cancelled', 'OM-0612-100', 0).content, /^Đã hủy đơn/)
})

test('Discord delivery rejects URLs outside the authorized webhook host and path', () => {
  for (const url of ['https://example.com/api/webhooks/123/test-token', 'https://discord.com/api/webhooks/123', 'http://discord.com/api/webhooks/123/test-token', 'https://user:pass@discord.com/api/webhooks/123/test-token']) {
    assert.equal(discordTarget(url), null)
  }
})

test('Discord delivery retries a rate-limited request once and keeps its body', async () => {
  const requests = []
  const url = discordTarget('https://discord.com/api/webhooks/123/test-token')
  const message = discordMessage('created', 'OM-0612-100', 25000)
  const response = await postDiscord(url, message, async (_, request) => {
    requests.push(JSON.parse(request.body))
    return requests.length === 1
      ? new Response(null, {status:429, headers:{'Retry-After':'0'}})
      : new Response(null, {status:200})
  })
  assert.equal(response.status, 200)
  assert.deepEqual(requests, [message,message])
})
