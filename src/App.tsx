import { useState } from "react";
import { Navigate, NavLink, Outlet, Route, Routes, useNavigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  LogOut,
  Sprout,
  Landmark,
  Store,
  LayoutDashboard,
  Smartphone,
  ClipboardList,
  Package,
  Wheat,
  CalendarRange,
  Truck,
  BarChart3,
  Users,
  UserRound,
  Banknote,
  Boxes,
  Bell,
  Menu,
  X,
} from "lucide-react";
import { useAuth } from "./auth";
import { api, HOME, type Role } from "./api";
import { Footer, fmtDate } from "./ui";
import Home from "./pages/Home";
import Login from "./pages/Login";
import Register from "./pages/Register";
import AgrovetApply from "./pages/AgrovetApply";
import AgrovetApprovals from "./pages/admin/AgrovetApprovals";
import AgrovetPayouts from "./pages/admin/AgrovetPayouts";
import Dashboard from "./pages/farmer/Dashboard";
import MyLoans from "./pages/farmer/MyLoans";
import InputRequests from "./pages/farmer/InputRequests";
import InputRequestsAdmin from "./pages/admin/InputRequestsAdmin";
import Packages from "./pages/farmer/Packages";
import Marketplace from "./pages/farmer/Marketplace";
import Repay from "./pages/farmer/Repay";
import ProduceOrders from "./pages/farmer/ProduceOrders";
import AgrovetDashboard from "./pages/agrovet/Dashboard";
import AgrovetProducts from "./pages/agrovet/Products";
import AgrovetOrders from "./pages/agrovet/Orders";
import Analytics from "./pages/admin/Analytics";
import Agrovets from "./pages/admin/Agrovets";
import Farmers from "./pages/admin/Farmers";
import LoansAdmin from "./pages/admin/LoansAdmin";
import AllProducts from "./pages/admin/AllProducts";
import Profile from "./pages/farmer/Profile";
import MyRequests from "./pages/farmer/MyRequests";
import ProduceAdmin from "./pages/admin/ProduceAdmin";
import Seasons from "./pages/admin/Seasons";
import PackagesAdmin from "./pages/admin/Packages";

type NotificationItem = {
  id: number;
  title: string;
  message: string;
  type: string;
  read: boolean;
  createdAt: string;
};

type NotificationFeed = {
  unreadCount: number;
  items: NotificationItem[];
};

function Guard({ role }: { role: Role }) {
  const { user, loading } = useAuth();
  if (loading) return <p className="p-8">Loading…</p>;
  if (!user) return <Navigate to="/login" replace />;
  return user.role === role ? <Shell /> : <Navigate to={HOME[user.role]} replace />;
}

