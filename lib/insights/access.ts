import 'server-only'
import { createClient } from '@/lib/supabase/server'

export async function shopAccess() {
  const db=await createClient()
  const {data:{user},error}=await db.auth.getUser()
  if(error || !user) return {ok:false, status:401, message:'Vui lòng đăng nhập vào cửa hàng.'} as const
  const {data,error:profileError}=await db.from('profiles').select('role').eq('id',user.id).maybeSingle()
  if(profileError) return {ok:false,status:503,message:'Chưa thể kiểm tra quyền truy cập cửa hàng.'} as const
  if(data?.role!=='owner' && data?.role!=='staff') return {ok:false,status:403,message:'Tài khoản chưa được cấp quyền vào cửa hàng.'} as const
  return {ok:true,db,user} as const
}
