import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isId, payments, shortDate, vnd, type Status } from "@/lib/operations";
import { StatusForm } from "../status-form";

export default async function OrderDetail({ params }: { params: Promise<{id: string}> }) {
  const { id } = await params;
  if (!isId(id)) notFound();
  const db = await createClient();
  const { data: order, error } = await db.from("orders").select("id,order_code,customer_id,status,created_at,completed_at,payment_method,source,notes,cancel_reason,total_amount,customers(id,name,phone),order_items(id,product_name,product_size,quantity,unit_price,total_price)").eq("id", id).maybeSingle();
  if (error) throw new Error("Chưa tải được chi tiết đơn hàng.");
  if (!order) notFound();
  const customer = Array.isArray(order.customers) ? order.customers[0] : order.customers;
  return <><Link href="/orders" className="ops-back">← Đơn hàng</Link><header className="page-head"><div><h1>{order.order_code}</h1><p className="muted">Ngày tạo {shortDate(order.created_at)}</p></div>
    <StatusForm key={order.status} id={id} current={order.status as Status} /></header>
    <section className="panel"><h2>Thông tin đơn hàng</h2><dl className="ops-details">
      <div><dt>Khách hàng</dt><dd>{customer ? <Link href={"/customers/" + customer.id}>{customer.name}</Link> : "—"}</dd></div>
      <div><dt>Số điện thoại</dt><dd>{customer?.phone || "—"}</dd></div><div><dt>Thanh toán</dt><dd>{payments[order.payment_method as keyof typeof payments] || order.payment_method || "—"}</dd></div>
      <div><dt>Nguồn đơn</dt><dd>{order.source || "—"}</dd></div>{order.completed_at && <div><dt>Ngày hoàn thành</dt><dd>{shortDate(order.completed_at)}</dd></div>}
      {order.notes && <div><dt>Ghi chú</dt><dd>{order.notes}</dd></div>}{order.cancel_reason && <div><dt>Lý do hủy</dt><dd>{order.cancel_reason}</dd></div>}</dl></section>
    <section className="panel ops-pane"><h2>Sản phẩm trong đơn</h2><div className="table-wrap"><table className="ops-table"><thead><tr><th>Sản phẩm</th><th>Kích cỡ</th><th>Số lượng</th><th>Đơn giá</th><th>Thành tiền</th></tr></thead><tbody>
    {order.order_items.map(i => <tr key={i.id}><td>{i.product_name}</td><td>{i.product_size || "—"}</td><td>{i.quantity}</td><td>{vnd(i.unit_price)}</td><td>{vnd(i.total_price)}</td></tr>)}</tbody></table></div>
    <p className="ops-totals"><strong>Tổng cộng</strong><strong>{vnd(order.total_amount)}</strong></p></section></>;
}
