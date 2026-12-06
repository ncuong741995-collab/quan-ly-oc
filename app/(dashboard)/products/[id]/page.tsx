import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { shopAccess } from "@/lib/insights/access";
import { DeleteForm } from "@/components/operations/fields";
import { isId } from "@/lib/operations";
import { ProductForm } from "../product-form";
import { deleteProduct } from "../actions";
export default async function ProductDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isId(id)) notFound();
  const access = await shopAccess();
  if (!access.ok) {
    if (access.status === 503) throw new Error(access.message);
    redirect("/login");
  }
  const { db, profile } = access;
  const { data, error } = await db.from("products").select("*").eq("id", id).maybeSingle();
  if (error) throw new Error("Chưa tải được sản phẩm.");
  if (!data) notFound();
  return <><Link className="ops-back" href="/products">← Sản phẩm</Link><header className="page-head"><div><h1>{data.name}</h1>
    <p className={data.is_low_stock ? "ops-low" : "muted"}>{data.is_low_stock ? "Sắp hết hàng" : "Còn hàng"} · Tồn kho {data.stock}</p></div></header>
    <section className="panel ops-pane"><ProductForm product={data} /></section>{profile.role === "owner" && <DeleteForm action={deleteProduct.bind(null, id, data.updated_at)} name="sản phẩm" />}</>;
}