function Shell() {
  const { user, signOut } = useAuth();
  const qc = useQueryClient();
  const nav = useNavigate();
  const [menu, setMenu] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const isFarmer = user!.role === "FARMER";

  // Poll farmer notifications every 30 seconds
  const notifQuery = useQuery({
    queryKey: ["notifications"],
    enabled: isFarmer,
    refetchInterval: 30_000,
    queryFn: async () => (await api.get<NotificationFeed>("/api/notifications/mine")).data,
  });

  const markRead = useMutation({
    mutationFn: (id: number) => api.put(`/api/notifications/${id}/read`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["notifications"] }),
  });

  const markAllRead = useMutation({
    mutationFn: () => api.put("/api/notifications/read-all"),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["notifications"] }),
  });

  const unreadCount = notifQuery.data?.unreadCount ?? 0;
  const notifications = notifQuery.data?.items ?? [];

  const links =
    user!.role === "ADMIN"
      ? [
          { to: "/admin/analytics", label: "Analytics", Icon: BarChart3 },
          { to: "/admin/approvals", label: "Agrovet approvals", Icon: Store },
          { to: "/admin/agrovets", label: "Approved agrovets", Icon: Users },
          { to: "/admin/payouts", label: "Agrovet payouts", Icon: Banknote },
          { to: "/admin/requests", label: "Input requests", Icon: ClipboardList },
          { to: "/admin/produce", label: "Produce orders", Icon: Truck },
          { to: "/admin/farmers", label: "Farmers", Icon: UserRound },
          { to: "/admin/loans", label: "All loans", Icon: Banknote },
          { to: "/admin/products", label: "Agrovet products", Icon: Boxes },
          { to: "/admin/seasons", label: "Seasons", Icon: CalendarRange },
          { to: "/admin/packages", label: "Loan packages", Icon: Package },
        ]
      : isFarmer
      ? [
          { to: "/farmer/dashboard", label: "Dashboard", Icon: LayoutDashboard },
          { to: "/farmer/loans", label: "My loans", Icon: Landmark },
          { to: "/farmer/packages", label: "Loan packages", Icon: Package },
          { to: "/farmer/inputs", label: "Request inputs", Icon: ClipboardList },
          { to: "/farmer/requests", label: "My requests", Icon: ClipboardList },
          { to: "/farmer/repay", label: "Repay loan", Icon: Smartphone },
          { to: "/farmer/marketplace", label: "Marketplace", Icon: Wheat },
          { to: "/farmer/produce", label: "Produce orders", Icon: Truck },
          { to: "/farmer/profile", label: "My profile", Icon: UserRound },
        ]
      : [
          { to: "/agrovet/dashboard", label: "Dashboard", Icon: LayoutDashboard },
          { to: "/agrovet/products", label: "My products", Icon: Package },
          { to: "/agrovet/orders", label: "Orders", Icon: ClipboardList },
        ];

  return (
    <div className="min-h-screen flex flex-col">
      {/* Mobile Header */}
      <header className="md:hidden sticky top-0 z-30 flex items-center justify-between bg-sand border-b border-line px-4 py-3">
        <div className="flex items-center gap-2 font-serif text-xl text-olive">
          <Sprout className="text-forest" /> NASMS
        </div>
        <div className="flex items-center gap-1">
          {isFarmer && (
            <button
              type="button"
              aria-label="Notifications"
              onClick={() => setNotifOpen(true)}
              className="relative p-2 rounded-lg hover:bg-sage"
            >
              <Bell size={20} />
              {unreadCount > 0 && (
                <span className="absolute top-1 right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-terra px-1 text-[10px] font-semibold text-white">
                  {unreadCount}
                </span>
              )}
            </button>
          )}
          <button
            aria-label={menu ? "Close menu" : "Open menu"}
            aria-expanded={menu}
            onClick={() => setMenu(!menu)}
            className="p-2 rounded-lg hover:bg-sage"
          >
            {menu ? <X /> : <Menu />}
          </button>
        </div>
      </header>

      <div className="flex-1 md:grid md:grid-cols-[16rem_1fr]">
        <aside
          className={`${
            menu ? "block" : "hidden"
          } md:flex md:flex-col bg-sand border-r border-line p-4 md:p-5 gap-4 md:sticky md:top-0 md:h-screen md:overflow-y-auto`}
        >
          <div className="hidden md:flex items-center justify-between">
            <div className="flex items-center gap-2 font-serif text-xl text-olive">
              <Sprout className="text-forest" /> NASMS
            </div>
            {isFarmer && (
              <button
                type="button"
                aria-label="Notifications"
                onClick={() => setNotifOpen(true)}
                className="relative p-2 rounded-full hover:bg-sage"
              >
                <Bell size={19} />
                {unreadCount > 0 && (
                  <span className="absolute top-0.5 right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-terra px-1 text-[10px] font-semibold text-white">
                    {unreadCount}
                  </span>
                )}
              </button>
            )}
          </div>

          <nav className="flex flex-col gap-1 md:flex-1">
            {links.map(({ to, label, Icon }) => (
              <NavLink
                key={to}
                to={to}
                onClick={() => setMenu(false)}
                className={({ isActive }) =>
                  `flex items-center gap-2 rounded-full px-4 py-2.5 ${isActive ? "bg-olive text-canvas" : "hover:bg-sage"}`
                }
              >
                <Icon size={18} />
                {label}
              </NavLink>
            ))}
          </nav>

          <div className="border-t border-line pt-3">
            <p className="font-medium">{user!.userName}</p>
            <p className="text-sm break-all">{user!.emailAddress}</p>
          </div>
          <button onClick={signOut} className="flex items-center gap-2 rounded-full px-4 py-2.5 hover:bg-sage">
            <LogOut size={18} />
            Sign out
          </button>
        </aside>

        <main className="p-4 sm:p-6 md:p-10 min-w-0">
          <Outlet />
        </main>
      </div>

      {/* Farmer Notifications Modal */}
      {isFarmer && notifOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="notif-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        >
          <div className="w-full max-w-lg rounded-2xl border border-line bg-canvas p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 id="notif-modal-title" className="font-serif text-2xl text-olive">
                Notifications {unreadCount > 0 ? `(${unreadCount} new)` : ""}
              </h2>
              <div className="flex items-center gap-3">
                {unreadCount > 0 && (
                  <button
                    type="button"
                    disabled={markAllRead.isPending}
                    onClick={() => markAllRead.mutate()}
                    className="underline text-xs font-medium text-forest"
                  >
                    Mark all read
                  </button>
                )}
                <button
                  type="button"
                  aria-label="Close notifications"
                  onClick={() => setNotifOpen(false)}
                  className="p-1.5 rounded-lg hover:bg-sand"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            {notifications.length === 0 ? (
              <p className="text-sm text-olive/80 py-4">No notifications yet.</p>
            ) : (
              <ul className="max-h-96 overflow-y-auto space-y-2.5">
                {notifications.map((n) => (
                  <li
                    key={n.id}
                    onClick={() => {
                      if (!n.read) markRead.mutate(n.id);
                      setNotifOpen(false);
                      nav("/farmer/requests");
                    }}
                    className={`cursor-pointer rounded-xl border p-3.5 transition ${
                      n.read
                        ? "border-line bg-white text-olive/80"
                        : "border-forest/40 bg-sage/60 text-ink shadow-xs"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-medium text-sm text-olive">{n.title}</p>
                      <span className="text-[11px] text-olive/70 tabular-nums">{fmtDate(n.createdAt)}</span>
                    </div>
                    <p className="text-xs mt-1 leading-relaxed">{n.message}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/agrovets/apply" element={<AgrovetApply />} />

      <Route element={<Guard role="ADMIN" />}>
        <Route path="/admin/approvals" element={<AgrovetApprovals />} />
        <Route path="/admin/analytics" element={<Analytics />} />
        <Route path="/admin/agrovets" element={<Agrovets />} />
        <Route path="/admin/payouts" element={<AgrovetPayouts />} />
        <Route path="/admin/requests" element={<InputRequestsAdmin />} />
        <Route path="/admin/seasons" element={<Seasons />} />
        <Route path="/admin/produce" element={<ProduceAdmin />} />
        <Route path="/admin/farmers" element={<Farmers />} />
        <Route path="/admin/loans" element={<LoansAdmin />} />
        <Route path="/admin/products" element={<AllProducts />} />
        <Route path="/admin/packages" element={<PackagesAdmin />} />
      </Route>

      <Route element={<Guard role="FARMER" />}>
        <Route path="/farmer/dashboard" element={<Dashboard />} />
        <Route path="/farmer/loans" element={<MyLoans />} />
        <Route path="/farmer/inputs" element={<InputRequests />} />
        <Route path="/farmer/packages" element={<Packages />} />
        <Route path="/farmer/marketplace" element={<Marketplace />} />
        <Route path="/farmer/repay" element={<Repay />} />
        <Route path="/farmer/requests" element={<MyRequests />} />
        <Route path="/farmer/produce" element={<ProduceOrders />} />
        <Route path="/farmer/profile" element={<Profile />} />
      </Route>

      <Route element={<Guard role="AGROVET" />}>
        <Route path="/agrovet/dashboard" element={<AgrovetDashboard />} />
        <Route path="/agrovet/products" element={<AgrovetProducts />} />
        <Route path="/agrovet/orders" element={<AgrovetOrders />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}