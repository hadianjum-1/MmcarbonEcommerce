"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Mail, MapPin, ArrowRight, CheckCircle2 } from "lucide-react";

interface FooterCategory {
  id: string;
  name: string;
  slug: string;
}

export function Footer() {
  const pathname = usePathname();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [categories, setCategories] = useState<FooterCategory[]>([]);

  useEffect(() => {
    if (pathname?.startsWith("/admin")) return;
    fetch("/api/categories?navigation=true")
      .then((r) => r.json())
      .then((d) => {
        if (d.success && Array.isArray(d.categories)) {
          setCategories(d.categories.slice(0, 6));
        }
      })
      .catch(() => {});
  }, [pathname]);

  if (pathname?.startsWith("/admin")) {
    return null;
  }

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || loading) return;
    setLoading(true);
    setStatusMsg("");
    setErrorMsg("");

    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim() }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Subscription failed.");
      }
      setStatusMsg(data.message || "Subscribed successfully!");
      setEmail("");
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Could not subscribe right now.");
    } finally {
      setLoading(false);
    }
  };

  // Homepage renders its dedicated Newsletter section right above Footer
  const showFooterNewsletterBar = pathname !== "/";

  return (
    <footer className="bg-[#101418] text-white">
      {showFooterNewsletterBar && (
        <div className="border-b border-zinc-800 bg-[#161B21] px-4 py-10 sm:px-6 lg:px-8">
          <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 lg:flex-row lg:items-center">
            <div className="flex items-start gap-4 sm:items-center">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center border border-zinc-800 bg-[#101418] text-[#B52E32]">
                <Mail size={22} />
              </div>
              <div>
                <h3 className="text-lg font-extrabold font-heading text-white">
                  Stay in the Loop
                </h3>
                <p className="mt-1 text-xs text-zinc-400">
                  Receive exclusive releases, vehicle compatibility updates, and performance part drops.
                </p>
              </div>
            </div>

            <div className="w-full max-w-xl">
              <form
                onSubmit={handleSubscribe}
                method="POST"
                aria-label="Newsletter subscription"
                className="flex w-full flex-col gap-2.5 sm:flex-row"
              >
                <label htmlFor="footer-newsletter-email" className="sr-only">
                  Email address
                </label>
                <input
                  id="footer-newsletter-email"
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (errorMsg) setErrorMsg("");
                  }}
                  placeholder="Enter your email address"
                  className="min-w-0 flex-1 bg-white px-4 py-3 text-base text-[#101418] outline-none placeholder:text-zinc-400 focus:ring-2 focus:ring-[#B52E32] sm:text-sm"
                />
                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex shrink-0 items-center justify-center gap-2 bg-[#B52E32] px-7 py-3 text-sm font-bold text-white transition hover:bg-[#962427] disabled:opacity-50"
                >
                  {loading ? "Joining..." : "Subscribe"} <ArrowRight size={15} />
                </button>
              </form>

              {statusMsg && (
                <p
                  role="status"
                  aria-live="polite"
                  className="mt-2.5 flex items-center gap-1.5 text-xs font-semibold text-emerald-400"
                >
                  <CheckCircle2 size={14} /> {statusMsg}
                </p>
              )}

              {errorMsg && (
                <p role="alert" className="mt-2.5 text-xs font-semibold text-red-400">
                  {errorMsg}
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Main Footer Links */}
      <div className="px-4 py-14 sm:px-6 lg:px-8">
        <div className="mx-auto grid max-w-7xl gap-10 sm:grid-cols-2 lg:grid-cols-5">
          <div className="lg:col-span-2">
            <Link href="/" className="inline-flex items-center gap-2">
              <span className="text-3xl font-black italic tracking-[-0.12em] text-[#B52E32]">
                MM
              </span>
              <span className="flex flex-col leading-none">
                <span className="text-xl font-extrabold tracking-tight font-heading">MM CARBON</span>
                <span className="self-end text-[10px] font-bold text-[#B52E32]">
                  LLC
                </span>
              </span>
            </Link>
            <p className="mt-4 max-w-xs text-sm leading-6 text-zinc-400">
              Premium automotive aftermarket parts, custom carbon fiber steering wheels, braking components, and enthusiast upgrades built for precision fitment.
            </p>
            <p className="mt-5 text-xs uppercase tracking-[0.18em] text-zinc-500">
              Performance Parts. Engineered for Your Drive.
            </p>
          </div>

          <div>
            <h4 className="mb-5 text-xs font-bold uppercase tracking-[0.16em] text-zinc-200 font-heading">
              Categories
            </h4>
            <ul className="space-y-3 text-xs text-zinc-400">
              <li>
                <Link className="transition hover:text-white" href="/shop">
                  All Automotive Parts
                </Link>
              </li>
              {categories.map((cat) => (
                <li key={cat.id}>
                  <Link
                    className="transition hover:text-white"
                    href={`/categories/${cat.slug}`}
                  >
                    {cat.name}
                  </Link>
                </li>
              ))}
              <li>
                <Link className="transition hover:text-white" href="/vehicle-fitment">
                  Shop by Vehicle
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="mb-5 text-xs font-bold uppercase tracking-[0.16em] text-zinc-200 font-heading">
              Support
            </h4>
            <ul className="space-y-3 text-xs text-zinc-400">
              <li><Link className="transition hover:text-white" href="/orders">Track Your Order</Link></li>
              <li><Link className="transition hover:text-white" href="/faq">FAQ</Link></li>
              <li><Link className="transition hover:text-white" href="/shipping">Shipping Policy</Link></li>
              <li><Link className="transition hover:text-white" href="/returns">Returns & Refunds</Link></li>
              <li><Link className="transition hover:text-white" href="/contact">Contact Us</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="mb-5 text-xs font-bold uppercase tracking-[0.16em] text-zinc-200 font-heading">
              Company
            </h4>
            <ul className="space-y-3 text-xs text-zinc-400">
              <li><Link className="transition hover:text-white" href="/about">About Us</Link></li>
              <li><Link className="transition hover:text-white" href="/gallery">Customer Gallery</Link></li>
              <li><Link className="transition hover:text-white" href="/privacy">Privacy Policy</Link></li>
              <li><Link className="transition hover:text-white" href="/terms">Terms of Service</Link></li>
              <li><Link className="transition hover:text-white" href="/admin/login">Admin Portal</Link></li>
            </ul>
            <div className="mt-6 space-y-2 text-xs text-zinc-400">
              <p className="flex items-center gap-2">
                <Mail size={14} className="text-[#B52E32]" /> SaadRedot@gmail.com
              </p>
              <p className="flex items-center gap-2">
                <MapPin size={14} className="text-[#B52E32]" /> United States
              </p>
            </div>
          </div>
        </div>

        <div className="mx-auto mt-12 flex max-w-7xl flex-col justify-between gap-4 border-t border-zinc-800 pt-6 text-[11px] text-zinc-500 sm:flex-row">
          <p>© {new Date().getFullYear()} MM Carbon LLC. All rights reserved.</p>
          <p>Engineered for Precision & Fitment · High-Performance Automotive Components</p>
        </div>
      </div>
    </footer>
  );
}
