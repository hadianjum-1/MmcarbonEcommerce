"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Truck,
  Search,
  Heart,
  ShoppingBag,
  Menu,
  X,
  Package,
  ChevronDown,
} from "lucide-react";
import { useCart } from "@/lib/cart-context";
import { useWishlist } from "@/lib/wishlist-context";
import { getStoredOrders } from "@/lib/order-storage";

interface NavCategory {
  id: string;
  name: string;
  slug: string;
}

export function Header() {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [categoriesOpen, setCategoriesOpen] = useState(false);
  const [mobileCategoriesOpen, setMobileCategoriesOpen] = useState(false);
  const [navCategories, setNavCategories] = useState<NavCategory[]>([]);
  const [orderCount, setOrderCount] = useState(0);
  const dropdownRef = useRef<HTMLLIElement>(null);

  const { cartCount } = useCart();
  const { wishlistCount } = useWishlist();

  useEffect(() => {
    const syncCount = () => setOrderCount(getStoredOrders().length);
    syncCount();
    window.addEventListener("mm-orders-updated", syncCount);
    window.addEventListener("storage", syncCount);
    return () => {
      window.removeEventListener("mm-orders-updated", syncCount);
      window.removeEventListener("storage", syncCount);
    };
  }, []);

  useEffect(() => {
    if (pathname?.startsWith("/admin")) return;
    fetch("/api/categories?navigation=true")
      .then((r) => r.json())
      .then((d) => {
        if (d.success && Array.isArray(d.categories)) {
          setNavCategories(d.categories);
        }
      })
      .catch(() => {});
  }, [pathname]);

  useEffect(() => {
    setCategoriesOpen(false);
    setMobileMenuOpen(false);
  }, [pathname]);

  if (pathname?.startsWith("/admin")) {
    return null;
  }

  const navLinks = [
    { label: "Shop All", href: "/shop" },
    { label: "Vehicle Fitment", href: "/vehicle-fitment" },
    { label: "Gallery", href: "/gallery" },
    { label: "About", href: "/about" },
    { label: "Contact", href: "/contact" },
  ];

  const isCategoryRoute = pathname?.startsWith("/categories/");

  return (
    <>
      {/* Announcement Bar */}
      <div className="bg-[#101418] px-4 py-2 text-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-x-5 gap-y-1 text-[10px] font-medium sm:justify-between sm:text-xs">
          <div className="flex items-center gap-2">
            <Truck size={14} className="text-[#B52E32]" aria-hidden="true" />
            <span>Tracked USA Fulfillment</span>
            <span className="hidden text-zinc-500 sm:inline">|</span>
            <span className="hidden sm:inline">Performance Parts & Direct-Fit Automotive Upgrades</span>
          </div>
          <div className="flex items-center gap-4 text-zinc-300">
            <span>USD ($)</span>
            <Link href="/orders" className="font-semibold transition hover:text-white">
              Track Orders {orderCount > 0 ? `(${orderCount})` : ""}
            </Link>
          </div>
        </div>
      </div>

      {/* Main Sticky Header */}
      <header className="sticky top-0 z-50 border-b border-[#E5E7EB] bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-[76px] max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link href="/" className="flex items-center gap-2">
            <span className="text-3xl font-black italic tracking-[-0.12em] text-[#B52E32]">
              MM
            </span>
            <span className="flex flex-col leading-none">
              <span className="text-xl font-extrabold tracking-tight text-[#101418] font-heading">
                MM CARBON
              </span>
              <span className="self-end text-[10px] font-bold text-[#B52E32]">
                LLC
              </span>
            </span>
          </Link>

          <nav aria-label="Primary" className="hidden lg:block">
            <ul className="flex items-center gap-7">
              <li>
                <Link
                  href="/shop"
                  aria-current={pathname === "/shop" ? "page" : undefined}
                  className={`text-sm font-semibold transition ${
                    pathname === "/shop"
                      ? "text-[#B52E32] underline underline-offset-8 decoration-2"
                      : "text-[#343A40] hover:text-[#101418]"
                  }`}
                >
                  Shop All
                </Link>
              </li>

              {/* Dynamic Categories Menu */}
              {navCategories.length > 0 && (
                <li
                  ref={dropdownRef}
                  className="relative"
                  onMouseEnter={() => {
                    if (window.matchMedia("(hover: hover)").matches) {
                      setCategoriesOpen(true);
                    }
                  }}
                  onMouseLeave={() => {
                    if (window.matchMedia("(hover: hover)").matches) {
                      setCategoriesOpen(false);
                    }
                  }}
                  onBlur={(e) => {
                    if (
                      dropdownRef.current &&
                      e.relatedTarget &&
                      !dropdownRef.current.contains(e.relatedTarget as Node)
                    ) {
                      setCategoriesOpen(false);
                    }
                  }}
                >
                  <button
                    type="button"
                    aria-expanded={categoriesOpen}
                    aria-controls="header-categories-submenu"
                    onClick={() => setCategoriesOpen((prev) => !prev)}
                    className={`inline-flex items-center gap-1 text-sm font-semibold transition ${
                      isCategoryRoute
                        ? "text-[#B52E32] underline underline-offset-8 decoration-2"
                        : "text-[#343A40] hover:text-[#101418]"
                    }`}
                  >
                    <span>Categories</span>
                    <ChevronDown
                      size={14}
                      aria-hidden="true"
                      className={`transition-transform ${categoriesOpen ? "rotate-180" : ""}`}
                    />
                  </button>

                  {categoriesOpen && (
                    <ul
                      id="header-categories-submenu"
                      className="absolute left-0 top-full pt-3 z-50 min-w-[240px]"
                    >
                      <div className="border border-[#E5E7EB] bg-white py-2 shadow-lg">
                        {navCategories.map((cat) => {
                          const catHref = `/categories/${cat.slug}`;
                          const active = pathname === catHref;
                          return (
                            <li key={cat.id}>
                              <Link
                                href={catHref}
                                aria-current={active ? "page" : undefined}
                                className={`block px-4 py-2 text-xs font-semibold transition ${
                                  active
                                    ? "bg-[#F4F5F6] text-[#B52E32] border-l-2 border-[#B52E32]"
                                    : "text-[#343A40] hover:bg-[#F4F5F6] hover:text-[#101418]"
                                }`}
                              >
                                {cat.name}
                              </Link>
                            </li>
                          );
                        })}
                      </div>
                    </ul>
                  )}
                </li>
              )}

              {navLinks.slice(1).map((link) => {
                const active = pathname === link.href;
                return (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      aria-current={active ? "page" : undefined}
                      className={`text-sm font-semibold transition ${
                        active
                          ? "text-[#B52E32] underline underline-offset-8 decoration-2"
                          : "text-[#343A40] hover:text-[#101418]"
                      }`}
                    >
                      {link.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          <div className="flex items-center gap-5">
            <Link
              href="/shop"
              aria-label="Search Catalog"
              className="text-[#343A40] transition hover:text-[#101418]"
            >
              <Search size={20} />
            </Link>
            <Link
              href="/wishlist"
              aria-label="Wishlist"
              className="relative hidden text-[#343A40] transition hover:text-[#101418] sm:block"
            >
              <Heart size={20} />
              {wishlistCount > 0 && (
                <span className="absolute -right-2 -top-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#101418] px-1 text-[9px] font-bold text-white">
                  {wishlistCount}
                </span>
              )}
            </Link>
            <Link
              href="/orders"
              aria-label="Track My Orders"
              className="relative hidden text-[#343A40] transition hover:text-[#101418] sm:block"
              title="Track Orders"
            >
              <Package size={20} />
              {orderCount > 0 && (
                <span className="absolute -right-2 -top-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#101418] px-1 text-[9px] font-bold text-white">
                  {orderCount}
                </span>
              )}
            </Link>
            <Link
              href="/cart"
              aria-label="Shopping cart"
              className="relative text-[#343A40] transition hover:text-[#101418]"
            >
              <ShoppingBag size={21} />
              <span className="absolute -right-2 -top-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#B52E32] px-1 text-[9px] font-bold text-white">
                {cartCount}
              </span>
            </Link>
            <button
              type="button"
              aria-label="Toggle navigation menu"
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-site-menu"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="ml-1 text-[#101418] lg:hidden"
            >
              {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <nav
            id="mobile-site-menu"
            aria-label="Mobile Primary"
            className="border-t border-[#E5E7EB] bg-white px-5 py-4 lg:hidden"
          >
            <Link
              href="/shop"
              aria-current={pathname === "/shop" ? "page" : undefined}
              onClick={() => setMobileMenuOpen(false)}
              className="block border-b border-[#F4F5F6] py-3 text-sm font-semibold text-[#101418]"
            >
              Shop All Parts
            </Link>

            {navCategories.length > 0 && (
              <div className="border-b border-[#F4F5F6] py-2">
                <button
                  type="button"
                  aria-expanded={mobileCategoriesOpen}
                  aria-controls="mobile-categories-submenu"
                  onClick={() => setMobileCategoriesOpen((prev) => !prev)}
                  className="flex w-full items-center justify-between py-1.5 text-sm font-semibold text-[#101418]"
                >
                  <span>Categories</span>
                  <ChevronDown
                    size={16}
                    aria-hidden="true"
                    className={`transition-transform ${mobileCategoriesOpen ? "rotate-180" : ""}`}
                  />
                </button>
                {mobileCategoriesOpen && (
                  <ul id="mobile-categories-submenu" className="mt-1 space-y-1 pl-3 pb-2">
                    {navCategories.map((cat) => (
                      <li key={cat.id}>
                        <Link
                          href={`/categories/${cat.slug}`}
                          onClick={() => setMobileMenuOpen(false)}
                          className="block py-1.5 text-xs font-semibold text-[#343A40] hover:text-[#B52E32]"
                        >
                          {cat.name}
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            {navLinks.slice(1).map((link) => (
              <Link
                key={link.label}
                href={link.href}
                aria-current={pathname === link.href ? "page" : undefined}
                onClick={() => setMobileMenuOpen(false)}
                className="block border-b border-[#F4F5F6] py-3 text-sm font-semibold text-[#101418] hover:text-[#B52E32]"
              >
                {link.label}
              </Link>
            ))}

            <div className="flex gap-5 pt-3 text-xs font-bold text-[#343A40]">
              <Link href="/orders" onClick={() => setMobileMenuOpen(false)}>
                Track Orders {orderCount > 0 ? `(${orderCount})` : ""}
              </Link>
              <Link href="/wishlist" onClick={() => setMobileMenuOpen(false)}>
                Wishlist {wishlistCount > 0 ? `(${wishlistCount})` : ""}
              </Link>
            </div>
          </nav>
        )}
      </header>
    </>
  );
}
