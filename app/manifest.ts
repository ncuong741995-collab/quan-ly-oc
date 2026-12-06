import type { MetadataRoute } from 'next'
export default function manifest(): MetadataRoute.Manifest {
  return { name: 'Nhà Ốc · Quản lý cửa hàng', short_name: 'Nhà Ốc', lang: 'vi', id: '/', start_url: '/',
    display: 'standalone', background_color: '#f6f7f2', theme_color: '#154c3d',
    icons: [192,512].map(size => ({ src: '/icon-' + size + '.png', sizes: size + 'x' + size, type: 'image/png', purpose: 'any' })) }
}
