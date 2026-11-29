import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, parseError, type LoanPackage } from "../../api";
import { KES, btnCls, inputCls } from "../../ui";
const schema = z.object({ amount: z.coerce.number().positive("Must be above 0"), interestRate: z.coerce.number().min(0, "Cannot be negative"), durationMonths: z.coerce.number().int().positive("Must be above 0"), monthlyPenalty: z.coerce.number().min(0, "Cannot be negative"), minimumFarmSize: z.coerce.number().min(0, "Cannot be negative"), maximumFarmSize: z.coerce.number().positive("Must be above 0"), description: z.string().min(3, "Required") })
  .refine((v) => v.maximumFarmSize >= v.minimumFarmSize, { path: ["maximumFarmSize"], message: "Must be at least the minimum" });
type F = z.infer<typeof schema>;
const EMPTY = { amount: undefined, interestRate: undefined, durationMonths: undefined, monthlyPenalty: undefined, minimumFarmSize: undefined, maximumFarmSize: undefined, description: "" };
export default function PackagesAdmin() {
  const qc = useQueryClient();
  const [editing, setEditing] = useState<number | null>(null);
  const pk = useQuery({ queryKey: ["packages"], queryFn: async () => (await api.get<LoanPackage[]>("/api/loan-package")).data });
  const { register, handleSubmit, reset, setError, formState: { errors } } = useForm<F>({ resolver: zodResolver(schema), defaultValues: EMPTY as never });
  const refresh = () => qc.invalidateQueries({ queryKey: ["packages"] });
  const save = useMutation({
    mutationFn: (v: F) => (editing ? api.put(`/api/loan-package/${editing}`, v) : api.post("/api/loan-package/loan", v)),
    onSuccess: () => { reset(EMPTY as never); setEditing(null); refresh(); }, onError: (e) => Object.entries(parseError(e).fields).forEach(([k, m]) => setError(k as keyof F, { message: m })),
  });
  const del = useMutation({ mutationFn: (id: number) => api.delete(`/api/loan-package/${id}`), onSuccess: refresh });
  const f = (k: keyof F, l: string, t = "number") => <label className="block">{l}<input className={inputCls} type={t} step="any" {...register(k)} />{errors[k] && <span className="text-terra text-sm">{errors[k]!.message}</span>}</label>;
  return (
    <section className="space-y-6">
      <div><h1 className="font-serif text-3xl text-olive">Loan packages</h1><p>New packages join the currently active season and cannot exceed its remaining budget.</p></div>
      <form onSubmit={handleSubmit((v) => save.mutate(v))} className="rounded-2xl border border-line bg-sand p-4 grid gap-3 sm:grid-cols-2">
        <h2 className="font-serif text-xl text-olive sm:col-span-2">{editing ? "Edit package" : "New package"}</h2>
        {f("amount", "Amount (KES)")}{f("interestRate", "Interest rate (%)")}{f("durationMonths", "Duration (months)")}{f("monthlyPenalty", "Monthly penalty (KES)")}{f("minimumFarmSize", "Minimum farm size (acres)")}{f("maximumFarmSize", "Maximum farm size (acres)")}
        <div className="sm:col-span-2">{f("description", "Description", "text")}</div>
        {save.isError && <p role="alert" className="text-terra sm:col-span-2">{parseError(save.error).message}</p>}
        <div className="sm:col-span-2 flex gap-3"><button disabled={save.isPending} className={btnCls}>{editing ? "Save changes" : "Create package"}</button>
          {editing && <button type="button" className="underline" onClick={() => { setEditing(null); reset(EMPTY as never); }}>Cancel</button>}</div>
      </form>
      {del.isError && <p role="alert" className="text-terra">{parseError(del.error).message}</p>}
      {pk.data?.length === 0 && <p>No packages yet.</p>}
      <ul className="divide-y divide-line tabular-nums">{pk.data?.map((p) => (
        <li key={p.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
          <div><p className="font-medium">{KES.format(p.amount)} · {p.seasonName}</p><p className="text-sm">{p.interestRate}% over {p.durationMonths} months · {p.minimumFarmSize}–{p.maximumFarmSize} acres</p></div>
          <div className="flex gap-3 text-sm"><button className="underline" onClick={() => { setEditing(p.id); reset({ amount: p.amount, interestRate: p.interestRate, durationMonths: p.durationMonths, monthlyPenalty: p.monthlyPenalty, minimumFarmSize: p.minimumFarmSize, maximumFarmSize: p.maximumFarmSize, description: p.description }); window.scrollTo({ top: 0, behavior: "smooth" }); }}>Edit</button>
            <button className="underline text-terra" onClick={() => confirm("Delete this package?") && del.mutate(p.id)}>Delete</button></div>
        </li>))}</ul>
    </section>
  );
}
