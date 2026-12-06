'use client'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useRef } from 'react'
import { shouldRefreshForOrder } from '@/lib/navigation'
import { createClient } from '@/lib/supabase/client'
export function RealtimeOrders() {
  const router = useRouter()
  const pathname = usePathname()
  const currentPath = useRef(pathname)
  useEffect(() => { currentPath.current = pathname }, [pathname])

  useEffect(() => {
    const client = createClient()
    let timeout: ReturnType<typeof setTimeout>
    const channel = client.channel('shop-orders').on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, () => {
      if (!shouldRefreshForOrder(currentPath.current)) return
      clearTimeout(timeout)
      timeout = setTimeout(() => {
        if (shouldRefreshForOrder(currentPath.current)) router.refresh()
      }, 200)
    }).subscribe()
    return () => { clearTimeout(timeout); void client.removeChannel(channel) }
  }, [router])
  return null
}
