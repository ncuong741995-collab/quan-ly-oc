import Link from 'next/link'
export default function NotFound() {
  return <main className="error-state"><h1>Không tìm thấy trang</h1><Link href="/" className="btn">Về tổng quan</Link></main>
}
