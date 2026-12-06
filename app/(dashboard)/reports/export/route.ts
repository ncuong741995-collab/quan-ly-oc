import writeXlsxFile, { type SheetData } from 'write-excel-file/node'
import { shopAccess } from '@/lib/insights/access'
import { reportPeriod } from '@/lib/insights/period'
import { bestSellers, salesSummary } from '@/lib/insights/data'
import { displayDate } from '@/lib/insights/summary'

function reportSheet(sheet: string, labels: string[], rows: [string, number, number][]) {
  const data: SheetData = [
    labels.map(value => ({ value, fontWeight: 'bold' })),
    ...rows.map(([name, count, revenue]) => [
      { type: String, value: name }, count, { value: revenue, format: '#,##0' },
    ]),
  ]
  return { sheet, data, columns: [{ width: 38 }, { width: 20 }, { width: 24 }], stickyRowsCount: 1 }
}

export async function GET(request:Request) {
  const access=await shopAccess()
  if(!access.ok) return new Response(access.message,{status:access.status})
  const query=new URL(request.url).searchParams
  const {range}=reportPeriod(query.get('period')??undefined,query.get('date')??undefined)
  const [sales,products]=await Promise.all([salesSummary(access.db,range),bestSellers(access.db,range)])
  const bytes = await writeXlsxFile([
    reportSheet('Doanh thu', ['Ngày','Đơn hoàn thành','Doanh thu (VND)'], [
      ...sales.series.map(({date,count,revenue}): [string,number,number] => [displayDate(date),count,revenue]),
      ['Tổng cộng',sales.count,sales.revenue],
    ]),
    reportSheet('Khách hàng', ['Khách hàng','Đơn hoàn thành','Doanh thu (VND)'],
      sales.customers.map(({name,count,revenue}) => [name,count,revenue])),
    reportSheet('Sản phẩm', ['Sản phẩm','Số lượng bán','Doanh thu (VND)'],
      products.map(({name,count,revenue}) => [name,count,revenue])),
  ]).toBuffer()
  return new Response(new Uint8Array(bytes),{headers:{
    'Content-Type':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'Content-Disposition':`attachment; filename="bao-cao-${range.from}-${range.to}.xlsx"`,
    'Cache-Control':'private, no-store'
  }})
}
