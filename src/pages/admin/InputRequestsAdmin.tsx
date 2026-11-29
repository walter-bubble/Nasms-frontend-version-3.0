import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, parseError, type InputRequest } from "../../api";
import { Badge, KES, btnCls, fmtDate, pretty } from "../../ui";

const REVIEWABLE = ["SUBMITTED", "UNDER_REVIEW", "PARTIALLY_REVIEWED"];
const FORWARDABLE = ["APPROVED", "PARTIALLY_FORWARDED"];
const REJECTED_STATES = ["REJECTED", "DECLINED_BY_AGROVETS", "CANCELED"];

function formatPackUnit(unit: string, category?: string): string {
  const raw = String(unit ?? "").trim();
  if (!raw) return "pack";
  if (/[a-zA-Z]/.test(raw)) return raw;

  const cat = (category ?? "").toUpperCase();
  if (cat.includes("PESTICIDE") || cat.includes("HERBICIDE") || cat.includes("FUNGICIDE")) {
    return `${raw} ${Number(raw) === 1 ? "litre" : "litres"}`;
  }
  return `${raw} kg`;
}

export default function InputRequestsAdmin() {
  const qc = useQueryClient();
  const [filter, setFilter] = useState<"ALL" | "REVIEW" | "FORWARD" | "ACTIVE" | "REJECTED">("ALL");

  const q = useQuery({
    queryKey: ["requests"],
    queryFn: async () => (await api.get<InputRequest[]>("/api/farmer/input-requests")).data,
  });

  const done = { onSuccess: () => qc.invalidateQueries({ queryKey: ["requests"] }) };

  const review = useMutation({
    mutationFn: (v: { id: number; approved: boolean }) =>
      api.put(`/api/farmer/input-requests/${v.id}/review`, { approved: v.approved }),
    ...done,
  });

  const forward = useMutation({
    mutationFn: (id: number) => api.post(`/api/farmer/input-requests/${id}/forward`),
    ...done,
  });

  const err = review.error ?? forward.error;
  const busy = review.isPending || forward.isPending;

  const requests = q.data ?? [];

  const counts = {
    ALL: requests.length,
    REVIEW: requests.filter((r) => REVIEWABLE.includes(r.status)).length,
    FORWARD: requests.filter((r) => FORWARDABLE.includes(r.status)).length,
    ACTIVE: requests.filter(
      (r) => !REVIEWABLE.includes(r.status) && !FORWARDABLE.includes(r.status) && !REJECTED_STATES.includes(r.status)
    ).length,
    REJECTED: requests.filter((r) => REJECTED_STATES.includes(r.status)).length,
  };

  const filtered = requests.filter((r) => {
    if (filter === "REVIEW") return REVIEWABLE.includes(r.status);
    if (filter === "FORWARD") return FORWARDABLE.includes(r.status);
    if (filter === "REJECTED") return REJECTED_STATES.includes(r.status);
    if (filter === "ACTIVE")
      return !REVIEWABLE.includes(r.status) && !FORWARDABLE.includes(r.status) && !REJECTED_STATES.includes(r.status);
    return true;
  });

  const TABS = [
    ["ALL", "All"],
    ["REVIEW", "Awaiting review"],
    ["FORWARD", "Ready to forward"],
    ["ACTIVE", "Forwarded & fulfilled"],
    ["REJECTED", "Rejected"],
  ] as const;

  return (
    <section className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl text-olive mb-1">Input requests</h1>
        <p className="text-sm text-olive/80">
          Approve or reject farmer requests, then forward approved ones to the agrovets.
        </p>
      </div>

      {/* Status Filter Pills */}
      {requests.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {TABS.map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={`rounded-full px-3.5 py-1.5 text-sm font-medium tabular-nums ${
                filter === key ? "bg-olive text-canvas" : "bg-sage text-olive hover:bg-sage/80"
              }`}
            >
              {label} ({counts[key]})
            </button>
          ))}
        </div>
      )}

      {q.isLoading && <p>Loading…</p>}
      {q.isError && (
        <p role="alert" className="text-terra">
          {parseError(q.error).message}
        </p>
      )}
      {err && (
        <p role="alert" className="rounded-lg bg-terrabg text-terra p-3">
          {parseError(err).message}
        </p>
      )}
      {q.data?.length === 0 && <p>No requests yet.</p>}
      {requests.length > 0 && filtered.length === 0 && (
        <p className="text-sm text-olive/80">No input requests in this category.</p>
      )}

      <ul className="space-y-4">
        {filtered.map((r) => {
          const reqId = r.requestId ?? (r as unknown as { id: number }).id;
          return (
            <li key={reqId} className="rounded-2xl border border-line bg-white p-5 space-y-3">
              {/* Header */}
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="font-medium text-lg tabular-nums">
                    REQ-{String(reqId).padStart(4, "0")}{" "}
                    <span className="font-normal text-ink">· {r.farmerName}</span>
                  </p>
                  <p className="text-sm text-olive/75">
                    {r.farmerEmail} · <span className="tabular-nums">{fmtDate(r.createdAt)}</span>
                  </p>
                </div>
                <Badge status={r.status} />
              </div>

              {/* Requested Items */}
              <ul className="text-sm tabular-nums divide-y divide-line border-t border-b border-line py-1">
                {r.items.map((i, idx) => {
                  const qty = i.quantity ?? (i as unknown as { requestedQuantity: number }).requestedQuantity;
                  const agrovet = i.agrovetName ?? (i as unknown as { preferredAgrovetName: string }).preferredAgrovetName;
                  return (
                    <li key={i.productId ?? idx} className="py-2 flex flex-wrap justify-between gap-2">
                      <span>
                        <span className="font-medium text-ink">{i.productName}</span>{" "}
                        <span className="text-olive/75">· {agrovet}</span>
                      </span>
                      <span className="font-medium text-ink">
                        {qty} × {formatPackUnit(i.unit, i.category)}
                      </span>
                    </li>
                  );
                })}
              </ul>

              {/* Forwarded Agrovet Sub-Orders */}
              {r.orders && r.orders.length > 0 && (
                <div className="rounded-xl bg-canvas p-3 space-y-1.5">
                  <p className="text-xs font-medium uppercase tracking-wide text-olive/70">Agrovet sub-orders</p>
                  {r.orders.map((ord) => (
                    <div key={ord.orderId} className="flex flex-wrap items-center justify-between gap-2 text-sm tabular-nums">
                      <div>
                        <span className="font-medium">{ord.agrovetName}</span>
                        {ord.cancellationReason && (
                          <span className="text-xs text-terra ml-2">({ord.cancellationReason})</span>
                        )}
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-medium text-forest">{KES.format(ord.totalAmount)}</span>
                        <span className="text-xs capitalize text-olive/80">{pretty(ord.status)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Admin Review / Forward Buttons */}
              {(REVIEWABLE.includes(r.status) || FORWARDABLE.includes(r.status)) && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {REVIEWABLE.includes(r.status) && (
                    <>
                      <button
                        disabled={busy}
                        onClick={() => review.mutate({ id: reqId, approved: true })}
                        className={btnCls}
                      >
                        Approve
                      </button>
                      <button
                        disabled={busy}
                        onClick={() => review.mutate({ id: reqId, approved: false })}
                        className="rounded-lg border border-terra text-terra px-4 py-2 hover:bg-terrabg/50 disabled:opacity-60"
                      >
                        Reject
                      </button>
                    </>
                  )}
                  {FORWARDABLE.includes(r.status) && (
                    <button disabled={busy} onClick={() => forward.mutate(reqId)} className={btnCls}>
                      Forward to agrovets
                    </button>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}