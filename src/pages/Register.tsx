import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Link, useNavigate } from "react-router-dom";
import { useState } from "react";
import { Check } from "lucide-react";
import { api, parseError } from "../api";
import { AuthStage, Footer, inputCls, btnCls, PasswordInput } from "../ui";
export const COUNTIES = ["Baringo","Bomet","Bungoma","Busia","Elgeyo-Marakwet","Embu","Garissa","Homa Bay","Isiolo","Kajiado","Kakamega","Kericho","Kiambu","Kilifi","Kirinyaga","Kisii","Kisumu","Kitui","Kwale","Laikipia","Lamu","Machakos","Makueni","Mandera","Marsabit","Meru","Migori","Mombasa","Murang'a","Nairobi","Nakuru","Nandi","Narok","Nyamira","Nyandarua","Nyeri","Samburu","Siaya","Taita-Taveta","Tana River","Tharaka-Nithi","Trans Nzoia","Turkana","Uasin Gishu","Vihiga","Wajir","West Pokot"];
const FARMING = ["Crop farming", "Dairy", "Livestock", "Poultry", "Horticulture", "Mixed farming"];
const schema = z.object({
  name: z.string().min(2, "Full name is required"), nationalId: z.coerce.number().int().positive("National ID is required"),
  phoneNumber: z.string().min(9, "Enter a phone number"), emailAddress: z.string().email("Enter a valid email"),
  farmSize: z.coerce.number().positive("Farm size must be above 0"), titleNumber: z.string().min(1, "Title deed number is required"),
  county: z.string().min(1, "Select a county"), farmingType: z.string().min(1, "Select a farming type"),
  userName: z.string().min(3, "At least 3 characters"),
  password: z.string().regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/, "8+ characters with upper, lower, number and symbol"),
  confirmPassword: z.string(),
}).refine((v) => v.password === v.confirmPassword, { path: ["confirmPassword"], message: "Passwords do not match" });
type F = z.infer<typeof schema>;
const STEPS: { title: string; fields: (keyof F)[] }[] = [
  { title: "Personal", fields: ["name", "nationalId", "phoneNumber", "emailAddress"] },
  { title: "Farm", fields: ["farmSize", "titleNumber", "county", "farmingType"] },
  { title: "Security", fields: ["userName", "password", "confirmPassword"] },
];
const LABEL: Record<keyof F, string> = { name: "Full name", nationalId: "National ID", phoneNumber: "Phone number", emailAddress: "Email address", farmSize: "Land size (acres)", titleNumber: "Title deed number", county: "County", farmingType: "Type of farming", userName: "Username", password: "Password", confirmPassword: "Confirm password" };
export default function Register() {
  const { register, handleSubmit, trigger, setError, formState: { errors, isSubmitting } } = useForm<F>({ resolver: zodResolver(schema) });
  const nav = useNavigate();
  const [step, setStep] = useState(0), [err, setErr] = useState("");
  const next = async () => { if (await trigger(STEPS[step].fields)) setStep(step + 1); };
  const onSubmit = async ({ confirmPassword, farmingType, ...payload }: F) => {
    try { setErr(""); await api.post("/api/auth/register", payload); nav("/login", { replace: true }); }
    catch (e) {
      const p = parseError(e); setErr(p.message);
      const bad = Object.keys(p.fields).filter((k) => k in LABEL); bad.forEach((k) => setError(k as keyof F, { message: p.fields[k] }));
      const s = STEPS.findIndex((st) => st.fields.some((f) => bad.includes(f))); if (s >= 0) setStep(s);
    }
  };
  const field = (k: keyof F) => (
    <label key={k} className="block">
      {LABEL[k]}
      {k === "county" || k === "farmingType" ? (
        <select className={inputCls} defaultValue="" {...register(k)}>
          <option value="" disabled>
            Select…
          </option>
          {(k === "county" ? COUNTIES : FARMING).map((o) => (
            <option key={o}>{o}</option>
          ))}
        </select>
      ) : k.toLowerCase().includes("password") ? (
        <PasswordInput autoComplete="new-password" {...register(k)} />
      ) : (
        <input
          className={inputCls}
          step="any"
          type={["nationalId", "farmSize"].includes(k) ? "number" : k === "emailAddress" ? "email" : "text"}
          {...register(k)}
        />
      )}
      {errors[k] && <span className="text-terra text-sm">{errors[k]!.message}</span>}
    </label>
  );
  return (
    <div className="min-h-screen flex flex-col"><div className="flex-1">
      <AuthStage>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <h1 className="font-serif text-3xl text-olive">Register as a farmer</h1>
          <ol className="flex gap-3 text-sm">{STEPS.map((s, i) => (
            <li key={s.title} className={`flex items-center gap-1.5 ${i === step ? "text-olive font-semibold" : "text-olive/60"}`}>
              <span className={`grid place-items-center size-6 rounded-full border ${i < step ? "bg-step border-step text-white" : i === step ? "bg-forest border-forest text-canvas" : "border-line"}`}>{i < step ? <Check size={14} /> : i + 1}</span>{s.title}</li>))}</ol>
          {err && <p role="alert" className="rounded-lg bg-terrabg text-terra p-3">{err}</p>}
          <div className="grid gap-3 sm:grid-cols-2">{STEPS[step].fields.map(field)}</div>
          <div className="flex justify-between">
            {step > 0 ? <button type="button" onClick={() => setStep(step - 1)} className="underline">Back</button> : <Link to="/login" className="underline">Sign in instead</Link>}
            {step < 2 ? <button type="button" onClick={next} className={btnCls}>Continue</button> : <button disabled={isSubmitting} className={btnCls}>Create account</button>}
          </div>
        </form>
      </AuthStage></div><Footer /></div>
  );
}
