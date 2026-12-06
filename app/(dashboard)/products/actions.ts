"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { moneyField, mutationError, textField, type ActionResult } from "@/lib/operations";

export async function saveProduct(id: string | null, version: string, _: ActionResult, form: FormData): Promise<ActionResult> {
  const name = textField(form, "name"), size = textField(form, "size"), image = textField(form, "image_url");
  const price = moneyField(textField(form, "price")), rawCost = textField(form, "cost"), cost = moneyField(rawCost);
  const stock = moneyField(textField(form, "stock")), min = moneyField(textField(form, "min_stock"));
  if (!name || name.length > 160 || size.length > 40) return { error: "Kiểm tra lại tên và kích cỡ sản phẩm." };
  if (price === null || (rawCost && cost === null)) return { error: "Giá phải là số nguyên từ 0 đến 999.999.999.999 đồng." };
  if (stock === null || min === null || stock > 2147483647 || min > 2147483647) return { error: "Tồn kho và ngưỡng cảnh báo phải là số nguyên không âm hợp lệ." };
  if (image && (!URL.canParse(image) || new URL(image).protocol !== "https:" || image.length > 2000)) return { error: "Đường dẫn ảnh phải bắt đầu bằng https://." };
  const values = { name, size: size || null, price, cost, stock, min_stock: min, image_url: image || null, is_active: form.get("is_active") === "on" };
  const db = await createClient();
  const query = id ? db.from("products").update(values).eq("id", id).eq("updated_at", version) : db.from("products").insert(values);
  const { data, error } = await query.select("id").single();
  if (error) return { error: mutationError(error) };
  revalidatePath("/", "layout");
  redirect("/products/" + data.id);
}
export async function deleteProduct(id: string, version: string, _: ActionResult): Promise<ActionResult> {
  const db = await createClient();
  const { error } = await db.from("products").delete().eq("id", id).eq("updated_at", version).select("id").single();
  if (error) return { error: mutationError(error) };
  revalidatePath("/", "layout");
  redirect("/products");
}
