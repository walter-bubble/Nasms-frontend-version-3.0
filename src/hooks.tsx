import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api, type Loan } from "./api";
import { useAuth } from "./auth";
import { inputCls, btnCls } from "./ui";
export function useLoans() {
  const { user } = useAuth();
    const nid = user?.nationalId ? String(user.nationalId) : "";
  const q = useQuery({ queryKey: ["loans", nid], enabled: !!nid, queryFn: async () => (await api.get<Loan[]>(`/api/loans/farmer/${nid}`)).data });
  return { nid, loans: q.data ?? [], q, setNid: (_v: string) => {} };
}
export function NidPrompt({ onSave }: { onSave: (v: string) => void }) {
  const [v, setV] = useState("");
  return (
    <form className="flex gap-2 max-w-sm" onSubmit={(e) => { e.preventDefault(); if (v) onSave(v); }}>
      <input className={inputCls} inputMode="numeric" placeholder="Enter your National ID to load loans" aria-label="National ID" value={v} onChange={(e) => setV(e.target.value)} />
      <button className={btnCls}>Load</button>
    </form>
  );
}
