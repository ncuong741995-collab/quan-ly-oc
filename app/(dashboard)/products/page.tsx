import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { Empty, ListHead, Pagination } from "@/components/operations/list";
import { type SearchParams, param, pageNumber, pageSize, searchTerm, vnd } from "@/lib/operations";
export default async function Products({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams, page = pageNumber(params.page);
  const q = searchTerm(param(params.q)), active = param(params.active), stock = param(params.stock);
  const db = await createClient();
  let query = db.from("products").select("id,name,size,price,stock,min_stock,is_active,is_low_stock", { count: "exact" });
  if (q) query = query.or("name.ilike.*" + q + "*,size.ilike.*" + q + "*");
  if (["yes", "no"].includes(active)) query = query.eq("is_active", active === "yes");
  if (stock === "low") query = query.eq("is_low_stock", true);
  const { data, error, count } = await query.order("name").order("id").range((page-1)*pageSize,page*pageSize-1);
  if (error) throw new Error("Chưa tải được danh mục sản phẩm.");
  return <><ListHead title="Sản phẩm" total={count ?? 0} button="Thêm sản phẩm" href="/products/new" />
    <section className="panel"><form className="ops-search"><label>Tìm sản phẩm<input name="q" defaultValue={q} placeholder="Tên hoặc kích cỡ" /></label>
      <label>Kinh doanh<select name="active" defaultValue={active}><option value="">Tất cả</option><option value="yes">Đang bán</option><option value="no">Ngừng bán</option></select></label>
      <label>Tồn kho<select name="stock" defaultValue={stock}><option value="">Tất cả mức tồn</option><option value="low">Sắp hết hàng</option></select></label><button className="btn secondary">Lọc</button></form>
    {data.length ? <div className="table-wrap"><table className="ops-table"><thead><tr><th>Sản phẩm</th><th>Kích cỡ</th><th>Giá bán</th><th>Tồn kho</th><th>Kinh doanh</th></tr></thead><tbody>
    {data.map(p => <tr key={p.id}><td><Link href={"/products/" + p.id}>{p.name}</Link></td><td>{p.size || "—"}</td><td>{vnd(p.price)}</td>
      <td className={p.is_low_stock ? "ops-low" : ""}>{p.stock}{p.is_low_stock && " · Sắp hết"}</td><td>{p.is_active ? "Đang bán" : "Ngừng bán"}</td></tr>)}
    </tbody></table></div> : <Empty>Chưa có sản phẩm phù hợp.</Empty>}<Pagination path="/products" params={params} total={count ?? 0} page={page} /></section></>;
}
