import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Link } from "react-router-dom";
import { useState } from "react";
import { api, parseError } from "../api";
import { Footer, inputCls, btnCls, PasswordInput } from "../ui";
export const CATS = ["SEEDS", "FERTILIZERS", "ANIMAL_FEEDS", "IRRIGATION_EQUIPMENT", "PESTICIDES", "HERBICIDES", "FUNGICIDES", "FARM_TOOLS_AND_EQUIPMENT", "VETERINARY_PRODUCTS"];
const schema = z.object({
  businessName: z.string().min(2, "Required"), location: z.string().min(2, "Required"), accountNumber: z.string().min(5, "Enter your account number"),
  userName: z.string().min(3, "At least 3 characters"), emailAddress: z.string().email("Enter a valid email"),
  password: z.string().regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/, "8+ characters with upper, lower, number and symbol"),
  productsOffered: z.array(z.string()).min(1, "Choose at least one category"),
});
type F = z.infer<typeof schema>;
export default function AgrovetApply() {
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm<F>({ resolver: zodResolver(schema), defaultValues: { productsOffered: [] } });
  const [err, setErr] = useState(""), [done, setDone] = useState(false);
  const onSubmit = async (v: F) => {
    try { setErr(""); await api.post("/api/agrovets/apply", v); setDone(true); }
    catch (e) { const p = parseError(e); setErr(p.message); Object.entries(p.fields).forEach(([k, m]) => setError(k as keyof F, { message: m })); }
  };
   const txt = (k: Exclude<keyof F, "productsOffered" | "password">, l: string, t = "text") => (
    <label className="block">{l}<input className={inputCls} type={t} {...register(k)} />{errors[k] && <span className="text-terra text-sm">{errors[k]!.message}</span>}</label>);
  return (
    <div className="min-h-screen flex flex-col">
      <main className="mx-auto w-full max-w-2xl p-6 flex-1">
        <h1 className="font-serif text-3xl text-olive mb-2">Apply as an agrovet</h1>
        {done ? <p className="rounded-lg bg-sage p-4">Application received. You can sign in once the Ministry approves it. <Link to="/login" className="underline">Go to sign in</Link></p> : (
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
            {err && <p role="alert" className="rounded-lg bg-terrabg text-terra p-3">{err}</p>}
            <div className="grid sm:grid-cols-2 gap-3">
              {txt("businessName", "Business name")}
              {txt("location", "Location")}
              {txt("accountNumber", "Account number")}
              {txt("userName", "Username")}
              {txt("emailAddress", "Email", "email")}
              <label className="block">
                Password
                <PasswordInput autoComplete="new-password" {...register("password")} />
                {errors.password && <span className="text-terra text-sm">{errors.password.message}</span>}
              </label>
              </div>
            <fieldset><legend className="mb-1">Products offered</legend><div className="grid sm:grid-cols-2 gap-1">{CATS.map((c) => <label key={c} className="flex gap-2"><input type="checkbox" value={c} {...register("productsOffered")} />{c.replace(/_/g, " ").toLowerCase()}</label>)}</div>
              {errors.productsOffered && <span className="text-terra text-sm">{errors.productsOffered.message}</span>}</fieldset>
            <button disabled={isSubmitting} className={btnCls}>Submit application</button>
          </form>)}
      </main><Footer /></div>
  );
}
