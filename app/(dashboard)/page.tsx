import Link from 'next/link'
import { ArrowUpRight, CalendarDays, CircleDollarSign, ClipboardList, PackageSearch, Plus, ShoppingBag } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { cash, dateKey, displayDate, periodRange, shiftDay } from '@/lib/insights/summary'
import { lowStock, orderCount, salesSummary } from '@/lib/insights/data'
import { RevenueChart } from '@/components/insights/chart'
import { RankingList } from '@/components/insights/ranking'
import './insights.css'

export default async function Dashboard() {
  const db=await createClient()
  const today=dateKey()
  const month=periodRange('month',today)
  const week={from:shiftDay(today,-6),to:today}
  const [sales,pending,created,inventory]=await Promise.all([
    salesSummary(db,{from:month.from<week.from?month.from:week.from,to:today}),
    orderCount(db),orderCount(db,{from:today,to:today}),lowStock(db)
  ])
  // At the start of a month the chart includes dates from the previous month.
  const monthly=month.from<week.from || month.from===week.from ? sales : await salesSummary(db,{from:month.from,to:today})
  const series=sales.series.filter(row=>row.date>=week.from)
  const stats=[
    {title:'Doanh thu hôm nay',value:cash(series.at(-1)?.revenue ?? 0),icon:CircleDollarSign,href:'/reports?period=day',color:'primary'},
    {title:'Đơn mới hôm nay',value:created,icon:ShoppingBag,href:`/orders?from=${today}&to=${today}`,color:'mint'},
    {title:'Đơn chờ xử lý',value:pending,icon:ClipboardList,href:'/orders',color:'sand'},
    {title:'Sản phẩm sắp hết',value:inventory.count,icon:PackageSearch,href:'/products?stock=low',color:'coral'}
  ]
  return <div className="ins-page">
    <header className="page-head"><div><p className="ins-date"><CalendarDays size={14}/> {new Intl.DateTimeFormat('vi-VN',{dateStyle:'full',timeZone:'Asia/Ho_Chi_Minh'}).format(new Date())}</p><h1>Tổng quan</h1></div><Link className="btn" href="/orders/new"><Plus size={16}/> Tạo đơn hàng</Link></header>
    <section className="ins-stats" aria-label="Số liệu hôm nay">{stats.map(({title,value,icon:Icon,href,color})=><Link href={href} className={`ins-stat ${color}`} key={title}>
      <span className="ins-stat-label"><Icon size={18}/>{title}</span><strong>{value}</strong><ArrowUpRight className="ins-arrow" size={16}/></Link>)}</section>
    <div className="ins-columns"><section className="panel ins-panel">
      <div className="ins-heading"><div><h2>Doanh thu 7 ngày</h2><p>{displayDate(week.from)} – {displayDate(today)}</p></div><Link className="ins-link" href="/reports">Báo cáo <ArrowUpRight size={15}/></Link></div>
      <p className="ins-chart-total">{cash(series.reduce((sum,row)=>sum+row.revenue,0))}</p><RevenueChart data={series}/>
    </section>
    <section className="panel ins-panel"><div className="ins-heading"><div><h2>Khách mua nhiều</h2><p>Tháng {Number(today.slice(5,7))}/{today.slice(0,4)} · Theo doanh thu</p></div></div>
      <RankingList rows={monthly.customers.slice(0,5)} kind="customers"/>
    </section></div>
    <section className="panel ins-panel"><div className="ins-heading"><div><h2>Tồn kho cần bổ sung</h2><p>Sản phẩm đã chạm ngưỡng tồn tối thiểu</p></div><Link className="ins-link" href="/products?stock=low">Xem kho <ArrowUpRight size={15}/></Link></div>
      {inventory.count ? <div className="table-wrap"><table><thead><tr><th>Sản phẩm</th><th>Kích cỡ</th><th>Còn lại</th><th>Ngưỡng tối thiểu</th></tr></thead>
      <tbody>{inventory.rows.map(p=><tr key={p.id}><td><Link href={`/products/${p.id}`}>{p.name}</Link></td><td>{p.size||'—'}</td><td><b>{p.stock}</b></td><td>{p.min_stock}</td></tr>)}</tbody></table></div>:<p className="ins-empty">Hiện chưa có sản phẩm cần bổ sung.</p>}
    </section>
  </div>
}
