export type DateRange = { from: string; to: string }
export type Period = 'day' | 'week' | 'month'
export const dayMs = 86400000
export const cash = (value: number) => new Intl.NumberFormat('vi-VN', {style:'currency', currency:'VND'}).format(value)
export const displayDate = (key: string) => key.split('-').reverse().join('/')

export function dateKey(value: Date | string = new Date()) {
  return new Date(new Date(value).getTime() + 7 * 3600000).toISOString().slice(0,10)
}

export function validDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const date = new Date(value + 'T00:00:00Z')
  return Number.isFinite(date.getTime()) && date.toISOString().startsWith(value)
}

export function shiftDay(key: string, distance: number) {
  return new Date(Date.parse(key + 'T00:00:00Z') + distance * dayMs).toISOString().slice(0,10)
}

export function periodRange(period: Period, key: string): DateRange {
  const d = new Date(key + 'T00:00:00Z')
  if (period === 'week') {
    const offset = (d.getUTCDay() + 6) % 7
    return {from: shiftDay(key, -offset), to: shiftDay(key, 6-offset)}
  }
  if (period === 'month') {
    d.setUTCMonth(d.getUTCMonth()+1,0)
    return {from: key.slice(0,8)+'01', to:d.toISOString().slice(0,10)}
  }
  return {from:key, to:key}
}

export function bounds({from,to}: DateRange) {
  return [new Date(from+'T00:00:00+07:00').toISOString(), new Date(shiftDay(to,1)+'T00:00:00+07:00').toISOString()] as const
}

export type Sale = {
  customer_id: string | null
  customers: {name:string} | null
  total_amount: number
  completed_at: string
}
export type Ranking = {id: string; name:string; count:number; revenue:number}

export function summarizeOrders(sales: Sale[], range: DateRange) {
  const byCustomer = new Map<string,Ranking>()
  const byDay = new Map<string,{date:string;count:number;revenue:number}>()
  for(let date=range.from; date<=range.to; date=shiftDay(date,1)) {
    byDay.set(date,{date,count:0,revenue:0})
  }
  let revenue = 0
  for(const sale of sales) {
    const daily = byDay.get(dateKey(sale.completed_at))
    if (!daily) continue
    daily.count++
    daily.revenue += Number(sale.total_amount)
    revenue += Number(sale.total_amount)
    if (sale.customer_id) {
      const row = byCustomer.get(sale.customer_id) ?? {id:sale.customer_id,name:sale.customers?.name ?? 'Khách hàng',count:0,revenue:0}
      row.count++
      row.revenue += Number(sale.total_amount)
      byCustomer.set(row.id,row)
    }
  }
  const series = [...byDay.values()]
  return {range,revenue,count:series.reduce((sum,row)=>sum+row.count,0),series,
    customers:[...byCustomer.values()].sort((a,b)=>b.revenue-a.revenue || b.count-a.count || a.name.localeCompare(b.name,'vi'))}
}

export function summarizeDashboardSales(sales: Sale[], today: string) {
  const monthStart = periodRange('month', today).from
  const weekStart = shiftDay(today, -6)
  const monthly = summarizeOrders(sales, {from:monthStart, to:today})
  const series = weekStart < monthStart
    ? summarizeOrders(sales, {from:weekStart, to:today}).series
    : monthly.series.filter(row => row.date >= weekStart)
  return {series, monthlyCustomers:monthly.customers}
}
