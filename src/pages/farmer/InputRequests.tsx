import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { Search, Send } from "lucide-react";
import { api, parseError, type Product } from "../../api";
import { inputCls, btnCls, KES } from "../../ui";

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

export default function InputRequests() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [qty, setQty] = useState<Record<number, string>>({});

  const cat = useQuery({
    queryKey: ["catalogue", search],
    queryFn: async () =>
      (await api.get<Product[]>("/api/farmer/input-catalogue", { params: { search: search || undefined } })).data,
  });

  const chosen = (cat.data ?? []).filter((p) => Number(qty[p.id]) > 0);

  const send = useMutation({
    mutationFn: () =>
      api.post("/api/farmer/input-requests", {
        items: chosen.map((p) => ({
          agrovetProductId: p.id,
          quantity: Number(qty[p.id]),
          preferredAgrovetId: p.agrovetId,
        })),
      }),
    onSuccess: () => {
      setQty({});
      queryClient.invalidateQueries({ queryKey: ["catalogue"] });
      queryClient.invalidateQueries({ queryKey: ["my-input-requests"] });
    },
  });

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="font-serif text-3xl text-olive">Request farm inputs</h1>
          <p>Choose products and quantities. The Ministry reviews your request and forwards it to the agrovets.</p>
        </div>
        <Link to="/farmer/requests" className="underline text-sm font-medium text-forest">
          Track my requests
        </Link>
      </div>

      <div className="relative max-w-md">
        <Search className="absolute left-3 top-2.5 text-olive/60" size={18} />
        <input
          className={`${inputCls} pl-10`}
          placeholder="Search products"
          aria-label="Search products"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {send.isSuccess && (
        <p role="status" className="rounded-lg bg-sage p-3">
          Request submitted.{" "}
          <Link to="/farmer/requests" className="underline font-medium text-forest">
            Track progress in My requests
          </Link>
        </p>
      )}
      {send.isError && (
        <p role="alert" className="rounded-lg bg-terrabg text-terra p-3">
          {parseError(send.error).message}
        </p>
      )}
      {cat.isLoading && <p>Loading catalogue…</p>}
      {cat.isError && <p role="alert" className="text-terra">{parseError(cat.error).message}</p>}
      {cat.data?.length === 0 && <p>No products match your search.</p>}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {cat.data?.map((p) => {
          const packLabel = formatPackUnit(p.unit, p.category);
          const categoryLabel = p.category ? p.category.replace(/_/g, " ").toLowerCase() : "Farm input";

          return (
            <div key={p.id} className="rounded-xl border border-line bg-white p-4 flex flex-col justify-between space-y-3">
              <div className="space-y-1.5">
                <div className="flex items-start justify-between gap-2">
                  <p className="font-serif text-lg font-medium text-olive leading-snug">{p.agrovetName}</p>
                  <span className="shrink-0 rounded-full bg-sage px-2.5 py-0.5 text-xs font-medium capitalize text-forest">
                    {categoryLabel}
                  </span>
                </div>
                <p className="text-sm font-medium text-ink">
                  {p.brand ? `${p.brand} · ${p.productName}` : p.productName}
                </p>
                {p.description && <p className="text-xs text-olive/80 line-clamp-2">{p.description}</p>}
              </div>

              <div className="space-y-2.5 border-t border-line pt-2.5">
                <p className="tabular-nums font-semibold text-forest">
                  {KES.format(p.price)} <span className="text-xs font-normal text-olive/75">/ {packLabel}</span>
                </p>
                <label className="block text-sm">
                  Quantity ({packLabel})
                  <input
                    className={inputCls}
                    type="number"
                    min="0"
                    step="1"
                    placeholder="0"
                    value={qty[p.id] ?? ""}
                    onChange={(e) => setQty({ ...qty, [p.id]: e.target.value })}
                  />
                </label>
              </div>
            </div>
          );
        })}
      </div>

      <div className="sticky bottom-0 bg-canvas/95 border-t border-line py-3 flex items-center justify-between">
        <p className="tabular-nums">
          {chosen.length} product{chosen.length === 1 ? "" : "s"} selected
        </p>
        <button disabled={!chosen.length || send.isPending} onClick={() => send.mutate()} className={`${btnCls} flex items-center gap-2`}>
          <Send size={16} />
          Submit request
        </button>
      </div>
    </section>
  );
}