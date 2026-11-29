import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, X } from "lucide-react";
import { api, parseError, type Agrovet } from "../../api";
export default function AgrovetApprovals() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["agrovets", "pending"], queryFn: async () => (await api.get<Agrovet[]>("/api/agrovets/admin/approval")).data });
  const act = useMutation({
    mutationFn: ({ id, verb }: { id: number; verb: "approve" | "reject" }) => api.put(`/api/agrovets/admin/${id}/${verb}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["agrovets"] }),
  });
  return (
    <section>
      <h1 className="text-3xl font-bold text-olive font-serif mb-1">Agrovet applications</h1>
      <p className="mb-6">Approving an application lets that agrovet sign in.</p>
      {q.isLoading && <p>Loading…</p>}
      {q.isError && <p role="alert" className="text-clay">{parseError(q.error).message}</p>}
      {act.isError && <p role="alert" className="text-clay mb-3">{parseError(act.error).message}</p>}
      {q.data?.length === 0 && <p>No applications are waiting.</p>}
      <ul className="divide-y divide-forest/15">
        {q.data?.map((a) => (
          <li key={a.id} className="py-4 flex flex-wrap items-center gap-4 justify-between">
            <div><p className="font-medium">{a.businessName}</p><p className="text-sm">{a.location}, {a.emailAddress}</p><p className="text-sm text-leaf">{a.productsOffered.join(", ")}</p></div>
            <div className="flex gap-2">
              <button disabled={act.isPending} onClick={() => act.mutate({ id: a.id, verb: "approve" })} className="flex items-center gap-1 rounded bg-olive text-canvas px-3 py-1.5"><Check size={16} />Approve</button>
              <button disabled={act.isPending} onClick={() => act.mutate({ id: a.id, verb: "reject" })} className="flex items-center gap-1 rounded border border-clay text-clay px-3 py-1.5"><X size={16} />Reject</button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
