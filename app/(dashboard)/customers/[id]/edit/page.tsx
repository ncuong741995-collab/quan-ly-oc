import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isId } from "@/lib/operations";
import { CustomerForm } from "../../customer-form";
export default async function EditCustomer({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isId(id)) notFound();
  const db = await createClient();
  const { data, error } = await db.from("customers").select("*").eq("id", id).maybeSingle();
  if (error) throw new Error("Chưa tải được khách hàng.");
  if (!data) notFound();
  return <><header className="page-head"><h1>Sửa khách hàng</h1></header><section className="panel"><CustomerForm customer={data} /></section></>;
}
