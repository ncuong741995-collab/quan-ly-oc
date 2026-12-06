"use client";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { type ActionResult, sources } from "@/lib/operations";

export function SourceSelect({ value }: { value?: string | null }) {
  return <label>Nguồn<select name="source" defaultValue={value ?? ""}><option value="">Chưa chọn</option>
    {value && !sources.includes(value) && <option>{value}</option>}
    {sources.map(s => <option key={s}>{s}</option>)}</select></label>;
}
export function Submit({ children, secondary = false }: { children: React.ReactNode; secondary?: boolean }) {
  const { pending } = useFormStatus();
  return <button type="submit" className={secondary ? "btn secondary" : "btn"} disabled={pending}>{pending ? "Đang lưu…" : children}</button>;
}
export function Feedback({ state }: { state: ActionResult }) {
  if (state.error) return <p className="ops-error" role="alert">{state.error}</p>;
  return state.saved ? <p role="status">{state.saved}</p> : null;
}
export function DeleteForm({ action, name }: { action: (state: ActionResult, form: FormData) => Promise<ActionResult>; name: string }) {
  const [state, send] = useActionState(action, {});
  return <form action={send} onSubmit={event => { if (!window.confirm("Xóa " + name + "? Thao tác này không thể hoàn tác.")) event.preventDefault(); }}>
    <Submit secondary>Xóa {name}</Submit><Feedback state={state} /></form>;
}
