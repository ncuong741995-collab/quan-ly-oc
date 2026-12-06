import { shopAccess } from '@/lib/insights/access'
import { askGemini, GeminiFailure, type ChatTurn } from '@/lib/insights/gemini'
import { readShopTool } from '@/lib/insights/chat-tools'
import { dateKey } from '@/lib/insights/summary'

export const maxDuration=60

export async function POST(request:Request) {
  const access=await shopAccess()
  const failure=(message:string,status:number)=>Response.json({error:message},{status,headers:{'Cache-Control':'no-store'}})
  if(!access.ok) return failure(access.message,access.status)
  if(!process.env.GEMINI_API_KEY) return failure('Chưa cấu hình Gemini cho cửa hàng.',503)
  if(!request.headers.get('content-type')?.includes('application/json')) return failure('Yêu cầu cần gửi dữ liệu JSON.',415)
  let messages:ChatTurn[]
  try {
    if(Number(request.headers.get('content-length'))>100000) return failure('Hội thoại quá dài.',413)
    const text=await request.text()
    if(text.length>100000) return failure('Hội thoại quá dài.',413)
    const body=JSON.parse(text)
    messages=body.messages
    if(!Array.isArray(messages) || messages.length===0 || messages.length>15 || messages.length%2===0 ||
      messages.some((m,i)=>!m || m.role!==(i%2===0?'user':'model') || typeof m.text!=='string' || !m.text.trim() || m.text.length>(i%2===0?2000:10000))) {
      return failure('Nội dung hội thoại không hợp lệ.',400)
    }
  }catch{return failure('Nội dung hội thoại không hợp lệ.',400)}
  try {
    const answer=await askGemini(messages,(name,args)=>readShopTool(access.db,name,args),{
      key:process.env.GEMINI_API_KEY,model:process.env.GEMINI_MODEL||'gemini-3.1-flash-lite',today:dateKey(),
      signal:AbortSignal.any([request.signal,AbortSignal.timeout(50000)])
    })
    return Response.json({answer},{headers:{'Cache-Control':'private, no-store'}})
  }catch(error){
    if(error instanceof GeminiFailure) return failure(error.message,error.status)
    return failure('Chưa thể truy vấn cửa hàng hoặc kết nối Gemini. Vui lòng thử lại.',503)
  }
}
