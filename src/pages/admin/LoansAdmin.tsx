import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, parseError, type Loan } from "../../api";
import { Badge, KES, fmtDate, inputCls } from "../../ui";
const STATUSES = ["ACTIVE", "APPROVED", "OVERDUE", "COMPLETED", "CANCELED"];
export default function LoansAdmin() {
  const qc = useQueryClient();
  const [status, setStatus] = useState(""), [term, setTerm] = useState("");
  const q = useQuery({ queryKey: ["loans-all"], queryFn: async () => (await api.get<Loan[]>("/api/loans")).data });
  const del = useMutation({ mutationFn: (id: number) => api.delete(`/api/loans/${id}`), onSuccess: () => qc.invalidateQueries({ queryKey: ["loans-all"] }) });
  const t = term.toLowerCase();
  const rows = (q.data ?? []).filter((l) => (!status || l.status === status) && (!t || l.farmerName.toLowerCase().includes(t) || String(l.nationalId).includes(t)));
  return (
    <section>
      <h1 className="font-serif text-3xl text-olive mb-4">All loans</h1>
      <div className="flex flex-wrap gap-3 mb-4 max-w-2xl">
        <input className={`${inputCls} flex-1 min-w-56`} placeholder="Search by farmer or National ID" aria-label="Search loans" value={term} onChange={(e) => setTerm(e.target.value)} />
        <select className={`${inputCls} w-44`} aria-label="Filter by status" value={status} onChange={(e) => setStatus(e.target.value)}><option value="">All statuses</option>{STATUSES.map((s) => <option key={s}>{s}</option>)}</select>
      </div>
      {q.isLoading && <p>Loading…</p>}
      {q.isError && <p role="alert" className="text-terra">{parseError(q.error).message}</p>}
      {del.isError && <p role="alert" className="rounded-lg bg-terrabg text-terra p-3 mb-3">{parseError(del.error).message}</p>}
      {q.isSuccess && rows.length === 0 && <p>No loans match.</p>}
      {rows.length > 0 && <div className="overflow-x-auto"><table className="w-full min-w-[40rem] text-left tabular-nums">
        <thead><tr className="border-b border-line"><th className="py-2">Farmer</th><th>Season</th><th>Amount</th><th>To repay</th><th>Due</th><th>Status</th><th></th></tr></thead>
        <tbody>{rows.map((l) => <tr key={l.loanId} className="border-b border-line/60"><td className="py-2">{l.farmerName}<br /><span className="text-sm">ID {l.nationalId}</span></td><td>{l.seasonName}</td><td>{KES.format(l.amount)}</td><td>{KES.format(l.totalPayment)}</td><td>{fmtDate(l.dueDate)}</td><td><Badge status={l.status} /></td>
          <td><button className="underline text-terra" onClick={() => confirm("Delete this loan record?") && del.mutate(l.loanId)}>Delete</button></td></tr>)}</tbody>
      </table></div>}
    </section>
  );
}
