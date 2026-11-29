import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, parseError, type Season } from "../../api";
import { Badge, KES, btnCls, fmtDate, inputCls } from "../../ui";
const schema = z.object({ seasonName: z.string().min(2, "Required"), budget: z.coerce.number().positive("Must be above 0"), startDate: z.string().min(1, "Required"), endDate: z.string().min(1, "Required"), closed: z.boolean() })
  .refine((v) => v.endDate >= v.startDate, { path: ["endDate"], message: "End date must be after the start date" });
type F = z.infer<typeof schema>;
const EMPTY = { seasonName: "", budget: undefined, startDate: "", endDate: "", closed: false };
export default function Seasons() {
  const qc = useQueryClient();
  const [editing, setEditing] = useState<number | null>(null);
  const q = useQuery({ queryKey: ["seasons"], queryFn: async () => (await api.get<Season[]>("/api/seasons")).data });
  const { register, handleSubmit, reset, setError, formState: { errors } } = useForm<F>({ resolver: zodResolver(schema), defaultValues: EMPTY as never });
  const refresh = () => qc.invalidateQueries({ queryKey: ["seasons"] });
  const save = useMutation({
    mutationFn: (v: F) => (editing ? api.put(`/api/seasons/${editing}`, v) : api.post("/api/seasons", v)),
    onSuccess: () => { reset(EMPTY as never); setEditing(null); refresh(); }, onError: (e) => Object.entries(parseError(e).fields).forEach(([k, m]) => setError(k as keyof F, { message: m })),
  });
  const del = useMutation({ mutationFn: (id: number) => api.delete(`/api/seasons/${id}`), onSuccess: refresh });
  const f = (k: "seasonName" | "budget" | "startDate" | "endDate", l: string, t = "text") => <label className="block">{l}<input className={inputCls} type={t} step="any" {...register(k)} />{errors[k] && <span className="text-terra text-sm">{errors[k]!.message}</span>}</label>;
  return (
    <section className="space-y-6">
      <h1 className="font-serif text-3xl text-olive">Farming seasons</h1>
      <form onSubmit={handleSubmit((v) => save.mutate(v))} className="rounded-2xl border border-line bg-sand p-4 grid gap-3 sm:grid-cols-2">
        <h2 className="font-serif text-xl text-olive sm:col-span-2">{editing ? "Edit season" : "New season"}</h2>
        {f("seasonName", "Season name")}{f("budget", "Budget (KES)", "number")}{f("startDate", "Start date", "date")}{f("endDate", "End date", "date")}
        <label className="flex gap-2 sm:col-span-2"><input type="checkbox" {...register("closed")} />Closed (no new loans)</label>
        {save.isError && <p role="alert" className="text-terra sm:col-span-2">{parseError(save.error).message}</p>}
        <div className="sm:col-span-2 flex gap-3"><button disabled={save.isPending} className={btnCls}>{editing ? "Save changes" : "Create season"}</button>
          {editing && <button type="button" className="underline" onClick={() => { setEditing(null); reset(EMPTY as never); }}>Cancel</button>}</div>
      </form>
      {del.isError && <p role="alert" className="text-terra">{parseError(del.error).message}</p>}
      {q.data?.length === 0 && <p>No seasons yet.</p>}
      <ul className="divide-y divide-line tabular-nums">{q.data?.map((s) => (
        <li key={s.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
          <div><p className="font-medium">{s.seasonName}</p><p className="text-sm">{fmtDate(s.startDate)} to {fmtDate(s.endDate)} · Budget {KES.format(s.budget)}</p></div>
          <div className="flex items-center gap-3"><Badge status={s.closed ? "CLOSED" : s.active ? "ACTIVE" : "UPCOMING"} />
            <button className="underline text-sm" onClick={() => { setEditing(s.id); reset({ seasonName: s.seasonName, budget: s.budget, startDate: s.startDate, endDate: s.endDate, closed: s.closed }); window.scrollTo({ top: 0, behavior: "smooth" }); }}>Edit</button>
            <button className="underline text-terra text-sm" onClick={() => confirm("Delete this season?") && del.mutate(s.id)}>Delete</button></div>
        </li>))}</ul>
    </section>
  );
}
