"use client";
import Link from "next/link";
import { useActionState } from "react";
import { Feedback, Submit } from "@/components/operations/fields";
import { type Product } from "@/lib/operations";
import { saveProduct } from "./actions";

export function ProductForm({ product }: { product?: Product }) {
  const [state, send] = useActionState(saveProduct.bind(null, product?.id ?? null, product?.updated_at ?? ""), {});
  return <form action={send} className="ops-form"><div className="ops-cols">
    <label>Tên sản phẩm<input name="name" required maxLength={160} defaultValue={product?.name} /></label>
    <label>Kích cỡ<input name="size" maxLength={40} placeholder="S, M, L…" defaultValue={product?.size ?? ""} /></label></div>
    <div className="ops-cols"><label>Giá bán (đ)<input type="number" name="price" required min={0} step={1} max={999999999999} defaultValue={product?.price} /></label>
    <label>Giá vốn (đ)<input type="number" name="cost" min={0} step={1} max={999999999999} defaultValue={product?.cost ?? ""} /></label></div>
    <div className="ops-cols"><label>Tồn kho<input name="stock" type="number" min={0} max={2147483647} step={1} required defaultValue={product?.stock ?? 0} /></label>
    <label>Ngưỡng cảnh báo<input name="min_stock" type="number" min={0} max={2147483647} step={1} required defaultValue={product?.min_stock ?? 5} /></label></div>
    <label>Đường dẫn ảnh<input type="url" name="image_url" maxLength={2000} placeholder="https://…" defaultValue={product?.image_url ?? ""} /></label>
    <label style={{display:"flex",alignItems:"center"}}><input type="checkbox" name="is_active" defaultChecked={product?.is_active ?? true} />Đang kinh doanh</label>
    <Feedback state={state} /><div className="ops-actions"><Submit>Lưu sản phẩm</Submit><Link className="btn secondary" href={product ? "/products/" + product.id : "/products"}>Quay lại</Link></div></form>;
}
