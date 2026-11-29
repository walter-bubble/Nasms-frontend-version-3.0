import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { api, parseError, type Loan, type LoanPayment } from "../../api";
import { useLoans } from "../../hooks";
import { Badge, KES, fmtDate } from "../../ui";
const OPEN = ["ACTIVE", "APPROVED", "OVERDUE"];
function Receipts({ loanId }: { loanId: number }) {
  const q = useQuery({ queryKey: ["payments", loanId], queryFn: async () => (await api.get<LoanPayment[]>(`/api/loan-payments/loan/${loanId}`)).data });
  if (q.isLoading) return <p className="text-sm">Loading receipts…</p>;
  if (q.isError) return <p role="alert" className="text-sm text-terra">{parseError(q.error).message}</p>;
  if (!q.data?.length) return <p className="text-sm">No payments yet.</p>;
  return <ul className="divide-y divide-line text-sm tabular-nums">{q.data.map((p, i) => (
    <li key={i} className="py-2 flex flex-wrap justify-between gap-2"><span>{p.paymentDate ? fmtDate(p.paymentDate) : "Pending"} · {p.transactionCode ?? "no receipt yet"}</span><span>{KES.format(p.amountToPay)} <Badge status={p.status} /></span></li>))}</ul>;
}
function LoanCard({ l }: { l: Loan }) {
  const [show, setShow] = useState(false);
  const paid = l.totalPayment > 0 ? Math.min(100, Math.max(0, Math.round((1 - l.remainingBalance / l.totalPayment) * 100))) : 0;
  return (
    <div className="rounded-2xl border border-line bg-white p-4 space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-2"><div><p className="font-medium">{l.seasonName}</p>{l.loanType === "INPUT_LOAN" && l.agrovetOrderId && <p className="text-sm text-leaf">For agrovet order ORD-{String(l.agrovetOrderId).padStart(4, "0")}</p>}</div><Badge status={l.status} /></div>
      <dl className="grid grid-cols-2 gap-y-1 text-sm tabular-nums"><dt>Borrowed</dt><dd>{KES.format(l.amount)}</dd><dt>Interest</dt><dd>{l.interestRate}%</dd><dt>Remaining</dt><dd className="font-medium">{KES.format(l.remainingBalance)}</dd><dt>Due</dt><dd>{fmtDate(l.dueDate)}</dd></dl>
      <div className="h-2 rounded bg-sage" aria-label={`${paid}% repaid`}><div className="h-2 rounded bg-forest" style={{ width: `${paid}%` }} /></div>
      <div className="flex flex-wrap gap-4 text-sm">{OPEN.includes(l.status) && <Link to={`/farmer/repay?loan=${l.loanId}`} className="underline text-forest">Repay</Link>}<button className="underline" onClick={() => setShow(!show)}>{show ? "Hide receipts" : "Receipts"}</button></div>
      {show && <Receipts loanId={l.loanId} />}
    </div>
  );
}
export default function MyLoans() {
  const { loans, q } = useLoans();
  const group = (t: Loan["loanType"], title: string, note: string) => {
    const rows = loans.filter((l) => l.loanType === t);
    return (
      <div className="space-y-3"><div><h2 className="font-serif text-2xl text-olive">{title}</h2><p className="text-sm">{note}</p></div>
        {q.isSuccess && rows.length === 0 && <p>None yet.</p>}
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{rows.map((l) => <LoanCard key={l.loanId} l={l} />)}</div></div>);
  };
  return (
    <section className="space-y-8">
      <h1 className="font-serif text-3xl text-olive">My loans</h1>
      {q.isLoading && <p>Loading…</p>}
      {q.isError && <p role="alert" className="text-terra">{parseError(q.error).message}</p>}
      {group("CASH_LOAN", "Cash loans", "Seasonal loans from a loan package.")}
      {group("INPUT_LOAN", "Input loans", "Created at 0% interest when an agrovet fulfils your input order.")}
    </section>
  );
}
