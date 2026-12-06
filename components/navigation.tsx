'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useState } from 'react'
import { LayoutDashboard, UsersRound, ShoppingBag, Package, ChartNoAxesCombined, Sparkles, LogOut, Menu, X } from 'lucide-react'
import { Brand } from './brand'
import { logout } from '@/app/login/actions'

const links = [
  { href:'/', text:'Tổng quan', icon:LayoutDashboard },
  { href:'/orders', text:'Đơn hàng', icon:ShoppingBag },
  { href:'/customers', text:'Khách hàng', icon:UsersRound },
  { href:'/products', text:'Sản phẩm', icon:Package },
  { href:'/reports', text:'Báo cáo', icon:ChartNoAxesCombined },
  { href:'/chat', text:'Trợ lý Gemini', icon:Sparkles },
]
export function Navigation({ name, owner }: { name: string, owner: boolean }) {
  const path = usePathname()
  const [open,setOpen] = useState(false)
  return <aside className={'sidebar'+(open ? ' expanded' : '')}>
    <div className="side-head"><Link href="/" aria-label="Nhà Ốc, tổng quan" onClick={() => setOpen(false)}><Brand/></Link>
    <button type="button" className="menu-toggle" aria-label="Menu điều hướng" aria-controls="shop-nav" aria-expanded={open} onClick={()=>setOpen(!open)}>{open ? <X/> : <Menu/>}</button></div>
    <nav id="shop-nav" aria-label="Điều hướng chính">{links.map(({href,text,icon:Icon}) => {
      const current = path === href || (href !== '/' && path.startsWith(href + '/'))
      return <Link key={href} href={href} aria-current={current?'page':undefined} onClick={() => setOpen(false)}><Icon size={19} strokeWidth={1.75}/>{text}</Link>
    })}</nav>
    <div className="side-account"><span className="account-avatar">{name.slice(0,1).toLocaleUpperCase('vi')}</span>
    <div><Link href="/account" title="Đổi mật khẩu" onClick={() => setOpen(false)}><strong>{name}</strong></Link><small>{owner?'Chủ cửa hàng':'Nhân viên'}</small></div>
    <form action={logout}><button type="submit" aria-label="Đăng xuất" title="Đăng xuất"><LogOut size={18}/></button></form></div>
  </aside>
}
