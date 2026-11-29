import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";
import { api, parseError, type Product } from "../../api";
import { Badge, KES, inputCls, pretty } from "../../ui";

type P = Product & { active: boolean };

function formatPackUnit(unit: string, category?: string): string {
  const raw = String(unit ?? "").trim();
  if (!raw) return "unit";
  if (/[a-zA-Z]/.test(raw)) return raw;

  const cat = (category ?? "").toUpperCase();
  if (cat.includes("PESTICIDE") || cat.includes("HERBICIDE") || cat.includes("FUNGICIDE")) {
    return `${raw} ${Number(raw) === 1 ? "litre" : "litres"}`;
  }
  return `${raw} kg`;
}

export default function AllProducts() {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("ALL");

  const q = useQuery({
    queryKey: ["ag-all"],
    queryFn: async () => (await api.get<P[]>("/api/agrovet-product/admin/all")).data,
  });

  const products = q.data ?? [];
  const categories = ["ALL", ...Array.from(new Set(products.map((p) => p.category)))];

  const filtered = products.filter((p) => {
    const matchesCategory = category === "ALL" || p.category === category;
    const term = search.trim().toLowerCase();
    const matchesSearch =
      !term ||
      [p.productName, p.agrovetName, p.brand ?? "", p.description ?? "", pretty(p.category)].some((field) =>
        field.toLowerCase().includes(term)
      );
    return matchesCategory && matchesSearch;
  });

  return (
    <section className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl text-olive">Agrovet products</h1>
        <p className="text-sm text-olive/80">
          Monitor verified agrovet inventory, package sizes, pricing, and stock availability nationwide.
        </p>
      </div>

      {/* Filter Bar */}
      {products.length > 0 && (
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[15rem] max-w-md">
            <Search className="absolute left-3 top-2.5 text-olive/60" size={18} />
            <input
              className={`${inputCls} pl-10`}
              placeholder="Search by product, brand, or agrovet…"
              aria-label="Search agrovet products"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select
            aria-label="Filter by category"
            className={`${inputCls} w-auto min-w-[11rem] capitalize`}
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat === "ALL" ? "All categories" : pretty(cat)}
              </option>
            ))}
          </select>
        </div>
      )}

      {q.isLoading && <p>Loading…</p>}
      {q.isError && (
        <p role="alert" className="text-terra">
          {parseError(q.error).message}
        </p>
      )}
      {q.data?.length === 0 && <p>No products have been added yet.</p>}
      {products.length > 0 && filtered.length === 0 && (
        <p className="text-sm text-olive/80">No products match your current filter.</p>
      )}

      {/* Clean Framed Inventory Table */}
      {filtered.length > 0 && (
        <div className="overflow-x-auto rounded-2xl border border-line bg-white">
          <table className="w-full min-w-[44rem] text-left tabular-nums">
            <thead>
              <tr className="border-b border-line bg-sand/60 text-xs uppercase tracking-wide text-olive/75">
                <th className="py-3 px-4">Product &amp; brand</th>
                <th className="py-3 px-4">Agrovet</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Price / pack</th>
                <th className="py-3 px-4">In stock</th>
                <th className="py-3 px-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line/60 text-sm">
              {filtered.map((p) => {
                const packLabel = formatPackUnit(p.unit, p.category);
                return (
                  <tr key={p.id} className={p.active ? "hover:bg-canvas/70" : "opacity-60 bg-canvas/40"}>
                    <td className="py-3 px-4">
                      <p className="font-medium text-ink">{p.productName}</p>
                      {p.brand && <p className="text-xs text-olive/75">{p.brand}</p>}
                      {p.description && <p className="text-xs text-olive/65 line-clamp-1 mt-0.5">{p.description}</p>}
                    </td>
                    <td className="py-3 px-4 font-medium text-olive">{p.agrovetName}</td>
                    <td className="py-3 px-4 capitalize">{pretty(p.category)}</td>
                    <td className="py-3 px-4 font-medium text-forest">
                      {KES.format(p.price)} <span className="text-xs font-normal text-olive/75">/ {packLabel}</span>
                    </td>
                    <td className="py-3 px-4">
                      <span className="font-medium">{p.quantityAvailable}</span>{" "}
                      <span className="text-xs text-olive/75">× {packLabel}</span>
                    </td>
                    <td className="py-3 px-4">
                      <Badge status={p.active ? p.stockStatus : "INACTIVE"} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}