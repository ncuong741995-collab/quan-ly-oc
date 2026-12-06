import 'server-only'
import { createClient } from '@/lib/supabase/server'
import { bounds, summarizeOrders, type DateRange, type Sale, type Ranking } from './summary'

export type ShopDB = Awaited<ReturnType<typeof createClient>>
type Result<T> = { data:T[] | null; error:unknown }
async function pages<T>(load:(offset:number,last:number)=>PromiseLike<Result<T>>) {
  const rows:T[] = []
  for (;;) {
    const {data,error} = await load(rows.length,rows.length+499)
    if(error || !data) throw new Error('Không thể đọc dữ liệu của cửa hàng.')
    rows.push(...data)
    if(!data.length) return rows
  }
}

export async function completedSales(db:ShopDB, range:DateRange) {
  const [start,end] = bounds(range)
  return pages<Sale>((offset,last)=>db.from('orders')
    .select('customer_id,customers(name),total_amount,completed_at')
    .eq('status','completed').gte('completed_at',start).lt('completed_at',end)
    .order('id').range(offset,last).returns<Sale[]>())
}

export async function salesSummary(db:ShopDB, range:DateRange) {
  const sales = await completedSales(db, range)
  return summarizeOrders(sales,range)
}

export async function bestSellers(db:ShopDB, range:DateRange) {
  const [start,end] = bounds(range)
  type Item = {product_id:string|null;product_name:string;product_size:string|null;quantity:number;total_price:number}
  const items = await pages<Item>((offset,last)=>db.from('order_items')
    .select('product_id,product_name,product_size,quantity,total_price,orders!inner(status,completed_at)')
    .eq('orders.status','completed').gte('orders.completed_at',start).lt('orders.completed_at',end)
    .order('id').range(offset,last).returns<Item[]>())
  const totals = new Map<string,Ranking>()
  for (const item of items) {
    const name = [item.product_name,item.product_size].filter(Boolean).join(' · ')
    const id = item.product_id ?? name
    const row = totals.get(id) ?? {id,name,count:0,revenue:0}
    row.count+=item.quantity
    row.revenue+=Number(item.total_price)
    totals.set(id,row)
  }
  return [...totals.values()].sort((a,b)=>b.count-a.count || b.revenue-a.revenue || a.name.localeCompare(b.name,'vi'))
}

export async function lowStock(db:ShopDB) {
  type Product = {id:string; name:string; size:string|null; stock:number; min_stock:number}
  const {data,count,error} = await db.from('products')
    .select('id,name,size,stock,min_stock',{count:'exact'}).eq('is_active',true).eq('is_low_stock',true)
    .order('stock').order('id').limit(5).returns<Product[]>()
  if(error || !data || count===null) throw new Error('Không thể đọc tồn kho của cửa hàng.')
  return {rows:data,count}
}

export async function orderCount(db:ShopDB, range?:DateRange) {
  let q=db.from('orders').select('id',{count:'exact',head:true})
  if(range) {
    const [from,to]=bounds(range)
    q=q.gte('created_at',from).lt('created_at',to)
  } else {
    q=q.in('status',['confirmed','preparing'])
  }
  const {count,error}=await q
  if(error || count===null) throw new Error('Không thể thống kê số đơn.')
  return count
}
