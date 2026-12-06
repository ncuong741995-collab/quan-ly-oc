import test from 'node:test'
import assert from 'node:assert/strict'
import { shouldRefreshForOrder } from '../lib/navigation.ts'

test('order notifications update live data pages without replacing unsaved forms', () => {
  for (const path of ['/', '/orders', '/orders/123', '/customers', '/customers/123', '/products', '/reports']) {
    assert.equal(shouldRefreshForOrder(path), true, path)
  }
  for (const path of ['/orders/new', '/customers/new', '/customers/123/edit', '/products/123', '/chat', '/account']) {
    assert.equal(shouldRefreshForOrder(path), false, path)
  }
})
