import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { CheckCircle2, Clock, XCircle, PackageCheck } from "lucide-react";
import { api, parseError, type InputRequest } from "../../api";
import { KES } from "../../ui";

const PROGRESS_STEPS = [
  { key: "SUBMITTED", label: "Submitted" },
  { key: "APPROVED", label: "Ministry Approved" },
  { key: "FORWARDED", label: "Forwarded" },
  { key: "ACCEPTED", label: "Agrovet Accepted" },
  { key: "COMPLETED", label: "Fulfilled" },
];

function getStepIndex(status: string): number {
  switch (status) {
    case "SUBMITTED":
    case "UNDER_REVIEW":
      return 0;
    case "APPROVED":
      return 1;
    case "FORWARDED":
    case "PARTIALLY_REVIEWED":
      return 2;
    case "ACCEPTED":
    case "PARTIALLY_ACCEPTED":
      return 3;
    case "PARTIALLY_FULFILLED":
    case "COMPLETED":
      return 4;
    default:
      return -1;
  }
}

function formatStatusLabel(status: string): string {
  return status.replace(/_/g, " ").toLowerCase();
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-KE", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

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

export default function MyRequests() {
  const myRequests = useQuery({
    queryKey: ["my-input-requests"],
    queryFn: async () => (await api.get<InputRequest[]>("/api/farmer/input-requests/mine")).data,
  });

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="font-serif text-3xl text-olive">My input requests</h1>
          <p className="text-sm text-olive/80">Track Ministry approval and Agrovet fulfillment status in real time.</p>
        </div>
        <Link to="/farmer/inputs" className="underline text-sm font-medium text-forest">
          New request
        </Link>
      </div>

      {myRequests.isLoading && <p>Loading your requests…</p>}
      {myRequests.isError && <p role="alert" className="text-terra">{parseError(myRequests.error).message}</p>}
      {myRequests.data?.length === 0 && (
        <p className="rounded-xl border border-line bg-white p-4 text-sm">
          You have not submitted any input requests yet.{" "}
          <Link to="/farmer/inputs" className="underline text-forest">
            Request farm inputs
          </Link>
        </p>
      )}

      <div className="space-y-4">
        {myRequests.data?.map((req) => {
          const reqId = req.requestId ?? (req as unknown as { id: number }).id;
          const activeStep = getStepIndex(req.status);
          const isTerminalNegative = activeStep === -1;

          return (
            <div key={reqId} className="rounded-xl border border-line bg-white p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-medium text-lg">
                  REQ-{String(reqId).padStart(4, "0")} · {formatDate(req.createdAt)}
                </h2>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-medium capitalize ${
                    isTerminalNegative
                      ? "bg-terrabg text-terra"
                      : req.status === "COMPLETED"
                      ? "bg-sage text-forest"
                      : "bg-canvas text-olive border border-line"
                  }`}
                >
                  {formatStatusLabel(req.status)}
                </span>
              </div>

              {isTerminalNegative ? (
                <div className="flex items-center gap-2 rounded-lg bg-terrabg p-3 text-sm text-terra">
                  <XCircle size={16} />
                  <span className="capitalize">Request {formatStatusLabel(req.status)}.</span>
                </div>
              ) : (
                <div className="grid grid-cols-5 gap-2">
                  {PROGRESS_STEPS.map((step, idx) => {
                    const done = idx <= activeStep;
                    return (
                      <div key={step.key} className="space-y-1">
                        <div className={`h-2 rounded-full ${done ? "bg-forest" : "bg-line"}`} />
                        <p className={`text-xs ${done ? "font-medium text-forest" : "text-olive/60"}`}>
                          {step.label}
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="divide-y divide-line border-t border-line pt-2 text-sm">
                {req.items.map((item, idx) => {
                  const itemQty = item.quantity ?? (item as unknown as { requestedQuantity: number }).requestedQuantity;
                  const itemAgrovet = item.agrovetName ?? (item as unknown as { preferredAgrovetName: string }).preferredAgrovetName;
                  return (
                    <div key={idx} className="flex items-center justify-between py-1.5">
                      <div>
                        <span className="font-medium">{item.productName}</span>
                        <span className="text-olive/75"> · {itemAgrovet}</span>
                      </div>
                      <span className="tabular-nums font-medium">
                        {itemQty} × {formatPackUnit(item.unit, item.category)}
                      </span>
                    </div>
                  );
                })}
              </div>

              {req.orders && req.orders.length > 0 && (
                <div className="rounded-lg bg-canvas p-3 space-y-2.5">
                  <p className="text-xs font-medium uppercase tracking-wide text-olive/70">Agrovet orders</p>
                  {req.orders.map((ord) => (
                    <div key={ord.orderId} className="space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                        <div className="flex items-center gap-2">
                          {ord.status === "FULFILLED" ? (
                            <PackageCheck size={16} className="text-forest" />
                          ) : ord.status === "APPROVED" ? (
                            <CheckCircle2 size={16} className="text-forest" />
                          ) : ord.status === "REJECTED" || ord.status === "CANCELED" ? (
                            <XCircle size={16} className="text-terra" />
                          ) : (
                            <Clock size={16} className="text-olive/70" />
                          )}
                          <span className="font-medium">{ord.agrovetName}</span>
                          {ord.cancellationReason && (
                            <span className="text-xs text-terra">({ord.cancellationReason})</span>
                          )}
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="tabular-nums font-medium">{KES.format(ord.totalAmount)}</span>
                          <span className="text-xs capitalize text-olive/80">{formatStatusLabel(ord.status)}</span>
                        </div>
                      </div>

                      {/* <--- ADDED: Collection alert banner when Agrovet approves the order */}
                      {ord.status === "APPROVED" && (
                        <p className="rounded-lg bg-sage/80 px-3 py-1.5 text-xs font-medium text-forest">
                          Ready for collection — visit {ord.agrovetName} with your National ID to pick up your inputs.
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}