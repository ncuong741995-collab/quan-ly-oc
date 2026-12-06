import test from 'node:test'
import assert from 'node:assert/strict'
import { dateKey, periodRange, bounds, summarizeOrders } from '../lib/insights/summary.ts'

test('shop midnight, Monday and leap month use Vietnam calendar dates', () => {
  assert.equal(dateKey('2024-02-29T17:01:00Z'), '2024-03-01')
  assert.deepEqual(periodRange('week', '2024-03-03'), {from:'2024-02-26', to:'2024-03-03'})
  assert.deepEqual(periodRange('month', '2024-02-28'), {from:'2024-02-01',to:'2024-02-29'})
  assert.deepEqual(bounds({from:'2024-02-29',to:'2024-02-29'}), ['2024-02-28T17:00:00.000Z','2024-02-29T17:00:00.000Z'])
})

test('summary groups completed orders by local sale date and customer id', () => {
  const order = {customer_id:'A', customers:{name:'An'},total_amount:125000,completed_at:'2024-02-29T17:02:00Z'}
  const s = summarizeOrders([order, {...order,total_amount:25000}, {...order,customer_id:'B'}],{from:'2024-02-29',to:'2024-03-01'})
  assert.equal(s.revenue,275000)
  assert.equal(s.count,3)
  assert.deepEqual(s.series.map(x=>x.revenue),[0,275000])
  assert.deepEqual(s.customers.map(x=>[x.id,x.revenue,x.count]),[['A',150000,2],['B',125000,1]])
})
