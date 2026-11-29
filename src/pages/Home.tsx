import { Link, Navigate } from "react-router-dom";
import { Landmark, Store, Wheat, Sprout } from "lucide-react"; 
import { useAuth } from "../auth";
import { HOME } from "../api";
import { Footer } from "../ui";

export default function Home() {
  const { user, loading } = useAuth();
  if (user) return <Navigate to={HOME[user.role]} replace />;

  const services = [
    [Landmark, "Government seasonal loans", "Finance your planting season and repay on harvest, including by M-Pesa."],
    [Store, "Verified agrovet inputs", "Request seeds, fertiliser and feed from approved agrovets."],
    [Wheat, "Harvest marketplace", "List your produce and sell to buyers across the country."],
  ] as const;

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top Navigation */}
      <header className="mx-auto w-full max-w-6xl flex items-center justify-between p-5">
        <p className="flex items-center gap-2 font-serif text-xl text-olive">
          <Sprout className="text-forest" />
          NASMS
        </p>
        <Link to="/login" className="underline font-medium text-olive hover:text-forest">
          Sign in
        </Link>
      </header>

      <main className="flex-1">
        <section
          className="relative bg-cover text-canvas"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(20, 69, 43, 0.90) 0%, rgba(20, 69, 43, 0.68) 52%, rgba(20, 69, 43, 0.25) 100%), url("/images/truck-working-field-sunny-day.jpg")',
            backgroundPosition: "75% center",
          }}
        >
          <div className="mx-auto w-full max-w-6xl px-5 py-16 sm:py-24">
            <p className="text-gold font-medium mb-3">
              Ministry of Agriculture &amp; Livestock Development
            </p>
            <h1 className="font-serif text-4xl sm:text-6xl text-canvas max-w-2xl leading-tight">
              Support for every Kenyan farmer, season after season.
            </h1>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                to="/login"
                className="rounded-lg bg-gold text-ink px-5 py-2.5 font-medium hover:opacity-95"
              >
                Sign in
              </Link>
              <Link
                to="/register"
                className="rounded-lg border border-canvas/75 bg-canvas/10 backdrop-blur-xs px-5 py-2.5 font-medium text-canvas hover:bg-canvas/20"
              >
                Register as farmer
              </Link>
              <Link
                to="/agrovets/apply"
                className="rounded-lg border border-canvas/75 bg-canvas/10 backdrop-blur-xs px-5 py-2.5 font-medium text-canvas hover:bg-canvas/20"
              >
                Apply as agrovet
              </Link>
            </div>
            {loading && <p className="mt-4 text-sm text-canvas/85">Checking your session…</p>}
          </div>
        </section>

        {/* Three Core Services Grid */}
        <div className="mx-auto w-full max-w-6xl px-5 py-12">
          <div className="grid gap-6 md:grid-cols-3">
            {services.map(([Icon, t, d]) => (
              <div key={t} className="rounded-2xl bg-sand border border-line p-6">
                <Icon className="text-forest mb-3" />
                <h2 className="font-serif text-xl text-olive mb-1">{t}</h2>
                <p>{d}</p>
              </div>
            ))}
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}