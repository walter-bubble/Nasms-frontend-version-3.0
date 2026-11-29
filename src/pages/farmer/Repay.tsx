import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import { Smartphone } from "lucide-react";
import { api, parseError, type LoanPayment, type MpesaStk } from "../../api";
import { useLoans } from "../../hooks";
import { KES, btnCls, inputCls } from "../../ui";
const schema = z.object({
  loanId: z.coerce.number().positive("Choose a loan"), amount: z.coerce.number().positive("Enter an amount"),
  phoneNumber: z.string().transform((p) => p.replace(/[\s+-]/g, "").replace(/^0/, "254")).pipe(z.string().regex(/^254[17]\d{8}$/, "Use a Safaricom number like 0712 345 678")),
});
type F = z.infer<typeof schema>;
type Wait = { checkoutId: string; message: string; ticks: number; outcome: "COMPLETED" | "FAILED" | null; receipt?: string | null };
export default function Repay() {
  const { loans } = useLoans();
  const qc = useQueryClient();
  const [sp] = useSearchParams();
  const open = loans.filter((l) => ["ACTIVE", "APPROVED", "OVERDUE"].includes(l.status));
  const { register, handleSubmit, watch, setValue, setError, formState: { errors } } = useForm<F>({ resolver: zodResolver(schema) });
  const wanted = Number(sp.get("loan"));
  useEffect(() => { if (wanted && open.some((l) => l.loanId === wanted)) setValue("loanId", wanted); }, [wanted, loans.length]); // eslint-disable-line react-hooks/exhaustive-deps
  const sel = open.find((l) => l.loanId === Number(watch("loanId")));
  const [wait, setWait] = useState<Wait | null>(null);
  const push = useMutation({
    mutationFn: (v: F) => api.post<MpesaStk>(`/api/loan-payments/mpesa/${v.loanId}`, { amount: v.amount, phoneNumber: v.phoneNumber }),
    onSuccess: (r) => setWait({ checkoutId: r.data.checkoutRequestId, message: r.data.customerMessage ?? "Check your phone and enter your M-Pesa PIN.", ticks: 0, outcome: null }),
    onError: (e) => Object.entries(parseError(e).fields).forEach(([k, m]) => setError(k as keyof F, { message: m })),
  });
  useEffect(() => {
    if (!wait || wait.outcome || wait.ticks >= 30) return;
    const t = setTimeout(async () => {
      try {
        const p = (await api.get<LoanPayment>(`/api/loan-payments/mpesa/status/${wait.checkoutId}`)).data;
        if (p.status !== "PENDING") qc.invalidateQueries({ queryKey: ["loans"] });
        setWait((w) => w && { ...w, ticks: w.ticks + 1, outcome: p.status === "PENDING" ? null : p.status, receipt: p.transactionCode });
      } catch { setWait((w) => w && { ...w, ticks: w.ticks + 1 }); }
    }, 4000);
    return () => clearTimeout(t);
  }, [wait, qc]);
  const again = () => { setWait(null); push.reset(); };
  return (
    <section className="max-w-xl space-y-6">
      <div><h1 className="font-serif text-3xl text-olive">Repay with M-Pesa</h1><p>We send a payment prompt to your phone. Enter your M-Pesa PIN to confirm.</p></div>
      {open.length === 0 && <p>You have no open loans to repay.</p>}
      {wait ? (
        <div role="status" className={`rounded-2xl p-5 ${wait.outcome === "COMPLETED" ? "bg-sage" : wait.outcome === "FAILED" ? "bg-terrabg" : "bg-sand border border-line"}`}>
          <Smartphone className="text-forest mb-2" />
          {wait.outcome === "COMPLETED" ? <><p className="font-serif text-xl text-olive">Payment received</p>{wait.receipt && <p className="tabular-nums">M-Pesa receipt {wait.receipt}</p>}</>
            : wait.outcome === "FAILED" ? <><p className="font-serif text-xl text-terra">Payment was not completed</p><p>It was cancelled or failed on your phone. You have not been charged for it.</p></>
            : wait.ticks >= 30 ? <><p className="font-serif text-xl text-olive">Still waiting</p><p>If you already paid, it will appear under Receipts in My loans shortly.</p></>
            : <><p className="font-serif text-xl text-olive">Waiting for your payment…</p><p>{wait.message}</p></>}
          <button className="underline mt-3" onClick={again}>{wait.outcome === "FAILED" ? "Try again" : "Make another payment"}</button>
        </div>
      ) : open.length > 0 && (
        <form onSubmit={
          handleSubmit((v) => push.mutate(v))
          } className="space-y-4">
          {push.isError && <p role="alert" className="rounded-lg bg-terrabg text-terra p-3">{parseError(push.error).message}</p>}
          <label className="block">Loan<select className={inputCls} defaultValue="" {...register("loanId")}><option value="" disabled>Select a loan…</option>{open.map((l) => <option key={l.loanId} value={l.loanId}>{l.loanType === "INPUT_LOAN" ? "Input loan" : "Cash loan"} · {l.seasonName} · {KES.format(l.remainingBalance)} left</option>)}</select>{errors.loanId && <span className="text-terra text-sm">{errors.loanId.message}</span>}</label>
          <label className="block">Amount (KES)<input className={`${inputCls} tabular-nums`} type="number" step="any"max={sel?.remainingBalance} inputMode="decimal" {...register("amount")} />{errors.amount && <span className="text-terra text-sm">{errors.amount.message}</span>}</label>
          {sel && <p className="text-sm tabular-nums">Outstanding: {KES.format(sel.remainingBalance)} <button type="button" className="underline ml-2" onClick={() => setValue("amount", sel.remainingBalance)}>Pay in full</button></p>}
          <label className="block">M-Pesa phone number<input className={inputCls} inputMode="tel" placeholder="0712 345 678" {...register("phoneNumber")} />{errors.phoneNumber && <span className="text-terra text-sm">{errors.phoneNumber.message}</span>}</label>
          <button disabled={push.isPending} className={`${btnCls} flex items-center justify-center gap-2 w-full sm:w-auto`}><Smartphone size={16} />Send payment prompt</button>
        </form>
      )}
    </section>
  );
}
