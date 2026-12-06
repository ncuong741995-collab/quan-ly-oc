'use client'

import { useId } from 'react'
import { AreaChart, Area, CartesianGrid, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts'
import { cash, displayDate } from '@/lib/insights/summary'

export type RevenuePoint = {date:string;count:number;revenue:number}
const shortAmount = new Intl.NumberFormat('vi-VN',{notation:'compact',maximumFractionDigits:1})

export default function RevenuePlot({data}:{data:RevenuePoint[]}) {
  const fill = 'water'+useId().replaceAll(':','')
  return <div className="ins-chart" aria-label="Biểu đồ doanh thu theo ngày">
    <ResponsiveContainer width="100%" height="100%" minWidth={0}>
      <AreaChart data={data} margin={{left:0,right:12,top:14,bottom:2}} accessibilityLayer>
        <defs><linearGradient id={fill} x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#419d8d" stopOpacity={0.34}/><stop offset="100%" stopColor="#419d8d" stopOpacity={0.025}/></linearGradient></defs>
        <CartesianGrid strokeDasharray="3 5" stroke="#dbe4df" vertical={false}/>
        <XAxis dataKey="date" tickFormatter={v=>displayDate(v).slice(0,5)} minTickGap={18} axisLine={false} tickLine={false} tick={{fill:'#597069',fontSize:11}} />
        <YAxis tickFormatter={v=>shortAmount.format(v)} width={55} axisLine={false} tickLine={false} tick={{fill:'#597069',fontSize:11}} />
        <Tooltip formatter={v=>[cash(Number(v)),'Doanh thu']} labelFormatter={v=>displayDate(String(v))} contentStyle={{borderRadius:12,border:'1px solid #dce4df'}}/>
        <Area type="monotone" dataKey="revenue" name="Doanh thu" stroke="#187769" strokeWidth={3} fill={`url(#${fill})`} isAnimationActive={false} dot={data.length===1} />
      </AreaChart>
    </ResponsiveContainer>
  </div>
}
