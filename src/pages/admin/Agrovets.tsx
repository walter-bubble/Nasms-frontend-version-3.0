import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, parseError, type Agrovet } from "../../api";
import { Badge, pretty } from "../../ui";
export default function Agrovets() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["agrovets", "approved"], queryFn: async () => (await api.get<Agrovet[]>("/api/agrovets/admin/approved")).data });
  const act = useMutation({ mutationFn: (v: { id: number; verb: "deactivate" | "reactivate" }) => api.put(`/api/agrovets/admin/${v.id}/${v.verb}`), onSuccess: () => qc.invalidateQueries({ queryKey: ["agrovets"] }) });
  return (
    <section>
      <h1 className="font-serif text-3xl text-olive mb-1">Approved agrovets</h1>
      <p className="mb-6">Deactivated agrovets can't sign in until you reactivate them.</p>
      {q.isLoading && <p>Loading…</p>}
      {q.isError && <p role="alert" className="text-terra">{parseError(q.error).message}</p>}
      {act.isError && <p role="alert" className="rounded-lg bg-terrabg text-terra p-3 mb-3">{parseError(act.error).message}</p>}
      {q.data?.length === 0 && <p>No approved agrovets yet.</p>}
      <ul className="divide-y divide-line">{q.data?.map((a) => {
        const active = (a.operationalStatus ?? "ACTIVE") === "ACTIVE";
        return (
          <li key={a.id} className="py-4 flex flex-wrap items-center justify-between gap-4">
            <div><p className="font-medium">{a.businessName}</p><p className="text-sm">{a.location} · {a.emailAddress}</p><p className="text-sm text-leaf">{a.productsOffered.map(pretty).join(", ")}</p></div>
            <div className="flex items-center gap-3"><Badge status={active ? "ACTIVE" : "INACTIVE"} />
              <button disabled={act.isPending} onClick={() => act.mutate({ id: a.id, verb: active ? "deactivate" : "reactivate" })} className={`rounded-lg px-3 py-1.5 border ${active ? "border-terra text-terra" : "border-forest text-forest"}`}>{active ? "Deactivate" : "Reactivate"}</button></div>
          </li>);
      })}</ul>
    </section>
  );
}
