"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { mutationError, textField, type ActionResult } from "@/lib/operations";

export async function saveCustomer(id: string | null, version: string, _: ActionResult, form: FormData): Promise<ActionResult> {
  const name = textField(form, "name"), phone = textField(form, "phone"), notes = textField(form, "notes");
  const address = textField(form, "address"), source = textField(form, "source");
  const tags = [...new Set(textField(form, "tags").split(",").map(tag => tag.trim()).filter(Boolean))];
  if (!name || name.length > 160) return { error: "Tên khách hàng cần từ 1 đến 160 ký tự." };
  if (phone.length > 32 || address.length > 600 || notes.length > 5000 || source.length > 100 || tags.length > 20 || tags.some(t => t.length > 60)) return { error: "Thông tin quá dài. Vui lòng rút gọn và thử lại." };
  const values = { name, phone: phone || null, notes: notes || null, address: address || null, source: source || null, tags };
  const db = await createClient();
  const query = id ? db.from("customers").update(values).eq("id", id).eq("updated_at", version) : db.from("customers").insert(values);
  const { data, error } = await query.select("id").single();
  if (error) return { error: mutationError(error) };
  revalidatePath("/", "layout");
  redirect("/customers/" + data.id);
}
export async function deleteCustomer(id: string, version: string, _: ActionResult): Promise<ActionResult> {
  const db = await createClient();
  const { error } = await db.from("customers").delete().eq("id", id).eq("updated_at", version).select("id").single();
  if (error) return { error: mutationError(error) };
  revalidatePath("/", "layout");
  redirect("/customers");
}
