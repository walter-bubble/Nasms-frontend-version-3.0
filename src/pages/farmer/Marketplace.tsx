import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ShoppingBag, Store, Smartphone } from "lucide-react";
import { api, parseError, type MarketProduct } from "../../api";
import { useAuth } from "../../auth";
import { Badge, KES, btnCls, inputCls } from "../../ui";

const schema = z.object({
  productName: z.string().min(2, "Required"),
  description: z.string().min(3, "Required"),
  price: z.coerce.number().min(0.01, "Must be above 0"),
  quantityAvailable: z.coerce.number().min(0.001, "Must be above 0"),
});

type F = z.infer<typeof schema>;

type ProductItem = MarketProduct & {
  farmerId?: number;
  farmerName?: string;
  sellerName?: string;
  county?: string;
  unit?: string;
};

export default function Marketplace() {
  const { user } = useAuth();
  const qc = useQueryClient();

  const [tab, setTab] = useState<"all" | "mine">("all");
  const [editing, setEditing] = useState<number | null>(null);
  const [buying, setBuying] = useState<ProductItem | null>(null);
  const [buyQty, setBuyQty] = useState("1");
  const [buyPhone, setBuyPhone] = useState("");

  const q = useQuery({
    queryKey: ["market", tab],
    queryFn: async () =>
      (await api.get<ProductItem[]>(tab === "all" ? "/api/marketplace/products" : "/api/marketplace/products/mine")).data,
  });

  const mineQuery = useQuery({
    queryKey: ["market", "mine"],
    queryFn: async () => (await api.get<ProductItem[]>("/api/marketplace/products/mine")).data,
  });

  const myIds = new Set((mineQuery.data ?? []).map((item) => item.id));

  const { register, handleSubmit, reset, setError, formState: { errors } } = useForm<F>({
    resolver: zodResolver(schema),
  });

  const refresh = () => qc.invalidateQueries({ queryKey: ["market"] });

  const save = useMutation({
    mutationFn: (v: F) =>
      editing ? api.put(`/api/marketplace/products/${editing}`, v) : api.post("/api/marketplace/products", v),
    onSuccess: () => {
      reset({ productName: "", description: "", price: undefined, quantityAvailable: undefined });
      setEditing(null);
      refresh();
    },
    onError: (e) => Object.entries(parseError(e).fields).forEach(([k, m]) => setError(k as keyof F, { message: m })),
  });

  const del = useMutation({
    mutationFn: (id: number) => api.delete(`/api/marketplace/products/${id}`),
    onSuccess: refresh,
  });

  const buy = useMutation({
    mutationFn: () =>
      api.post("/api/marketplace/orders", {
        productId: buying!.id,
        quantity: Number(buyQty),
        phoneNumber: buyPhone.replace(/[\s+-]/g, "").replace(/^0/, "254"),
      }),
    onSuccess: () => {
      setBuying(null);
      setBuyQty("1");
      refresh();
    },
  });

  const err = save.error ?? del.error;

  const field = (k: keyof F, label: string, type = "text") => (
    <label className="block">
      {label}
      <input className={inputCls} type={type} step="any" {...register(k)} />
      {errors[k] && <span className="text-terra text-sm">{errors[k]!.message}</span>}
    </label>
  );

  return (
    <section className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl text-olive">Harvest marketplace</h1>
        <p className="text-sm text-olive/80">
          {tab === "all"
            ? "Buy fresh produce directly from verified farmers."
            : "Publish and manage your own harvest stock for buyers."}
        </p>
      </div>

      {/* Mode Switcher */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setTab("all")}
          className={`flex items-center gap-2 rounded-full px-4 py-1.5 text-sm font-medium ${
            tab === "all" ? "bg-olive text-canvas" : "bg-sage text-olive"
          }`}
        >
          <ShoppingBag size={16} />
          Browse produce to buy
        </button>
        <button
          type="button"
          onClick={() => setTab("mine")}
          className={`flex items-center gap-2 rounded-full px-4 py-1.5 text-sm font-medium ${
            tab === "mine" ? "bg-olive text-canvas" : "bg-sage text-olive"
          }`}
        >
          <Store size={16} />
          My listings for sale ({mineQuery.data?.length ?? 0})
        </button>
      </div>

      {err && <p role="alert" className="rounded-lg bg-terrabg text-terra p-3">{parseError(err).message}</p>}
      {buy.isSuccess && (
        <p role="status" className="rounded-lg bg-sage p-3">
          Order placed. Check your phone for the M-Pesa payment prompt.
        </p>
      )}

      {/* Seller Form (Only visible under "My listings for sale") */}
      {tab === "mine" && (
        <form onSubmit={handleSubmit((v) => save.mutate(v))} className="rounded-2xl border border-line bg-sand p-4 grid gap-3 sm:grid-cols-2">
          <h2 className="font-serif text-xl text-olive sm:col-span-2">
            {editing ? "Edit listing" : "List produce for sale"}
          </h2>
          {field("productName", "Produce")}
          {field("description", "Description")}
          {field("price", "Unit price (KES / kg)", "number")}
          {field("quantityAvailable", "Available stock (kg)", "number")}
          <div className="sm:col-span-2 flex gap-3">
            <button disabled={save.isPending} className={btnCls}>
              {editing ? "Save changes" : "Publish listing"}
            </button>
            {editing && (
              <button
                type="button"
                className="underline"
                onClick={() => {
                  setEditing(null);
                  reset({ productName: "", description: "", price: undefined, quantityAvailable: undefined });
                }}
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      )}

      {q.isLoading && <p>Loading…</p>}
      {q.isError && <p role="alert" className="text-terra">{parseError(q.error).message}</p>}
      {q.data?.length === 0 && (
        <p>{tab === "all" ? "Nothing is listed for sale yet." : "You haven't listed any produce yet."}</p>
      )}

      {/* Produce Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {q.data?.map((p) => {
          const isMine = tab === "mine" || myIds.has(p.id) || (user?.farmerId != null && p.farmerId === user.farmerId);
          const seller = p.farmerName ?? p.sellerName;
          const unit = p.unit ?? "kg";

          return (
            <div
              key={p.id}
              className={`rounded-2xl border p-4 flex flex-col justify-between space-y-3 ${
                tab === "mine" ? "border-olive/30 bg-sand/40" : "border-line bg-white"
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-serif text-xl text-olive">{p.productName}</p>
                    {tab === "all" && (
                      <p className="text-xs text-olive/70">
                        {isMine ? "Listed by you" : `Seller: ${seller ?? "Verified farmer"}${p.county ? ` · ${p.county}` : ""}`}
                      </p>
                    )}
                  </div>
                  <Badge status={p.status} />
                </div>
                <p className="text-sm my-2 text-olive/90">{p.description}</p>
              </div>

              <div className="space-y-3 border-t border-line pt-3">
                <div className="flex items-baseline justify-between tabular-nums">
                  <span className="font-semibold text-forest">
                    {KES.format(p.price)} <span className="text-xs font-normal text-olive/75">/ {unit}</span>
                  </span>
                  <span className="text-sm text-olive/80">
                    {p.quantityAvailable} {unit} in stock
                  </span>
                </div>

                {tab === "mine" ? (
                  <div className="flex gap-4 text-sm">
                    <button
                      type="button"
                      className="underline font-medium text-forest"
                      onClick={() => {
                        setEditing(p.id);
                        reset({
                          productName: p.productName,
                          description: p.description,
                          price: p.price,
                          quantityAvailable: p.quantityAvailable,
                        });
                        window.scrollTo({ top: 0, behavior: "smooth" });
                      }}
                    >
                      Edit listing
                    </button>
                    <button
                      type="button"
                      className="underline text-terra"
                      disabled={del.isPending}
                      onClick={() => confirm("Delete this listing?") && del.mutate(p.id)}
                    >
                      Delete
                    </button>
                  </div>
                ) : isMine ? (
                  <p className="text-xs text-olive/70 italic">
                    Your listing — switch to &ldquo;My listings for sale&rdquo; to edit.
                  </p>
                ) : (
                  <button
                    type="button"
                    disabled={p.quantityAvailable <= 0 || p.status !== "ACTIVE"}
                    onClick={() => {
                      buy.reset();
                      setBuyQty("1");
                      setBuying(p);
                    }}
                    className={`${btnCls} w-full text-sm`}
                  >
                    Buy produce
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
      {buying && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="buy-produce-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        >
          <div className="w-full max-w-md rounded-2xl border border-line bg-canvas p-6 shadow-xl space-y-4">
            <h2 id="buy-produce-title" className="font-serif text-2xl text-olive">
              Buy {buying.productName}
            </h2>
            <p className="text-sm text-olive/80">
              Unit price:{" "}
              <strong>
                {KES.format(buying.price)} / {buying.unit ?? "kg"}
              </strong>{" "}
              ({buying.quantityAvailable} {buying.unit ?? "kg"} available)
            </p>

            {buy.isError && (
              <p role="alert" className="rounded-lg bg-terrabg text-terra p-3 text-sm">
                {parseError(buy.error).message}
              </p>
            )}

            <label className="block text-sm">
              Quantity ({buying.unit ?? "kg"})
              <input
                className={inputCls}
                type="number"
                min="0.1"
                step="any"
                max={buying.quantityAvailable}
                value={buyQty}
                onChange={(e) => setBuyQty(e.target.value)}
              />
            </label>

            <label className="block text-sm">
              M-Pesa phone number
              <input
                className={inputCls}
                inputMode="tel"
                placeholder="0712 345 678"
                value={buyPhone}
                onChange={(e) => setBuyPhone(e.target.value)}
              />
            </label>

            <p className="text-sm tabular-nums font-medium text-forest">
              Total payable: {KES.format((Number(buyQty) || 0) * buying.price)}
            </p>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                disabled={buy.isPending}
                onClick={() => setBuying(null)}
                className="rounded-lg border border-line bg-white px-4 py-2 text-sm font-medium text-olive hover:bg-sand"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={
                  buy.isPending ||
                  Number(buyQty) <= 0 ||
                  Number(buyQty) > buying.quantityAvailable ||
                  !buyPhone.trim()
                }
                onClick={() => buy.mutate()}
                className={`${btnCls} flex items-center gap-2`}
              >
                <Smartphone size={16} />
                {buy.isPending ? "Sending prompt…" : "Pay with M-Pesa"}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}