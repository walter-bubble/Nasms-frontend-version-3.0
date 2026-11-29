import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, parseError, type Farmer } from "../../api";
import { Badge, inputCls } from "../../ui"; // <--- CHANGED: imported Badge for ACTIVE / INACTIVE status

export default function Farmers() {
  const qc = useQueryClient();
  const [term, setTerm] = useState("");

  const q = useQuery({
    queryKey: ["farmers"],
    queryFn: async () => (await api.get<Farmer[]>("/api/farmers")).data,
  });

  // <--- CHANGED: replaced hard-delete mutation with soft deactivate / reactivate endpoints
  const toggleStatus = useMutation({
    mutationFn: (v: { id: number; verb: "deactivate" | "reactivate" }) =>
      api.put(`/api/farmers/${v.id}/${v.verb}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["farmers"] }),
  });

  const t = term.toLowerCase();
  const rows = (q.data ?? []).filter(
    (f) => !t || [f.name, f.county, f.email, String(f.nationalId)].some((x) => x?.toLowerCase().includes(t))
  );

  return (
    <section className="space-y-4">
      <div>
        <h1 className="font-serif text-3xl text-olive mb-1">Registered farmers</h1>
        <p className="text-sm text-olive/80">
          Deactivated farmers cannot sign in until reactivated, while their loan and repayment history stays preserved.
        </p>
      </div>

      <input
        className={`${inputCls} max-w-md`}
        placeholder="Search by name, county, email or National ID"
        aria-label="Search farmers"
        value={term}
        onChange={(e) => setTerm(e.target.value)}
      />

      {q.isLoading && <p>Loading…</p>}
      {q.isError && <p role="alert" className="text-terra">{parseError(q.error).message}</p>}
      {toggleStatus.isError && (
        <p role="alert" className="rounded-lg bg-terrabg text-terra p-3">
          {parseError(toggleStatus.error).message}
        </p>
      )}
      {q.isSuccess && rows.length === 0 && <p>No farmers found.</p>}

      {rows.length > 0 && (
        <div className="overflow-x-auto rounded-2xl border border-line bg-white">
          <table className="w-full min-w-[44rem] text-left tabular-nums">
            <thead>
              <tr className="border-b border-line bg-sand/60 text-xs uppercase tracking-wide text-olive/75">
                <th className="py-3 px-4">Farmer</th>
                <th className="py-3 px-4">National ID</th>
                <th className="py-3 px-4">County</th>
                <th className="py-3 px-4">Farm size</th>
                <th className="py-3 px-4">Contact</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line/60 text-sm">
              {rows.map((f) => {
                const isActive = f.active !== false;
                return (
                  <tr key={f.id} className={isActive ? "hover:bg-canvas/70" : "opacity-65 bg-canvas/40"}>
                    <td className="py-3 px-4">
                      <p className="font-medium text-ink">{f.name}</p>
                      <p className="text-xs text-olive/75">@{f.userName}</p>
                    </td>
                    <td className="py-3 px-4">{f.nationalId}</td>
                    <td className="py-3 px-4">{f.county}</td>
                    <td className="py-3 px-4">{f.farmSize} acres</td>
                    <td className="py-3 px-4">
                      <p>{f.phoneNumber}</p>
                      <p className="text-xs text-olive/75">{f.email}</p>
                    </td>
                    <td className="py-3 px-4">
                      <Badge status={isActive ? "ACTIVE" : "INACTIVE"} />
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        disabled={toggleStatus.isPending}
                        onClick={() => {
                          const msg = isActive
                            ? `Deactivate ${f.name}? They won't be able to sign in until reactivated.`
                            : `Reactivate ${f.name}'s account?`;
                          if (confirm(msg)) {
                            toggleStatus.mutate({
                              id: f.id,
                              verb: isActive ? "deactivate" : "reactivate",
                            });
                          }
                        }}
                        className={`rounded-lg px-3 py-1.5 text-xs font-medium border disabled:opacity-60 ${
                          isActive
                            ? "border-terra text-terra hover:bg-terrabg/50"
                            : "border-forest text-forest hover:bg-sage"
                        }`}
                      >
                        {isActive ? "Deactivate" : "Reactivate"}
                      </button>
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