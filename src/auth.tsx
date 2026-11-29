import { createContext, useContext, useState, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api, TOKEN_KEY, type User } from "./api";
type Ctx = { user: User | null; loading: boolean; signIn: (token: string) => Promise<void>; signOut: () => void };
const AuthCtx = createContext<Ctx>(null!);
export const useAuth = () => useContext(AuthCtx);
const fetchMe = async () => (await api.get<User>("/api/auth/me")).data;
export function AuthProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient();
  // The token lives in state (not just localStorage) so a login re-renders the app.
  const [token, setToken] = useState<string | null>(() => localStorage.getItem(TOKEN_KEY));
  const { data, isLoading } = useQuery({ queryKey: ["me", token], enabled: !!token, queryFn: fetchMe });
  const signIn = async (t: string) => {
    localStorage.setItem(TOKEN_KEY, t);
    try { await qc.fetchQuery({ queryKey: ["me", t], queryFn: fetchMe }); }
    catch (e) { localStorage.removeItem(TOKEN_KEY); throw e; }
    setToken(t);
  };
  const signOut = () => { localStorage.removeItem(TOKEN_KEY); setToken(null); qc.clear(); window.location.assign("/login"); };
  return <AuthCtx.Provider value={{ user: token ? data ?? null : null, loading: !!token && isLoading, signIn, signOut }}>{children}</AuthCtx.Provider>;
}
