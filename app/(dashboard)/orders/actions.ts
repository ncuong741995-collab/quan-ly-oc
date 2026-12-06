"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { notifyOrder } from "@/lib/notify";
import { isId, mutationError, payments, searchTerm, statusLabels, textField, type ActionResult, type ClientOption, type ItemOption } from "@/lib/operations";

export async function findCustomers(text: string): Promise<ClientOption[]> {
  const q = searchTerm(text), db = await createClient();
  let query = db.from("customers").select("id,name,phone");
  if (q) query = query.or("name.ilike.*" + q + "*,phone.ilike.*" + q + "*");
  const { data, error } = await query.order("name").order("id").limit(20);
  if (error) throw new Error("Chưa tải được khách hàng.");
  return data;
}
export async function findProducts(text: string): Promise<ItemOption[]> {
  const q = searchTerm(text), db = await createClient();
  let query = db.from("products").select("id,name,size,price,stock").eq("is_active", true);
  if (q) query = query.or("name.ilike.*" + q + "*,size.ilike.*" + q + "*");
  const { data, error } = await query.order("name").order("id").limit(20);
  if (error) throw new Error("Chưa tải được sản phẩm.");
  return data;
}

export async function placeOrder(_: ActionResult, form: FormData): Promise<ActionResult> {
  const customer = textField(form, "customer_id"), request = textField(form, "request_id");
  const payment = textField(form, "payment_method"), source = textField(form, "source"), notes = textField(form, "notes"), status = textField(form,"status");
  if (!isId(customer) || !isId(request)) return { error: "Hãy chọn khách hàng trước khi lưu đơn." };
  if (!["draft", "confirmed"].includes(status) || !Object.hasOwn(payments, payment) || notes.length > 5000 || source.length > 100) return { error: "Kiểm tra trạng thái, thanh toán và thông tin đơn hàng." };
  const ids = form.getAll("product_id").map(String), amounts = form.getAll("quantity").map(String);
  const items = ids.map((product_id, i) => ({ product_id, quantity: Number(amounts[i]) }));
  if (!items.length || ids.length !== amounts.length || items.length > 200 || new Set(ids).size !== ids.length ||
      items.some(item => !isId(item.product_id) || !Number.isSafeInteger(item.quantity) || item.quantity < 1 || item.quantity > 999999999)) {
    return { error: "Đơn cần 1–200 sản phẩm khác nhau với số lượng nguyên dương tối đa 9 chữ số." };
  }
  const db = await createClient();
  const { data, error } = await db.rpc("create_order", {
    p_customer_id: customer, p_items: items, p_payment_method: payment, p_source: source || null,
    p_notes: notes || null, p_status: status, p_request_id: request,
  });
  if (error) return { error: mutationError(error) };
  after(() => notifyOrder(data, "created"));
  revalidatePath("/", "layout");
  redirect("/orders/" + data);
}
export async function updateStatus(id: string, _: ActionResult, form: FormData): Promise<ActionResult> {
  const status = textField(form, "status"), reason = textField(form, "reason");
  if (!Object.hasOwn(statusLabels,status) || !isId(id)) return { error: "Trạng thái không hợp lệ." };
  if (status === "cancelled" && (!reason || reason.length > 1000)) return { error: "Lý do hủy cần từ 1 đến 1.000 ký tự." };
  const db = await createClient();
  const { error } = await db.rpc("change_order_status", { p_order_id: id, p_status: status, p_reason: status === "cancelled" ? reason : null });
  if (error) return { error: mutationError(error) };
  if (status === "cancelled") after(() => notifyOrder(id, "cancelled"));
  revalidatePath("/", "layout");
  return { saved: "Đã cập nhật trạng thái." };
}
