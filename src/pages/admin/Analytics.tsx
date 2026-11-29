import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { api, parseError, type GraphPoint, type Season, type SeasonCompare, type SeasonStats } from "../../api";
import { KES, inputCls, pretty } from "../../ui";

const nf = new Intl.NumberFormat("en-KE");
const pct = (n: number) => `${n > 0 ? "+" : ""}${n.toFixed(1)}%`;

function Chart({ data, money }: { data: { name: string; value: number }[]; money?: boolean }) {
  return (
    <div className="h-64">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data}>
          <CartesianGrid stroke="#E6DFD5" vertical={false} />
          <XAxis dataKey="name" tick={{ fill: "#2C3628", fontSize: 12 }} />
          <YAxis tick={{ fill: "#2C3628", fontSize: 12 }} tickFormatter={(v: number) => nf.format(v)} width={70} />
          <Tooltip formatter={(v: number) => (money ? KES.format(v) : nf.format(v))} />
          <Bar dataKey="value" fill="#14452B" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export default function Analytics() {
  const seasons = useQuery({ queryKey: ["seasons"], queryFn: async () => (await api.get<Season[]>("/api/seasons")).data });
  const [sid, setSid] = useState(""),
    [a, setA] = useState(""),
    [b, setB] = useState("");

  useEffect(() => {
    const s = seasons.data;
    if (s?.length && !sid) setSid(String(s[0].id));
  }, [seasons.data, sid]);

  const stats = useQuery({
    queryKey: ["an-season", sid],
    enabled: !!sid,
    queryFn: async () => (await api.get<SeasonStats>(`/api/admin/analytics/season/${sid}`)).data,
  });

  const graph = useQuery({
    queryKey: ["an-graph"],
    queryFn: async () => (await api.get<GraphPoint[]>("/api/admin/analytics/graph")).data,
  });

  const same = a === b;
  const cmp = useQuery({
    queryKey: ["an-cmp", a, b],
    enabled: !!a && !!b && !same,
    queryFn: async () =>
      (await api.get<SeasonCompare>("/api/admin/analytics/compare", { params: { season1: a, season2: b } })).data,
  });

  const metrics = [...new Set((graph.data ?? []).map((g) => g.metricType))];

  const picker = (v: string, set: (s: string) => void, label: string) => (
    <label className="block">
      {label}
      <select className={inputCls} value={v} onChange={(e) => set(e.target.value)}>
        <option value="">Select…</option>
        {seasons.data?.map((s) => (
          <option key={s.id} value={s.id}>
            {s.seasonName}
          </option>
        ))}
      </select>
    </label>
  );

  const s = stats.data;
  const kpi: [string, string][] = s
    ? [
        ["Farmers", nf.format(s.totalFarmers)],
        ["Loans", nf.format(s.totalLoans)],
        ["Approved loans", nf.format(s.approvedLoans)],
        ["Canceled loans", nf.format(s.rejectedLoans)], // <--- CHANGED: renamed "Rejected loans" to "Canceled loans"
        ["Loan amount issued", KES.format(s.totalLoanAmount)],
        ["Support funds", KES.format(s.totalSupportFunds)],
        ["Sales", KES.format(s.totalSales)],
        ["Remaining budget", KES.format(s.remainingBudget)],
      ]
    : [];

  return (
    <section className="space-y-10">
      <h1 className="font-serif text-3xl text-olive">Analytics</h1>
      {(seasons.isError || graph.isError) && (
        <p role="alert" className="text-terra">
          {parseError(seasons.error ?? graph.error).message}
        </p>
      )}
      {seasons.data?.length === 0 && <p>Create a season to see analytics.</p>}

      <div className="space-y-4">
        <div className="max-w-xs">{picker(sid, setSid, "Season")}</div>
        {stats.isError && (
          <p role="alert" className="text-terra">
            {parseError(stats.error).message}
          </p>
        )}
        {s && (
          <>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {kpi.map(([l, v]) => (
                <div key={l} className="rounded-2xl bg-sand border border-line p-4">
                  <p className="text-sm">{l}</p>
                  <p className="font-serif text-2xl text-olive tabular-nums">{v}</p>
                </div>
              ))}
            </div>
            <div className="rounded-2xl bg-olive text-canvas p-4 max-w-md">
              <p className="text-sm text-[#BDD3C5]">Loan utilisation</p>
              <p className="font-serif text-3xl tabular-nums">{s.loanUtilizationRate.toFixed(1)}%</p>
              <div className="mt-2 h-2 rounded bg-white/20">
                <div
                  className="h-2 rounded bg-gold"
                  style={{ width: `${Math.min(100, Math.max(0, s.loanUtilizationRate))}%` }}
                />
              </div>
            </div>
          </>
        )}
      </div>

      <div className="space-y-4">
        <h2 className="font-serif text-2xl text-olive">Across seasons</h2>
        {graph.data?.length === 0 && <p>No season data to chart yet.</p>}
        <div className="grid gap-6 lg:grid-cols-2">
          {metrics.map((m) => (
            <div key={m} className="rounded-2xl border border-line bg-white p-4">
              <h3 className="font-medium mb-2 capitalize">{pretty(m)}</h3>
              <Chart
                money={/SALES|AMOUNT|FUND|LOANS/.test(m)} // <--- CHANGED: formats LOANS chart tooltip in KES currency
                data={graph.data!.filter((g) => g.metricType === m).map((g) => ({ name: g.seasonName, value: g.value }))}
              />
            </div>
          ))}
        </div>
      </div>

      <div className="space-y-4">
        <h2 className="font-serif text-2xl text-olive">Compare two seasons</h2>
        <div className="grid gap-4 sm:grid-cols-2 max-w-xl">
          {picker(a, setA, "First season")}
          {picker(b, setB, "Second season")}
        </div>
        {a && b && same && <p>Choose two different seasons.</p>}
        {cmp.isError && (
          <p role="alert" className="text-terra">
            {parseError(cmp.error).message}
          </p>
        )}
        {cmp.data && (
          <div className="grid gap-4 md:grid-cols-3">
            {(
              [
                ["Sales", cmp.data.season1Sales, cmp.data.season2Sales, cmp.data.salesGrowthPercentage, true],
                ["Farmers", cmp.data.season1Farmers, cmp.data.season2Farmers, cmp.data.farmersGrowthPercentage, false],
                ["Loans", cmp.data.season1Loans, cmp.data.season2Loans, cmp.data.loansGrowthPercentage, false],
              ] as const
            ).map(([l, x, y, g, money]) => (
              <div key={l} className="rounded-2xl border border-line bg-white p-4">
                <div className="flex justify-between">
                  <h3 className="font-medium">{l}</h3>
                  <span className={`tabular-nums ${g >= 0 ? "text-forest" : "text-terra"}`}>{pct(g)}</span>
                </div>
                <Chart
                  money={money}
                  data={[
                    { name: cmp.data.season1, value: x },
                    { name: cmp.data.season2, value: y },
                  ]}
                />
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}