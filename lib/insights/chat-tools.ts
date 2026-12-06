import 'server-only'
import { bounds, dateKey, shiftDay, validDate } from './summary'
import { salesSummary, type ShopDB } from './data'

const uuid=/^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/i
function getRange(args:Record<string,unknown>, defaults=false) {
  const today=dateKey()
  const from=args.from_date ?? (defaults?shiftDay(today,-29):undefined)
  const to=args.to_date ?? (defaults?today:undefined)
  if(!validDate(from)||!validDate(to)||from<'1900-01-01'||to>'9998-12-31'||from>to || to>shiftDay(from,365)) return null
  return {from,to}
}
function limited(value:unknown,fallback:number) {
  return typeof value==='number' && Number.isFinite(value)?Math.min(50,Math.max(1,Math.trunc(value))):fallback
}
export async function readShopTool(db:ShopDB,name:string,args:Record<string,unknown>):Promise<object> {
  if(name==='get_revenue'||name==='get_top_customers'){
    const range=getRange(args)
    if(!range) return {error:'Cần khoảng ngày hợp lệ, tối đa 366 ngày.'}
    const summary=await salesSummary(db,range)
    if(name==='get_top_customers') return {range,total_customers:summary.customers.length,customers:summary.customers.slice(0,limited(args.limit,5))}
    return {range,revenue_vnd:summary.revenue,completed_orders:summary.count}
  }
  if(name==='get_low_stock_products'){
    const {data,count,error}=await db.from('products').select('name,size,stock,min_stock',{count:'exact'})
      .eq('is_active',true).eq('is_low_stock',true).order('stock').order('id').limit(50)
    if(error) throw new Error('Không đọc được tồn kho.')
    return {total:count,products:data}
  }
  if(name==='get_orders') {
    const range=getRange(args,true)
    if(!range) return {error:'Cần khoảng ngày hợp lệ, tối đa 366 ngày.'}
    const [from,to]=bounds(range)
    let query=db.from('orders').select('order_code,status,total_amount,created_at,customers(name)',{count:'exact'})
      .gte('created_at',from).lt('created_at',to)
    if(args.status!==undefined){
      if(typeof args.status!=='string'||!['draft','confirmed','preparing','shipping','completed','cancelled'].includes(args.status)) return {error:'Trạng thái không hợp lệ.'}
      query=query.eq('status',args.status)
    }
    if(args.customer_id!==undefined){
      if(typeof args.customer_id!=='string'||!uuid.test(args.customer_id)) return {error:'Mã khách không hợp lệ.'}
      query=query.eq('customer_id',args.customer_id)
    }
    const {data,count,error}=await query.order('created_at',{ascending:false}).order('id').limit(limited(args.limit,20))
    if(error) throw new Error('Không đọc được danh sách đơn.')
    return {range,total:count,orders:data}
  }
  if(name==='get_customer_detail'){
    let query=db.from('customer_stats').select('id,name,phone,tags,order_count,total_spent,last_order_at',{count:'exact'})
    if(typeof args.customer_id==='string' && uuid.test(args.customer_id)) query=query.eq('id',args.customer_id)
    else if(typeof args.phone==='string' && args.phone.trim() && args.phone.length<=32) query=query.eq('phone',args.phone.trim())
    else if(typeof args.name==='string' && args.name.trim() && args.name.length<=100){
      const literal=args.name.trim().replace(/[\\%_*]/g,c=>'\\'+c)
      query=query.ilike('name','%'+literal+'%')
    } else return {error:'Cần mã, số điện thoại hoặc tên khách hợp lệ.'}
    const {data,error,count}=await query.order('name').order('id').limit(15)
    if(error) throw new Error('Không đọc được thông tin khách hàng.')
    return {total:count,customers:data}
  }
  return {error:'Công cụ này không được hỗ trợ.'}
}
