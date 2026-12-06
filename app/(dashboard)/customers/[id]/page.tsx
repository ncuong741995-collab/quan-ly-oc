import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { shopAccess } from "@/lib/insights/access";
import { Empty, Pagination } from "@/components/operations/list";
import { DeleteForm } from "@/components/operations/fields";
import { deleteCustomer } from "../actions";
import { isId, pageNumber, pageSize, shortDate, statusLabels, vnd, type SearchParams, type Status } from "@/lib/operations";

export default async function CustomerDetail({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<SearchParams> }) {
  const { id } = await params, filter = await searchParams, page = pageNumber(filter.page);
  if (!isId(id)) notFound();
  const access = await shopAccess();
  if (!access.ok) {
    if (access.status === 503) throw new Error(access.message);
    redirect("/login");
  }
  const { db, profile } = access;
  const [customer, history] = await Promise.all([
    db.from("customer_stats").select("*").eq("id", id).maybeSingle(),
    db.from("orders").select("id,order_code,status,created_at,total_amount", { count: "exact" }).eq("customer_id", id).order("created_at", { ascending: false }).order("id").range((page - 1)*pageSize, page*pageSize-1),
  ]);
  if (customer.error || history.error) throw new Error("Chưa tải được hồ sơ và lịch sử mua hàng.");
  const c = customer.data;
  if (!c) notFound();
  return <><Link href="/customers" className="ops-back">← Khách hàng</Link><header className="page-head"><div><h1>{c.name}</h1><div className="ops-tags">{c.tags.map((tag: string) => <span key={tag}>{tag}</span>)}</div></div>
    <div className="ops-actions"><Link className="btn" href={"/orders/new?customer=" + id}>Tạo đơn hàng</Link><Link className="btn secondary" href={"/customers/" + id + "/edit"}>Chỉnh sửa</Link></div></header>
    <section className="panel"><h2>Thông tin khách hàng</h2><dl className="ops-details">
      <div><dt>Số điện thoại</dt><dd>{c.phone || "—"}</dd></div><div><dt>Địa chỉ</dt><dd>{c.address || "—"}</dd></div><div><dt>Nguồn khách</dt><dd>{c.source || "—"}</dd></div>
      <div><dt>Tổng đã mua</dt><dd>{vnd(c.total_spent)}</dd></div><div><dt>Đơn hoàn thành</dt><dd>{c.order_count}</dd></div><div><dt>Mua gần nhất</dt><dd>{shortDate(c.last_order_at)}</dd></div>
    </dl><h3>Ghi chú chăm sóc</h3><p style={{whiteSpace:"pre-wrap"}}>{c.notes || "Chưa có ghi chú."}</p></section>
    <section className="panel ops-pane"><h2>Lịch sử mua hàng</h2>{history.data.length ? <div className="table-wrap"><table className="ops-table"><thead><tr><th>Mã đơn</th><th>Ngày tạo</th><th>Trạng thái</th><th>Tổng tiền</th></tr></thead><tbody>{history.data.map(o => <tr key={o.id}><td><Link href={"/orders/" + o.id}>{o.order_code}</Link></td><td>{shortDate(o.created_at)}</td><td>{statusLabels[o.status as Status]}</td><td>{vnd(o.total_amount)}</td></tr>)}</tbody></table></div> : <Empty>Chưa có đơn hàng để hiển thị.</Empty>}
      <Pagination path={"/customers/" + id} params={filter} total={history.count ?? 0} page={page} /></section>
    {profile.role === "owner" && <DeleteForm action={deleteCustomer.bind(null, id, c.updated_at)} name="khách hàng" />}</>;
}
