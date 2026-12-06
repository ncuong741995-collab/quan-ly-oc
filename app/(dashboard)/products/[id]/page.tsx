import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { DeleteForm } from "@/components/operations/fields";
import { isId } from "@/lib/operations";
import { ProductForm } from "../product-form";
import { deleteProduct } from "../actions";
export default async function ProductDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isId(id)) notFound();
  const db = await createClient();
  const [{ data, error }, profile] = await Promise.all([
    db.from("products").select("*").eq("id", id).maybeSingle(),
    db.from("profiles").select("role").maybeSingle(),
  ]);
  if (error) throw new Error("Chưa tải được sản phẩm.");
  if (!data) notFound();
  return <><Link className="ops-back" href="/products">← Sản phẩm</Link><header className="page-head"><div><h1>{data.name}</h1>
    <p className={data.is_low_stock ? "ops-low" : "muted"}>{data.is_low_stock ? "Sắp hết hàng" : "Còn hàng"} · Tồn kho {data.stock}</p></div></header>
    <section className="panel ops-pane"><ProductForm product={data} /></section>{profile.data?.role === "owner" && <DeleteForm action={deleteProduct.bind(null, id, data.updated_at)} name="sản phẩm" />}</>;
}
