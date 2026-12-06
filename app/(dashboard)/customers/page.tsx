import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { Empty, ListHead, Pagination } from "@/components/operations/list";
import { type SearchParams, param, pageNumber, pageSize, searchTerm, shortDate, sources, vnd } from "@/lib/operations";

export default async function Customers({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams, page = pageNumber(params.page);
  const q = searchTerm(param(params.q)), tag = param(params.tag).trim().slice(0, 60), source = param(params.source);
  const db = await createClient();
  let query = db.from("customer_stats").select("id,name,phone,tags,total_spent,order_count,last_order_at", { count: "exact" });
  if (q) query = query.or("name.ilike.*" + q + "*,phone.ilike.*" + q + "*");
  if (tag) query = query.contains("tags", [tag]);
  if (source) query = query.eq("source", source);
  if (params.care === "inactive") query = query.lt("last_order_at", new Date(Date.now() - 30 * 86400000).toISOString());
  if (params.care === "new") query = query.is("last_order_at", null);
  const { data, error, count } = await query.order("created_at", { ascending: false }).order("id").range((page-1)*pageSize, page*pageSize-1);
  if (error) throw new Error("Chưa tải được danh sách khách hàng.");
  return <><ListHead title="Khách hàng" total={count ?? 0} button="Thêm khách hàng" href="/customers/new" />
    <section className="panel"><form className="ops-search"><label>Tìm khách<input name="q" defaultValue={q} placeholder="Tên hoặc số điện thoại" /></label>
      <label>Chăm sóc<select name="care" defaultValue={param(params.care)}><option value="">Tất cả khách</option><option value="inactive">Lâu hơn 30 ngày chưa mua</option><option value="new">Chưa có đơn hoàn thành</option></select></label>
      <label>Thẻ<input name="tag" placeholder="Ví dụ: VIP" defaultValue={tag} /></label>
      <label>Nguồn<select name="source" defaultValue={source}><option value="">Tất cả nguồn</option>{sources.map(s => <option key={s}>{s}</option>)}</select></label><button className="btn secondary">Lọc</button></form>
    {data.length ? <div className="table-wrap"><table className="ops-table"><thead><tr><th>Khách hàng</th><th>Số điện thoại</th><th>Số đơn</th><th>Tổng đã mua</th><th>Mua gần nhất</th></tr></thead><tbody>
      {data.map(c => <tr key={c.id}><td><Link href={"/customers/" + c.id}>{c.name}</Link>{c.tags?.length > 0 && <div className="ops-tags">{c.tags.map((t: string) => <span key={t}>{t}</span>)}</div>}</td><td>{c.phone || "—"}</td><td>{c.order_count}</td><td>{vnd(c.total_spent)}</td><td>{shortDate(c.last_order_at)}</td></tr>)}
      </tbody></table></div> : <Empty>Chưa có khách hàng phù hợp.</Empty>}
    <Pagination path="/customers" params={params} total={count ?? 0} page={page} /></section></>;
}
