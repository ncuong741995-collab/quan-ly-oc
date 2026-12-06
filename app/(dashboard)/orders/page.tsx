import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { Empty, ListHead, Pagination } from "@/components/operations/list";
import { dateBoundary, pageNumber, pageSize, param, searchTerm, shortDate, sources, statusLabels, vnd, type SearchParams, type Status } from "@/lib/operations";
import { StatusForm } from "./status-form";

export default async function Orders({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams, page = pageNumber(params.page);
  const q = searchTerm(param(params.q)), status = param(params.status), source = param(params.source);
  const from = param(params.from), to = param(params.to);
  const start = dateBoundary(from), end = dateBoundary(to, true);
  const db = await createClient();
  let query = db.from("orders").select("id,order_code,status,source,total_amount,created_at,customers(name)", { count: "exact" });
  if (q) query = query.ilike("order_code","%" + q + "%");
  if (Object.hasOwn(statusLabels, status)) query = query.eq("status",status);
  if (source) query = query.eq("source",source);
  if (start) query = query.gte("created_at",start);
  if (end) query = query.lt("created_at",end);
  const { data, count, error } = await query.order("created_at",{ascending:false}).order("id").range((page-1)*pageSize,page*pageSize-1);
  if (error) throw new Error("Chưa tải được đơn hàng.");
  return <><ListHead title="Đơn hàng" total={count ?? 0} href="/orders/new" button="Tạo đơn hàng" /><section className="panel">
    <form className="ops-search"><label>Tìm đơn<input name="q" placeholder="Mã đơn hàng" defaultValue={q} /></label>
      <label>Trạng thái<select name="status" defaultValue={status}><option value="">Tất cả trạng thái</option>{Object.entries(statusLabels).map(([k,s]) => <option key={k} value={k}>{s}</option>)}</select></label>
      <label>Nguồn<select name="source" defaultValue={source}><option value="">Tất cả nguồn</option>{sources.map(s => <option key={s}>{s}</option>)}</select></label>
      <label>Từ ngày<input type="date" name="from" defaultValue={from} /></label><label>Đến ngày<input type="date" name="to" defaultValue={to} /></label><button className="btn secondary">Lọc</button></form>
    {from && to && from > to && <p className="ops-error">Ngày kết thúc phải từ ngày bắt đầu trở đi.</p>}
    {data.length ? <div className="table-wrap"><table className="ops-table"><thead><tr><th>Mã đơn</th><th>Khách hàng</th><th>Ngày tạo</th><th>Nguồn</th><th>Tổng tiền</th><th>Trạng thái</th></tr></thead><tbody>{data.map(o => {
      const customer = Array.isArray(o.customers) ? o.customers[0] : o.customers;
      return <tr key={o.id}><td><Link href={"/orders/" + o.id}>{o.order_code}</Link></td><td>{customer?.name || "—"}</td><td>{shortDate(o.created_at)}</td><td>{o.source || "—"}</td><td>{vnd(o.total_amount)}</td>
      <td><StatusForm key={o.status} id={o.id} current={o.status as Status} /></td></tr>;
    })}</tbody></table></div> : <Empty>Chưa có đơn hàng phù hợp.</Empty>}
    <Pagination path="/orders" params={params} total={count ?? 0} page={page} /></section></>;
}
