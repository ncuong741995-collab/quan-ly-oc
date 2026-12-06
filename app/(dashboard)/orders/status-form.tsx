"use client";
import { useActionState, useState } from "react";
import { Feedback, Submit } from "@/components/operations/fields";
import { nextStatuses, statusLabels, type Status } from "@/lib/operations";
import { updateStatus } from "./actions";

export function StatusForm({ id, current }: { id: string; current: Status }) {
  const [state, send] = useActionState(updateStatus.bind(null, id), {});
  const [choice, choose] = useState("");
  const allowed = nextStatuses(current);
  if (!allowed.length) return <span className="badge">{statusLabels[current]}</span>;
  return <form action={send} className="ops-status" onSubmit={event => {
    if ((choice === "cancelled" || choice === "completed") && !window.confirm("Chuyển đơn sang “" + statusLabels[choice] + "”? Trạng thái này kết thúc đơn hàng.")) event.preventDefault();
  }}><label><span className="ops-sr">Đổi trạng thái đơn</span><select name="status" value={choice} onChange={e => choose(e.target.value)} required><option value="">{statusLabels[current]}</option>{allowed.map(s => <option key={s} value={s}>{statusLabels[s]}</option>)}</select></label>
  {choice === "cancelled" && <label>Lý do hủy<input name="reason" required maxLength={1000} /></label>}
  {choice && <Submit secondary>Lưu</Submit>}<Feedback state={state} /></form>;
}
