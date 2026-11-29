import { forwardRef, useState, type InputHTMLAttributes, type ReactNode } from "react"; 
import { Link } from "react-router-dom";
import { Facebook, Twitter, Phone, MapPin, Sprout, Eye, EyeOff } from "lucide-react";
export const inputCls = "w-full rounded-lg border border-line bg-white px-3 py-2";
export const btnCls = "rounded-lg bg-olive text-canvas px-4 py-2 font-medium hover:bg-forest disabled:opacity-60";
export const PasswordInput = forwardRef<
  HTMLInputElement,
  Omit<InputHTMLAttributes<HTMLInputElement>, "type">
>(function PasswordInput({ className = "", ...props }, ref) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="relative">
      <input
        ref={ref}
        type={visible ? "text" : "password"}
        className={`${inputCls} pr-10 ${className}`}
        {...props}
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? "Hide password" : "Show password"}
        className="absolute inset-y-0 right-0 flex items-center px-3 text-olive/70 hover:text-olive"
      >
        {visible ? <EyeOff size={18} /> : <Eye size={18} />}
      </button>
    </div>
  );
});
export const pretty = (s: string) => s.replace(/_/g, " ").toLowerCase();
export const KES = new Intl.NumberFormat("en-KE", { style: "currency", currency: "KES", maximumFractionDigits: 0 });
export const fmtDate = (d: string) => new Date(d).toLocaleDateString("en-KE", { day: "numeric", month: "short", year: "numeric" });
export function Badge({ status }: { status: string }) {
  const warn = ["PENDING", "PENDING_APPROVAL", "OVERDUE", "REJECTED", "CANCELED", "CANCELLED"].includes(status) || /OUT|LOW|INACTIVE/.test(status);
  return <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${warn ? "bg-terrabg text-terra" : "bg-sage text-olive"}`}>{status.replace(/_/g, " ").toLowerCase()}</span>;
}
export function Footer() {
  const col = "space-y-2 text-sm";
  return (
    <footer className="bg-gov text-canvas mt-auto">
      <div className="mx-auto max-w-6xl grid gap-8 p-8 sm:grid-cols-2 lg:grid-cols-4">
        <div className={col}><p className="flex items-center gap-2 font-serif text-xl"><Sprout className="text-gold" />NASMS</p>
          <p className="text-[#BDD3C5]">National Agricultural Support &amp; Monitoring System. Ministry of Agriculture &amp; Livestock Development, Republic of Kenya.</p>
          <div className="flex gap-3 text-[#BDD3C5]"><Facebook size={18} aria-label="Facebook" /><Twitter size={18} aria-label="X" /></div></div>
        <div className={col}><p className="font-semibold">Quick links</p>{[["/", "Home"], ["/login", "Sign in"], ["/register", "Register as farmer"], ["/agrovets/apply", "Apply as agrovet"]].map(([to, l]) => <Link key={to} to={to} className="block text-[#BDD3C5] hover:text-white">{l}</Link>)}</div>
        <div className={col}><p className="font-semibold">Services</p>{["Government seasonal loans", "Verified agrovet inputs", "Harvest marketplace"].map((s) => <p key={s} className="text-[#BDD3C5]">{s}</p>)}</div>
        <div className={col}><p className="font-semibold">Contact us</p><p className="flex gap-2 text-[#BDD3C5]"><MapPin size={16} />Kilimo House, Cathedral Road, Nairobi</p><p className="flex gap-2 text-[#BDD3C5] tabular-nums"><Phone size={16} />Toll-free 0800 720 093</p></div>
      </div>
      <p className="border-t border-white/10 p-4 text-center text-xs text-[#BDD3C5]">© {new Date().getFullYear()} Ministry of Agriculture &amp; Livestock Development. All rights reserved.</p>
    </footer>
  );
}
export function AuthStage({ children }: { children: ReactNode }) {
  return (
    <div className="auth-bg min-h-[calc(100vh-14rem)] grid place-items-center p-4 py-10">
      <div className="w-full max-w-lg rounded-2xl border border-white/40 bg-[#FAF8F5]/95 backdrop-blur-md p-6 shadow-xl">{children}</div>
    </div>
  );
}
