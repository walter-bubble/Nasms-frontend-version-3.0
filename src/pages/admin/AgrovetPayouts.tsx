import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Banknote, CheckCircle2 } from "lucide-react";
import { api, parseError, type AdminAgrovetPayout } from "../../api";
import { KES, btnCls, fmtDate, inputCls } from "../../ui";

export default function AgrovetPayouts() {
  const qc = useQueryClient();
  const [paying, setPaying] = useState<AdminAgrovetPayout | null>(null);
  const [reference, setReference] = useState("");

  const q = useQuery({
    queryKey: ["admin-agrovet-payouts"],
    queryFn: async () => (await api.get<AdminAgrovetPayout[]>("/api/agrovet/orders/payouts")).data,
  });

  const disburse = useMutation({
    mutationFn: () =>
      api.put(`/api/agrovet/orders/payouts/agrovet/${paying!.agrovetId}/disburse`, {
        reference: reference.trim() || undefined,
      }),
    onSuccess: () => {
      setPaying(null);
      setReference("");
      qc.invalidateQueries({ queryKey: ["admin-agrovet-payouts"] });
    },
  });

  const rows = q.data ?? [];
  const totalOwed = rows.reduce((sum, r) => sum + r.amountOwed, 0);
  const totalPaid = rows.reduce((sum, r) => sum + r.totalPaidOut, 0);

  return (
    <section className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl text-olive">Agrovet payouts</h1>
        <p className="text-sm text-olive/80">
          Review fulfilled farmer input orders per agrovet and disburse funds to their registered accounts.
        </p>
      </div>

      {/* Ministry Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 max-w-2xl tabular-nums">
        <div className="rounded-2xl bg-sand border border-line p-4">
          <p className="text-sm text-olive/80">Total owed to agrovets</p>
          <p className="font-serif text-3xl text-olive">{KES.format(totalOwed)}</p>
        </div>
        <div className="rounded-2xl bg-sage/70 border border-line p-4">
          <p className="text-sm text-forest">Total disbursed to date</p>
          <p className="font-serif text-3xl text-forest">{KES.format(totalPaid)}</p>
        </div>
      </div>

      {q.isLoading && <p>Loading…</p>}
      {q.isError && <p role="alert" className="text-terra">{parseError(q.error).message}</p>}
      {disburse.isSuccess && (
        <p role="status" className="rounded-lg bg-sage p-3 text-sm">
          Payout recorded and marked as disbursed.
        </p>
      )}
      {q.isSuccess && rows.length === 0 && (
        <p className="text-sm text-olive/80">No fulfilled agrovet orders to settle yet.</p>
      )}

      {rows.length > 0 && (
        <div className="overflow-x-auto rounded-2xl border border-line bg-white">
          <table className="w-full min-w-[46rem] text-left tabular-nums">
            <thead>
              <tr className="border-b border-line bg-sand/60 text-xs uppercase tracking-wide text-olive/75">
                <th className="py-3 px-4">Agrovet</th>
                <th className="py-3 px-4">Account number</th>
                <th className="py-3 px-4">Unpaid orders</th>
                <th className="py-3 px-4">Amount owed</th>
                <th className="py-3 px-4">Already paid</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line/60 text-sm">
              {rows.map((r) => (
                <tr key={r.agrovetId} className="hover:bg-canvas/70">
                  <td className="py-3 px-4">
                    <p className="font-medium text-ink">{r.businessName}</p>
                    <p className="text-xs text-olive/75">{r.location}</p>
                  </td>
                  <td className="py-3 px-4 font-mono text-xs">{r.accountNumber}</td>
                  <td className="py-3 px-4">{r.unpaidOrdersCount}</td>
                  <td className="py-3 px-4 font-semibold text-olive">{KES.format(r.amountOwed)}</td>
                  <td className="py-3 px-4 text-forest">
                    <p>{KES.format(r.totalPaidOut)}</p>
                    {r.lastPayoutAt && (
                      <p className="text-xs text-olive/70">Last paid {fmtDate(r.lastPayoutAt)}</p>
                    )}
                  </td>
                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    {r.amountOwed > 0 ? (
                      <button
                        type="button"
                        onClick={() => {
                          disburse.reset();
                          setReference("");
                          setPaying(r);
                        }}
                        className={`${btnCls} text-xs inline-flex items-center gap-1.5`}
                      >
                        <Banknote size={15} />
                        Disburse {KES.format(r.amountOwed)}
                      </button>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-forest">
                        <CheckCircle2 size={15} />
                        Settled
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Confirm Disbursement Modal */}
      {paying && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="disburse-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        >
          <div className="w-full max-w-md rounded-2xl border border-line bg-canvas p-6 shadow-xl space-y-4">
            <h2 id="disburse-title" className="font-serif text-2xl text-olive">
              Disburse payout to {paying.businessName}
            </h2>
            <p className="text-sm text-olive/85">
              Confirm payment of <strong>{KES.format(paying.amountOwed)}</strong> for{" "}
              <strong>{paying.unpaidOrdersCount}</strong> fulfilled order
              {paying.unpaidOrdersCount === 1 ? "" : "s"} to account{" "}
              <span className="font-mono font-medium">{paying.accountNumber}</span>.
            </p>

            {disburse.isError && (
              <p role="alert" className="rounded-lg bg-terrabg text-terra p-3 text-sm">
                {parseError(disburse.error).message}
              </p>
            )}

            <label className="block text-sm">
              Payment / EFT reference (optional)
              <input
                className={inputCls}
                placeholder="e.g. EFT-2026-0041 or M-Pesa Ref"
                value={reference}
                onChange={(e) => setReference(e.target.value)}
              />
            </label>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                disabled={disburse.isPending}
                onClick={() => setPaying(null)}
                className="rounded-lg border border-line bg-white px-4 py-2 text-sm font-medium text-olive hover:bg-sand"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={disburse.isPending}
                onClick={() => disburse.mutate()}
                className={btnCls}
              >
                {disburse.isPending ? "Recording…" : "Confirm disbursement"}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}