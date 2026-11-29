import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, parseError, type ProduceOrder } from "../../api";
import { Badge, btnCls, fmtDate, inputCls } from "../../ui";
export default function ProduceAdmin() {
  const qc = useQueryClient();
  const [dates, setDates] = useState<Record<number, string>>({});
  const today = new Date().toISOString().slice(0, 10);
  const q = useQuery({ queryKey: ["produce-all"], queryFn: async () => (await api.get<ProduceOrder[]>("/api/produce-order")).data });
  const sched = useMutation({ mutationFn: (id: number) => api.patch(`/api/produce-order/${id}/schedule`, null, { params: { scheduledDate: dates[id] } }), onSuccess: () => qc.invalidateQueries({ queryKey: ["produce-all"] }) });
  return (
    <section className="space-y-6">
      <div><h1 className="font-serif text-3xl text-olive">Produce orders</h1><p>Set a collection date for each order.</p></div>
      {q.isLoading && <p>Loading…</p>}
      {q.isError && <p role="alert" className="text-terra">{parseError(q.error).message}</p>}
      {sched.isError && <p role="alert" className="rounded-lg bg-terrabg text-terra p-3">{parseError(sched.error).message}</p>}
      {q.isSuccess && q.data.length === 0 && <p>No produce orders yet.</p>}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{q.data?.map((o) => (
        <div key={o.id} className="rounded-2xl border border-line bg-white p-4 space-y-2">
          <div className="flex justify-between gap-2"><p className="font-medium">{o.orderCode}</p><Badge status={o.status} /></div>
          <p className="tabular-nums">{o.productName} · {o.quantityKg} kg</p>
          <p className="text-sm tabular-nums">Ordered {fmtDate(o.orderDate)}{o.scheduledDate ? ` · collection ${fmtDate(o.scheduledDate)}` : ""}</p>
          {["PENDING", "SCHEDULED"].includes(o.status) && <div className="flex gap-2 items-end"><label className="flex-1 text-sm">{o.scheduledDate ? "Reschedule" : "Collection date"}<input type="date" min={today} className={inputCls} value={dates[o.id] ?? ""} onChange={(e) => setDates({ ...dates, [o.id]: e.target.value })} /></label>
            <button disabled={!dates[o.id] || sched.isPending} onClick={() => sched.mutate(o.id)} className={btnCls}>Set</button></div>}
        </div>))}</div>
    </section>
  );
}
