"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Layers,
  Package,
  ShoppingBag,
  Users,
  CarFront,
  MessageSquare,
  Star,
  Settings,
  ShieldCheck,
  LogOut,
  Search,
  Bell,
  ExternalLink,
  Menu,
  X,
} from "lucide-react";

const navItems = [
  { href: "/admin/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/admin/categories", label: "Categories", icon: Layers },
  { href: "/admin/dashboard/products", label: "Products", icon: Package },
  { href: "/admin/dashboard/orders", label: "Orders", icon: ShoppingBag },
  { href: "/admin/dashboard/customers", label: "Customers", icon: Users },
  { href: "/admin/dashboard/vehicles", label: "Vehicle Fitment", icon: CarFront },
  { href: "/admin/dashboard/inquiries", label: "Inquiries", icon: MessageSquare },
  { href: "/admin/dashboard/reviews", label: "Reviews", icon: Star },
  { href: "/admin/dashboard/settings", label: "Store Setting", icon: Settings },
  { href: "/admin/dashboard/audit-logs", label: "Security Logs", icon: ShieldCheck },
];

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [quickQuery, setQuickQuery] = useState("");
  const [adminUser, setAdminUser] = useState<{ name: string; role?: string }>({
    name: "Saad",
    role: "Administrator",
  });
  const [pendingBadges, setPendingBadges] = useState({ orders: 0, inquiries: 0, reviews: 0 });

  useEffect(() => {
    if (pathname === "/admin/login") return;

    fetch("/api/admin/metrics")
      .then((r) => r.json())
      .then((d) => {
        if (d.success) {
          if (d.admin?.name) {
            setAdminUser({
              name: d.admin.name,
              role: "Administrator",
            });
          }
          setPendingBadges({
            orders: d.metrics?.pendingOrders || 0,
            inquiries: d.metrics?.unreadInquiries || 0,
            reviews: d.metrics?.pendingReviews || 0,
          });
        }
      })
      .catch(() => {});
  }, [pathname]);

  if (pathname === "/admin/login") {
    return <>{children}</>;
  }

  const handleLogout = async () => {
    await fetch("/api/auth", { method: "DELETE" });
    router.push("/admin/login");
  };

  const handleQuickSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickQuery.trim()) return;
    router.push(`/admin/dashboard/orders?q=${encodeURIComponent(quickQuery.trim())}`);
  };

  const totalAlerts = pendingBadges.orders + pendingBadges.inquiries + pendingBadges.reviews;

  const renderNavContent = (onNavigate?: () => void) => (
    <div className="flex h-full flex-col justify-between p-5">
      <div>
        {/* Brand Logo */}
        <Link
          href="/admin/dashboard"
          onClick={onNavigate}
          className="flex items-center gap-2.5 px-2 pb-5 border-b border-zinc-100"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#101418] text-white font-black italic text-base tracking-tighter">
            <span className="text-[#b52e32]">M</span>M
          </div>
          <div>
            <span className="block font-heading text-base font-extrabold tracking-tight text-[#101418] leading-none">
              MM Carbon
            </span>
            <span className="text-[10px] font-bold uppercase tracking-widest text-[#b52e32]">
              Admin Suite
            </span>
          </div>
        </Link>

        {/* Navigation Links */}
        <nav className="mt-6 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive =
              item.href === "/admin/dashboard"
                ? pathname === "/admin/dashboard"
                : pathname?.startsWith(item.href);

            const badge =
              item.label === "Orders"
                ? pendingBadges.orders
                : item.label === "Inquiries"
                ? pendingBadges.inquiries
                : item.label === "Reviews"
                ? pendingBadges.reviews
                : 0;

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onNavigate}
                className={`flex items-center justify-between rounded-xl px-3.5 py-2.5 text-xs font-semibold transition-all ${
                  isActive
                    ? "bg-[#101418] text-white shadow-xs"
                    : "text-zinc-600 hover:bg-zinc-100 hover:text-[#101418]"
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon
                    size={16}
                    className={isActive ? "text-[#b52e32]" : "text-zinc-400"}
                  />
                  <span>{item.label}</span>
                </span>
                {badge > 0 && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      isActive ? "bg-[#b52e32] text-white" : "bg-red-50 text-[#b52e32]"
                    }`}
                  >
                    {badge}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Bottom Charcoal Security Card */}
      <div className="mt-6 space-y-3">
        <div className="rounded-2xl bg-[#101418] p-4 text-white">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 text-[#b52e32]">
            <ShieldCheck size={17} />
          </div>
          <p className="mt-3 text-xs font-bold font-heading">Protected Session</p>
          <p className="mt-1 text-[11px] text-zinc-400 leading-relaxed">
            Dual Session + HS256 JWT & IP Rate Limiting active.
          </p>
          <div className="mt-3 flex items-center gap-2">
            <Link
              href="/"
              target="_blank"
              className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-white/10 px-3 py-2 text-[11px] font-bold text-white hover:bg-white/20 transition"
            >
              Storefront <ExternalLink size={12} />
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              title="Sign Out"
              className="inline-flex items-center justify-center rounded-lg bg-[#b52e32] px-3 py-2 text-[11px] font-bold text-white hover:bg-[#962427] transition"
            >
              <LogOut size={13} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen w-full overflow-x-hidden bg-[#f7f8fa] text-[#101418]">
      {/* Desktop White Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 border-r border-zinc-200/80 bg-white sticky top-0 h-screen overflow-y-auto">
        {renderNavContent()}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-[1px]"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 w-64 max-w-[85vw] bg-white h-full overflow-y-auto shadow-2xl">
            <button
              type="button"
              aria-label="Close navigation"
              onClick={() => setMobileOpen(false)}
              className="absolute right-3 top-4 p-1.5 rounded-lg text-zinc-500 hover:bg-zinc-100 hover:text-[#101418]"
            >
              <X size={20} />
            </button>
            {renderNavContent(() => setMobileOpen(false))}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top White Toolbar */}
        <header className="sticky top-0 z-30 border-b border-zinc-200/80 bg-white/95 backdrop-blur px-3 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-2 sm:gap-3 flex-1 min-w-0 max-w-md">
            <button
              type="button"
              aria-label="Open menu"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden shrink-0 rounded-lg border border-zinc-200 p-2 text-zinc-700 hover:bg-zinc-50"
            >
              <Menu size={18} />
            </button>

            <search className="flex-1 min-w-0">
              <form onSubmit={handleQuickSearch} className="relative">
                <Search
                  size={15}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400"
                />
                <input
                  type="search"
                  aria-label="Search orders or customers"
                  placeholder="Search orders, SKU..."
                  value={quickQuery}
                  onChange={(e) => setQuickQuery(e.target.value)}
                  className="w-full rounded-xl border border-zinc-200 bg-[#f7f8fa] pl-9 pr-3 sm:pr-12 py-2 text-xs text-[#101418] outline-none focus:bg-white focus:border-[#101418] transition"
                />
                <span className="hidden sm:inline-block absolute right-2.5 top-1/2 -translate-y-1/2 rounded border border-zinc-200 bg-white px-1.5 py-0.5 text-[10px] font-semibold text-zinc-400">
                  ⌘K
                </span>
              </form>
            </search>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-4 shrink-0">
            <Link
              href="/admin/dashboard/orders"
              aria-label="Pending notifications"
              className="relative flex h-9 w-9 items-center justify-center rounded-full border border-zinc-200 bg-[#f7f8fa] text-zinc-700 hover:border-[#101418] transition"
            >
              <Bell size={16} />
              {totalAlerts > 0 && (
                <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-[#b52e32] ring-2 ring-white" />
              )}
            </Link>

            <div className="flex items-center gap-2.5 pl-2.5 border-l border-zinc-200">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#101418] text-xs font-extrabold text-white">
                {(adminUser.name || "S").charAt(0).toUpperCase()}
              </div>
              <div className="hidden sm:block leading-tight">
                <p className="text-xs font-bold text-[#101418]">{adminUser.name || "Saad"}</p>
                <p className="text-[11px] text-zinc-500">{adminUser.role || "Administrator"}</p>
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 min-w-0 p-3.5 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
