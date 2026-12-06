"use client";
import { useActionState } from "react";
import Link from "next/link";
import { type Customer } from "@/lib/operations";
import { Feedback, SourceSelect, Submit } from "@/components/operations/fields";
import { saveCustomer } from "./actions";

export function CustomerForm({ customer }: { customer?: Customer }) {
  const [state, send] = useActionState(saveCustomer.bind(null, customer?.id ?? null, customer?.updated_at ?? ""), {});
  return <form action={send} className="ops-form"><div className="ops-cols">
    <label>Họ và tên<input name="name" required maxLength={160} autoComplete="name" defaultValue={customer?.name} /></label>
    <label>Số điện thoại<input name="phone" type="tel" maxLength={32} autoComplete="tel" defaultValue={customer?.phone ?? ""} /></label></div>
    <label>Địa chỉ<input name="address" maxLength={600} autoComplete="street-address" defaultValue={customer?.address ?? ""} /></label>
    <div className="ops-cols"><SourceSelect value={customer?.source} />
    <label>Thẻ khách hàng<input name="tags" placeholder="VIP, mua thường xuyên" defaultValue={customer?.tags.join(", ")} /></label></div>
    <label>Ghi chú chăm sóc<textarea name="notes" maxLength={5000} placeholder="Lần liên hệ gần nhất, sở thích hoặc lịch hẹn…" defaultValue={customer?.notes ?? ""} /></label>
    <Feedback state={state} /><div className="ops-actions"><Submit>Lưu khách hàng</Submit><Link className="btn secondary" href={customer ? "/customers/" + customer.id : "/customers"}>Quay lại</Link></div>
  </form>;
}
