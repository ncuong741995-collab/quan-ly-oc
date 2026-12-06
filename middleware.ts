import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({ request })
  const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(items, headers) {
        for (const { name, value } of items) request.cookies.set(name, value)
        response = NextResponse.next({ request })
        for (const { name, value, options } of items) response.cookies.set(name, value, options)
        for (const [name, value] of Object.entries(headers)) response.headers.set(name, value)
      },
    },
  })
  const { data } = await supabase.auth.getClaims()
  if (!data?.claims.sub && request.nextUrl.pathname !== '/login') {
    const target = NextResponse.redirect(new URL('/login', request.url))
    for (const cookie of response.cookies.getAll()) target.cookies.set(cookie)
    target.headers.set('Cache-Control', 'private, no-store')
    return target
  }
  return response
}

export const config = {
  matcher: ['/', '/login', '/account', '/customers/:path*', '/products/:path*', '/orders/:path*', '/reports/:path*', '/chat/:path*'],
}
