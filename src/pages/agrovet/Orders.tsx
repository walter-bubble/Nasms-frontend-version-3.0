import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, parseError, type AgrovetOrder } from "../../api";
import { Badge, KES, btnCls, fmtDate, inputCls } from "../../ui";

function formatPackSize(unit: string): string {
  const raw = String(unit ?? "").trim();
  if (!raw) return "pack";
  return /[a-zA-Z]/.test(raw) ? raw : `${raw} kg/L pack`;
}

export default function Orders() {
  const qc = useQueryClient();
  const [cancelling, setCancelling] = useState<number | null>(null);
  const [reason, setReason] = useState("");

  const q = useQuery({
    queryKey: ["ag-orders"],
    queryFn: async () => (await api.get<AgrovetOrder[]>("/api/agrovet/orders")).data,
  });

  const done = {
    onSuccess: () => {
      setCancelling(null);
      setReason("");
      qc.invalidateQueries({ queryKey: ["ag-orders"] });
      qc.invalidateQueries({ queryKey: ["ag-products"] });
      qc.invalidateQueries({ queryKey: ["ag-earnings"] }); // <--- ADDED: refreshes Dashboard earnings when fulfilled
    },
  };

  const act = useMutation({
    mutationFn: (v: { id: number; verb: "approve" | "reject" | "fulfill" }) =>
      api.put(`/api/agrovet/orders/${v.id}/${v.verb}`),
    ...done,
  });

  const cancel = useMutation({
    mutationFn: (id: number) => api.put(`/api/agrovet/orders/${id}/cancel`, { reason }),
    ...done,
  });

  const err = act.error ?? cancel.error;
  const busy = act.isPending || cancel.isPending;

  return (
    <section className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl text-olive mb-1">Orders</h1>
        <p className="text-sm text-olive/80">
          Approve an order to accept it, then mark it fulfilled once the farmer has received the inputs. Stock is reserved when the farmer orders and released if rejected or cancelled.
        </p>
      </div>

      {q.isLoading && <p>Loading…</p>}
      {q.isError && <p role="alert" className="text-terra">{parseError(q.error).message}</p>}
      {err && <p role="alert" className="rounded-lg bg-terrabg text-terra p-3">{parseError(err).message}</p>}
      {q.data?.length === 0 && <p>No orders have been forwarded to you yet.</p>}

      <ul className="space-y-4">
        {q.data?.map((o) => (
          <li key={o.id} className="rounded-2xl border border-line bg-white p-5 space-y-3">
            {/* Header */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-medium text-lg tabular-nums">
                  ORD-{String(o.id).padStart(4, "0")}{" "}
                  <span className="text-sm font-normal text-olive/75">
                    (REQ-{String(o.farmerInputRequestId).padStart(4, "0")} · forwarded {fmtDate(o.forwardedAt)})
                  </span>
                </p>
                <p className="text-sm text-olive/85 mt-0.5">
                  Farmer: <span className="font-medium">{o.farmerName ?? "n/a"}</span>
                  {o.farmerContact ? ` · ${o.farmerContact}` : " · contact shared once approved"}
                </p>
              </div>

              {/* <--- CHANGED: shows Ministry payout status pill alongside order status badge */}
              <div className="flex flex-wrap items-center gap-2">
                {o.status === "FULFILLED" && (
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                      o.paidOut ? "bg-sage text-forest" : "bg-sand text-olive border border-line"
                    }`}
                  >
                    {o.paidOut
                      ? `Paid by Ministry${o.payoutReference ? ` (${o.payoutReference})` : ""}`
                      : "Awaiting Ministry payout"}
                  </span>
                )}
                <Badge status={o.status} />
              </div>
            </div>

            {/* Line Items */}
            <ul className="text-sm tabular-nums divide-y divide-line border-t border-b border-line py-1">
              {o.items.map((i) => (
                <li key={i.id} className="py-2 flex flex-wrap justify-between gap-2">
                  <span>
                    <span className="font-medium text-ink">{i.productName}</span>{" "}
                    <span className="text-olive/75">
                      · {i.quantity} × {formatPackSize(i.unit)} @ {KES.format(i.unitPrice)}
                    </span>
                  </span>
                  <span className="font-medium text-ink">{KES.format(i.subtotal)}</span>
                </li>
              ))}
            </ul>

            {/* Total */}
            <p className="text-right font-semibold text-forest tabular-nums">
              Total {KES.format(o.totalAmount)}
            </p>

            {/* Actions */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              {o.status === "PENDING" && (
                <>
                  <button disabled={busy} className={btnCls} onClick={() => act.mutate({ id: o.id, verb: "approve" })}>
                    Approve
                  </button>
                  <button
                    disabled={busy}
                    className="rounded-lg border border-terra text-terra px-4 py-2 hover:bg-terrabg/50 disabled:opacity-60"
                    onClick={() => act.mutate({ id: o.id, verb: "reject" })}
                  >
                    Reject
                  </button>
                </>
              )}
              {o.status === "APPROVED" && (
                <button disabled={busy} className={btnCls} onClick={() => act.mutate({ id: o.id, verb: "fulfill" })}>
                  Mark fulfilled
                </button>
              )}
              {["PENDING", "APPROVED"].includes(o.status) && cancelling !== o.id && (
                <button type="button" className="underline text-sm px-2" onClick={() => setCancelling(o.id)}>
                  Cancel order
                </button>
              )}
            </div>

            {/* Cancel Reason Drawer */}
            {cancelling === o.id && (
              <div className="rounded-xl bg-canvas p-3 flex flex-wrap gap-2 items-end">
                <label className="flex-1 min-w-48 text-sm">
                  Reason for cancelling
                  <input
                    className={inputCls}
                    placeholder="e.g. Delivery vehicle delayed"
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                  />
                </label>
                <button
                  disabled={busy || !reason.trim()}
                  className="rounded-lg bg-terra text-white px-4 py-2 text-sm disabled:opacity-60"
                  onClick={() => cancel.mutate(o.id)}
                >
                  Confirm cancel
                </button>
                <button type="button" className="underline text-sm py-2 px-2" onClick={() => setCancelling(null)}>
                  Keep order
                </button>
              </div>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}