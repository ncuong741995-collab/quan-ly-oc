'use client'
import { useRouter } from 'next/navigation'
import { useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
export function RealtimeOrders() {
  const router = useRouter()
  useEffect(() => {
    const client = createClient()
    let timeout: ReturnType<typeof setTimeout>
    const channel = client.channel('shop-orders').on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, () => {
      clearTimeout(timeout)
      timeout = setTimeout(() => router.refresh(), 200)
    }).subscribe()
    return () => { clearTimeout(timeout); void client.removeChannel(channel) }
  }, [router])
  return null
}
