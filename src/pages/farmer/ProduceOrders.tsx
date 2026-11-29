import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, parseError, type ProduceOrder } from "../../api";
import { useLoans, NidPrompt } from "../../hooks";
import { Badge, btnCls, fmtDate, inputCls } from "../../ui";
const schema = z.object({ productName: z.string().min(2, "Enter the produce"), quantityKg: z.coerce.number().positive("Must be above 0") });
type F = z.infer<typeof schema>;
export default function ProduceOrders() {
  const { nid, setNid } = useLoans();
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["produce", nid], enabled: !!nid, queryFn: async () => (await api.get<ProduceOrder[]>(`/api/produce-order/list/${nid}`)).data });
  const { register, handleSubmit, reset, setError, formState: { errors } } = useForm<F>({ resolver: zodResolver(schema) });
  const place = useMutation({
    mutationFn: (v: F) => api.post(`/api/produce-order/${nid}`, v),
    onSuccess: () => { reset(); qc.invalidateQueries({ queryKey: ["produce"] }); },
    onError: (e) => Object.entries(parseError(e).fields).forEach(([k, m]) => setError(k as keyof F, { message: m })),
  });
  return (
    <section className="space-y-6">
      <div><h1 className="font-serif text-3xl text-olive">Produce orders</h1><p>Schedule a delivery of your produce to the Ministry. You'll see the collection date once it's scheduled.</p></div>
      {!nid ? <NidPrompt onSave={setNid} /> : (
        <form onSubmit={handleSubmit((v) => place.mutate(v))} className="rounded-2xl border border-line bg-sand p-4 grid gap-3 sm:grid-cols-[1fr_10rem_auto] items-end">
          <label className="block">Produce<input className={inputCls} placeholder="e.g. Maize" {...register("productName")} />{errors.productName && <span className="text-terra text-sm">{errors.productName.message}</span>}</label>
          <label className="block">Quantity (kg)<input className={`${inputCls} tabular-nums`} type="number" step="any" {...register("quantityKg")} />{errors.quantityKg && <span className="text-terra text-sm">{errors.quantityKg.message}</span>}</label>
          <button disabled={place.isPending} className={btnCls}>Place order</button>
          {place.isError && <p role="alert" className="text-terra sm:col-span-3">{parseError(place.error).message}</p>}
          {place.isSuccess && <p role="status" className="sm:col-span-3">Order placed.</p>}
        </form>)}
      {q.isLoading && <p>Loading…</p>}
      {q.isError && <p role="alert" className="text-terra">{parseError(q.error).message}</p>}
      {nid && q.isSuccess && q.data.length === 0 && <p>You haven't placed any orders yet.</p>}
      {!!q.data?.length && <div className="overflow-x-auto"><table className="w-full min-w-[40rem] text-left tabular-nums">
        <thead><tr className="border-b border-line"><th className="py-2">Order</th><th>Produce</th><th>Quantity</th><th>Ordered</th><th>Scheduled</th><th>Status</th></tr></thead>
        <tbody>{q.data.map((o) => <tr key={o.id} className="border-b border-line/60"><td className="py-2">{o.orderCode}</td><td>{o.productName}</td><td>{o.quantityKg} kg</td><td>{fmtDate(o.orderDate)}</td><td>{o.scheduledDate ? fmtDate(o.scheduledDate) : "Not yet"}</td><td><Badge status={o.status} /></td></tr>)}</tbody>
      </table></div>}
    </section>
  );
}
