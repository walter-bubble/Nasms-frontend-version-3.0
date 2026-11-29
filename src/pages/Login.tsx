import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Link, useNavigate } from "react-router-dom";
import { useState } from "react";
import { api, parseError } from "../api";
import { useAuth } from "../auth";
import { AuthStage, Footer, inputCls, btnCls,PasswordInput } from "../ui";
const schema = z.object({ emailAddress: z.string().email("Enter a valid email"), password: z.string().min(1, "Password is required") });
type F = z.infer<typeof schema>;
export default function Login() {
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<F>({ resolver: zodResolver(schema) });
  const { signIn } = useAuth();
  const nav = useNavigate();
  const [err, setErr] = useState("");
  const onSubmit = async (v: F) => {
    try {
      setErr(""); const r = await api.post<{ accessToken: string }>("/api/auth/login", v);
      await signIn(r.data.accessToken); nav("/", { replace: true });
    } catch (e) { setErr(parseError(e).message); }
  };
  return (
    <div className="min-h-screen flex flex-col"><div className="flex-1">
      <AuthStage>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <h1 className="font-serif text-3xl text-olive">Welcome back</h1>
          {err && <p role="alert" className="rounded-lg bg-terrabg text-terra p-3">{err}</p>}
          <label className="block">Email<input className={inputCls} type="email" autoComplete="email" {...register("emailAddress")} /></label>
          {errors.emailAddress && <p className="text-terra text-sm">{errors.emailAddress.message}</p>}
          <label className="block">Password <PasswordInput autoComplete="current-password" {...register("password")}/></label>
          {errors.password && <p className="text-terra text-sm">{errors.password.message}</p>}
          <button disabled={isSubmitting} className={`${btnCls} w-full`}>Sign in</button>
          <p className="text-sm">New farmer? <Link className="underline text-forest" to="/register">Create an account</Link> · <Link className="underline text-forest" to="/">Home</Link></p>
        </form>
      </AuthStage></div><Footer /></div>
  );
}
