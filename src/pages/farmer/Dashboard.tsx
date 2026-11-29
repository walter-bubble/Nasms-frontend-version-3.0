import { Link } from "react-router-dom";
import { useState } from "react";
import { CalendarClock, CircleCheck, ClipboardList, Landmark, Search, Wheat, Smartphone } from "lucide-react";
import { useAuth } from "../../auth";
import { useLoans, NidPrompt } from "../../hooks";
import { Badge, KES, fmtDate } from "../../ui";

export default function Dashboard() {
  const { user } = useAuth();
  const { nid, loans, setNid } = useLoans();
  const [term, setTerm] = useState("");
  const has = (...f: string[]) => f.some((x) => x.toLowerCase().includes(term.toLowerCase()));

  const open = loans.filter((l) => ["ACTIVE", "APPROVED", "OVERDUE"].includes(l.status));
  const owed = open.reduce((s, l) => s + l.remainingBalance, 0);
  const next = [...open].sort((a, b) => +new Date(a.dueDate) - +new Date(b.dueDate))[0];
  const settled = loans.filter((l) => l.status !== "CANCELED");
  const pct = settled.length
    ? Math.round((settled.filter((l) => l.status === "COMPLETED").length / settled.length) * 100)
    : null;

  const kpi = [
    ["Open loans", String(open.length)],
    ["Outstanding on open loans", KES.format(owed)],
    ["Next due date", next ? fmtDate(next.dueDate) : "None"],
  ];

  return (
    <div className="grid gap-8 xl:grid-cols-[1fr_17rem]">
      <div className="space-y-6">
        <h1 className="font-serif text-3xl sm:text-4xl text-olive">Hello, {user!.userName}!</h1>

        <div className="relative max-w-md">
          <Search className="absolute left-3 top-2.5 text-olive/60" size={18} />
          <input
            value={term}
            onChange={(e) => setTerm(e.target.value)}
            placeholder="Search loans"
            aria-label="Search loans"
            className="w-full rounded-full border border-line bg-white py-2 pl-10 pr-3"
          />
        </div>

        {!nid && <NidPrompt onSave={setNid} />}

        <div className="grid gap-4 sm:grid-cols-3">
          {kpi.map(([l, v]) => (
            <div key={l} className="rounded-2xl bg-sand border border-line p-4">
              <p className="text-sm">{l}</p>
              <p className="font-serif text-2xl text-olive tabular-nums">{v}</p>
            </div>
          ))}
        </div>

        <div className="rounded-2xl bg-olive text-canvas p-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-[#BDD3C5] text-sm">Season focus</p>
            <p className="font-serif text-2xl">{next ? next.seasonName : "No open season loan"}</p>
            {next && (
              <p className="tabular-nums">
                Repay {KES.format(next.remainingBalance)} by {fmtDate(next.dueDate)}
              </p>
            )}
          </div>
          <Link
            to="/farmer/repay"
            className="flex items-center gap-2 rounded-lg bg-[#E6E4DC] text-olive px-4 py-2 font-medium"
          >
            <Smartphone size={16} />
            Repay with M-Pesa
          </Link>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          {[
            [ClipboardList, "/farmer/inputs", "Request farm inputs", "Pick seeds, fertiliser and feed"],
            [Landmark, "/farmer/packages", "Apply for a loan", "Browse seasonal loan packages"],
            [Wheat, "/farmer/marketplace", "Sell your harvest", "List produce on the marketplace"],
          ].map(([I, to, t, d]) => {
            const Icon = I as typeof Landmark;
            return (
              <Link
                key={to as string}
                to={to as string}
                className="flex items-center gap-3 rounded-2xl border border-line bg-white p-4 hover:bg-sage"
              >
                <Icon className="text-forest" />
                <span>
                  <span className="block font-medium">{t as string}</span>
                  <span className="text-sm">{d as string}</span>
                </span>
              </Link>
            );
          })}
        </div>

        {/* Recent Loans (Full width now that Popular agrovet inputs is removed) */}
        <div className="rounded-2xl border border-line bg-white p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-serif text-xl text-olive">Recent loans</h2>
            <Link to="/farmer/loans" className="underline text-sm font-medium text-forest">
              View all loans
            </Link>
          </div>

          {loans.length === 0 ? (
            <p className="text-sm text-olive/80">No loans yet.</p>
          ) : (
            <ul className="divide-y divide-line tabular-nums">
              {loans
                .filter((l) => has(l.seasonName, l.status, l.loanType))
                .slice(0, 5)
                .map((l) => (
                  <li key={l.loanId} className="py-3 flex items-center justify-between gap-3">
                    <div>
                      <p className="font-medium text-ink">
                        {l.seasonName}{" "}
                        <span className="ml-1 text-xs font-normal text-leaf">
                          {l.loanType === "INPUT_LOAN" ? "Input loan" : "Cash loan"}
                        </span>
                      </p>
                      <p className="text-sm text-olive/80">{KES.format(l.amount)}</p>
                    </div>
                    <Badge status={l.status} />
                  </li>
                ))}
            </ul>
          )}
        </div>
      </div>

      <aside className="space-y-6">
        <div className="rounded-2xl bg-sand border border-line p-4">
          <h2 className="font-serif text-xl text-olive mb-3">Season timeline</h2>
          <ul className="space-y-3">
            <li className="flex gap-2">
              <CircleCheck className="text-leaf shrink-0" size={18} />
              Account verified
            </li>
            <li className="flex gap-2">
              <CalendarClock className="text-terra shrink-0" size={18} />
              {next ? `Next payment due ${fmtDate(next.dueDate)}` : "No upcoming payments"}
            </li>
          </ul>
        </div>

        <div className="rounded-2xl bg-olive text-canvas p-4 text-center">
          <h2 className="font-serif text-xl mb-2">Credit health</h2>
          {pct === null ? (
            <p className="text-[#BDD3C5]">No repayment history yet.</p>
          ) : (
            <>
              <svg viewBox="0 0 100 100" className="mx-auto w-28">
                <circle cx="50" cy="50" r="42" fill="none" stroke="#ffffff22" strokeWidth="10" />
                <circle
                  cx="50"
                  cy="50"
                  r="42"
                  fill="none"
                  stroke="#E6C767"
                  strokeWidth="10"
                  strokeLinecap="round"
                  strokeDasharray={`${pct * 2.64} 264`}
                  transform="rotate(-90 50 50)"
                />
                <text x="50" y="56" textAnchor="middle" fill="#FAF8F5" fontSize="20">
                  {pct}%
                </text>
              </svg>
              <p className="text-sm text-[#BDD3C5] mt-1">of your loans fully repaid</p>
            </>
          )}
        </div>
      </aside>
    </div>
  );
}