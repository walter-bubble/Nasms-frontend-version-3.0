import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { api, parseError, type AgrovetEarnings, type AgrovetOrder, type AgrovetProduct } from "../../api";
import { useAuth } from "../../auth";
import { Badge, KES, fmtDate } from "../../ui";

export default function AgrovetDashboard() {
  const { user } = useAuth();
  const orders = useQuery({
    queryKey: ["ag-orders"],
    queryFn: async () => (await api.get<AgrovetOrder[]>("/api/agrovet/orders")).data,
  });
  const products = useQuery({
    queryKey: ["ag-products"],
    queryFn: async () => (await api.get<AgrovetProduct[]>("/api/agrovet-product/my-products")).data,
  });
  // <--- ADDED: fetches earnings & Ministry payout status
  const earnings = useQuery({
    queryKey: ["ag-earnings"],
    queryFn: async () => (await api.get<AgrovetEarnings>("/api/agrovet/orders/earnings")).data,
  });

  const pending = (orders.data ?? []).filter((o) => o.status === "PENDING");
  const toFulfil = (orders.data ?? []).filter((o) => o.status === "APPROVED");
  const low = (products.data ?? []).filter((p) => p.active && /OUT|LOW/.test(p.stockStatus));

  const kpi = [
    ["Orders awaiting review", pending.length],
    ["Approved, ready to fulfil", toFulfil.length],
    ["Products low or out of stock", low.length],
  ];

  const e = earnings.data;

  return (
    <div className="space-y-6 max-w-4xl">
      <h1 className="font-serif text-4xl text-olive">Hello, {user!.userName}!</h1>

      {(orders.isError || products.isError || earnings.isError) && (
        <p role="alert" className="text-terra">
          {parseError(orders.error ?? products.error ?? earnings.error).message}
        </p>
      )}

      {/* <--- ADDED: Ministry Earnings & Payout Summary */}
      {e && (
        <div className="rounded-2xl border border-line bg-white p-5 space-y-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-serif text-xl text-olive">Ministry earnings &amp; payouts</h2>
            <p className="text-xs text-olive/75 tabular-nums">
              {e.fulfilledOrdersCount} fulfilled order{e.fulfilledOrdersCount === 1 ? "" : "s"}
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-3 tabular-nums">
            <div className="rounded-xl bg-canvas border border-line p-3.5">
              <p className="text-xs text-olive/75">Total earned (fulfilled)</p>
              <p className="font-serif text-2xl text-olive">{KES.format(e.totalEarned)}</p>
            </div>
            <div className="rounded-xl bg-sage/70 border border-line p-3.5">
              <p className="text-xs text-forest">Paid by Ministry</p>
              <p className="font-serif text-2xl text-forest">{KES.format(e.totalPaidOut)}</p>
            </div>
            <div className="rounded-xl bg-sand border border-line p-3.5">
              <p className="text-xs text-olive/80">Awaiting Ministry payout</p>
              <p className="font-serif text-2xl text-olive">{KES.format(e.pendingPayout)}</p>
            </div>
          </div>
        </div>
      )}

      {/* Operational KPIs */}
      <div className="grid gap-4 sm:grid-cols-3">
        {kpi.map(([l, v]) => (
          <div key={l as string} className="rounded-2xl bg-sand border border-line p-4">
            <p className="text-sm">{l}</p>
            <p className="font-serif text-3xl text-olive tabular-nums">{v}</p>
          </div>
        ))}
      </div>

      {/* Pending Orders Card */}
      <div className="rounded-2xl bg-olive text-canvas p-6">
        <h2 className="font-serif text-xl mb-3">Orders waiting for you</h2>
        {pending.length === 0 ? (
          <p className="text-[#BDD3C5]">No orders are waiting for review.</p>
        ) : (
          <ul className="divide-y divide-white/15 tabular-nums">
            {pending.slice(0, 5).map((o) => (
              <li key={o.id} className="py-2 flex justify-between gap-3">
                <span>
                  REQ-{String(o.farmerInputRequestId).padStart(4, "0")} · {o.items.length} item
                  {o.items.length === 1 ? "" : "s"} · {fmtDate(o.forwardedAt)}
                </span>
                <span>{KES.format(o.totalAmount)}</span>
              </li>
            ))}
          </ul>
        )}
        <Link to="/agrovet/orders" className="inline-block mt-4 rounded-lg bg-[#E6E4DC] text-olive px-4 py-2 font-medium">
          Open orders
        </Link>
      </div>

      {/* Low Stock Watch */}
      <div>
        <h2 className="font-serif text-xl text-olive mb-2">Stock to watch</h2>
        {low.length === 0 ? (
          <p>All active products are in stock.</p>
        ) : (
          <ul className="divide-y divide-line">
            {low.map((p) => (
              <li key={p.id} className="py-2 flex justify-between">
                <span>{p.productName}</span>
                <span className="tabular-nums">
                  {p.quantityAvailable} {p.unit} <Badge status={p.stockStatus} />
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}