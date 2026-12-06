import { Download } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { bestSellers, salesSummary } from '@/lib/insights/data'
import { cash, displayDate } from '@/lib/insights/summary'
import { periods, reportPeriod } from '@/lib/insights/period'
import { RevenueChart } from '@/components/insights/chart'
import { RankingList } from '@/components/insights/ranking'
import '../insights.css'

export default async function Reports({searchParams}:{searchParams:Promise<{period?:string; date?:string}>}) {
  const query=await searchParams
  const {period,date,range}=reportPeriod(query.period,query.date)
  const db=await createClient()
  const [sales,products]=await Promise.all([salesSummary(db,range),bestSellers(db,range)])
  return <div className="ins-page">
    <header className="page-head"><div><h1>Báo cáo kinh doanh</h1><p className="muted">Doanh thu ghi nhận theo ngày hoàn thành đơn.</p></div>
      <a className="btn secondary" href={`/reports/export?period=${period}&date=${date}`}><Download size={16}/> Xuất Excel</a></header>
    <form className="panel ins-filter"><label>Kỳ báo cáo<select name="period" defaultValue={period}>{Object.entries(periods).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label>
      <label>Ngày trong kỳ<input type="date" name="date" defaultValue={date} required min="1900-01-01" max="9998-12-31"/></label><button className="btn" type="submit">Xem báo cáo</button></form>
    <section className="ins-stats report" aria-label="Số liệu trong kỳ">
      <div className="ins-stat primary"><span className="ins-stat-label">Doanh thu</span><strong>{cash(sales.revenue)}</strong></div>
      <div className="ins-stat mint"><span className="ins-stat-label">Đơn hoàn thành</span><strong>{sales.count}</strong></div>
      <div className="ins-stat sand"><span className="ins-stat-label">Giá trị đơn trung bình</span><strong>{cash(sales.count?sales.revenue/sales.count:0)}</strong></div>
    </section>
    <section className="panel ins-panel"><div className="ins-heading"><div><h2>Doanh thu theo ngày</h2><p>{displayDate(range.from)} – {displayDate(range.to)}</p></div></div><RevenueChart data={sales.series}/></section>
    <div className="ins-columns balanced">
      <section className="panel ins-panel"><div className="ins-heading"><h2>Sản phẩm bán chạy</h2></div><RankingList kind="products" rows={products.slice(0,10)}/></section>
      <section className="panel ins-panel"><div className="ins-heading"><h2>Khách mua nhiều</h2></div><RankingList kind="customers" rows={sales.customers.slice(0,10)}/></section>
    </div>
  </div>
}
