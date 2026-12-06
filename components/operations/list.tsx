import Link from "next/link";
import { Inbox, Plus } from "lucide-react";
import { pageSize, param, type SearchParams } from "@/lib/operations";

export function ListHead({ title, total, button, href }: { title: string; total: number; button: string; href: string }) {
  return <header className="page-head"><div><h1>{title}</h1><p className="muted">{total.toLocaleString("vi-VN")} kết quả</p></div>
    <Link className="btn" href={href}><Plus size={17} /> {button}</Link></header>;
}
export function Empty({ children }: { children: React.ReactNode }) {
  return <div className="ops-empty"><Inbox size={30} strokeWidth={1.4} /><p>{children}</p></div>;
}
export function Pagination({ path, params, total, page }: { path: string; params: SearchParams; total: number; page: number }) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (pages === 1 && page === 1) return null;
  function url(to: number) {
    const q = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) if (param(value)) q.set(key, param(value));
    q.set("page", String(to));
    return path + "?" + q;
  }
  return <nav aria-label="Phân trang" className="ops-pager">
    {page > 1 && <Link href={url(Math.min(pages, page - 1))}>← Trang trước</Link>}
    <span>Trang {page} / {pages}</span>
    {page < pages && <Link href={url(page + 1)}>Trang sau →</Link>}</nav>;
}
