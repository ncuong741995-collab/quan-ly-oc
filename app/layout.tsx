import type { Metadata, Viewport } from 'next'
import '@fontsource-variable/dm-sans/wght.css'
import './globals.css'
import '@/components/operations/operations.css'
import { RegisterWorker } from '@/components/register-worker'

export const metadata: Metadata = {
  title: { default: 'Nhà Ốc · Quản lý cửa hàng', template: '%s · Nhà Ốc' },
  description: 'Sổ quản lý đơn hàng, khách hàng và tồn kho của cửa hàng ốc mượn hồn.',
  icons: { icon: '/icon-192.png', apple: '/icon-192.png' },
  robots: { index: false, follow: false },
}
export const viewport: Viewport = { themeColor: '#154c3d', width: 'device-width', initialScale: 1 }
export default function Layout({ children }: Readonly<{children: React.ReactNode}>) {
  return <html lang="vi"><body>{children}<RegisterWorker /></body></html>
}
