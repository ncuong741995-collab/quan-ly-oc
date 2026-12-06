'use client'

import dynamic from 'next/dynamic'
import type { RevenuePoint } from './revenue-plot'

const RevenuePlot = dynamic(() => import('./revenue-plot'), {
  ssr: false,
  loading: () => <div className="ins-empty-chart" role="status" aria-label="Đang tải biểu đồ"/>,
})

export function RevenueChart({data}:{data:RevenuePoint[]}) {
  if (data.some(point => point.count)) return <RevenuePlot data={data}/>
  return <div className="ins-empty-chart">
    <strong>Chưa có doanh thu trong kỳ</strong><span>Doanh thu xuất hiện khi đơn hàng hoàn thành.</span>
  </div>
}
