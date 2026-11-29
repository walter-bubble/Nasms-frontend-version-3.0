import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { api, parseError, type ActiveSeason, type LoanPackage } from "../../api";
import { useLoans, NidPrompt } from "../../hooks";
import { btnCls, KES } from "../../ui";
export default function Packages() {
  const { nid, setNid } = useLoans();
  const qc = useQueryClient();
  const [confirmPkg, setConfirmPkg] = useState<LoanPackage | null>(null);
  const q = useQuery({ queryKey: ["packages"], queryFn: async () => (await api.get<LoanPackage[]>("/api/loan-package")).data });
  const season = useQuery({ queryKey: ["active-season"], retry: false, queryFn: async () => (await api.get<ActiveSeason>("/api/seasons/active")).data });
  const apply = useMutation({
    mutationFn: (id: number) => api.post(`/api/loans/${nid}/package/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["loans"] });
      setConfirmPkg(null);
    },
    onError: () => {
      setConfirmPkg(null);
    },
  });
  return (
    <section className="space-y-6">
      <div><h1 className="font-serif text-3xl text-olive">Loan packages</h1><p>Choose a seasonal loan that fits your farm size. You can hold one active loan at a time.</p></div>
      {season.data && <p className="rounded-lg bg-sage p-3 text-sm">Current season: <strong>{season.data.seasonName}</strong> (applications close {new Date(season.data.endDate).toLocaleDateString("en-KE", { day: "numeric", month: "short", year: "numeric" })})</p>}
      {season.isError && <p className="rounded-lg bg-terrabg text-terra p-3 text-sm">No season is open for loan applications right now.</p>}
      {!nid && <NidPrompt onSave={setNid} />}
      {apply.isSuccess && <p role="status" className="rounded-lg bg-sage p-3">Loan created. <Link to="/farmer/loans" className="underline">See my loans</Link></p>}
      {apply.isError && <p role="alert" className="rounded-lg bg-terrabg text-terra p-3">{parseError(apply.error).message}</p>}
      {q.isLoading && <p>Loading…</p>}
      {q.isError && <p role="alert" className="text-terra">{parseError(q.error).message}</p>}
      {q.data?.length === 0 && <p>No loan packages are open right now.</p>}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {q.data?.map((p) => (
          <div key={p.id} className="rounded-2xl border border-line bg-white p-5 flex flex-col">
            <p className="text-sm text-leaf">{p.seasonName ?? "Seasonal loan"}</p>
            <p className="font-serif text-3xl text-olive tabular-nums">{KES.format(p.amount)}</p>
            <dl className="my-3 grid grid-cols-2 gap-y-1 text-sm tabular-nums">
              <dt>Interest</dt><dd>{p.interestRate}%</dd><dt>Duration</dt><dd>{p.durationMonths} months</dd>
              <dt>Monthly penalty</dt><dd>{KES.format(p.monthlyPenalty)}</dd><dt>Farm size</dt><dd>{p.minimumFarmSize}–{p.maximumFarmSize} acres</dd>
            </dl>
            <p className="text-sm flex-1">{p.description}</p>
            <button disabled={!nid || apply.isPending}  onClick={() => setConfirmPkg(p)} className={`${btnCls} mt-4`}>Apply for this loan</button>
          </div>
        ))}
      </div>
      {confirmPkg && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-loan-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        >
          <div className="w-full max-w-md rounded-2xl border border-line bg-canvas p-6 shadow-xl space-y-4">
            <h2 id="confirm-loan-title" className="font-serif text-2xl text-olive">
              Confirm loan application
            </h2>
            <p className="text-sm text-olive/85">
              Confirm that you want to apply for this loan package. You can only hold one active cash loan at a time.
            </p>

            <dl className="rounded-xl border border-line bg-white p-4 grid grid-cols-2 gap-y-2 text-sm tabular-nums">
              <dt className="text-olive/75">Season</dt>
              <dd className="font-medium text-right">{confirmPkg.seasonName ?? "Seasonal loan"}</dd>

              <dt className="text-olive/75">Amount</dt>
              <dd className="font-medium text-right">{KES.format(confirmPkg.amount)}</dd>

              <dt className="text-olive/75">Interest</dt>
              <dd className="font-medium text-right">{confirmPkg.interestRate}%</dd>

              <dt className="text-olive/75">Duration</dt>
              <dd className="font-medium text-right">{confirmPkg.durationMonths} months</dd>

              <dt className="text-olive/75">Monthly penalty</dt>
              <dd className="font-medium text-right">{KES.format(confirmPkg.monthlyPenalty)}</dd>

              <dt className="text-olive/75">Farm size</dt>
              <dd className="font-medium text-right">
                {confirmPkg.minimumFarmSize}–{confirmPkg.maximumFarmSize} acres
              </dd>
            </dl>

            <div className="flex flex-wrap justify-end gap-3 pt-2">
              <button
                type="button"
                disabled={apply.isPending}
                onClick={() => setConfirmPkg(null)}
                className="rounded-lg border border-line bg-white px-4 py-2 text-sm font-medium text-olive hover:bg-sand"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={apply.isPending}
                onClick={() => apply.mutate(confirmPkg.id)}
                className={btnCls}
              >
                {apply.isPending ? "Applying…" : "Confirm loan application"}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
