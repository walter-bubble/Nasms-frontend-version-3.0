import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, parseError, type AgrovetProduct } from "../../api";
import { Badge, KES, btnCls, inputCls, pretty } from "../../ui";
import { CATS } from "../AgrovetApply";

const schema = z.object({
  productName: z.string().min(2, "Required").max(150),
  category: z.string().min(1, "Choose a category"),
  brand: z.string().max(100).optional(),
  description: z.string().max(1000).optional(),
  quantityAvailable: z.coerce.number().positive("Must be above 0"),
  price: z.coerce.number().positive("Must be above 0"),
  unit: z.string().min(1, "Required").max(20),
});

type F = z.infer<typeof schema>;

const EMPTY = {
  productName: "",
  category: "",
  brand: "",
  description: "",
  quantityAvailable: undefined,
  price: undefined,
  unit: "",
};

// <--- ADDED: formats numeric pack sizes like "50" -> "50 kg" or "2" -> "2 litres"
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

export default function Products() {
  const qc = useQueryClient();
  const [editing, setEditing] = useState<number | null>(null);

  const q = useQuery({
    queryKey: ["ag-products"],
    queryFn: async () => (await api.get<AgrovetProduct[]>("/api/agrovet-product/my-products")).data,
  });

  const { register, handleSubmit, reset, setError, formState: { errors } } = useForm<F>({
    resolver: zodResolver(schema),
  });

  const refresh = () => qc.invalidateQueries({ queryKey: ["ag-products"] });

  const save = useMutation({
    mutationFn: (v: F) => (editing ? api.put(`/api/agrovet-product/${editing}`, v) : api.post("/api/agrovet-product", v)),
    onSuccess: () => {
      reset(EMPTY as never);
      setEditing(null);
      refresh();
    },
    onError: (e) => Object.entries(parseError(e).fields).forEach(([k, m]) => setError(k as keyof F, { message: m })),
  });

  const off = useMutation({
    mutationFn: (id: number) => api.patch(`/api/agrovet-product/${id}/deactivate`),
    onSuccess: refresh,
  });

  const f = (k: keyof F, l: string, t = "text", placeholder?: string) => (
    <label className="block">
      {l}
      <input className={inputCls} type={t} step="any" placeholder={placeholder} {...register(k)} />
      {errors[k] && <span className="text-terra text-sm">{errors[k]!.message}</span>}
    </label>
  );

  return (
    <section className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl text-olive">My products</h1>
        <p className="text-sm text-olive/80">Manage your catalogue, package sizes, pricing, and available stock.</p>
      </div>

      {/* Add / Edit Product Form */}
      <form onSubmit={handleSubmit((v) => save.mutate(v))} className="rounded-2xl border border-line bg-sand p-4 grid gap-3 sm:grid-cols-2">
        <h2 className="font-serif text-xl text-olive sm:col-span-2">{editing ? "Edit product" : "Add a product"}</h2>

        {f("productName", "Product name", "text", "e.g. DAP Planting Fertilizer")}

        <label className="block">
          Category
          <select className={inputCls} defaultValue="" {...register("category")}>
            <option value="" disabled>Select…</option>
            {CATS.map((c) => (
              <option key={c} value={c}>{pretty(c)}</option>
            ))}
          </select>
          {errors.category && <span className="text-terra text-sm">{errors.category.message}</span>}
        </label>

        {f("brand", "Brand (optional)", "text", "e.g. Yara, Kenya Seed")}
        {f("unit", "Package size / unit", "text", "e.g. 50 kg, 2 litres, 1 bag")}
        {f("quantityAvailable", "Packs in stock", "number", "e.g. 500")}
        {f("price", "Price per pack (KES)", "number", "e.g. 2500")}

        <div className="sm:col-span-2">
          {f("description", "Description (optional)", "text", "e.g. Suitable for maize & bean planting")}
        </div>

        {save.isError && <p role="alert" className="text-terra sm:col-span-2">{parseError(save.error).message}</p>}

        <div className="sm:col-span-2 flex gap-3">
          <button disabled={save.isPending} className={btnCls}>
            {editing ? "Save changes" : "Add product"}
          </button>
          {editing && (
            <button
              type="button"
              className="underline"
              onClick={() => {
                setEditing(null);
                reset(EMPTY as never);
              }}
            >
              Cancel
            </button>
          )}
        </div>
      </form>

      {off.isError && <p role="alert" className="text-terra">{parseError(off.error).message}</p>}
      {q.isLoading && <p>Loading…</p>}
      {q.data?.length === 0 && <p>You haven't added any products yet.</p>}

      {/* Clean Product Inventory Table */}
      {!!q.data?.length && (
        <div className="overflow-x-auto rounded-2xl border border-line bg-white">
          <table className="w-full min-w-[44rem] text-left tabular-nums">
            <thead>
              <tr className="border-b border-line bg-sand/60 text-xs uppercase tracking-wide text-olive/75">
                <th className="py-3 px-4">Product &amp; brand</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Price / pack</th>
                <th className="py-3 px-4">In stock</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line/60 text-sm">
              {q.data.map((p) => {
                const packLabel = formatPackUnit(p.unit, p.category);
                return (
                  <tr key={p.id} className={p.active ? "hover:bg-canvas/70" : "opacity-60 bg-canvas/40"}>
                    <td className="py-3 px-4">
                      <p className="font-medium text-ink">{p.productName}</p>
                      {p.brand && <p className="text-xs text-olive/75">{p.brand}</p>}
                      {p.description && <p className="text-xs text-olive/65 line-clamp-1 mt-0.5">{p.description}</p>}
                    </td>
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
                    <td className="py-3 px-4 text-right space-x-3 whitespace-nowrap">
                      <button
                        type="button"
                        className="underline font-medium text-forest"
                        onClick={() => {
                          setEditing(p.id);
                          reset({
                            productName: p.productName,
                            category: p.category,
                            brand: p.brand ?? "",
                            description: p.description ?? "",
                            quantityAvailable: p.quantityAvailable,
                            price: p.price,
                            unit: p.unit,
                          });
                          window.scrollTo({ top: 0, behavior: "smooth" });
                        }}
                      >
                        Edit
                      </button>
                      {p.active && (
                        <button
                          type="button"
                          className="underline text-terra"
                          disabled={off.isPending}
                          onClick={() =>
                            confirm(`Deactivate ${p.productName}? Farmers will no longer see it.`) && off.mutate(p.id)
                          }
                        >
                          Deactivate
                        </button>
                      )}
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