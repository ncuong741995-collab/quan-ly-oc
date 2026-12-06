'use client'
export default function ErrorState({ reset }: {error: Error, reset: () => void}) {
  return <section className="error-state"><h1>Chưa tải được dữ liệu</h1><p>Vui lòng kiểm tra kết nối và thử lại.</p><button className="btn" onClick={reset}>Thử lại</button></section>
}
