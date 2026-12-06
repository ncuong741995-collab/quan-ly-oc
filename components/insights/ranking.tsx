import Link from 'next/link'
import { cash, type Ranking } from '@/lib/insights/summary'

export function RankingList({rows,kind}:{rows:Ranking[];kind:'products'|'customers'}) {
  if(!rows.length) return <p className="ins-empty">Chưa có {kind==='products'?'sản phẩm bán ra':'khách mua hàng'} trong kỳ.</p>
  return <ol className="ins-ranking">
    {rows.map((row,i)=><li key={row.id}>
      <span className="ins-position">{String(i+1).padStart(2,'0')}</span>
      <div>{kind==='customers'?<Link href={`/customers/${row.id}`}>{row.name}</Link>:<strong>{row.name}</strong>}
        <small>{row.count.toLocaleString('vi-VN')} {kind==='products'?'sản phẩm':'đơn hoàn thành'}</small></div>
      <b>{cash(row.revenue)}</b>
    </li>)}
  </ol>
}
