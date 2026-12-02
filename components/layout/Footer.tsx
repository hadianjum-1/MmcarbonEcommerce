
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Mail,
  MapPin,
  ArrowUpRight,
  ArrowRight,
  CheckCircle2,
} from "lucide-react";
import {
  FaFacebookF,
  FaInstagram,
  FaTiktok,
  FaYoutube,
} from "react-icons/fa";

interface FooterCategory {
  id: string;
  name: string;
  slug: string;
}

const ADDRESS =
  "5900 BALCONES DR STE 45552 AUSTIN TX 78731-4257";

const EMAIL = "Info@mmcarbonllc.com";

const SOCIAL_LINKS = [
  {
    name: "Facebook",
    href: "https://www.facebook.com/",
    icon: FaFacebookF,
  },
  {
    name: "Instagram",
    href: "https://www.instagram.com/",
    icon: FaInstagram,
  },
  {
    name: "TikTok",
    href: "https://www.tiktok.com/",
    icon: FaTiktok,
  },
  {
    name: "YouTube",
    href: "https://www.youtube.com/",
    icon: FaYoutube,
  },
];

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

  if (pathname?.startsWith("/admin")) return null;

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
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Could not subscribe right now."
      );
    } finally {
      setLoading(false);
    }
  };

  const showNewsletter = pathname !== "/";

  return (
    <footer className="bg-[#101418] text-white">

      {/* Newsletter */}
      {showNewsletter && (
        <section className="border-y border-white/[0.07] bg-[#151A20]">
          <div className="mx-auto flex max-w-7xl flex-col gap-7 px-5 py-10 sm:px-8 lg:flex-row lg:items-center lg:justify-between lg:py-12">

            <div className="max-w-lg">
              <span className="text-[10px] font-bold uppercase tracking-[0.25em] text-[#B52E32]">
                MM Carbon Updates
              </span>

              <h3 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
                Stay Ahead of the Curve.
              </h3>

              <p className="mt-2 text-sm leading-6 text-zinc-400">
                Get exclusive releases, automotive upgrades,
                product announcements and special offers.
              </p>
            </div>

            <div className="w-full max-w-xl">
              <form
                onSubmit={handleSubscribe}
                aria-label="Newsletter subscription"
                className="flex flex-col gap-2 sm:flex-row"
              >
                <label htmlFor="footer-email" className="sr-only">
                  Email address
                </label>

                <input
                  id="footer-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setErrorMsg("");
                  }}
                  placeholder="Enter your email address"
                  className="h-12 min-w-0 flex-1 border border-white/10 bg-[#101418] px-4 text-sm text-white outline-none transition placeholder:text-zinc-600 focus:border-[#B52E32]"
                />

                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex h-12 items-center justify-center gap-2 bg-[#B52E32] px-7 text-sm font-semibold transition hover:bg-[#962427] disabled:opacity-50"
                >
                  {loading ? "Joining..." : "Subscribe"}
                  <ArrowRight size={15} />
                </button>
              </form>

              {statusMsg && (
                <p className="mt-3 flex items-center gap-2 text-xs text-emerald-400">
                  <CheckCircle2 size={14} />
                  {statusMsg}
                </p>
              )}

              {errorMsg && (
                <p role="alert" className="mt-3 text-xs text-red-400">
                  {errorMsg}
                </p>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Main Footer */}
      <div className="mx-auto max-w-7xl px-5 pb-8 pt-14 sm:px-8 lg:pt-20">

        <div className="grid grid-cols-1 gap-12 sm:grid-cols-2 lg:grid-cols-12 lg:gap-10">

          {/* Brand */}
          <div className="lg:col-span-4">

            <Link href="/" className="inline-flex items-center gap-2.5">
              <span className="text-4xl font-black italic tracking-[-0.13em] text-[#B52E32]">
                MM
              </span>

              <span className="flex flex-col">
                <span className="text-2xl font-extrabold leading-none tracking-tight">
                  MM CARBON
                </span>
                <span className="mt-1 text-right text-[10px] font-bold tracking-[0.3em] text-[#B52E32]">
                  LLC
                </span>
              </span>
            </Link>

            <p className="mt-6 max-w-sm text-sm leading-7 text-zinc-400">
              Premium automotive aftermarket parts,
              custom carbon fiber steering wheels,
              performance components and enthusiast
              upgrades engineered for your drive.
            </p>

            <p className="mt-5 text-[10px] font-semibold uppercase tracking-[0.2em] text-zinc-500">
              Performance Parts. Engineered for Your Drive.
            </p>

            {/* Social Links */}
            <div className="mt-8">
              <p className="mb-4 text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-500">
                Follow MM Carbon
              </p>

              <div className="flex items-center gap-3">
                {SOCIAL_LINKS.map((social) => {
                  const Icon = social.icon;

                  return (
                    <a
                      key={social.name}
                      href={social.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={social.name}
                      className="flex h-10 w-10 items-center justify-center border border-white/10 text-zinc-400 transition-all duration-300 hover:border-[#B52E32] hover:bg-[#B52E32] hover:text-white"
                    >
                      <Icon size={15} />
                    </a>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Categories */}
          <div className="lg:col-span-2">
            <h4 className="mb-6 text-xs font-bold uppercase tracking-[0.18em] text-white">
              Shop Parts
            </h4>

            <ul className="space-y-4 text-sm text-zinc-400">
              <li>
                <Link href="/shop" className="footer-link">
                  All Automotive Parts
                </Link>
              </li>

              {categories.map((cat) => (
                <li key={cat.id}>
                  <Link
                    href={`/categories/${cat.slug}`}
                    className="footer-link"
                  >
                    {cat.name}
                  </Link>
                </li>
              ))}

              <li>
                <Link href="/vehicle-fitment" className="footer-link">
                  Shop by Vehicle
                </Link>
              </li>
            </ul>
          </div>

          {/* Support */}
          <div className="lg:col-span-2">
            <h4 className="mb-6 text-xs font-bold uppercase tracking-[0.18em] text-white">
              Customer Support
            </h4>

            <ul className="space-y-4 text-sm text-zinc-400">
              <li>
                <Link href="/orders" className="footer-link">
                  Track Your Order
                </Link>
              </li>
              <li>
                <Link href="/faq" className="footer-link">
                  Frequently Asked Questions
                </Link>
              </li>
              <li>
                <Link href="/shipping" className="footer-link">
                  Shipping Policy
                </Link>
              </li>
              <li>
                <Link href="/returns" className="footer-link">
                  Returns & Refunds
                </Link>
              </li>
              <li>
                <Link href="/contact" className="footer-link">
                  Contact Us
                </Link>
              </li>
            </ul>
          </div>

          {/* Company */}
          <div className="lg:col-span-2">
            <h4 className="mb-6 text-xs font-bold uppercase tracking-[0.18em] text-white">
              Company
            </h4>

            <ul className="space-y-4 text-sm text-zinc-400">
              <li>
                <Link href="/about" className="footer-link">
                  About Us
                </Link>
              </li>
              <li>
                <Link href="/gallery" className="footer-link">
                  Customer Gallery
                </Link>
              </li>
              <li>
                <Link href="/privacy" className="footer-link">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/terms" className="footer-link">
                  Terms of Service
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact */}
          <div className="sm:col-span-2 lg:col-span-2">
            <h4 className="mb-6 text-xs font-bold uppercase tracking-[0.18em] text-white">
              Get in Touch
            </h4>

            <div className="space-y-6">

              <a
                href={`mailto:${EMAIL}`}
                className="group flex items-start gap-3"
              >
                <Mail
                  size={18}
                  className="mt-0.5 shrink-0 text-[#B52E32]"
                />

                <span className="min-w-0">
                  <span className="block text-xs text-zinc-500">
                    Email us
                  </span>
                  <span className="mt-1 block break-all text-sm text-zinc-300 transition group-hover:text-white">
                    {EMAIL}
                  </span>
                </span>

                <ArrowUpRight
                  size={14}
                  className="ml-auto shrink-0 text-zinc-600 transition group-hover:text-[#B52E32]"
                />
              </a>

              <a
                href="https://www.google.com/maps/search/?api=1&query=5900+BALCONES+DR+STE+45552+AUSTIN+TX+78731-4257"
                target="_blank"
                rel="noopener noreferrer"
                className="group flex items-start gap-3"
              >
                <MapPin
                  size={18}
                  className="mt-0.5 shrink-0 text-[#B52E32]"
                />

                <span>
                  <span className="block text-xs text-zinc-500">
                    Business Address
                  </span>
                  <span className="mt-1 block text-sm leading-6 text-zinc-300 transition group-hover:text-white">
                    {ADDRESS}
                  </span>
                  <span className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[#B52E32]">
                    Get Directions <ArrowUpRight size={12} />
                  </span>
                </span>
              </a>

            </div>
          </div>

        </div>

        {/* Bottom Bar */}
        <div className="mt-14 flex flex-col gap-4 border-t border-white/[0.08] pt-7 text-xs text-zinc-500 sm:flex-row sm:items-center sm:justify-between">

          <p>
            © {new Date().getFullYear()} MM Carbon LLC.
            All rights reserved.
          </p>

          <p className="flex items-center gap-2 uppercase tracking-[0.12em]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#B52E32]" />
            Engineered for Precision & Fitment
          </p>

        </div>

      </div>
    </footer>
  );
}
