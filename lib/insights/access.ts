import 'server-only'
import { cache } from 'react'
import { createClient } from '@/lib/supabase/server'

export const shopAccess = cache(async function shopAccess() {
  const db = await createClient()
  const { data } = await db.auth.getClaims()
  const claims = data?.claims
  if (!claims?.sub) return {ok:false, status:401, message:'Vui lòng đăng nhập vào cửa hàng.'} as const

  const { data: profile, error } = await db.from('profiles')
    .select('full_name,username,role')
    .eq('id', claims.sub)
    .eq('is_active', true)
    .maybeSingle()
  if (error) return {ok:false, status:503, message:'Chưa thể kiểm tra quyền truy cập cửa hàng.'} as const
  if (profile?.role !== 'owner' && profile?.role !== 'staff') {
    return {ok:false, status:403, message:'Tài khoản chưa được cấp quyền vào cửa hàng.'} as const
  }
  return {ok:true, db, claims, profile} as const
})
