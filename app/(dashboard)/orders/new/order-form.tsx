"use client";
import { useActionState, useEffect, useState } from "react";
import Link from "next/link";
import { X } from "lucide-react";
import { Feedback, SourceSelect, Submit } from "@/components/operations/fields";
import { payments, vnd, type ClientOption, type ItemOption } from "@/lib/operations";
import { findCustomers, findProducts, placeOrder } from "../actions";

function Picker<T extends {id:string}>({ title, placeholder, initial, search, display, select }: {
  title: string; placeholder: string; initial: T[]; search: (query: string) => Promise<T[]>;
  display: (item:T) => string; select: (item:T) => void;
}) {
  const [query, setQuery] = useState(""), [results, setResults] = useState(initial);
  const [error, setError] = useState(false), [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);
  useEffect(() => { setReady(true); }, []);
  useEffect(() => {
    if (!query.trim()) { setResults(initial); setBusy(false); setError(false); return; }
    let active = true;
    setBusy(true); setError(false);
    const timeout = setTimeout(() => {
      search(query).then(items => { if (active) setResults(items); })
        .catch(() => { if (active) { setError(true); setResults([]); } })
        .finally(() => { if (active) setBusy(false); });
    }, 250);
    return () => { active = false; clearTimeout(timeout); };
  }, [query, initial, search]);
  return <div className="ops-form"><label>{title}<input disabled={!ready} type="search" placeholder={placeholder} value={query} onChange={e => setQuery(e.target.value)} onKeyDown={e => { if(e.key === "Enter") e.preventDefault(); }} /></label>
    <div className="ops-choice" aria-live="polite">{busy ? <small>Đang tìm…</small> : error ? <small role="alert">Chưa tải được kết quả. Vui lòng tìm lại.</small> : results.length ?
      results.map(item => <button disabled={!ready} type="button" key={item.id} onClick={() => select(item)}>{display(item)}<span aria-hidden="true">＋</span></button>) : <small>Chưa tìm thấy kết quả.</small>}</div></div>;
}

export function OrderForm({ customers, products, selected, requestId }: {
  customers: ClientOption[]; products: ItemOption[]; selected: ClientOption | null; requestId: string;
}) {
  const [customer, setCustomer] = useState(selected);
  const [submissionId] = useState(requestId);
  const [items, setItems] = useState<{ product: ItemOption; quantity: string }[]>([]);
  const [state, send] = useActionState(placeOrder, {});
  function add(product: ItemOption) {
    setItems(rows => rows.some(r => r.product.id === product.id) ? rows.map(r => r.product.id === product.id ? { ...r, quantity: String(Number(r.quantity) + 1) } : r) : [...rows, { product, quantity: "1" }]);
  }
  return <form action={send} className="ops-form"><input type="hidden" name="request_id" value={submissionId} /><input type="hidden" name="customer_id" value={customer?.id || ""} />
    <h2>Khách hàng</h2>{customer ? <div className="ops-line"><strong>{customer.name} {customer.phone && " · " + customer.phone}</strong><button className="btn secondary" type="button" onClick={() => setCustomer(null)}>Đổi khách</button></div> :
    <><Picker title="Chọn khách hàng" placeholder="Tìm tên hoặc số điện thoại" initial={customers} search={findCustomers} display={c => c.name + (c.phone ? " · " + c.phone : "")} select={setCustomer} />
    {!customers.length && <Link href="/customers/new">Thêm khách hàng</Link>}</>}
    <h2>Sản phẩm</h2><Picker title="Thêm sản phẩm" placeholder="Tìm tên hoặc kích cỡ" initial={products} search={findProducts} display={p => p.name + (p.size ? " · " + p.size : "") + " · " + vnd(p.price) + " · Tồn " + p.stock} select={add} />
    {!products.length && <Link href="/products/new">Thêm sản phẩm</Link>}
    <div>{items.map(({ product, quantity }) => <div className="ops-entry" key={product.id}><span><strong>{product.name}</strong> {product.size}<small>{vnd(product.price)} / sản phẩm</small></span>
      <input type="hidden" name="product_id" value={product.id} /><label>Số lượng<input type="number" name="quantity" value={quantity} min={1} max={2147483647} step={1} required onChange={e => setItems(rows => rows.map(r => r.product.id === product.id ? { ...r, quantity: e.target.value } : r))} /></label>
      <button type="button" className="btn secondary" aria-label={"Bỏ " + product.name} onClick={() => setItems(rows => rows.filter(r => r.product.id !== product.id))}><X size={16} /></button></div>)}</div>
    <div className="ops-totals"><span>Tạm tính</span><strong>{vnd(items.reduce((sum, row) => sum + row.product.price * Number(row.quantity), 0))}</strong></div>
    <div className="ops-cols"><label>Phương thức thanh toán<select name="payment_method">{Object.entries(payments).map(([key,value]) => <option key={key} value={key}>{value}</option>)}</select></label><SourceSelect />
    <label>Trạng thái<select name="status" defaultValue="confirmed"><option value="confirmed">Đã xác nhận</option><option value="draft">Nháp</option></select></label></div>
    <label>Ghi chú<textarea name="notes" maxLength={5000} /></label><Feedback state={state} /><div className="ops-actions"><Submit>Lưu đơn hàng</Submit><Link className="btn secondary" href="/orders">Quay lại</Link></div></form>;
}
