export const statusLabels = {
  draft: "Nháp", confirmed: "Đã xác nhận", preparing: "Đang chuẩn bị",
  shipping: "Đang giao", completed: "Hoàn thành", cancelled: "Đã hủy",
} as const;
export type Status = keyof typeof statusLabels;
export const sources = ["Trực tiếp", "Facebook", "Zalo", "TikTok", "Khác"];
export const payments = { cash: "Tiền mặt", transfer: "Chuyển khoản", cod: "Thu hộ (COD)" } as const;
export const pageSize = 20;
export type SearchParams = Record<string, string | string[] | undefined>;
export function param(value: SearchParams[string]): string { return typeof value === "string" ? value : ""; }
export function pageNumber(value: SearchParams[string]) {
  const page = Number(param(value));
  return Number.isSafeInteger(page) && page >= 1 && page <= 1_000_000 ? page : 1;
}
export function searchTerm(input: string) {
  return input.normalize("NFC").replace(/[^\p{L}\p{M}\p{N} +\-]/gu, " ").replace(/\s+/g, " ").trim().slice(0, 100);
}
export function dateBoundary(day: string, after = false) {
  if (!/^\d{4}-\d\d-\d\d$/.test(day)) return null;
  const utc = new Date(day + "T00:00:00.000Z");
  if (Number.isNaN(+utc) || utc.toISOString().slice(0, 10) !== day) return null;
  return new Date(+utc + (after ? 17 : -7) * 3600000).toISOString();
}
export function nextStatuses(current: Status): Status[] {
  if (current === "cancelled" || current === "completed") return [];
  const keys = Object.keys(statusLabels) as Status[];
  return keys.slice(keys.indexOf(current) + 1);
}
export function moneyField(value: string) {
  return /^\d{1,12}$/.test(value) ? Number(value) : null;
}
export function isId(value: string) {
  return /^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/i.test(value);
}
export const vnd = (value: number) => new Intl.NumberFormat("vi-VN", { currency: "VND", style: "currency" }).format(value);
export const shortDate = (value: string | null) => value ? new Intl.DateTimeFormat("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", dateStyle: "short" }).format(new Date(value)) : "—";
export type Customer = {
  id: string; name: string; phone: string | null; address: string | null; source: string | null;
  tags: string[]; notes: string | null; updated_at: string;
};
export type Product = {
  id: string; name: string; size: string | null; price: number; cost: number | null;
  stock: number; min_stock: number; image_url: string | null; is_active: boolean; updated_at: string;
};
export type ClientOption = Pick<Customer, "id" | "name" | "phone">;
export type ItemOption = Pick<Product, "id" | "name" | "size" | "price" | "stock">;
export type ActionResult = { error?: string; saved?: string };
export const textField = (form: FormData, key: string) => String(form.get(key) ?? "").trim();

export function mutationError(error: { code?: string; message?: string }) {
  if (error.code === "23503") return "Dữ liệu này đang được dùng trong đơn hàng. Vui lòng giữ lại lịch sử bán hàng.";
  if (error.code === "42501") return "Tài khoản của bạn chưa có quyền thực hiện thao tác này.";
  if (error.code === "PGRST116") return "Dữ liệu vừa được thay đổi hoặc đã bị xóa. Hãy tải lại trang.";
  if (error.code === "23505") return "Dữ liệu bị trùng. Hãy kiểm tra lại thông tin.";
  if (error.code === "P0001" && error.message) return error.message;
  return "Chưa lưu được dữ liệu. Kiểm tra kết nối và thử lại.";
}
