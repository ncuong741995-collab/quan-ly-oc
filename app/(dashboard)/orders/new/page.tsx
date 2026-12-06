import Link from "next/link";
import { randomUUID } from "node:crypto";
import { createClient } from "@/lib/supabase/server";
import { isId, param, type SearchParams } from "@/lib/operations";
import { findCustomers, findProducts } from "../actions";
import { OrderForm } from "./order-form";
export default async function NewOrder({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const id = param((await searchParams).customer), db = await createClient();
  const [customers, products, selected] = await Promise.all([
    findCustomers(""), findProducts(""),
    isId(id) ? db.from("customers").select("id,name,phone").eq("id", id).maybeSingle() : Promise.resolve({data:null,error:null}),
  ]);
  if (selected.error) throw new Error("Chưa tải được khách hàng đã chọn.");
  return <><Link className="ops-back" href="/orders">← Đơn hàng</Link><header className="page-head"><h1>Tạo đơn hàng</h1></header>
    <section className="panel"><OrderForm key={selected.data?.id ?? 'new'} customers={customers} products={products} selected={selected.data} requestId={randomUUID()} /></section></>;
}
