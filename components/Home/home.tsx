"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import gsap from "gsap";
import { ArrowRight, ArrowUpRight, Check, CheckCircle2 } from "lucide-react";
import { SmartImage } from "@/components/ui/SmartImage";
import { ProductCard, StorefrontProduct } from "@/components/storefront/ProductCard";

export interface HomepageCategoryCard {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  imageUrl?: string | null;
  productCount: number;
}

export interface HomepageFeaturedSection {
  id: string;
  name: string;
  sectionTitle: string;
  slug: string;
  description?: string | null;
  products: StorefrontProduct[];
}

export interface HomepageMakeItem {
  id: string;
  name: string;
  models: Array<{
    id: string;
    name: string;
    years: Array<{ year: number }>;
    generations: string[];
    verifiedFitmentCount: number;
  }>;
}

export interface HomePageInitialData {
  categories: HomepageCategoryCard[];
  bestSellers: StorefrontProduct[];
  featuredSections: HomepageFeaturedSection[];
  newArrivals: StorefrontProduct[];
  makes: HomepageMakeItem[];
}

export default function HomePage({ initialData }: { initialData: HomePageInitialData }) {
  const pageRef = useRef<HTMLElement>(null);

  const { categories, bestSellers, featuredSections, newArrivals, makes } = initialData;

  // Vehicle Selector State
  const [selectedMake, setSelectedMake] = useState(makes[0]?.name || "");
  const [selectedModel, setSelectedModel] = useState(makes[0]?.models?.[0]?.name || "");
  const [selectedYear, setSelectedYear] = useState("");
  const [selectedTrim, setSelectedTrim] = useState("");

  // Newsletter State
  const [newsletterEmail, setNewsletterEmail] = useState("");
  const [newsletterLoading, setNewsletterLoading] = useState(false);
  const [newsletterStatus, setNewsletterStatus] = useState("");
  const [newsletterError, setNewsletterError] = useState("");

  // Subtle GSAP entrance animation respecting prefers-reduced-motion
  useEffect(() => {
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReducedMotion) return;

    const ctx = gsap.context(() => {
      gsap.from(".gsap-hero-eyebrow, .gsap-hero-title, .gsap-hero-sub, .gsap-hero-actions", {
        opacity: 0,
        y: 18,
        duration: 0.75,
        stagger: 0.1,
        ease: "power2.out",
      });
    }, pageRef);

    return () => ctx.revert();
  }, []);

  const activeMakeObj = useMemo(
    () => makes.find((m) => m.name === selectedMake) || null,
    [makes, selectedMake]
  );

  const activeModelObj = useMemo(
    () => activeMakeObj?.models.find((mod) => mod.name === selectedModel) || null,
    [activeMakeObj, selectedModel]
  );

  const handleMakeChange = (makeName: string) => {
    setSelectedMake(makeName);
    const m = makes.find((x) => x.name === makeName);
    const firstMod = m?.models?.[0];
    setSelectedModel(firstMod?.name || "");
    setSelectedYear("");
    setSelectedTrim("");
  };

  const handleModelChange = (modelName: string) => {
    setSelectedModel(modelName);
    setSelectedYear("");
    setSelectedTrim("");
  };

  const fitmentQueryUrl = useMemo(() => {
    const params = new URLSearchParams();
    if (selectedMake) params.set("make", selectedMake);
    if (selectedModel) params.set("model", selectedModel);
    if (selectedYear) params.set("year", selectedYear);
    if (selectedTrim) params.set("trim", selectedTrim);
    const qs = params.toString();
    return qs ? `/vehicle-fitment?${qs}` : "/vehicle-fitment";
  }, [selectedMake, selectedModel, selectedYear, selectedTrim]);

  const handleNewsletterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail.trim() || newsletterLoading) return;
    setNewsletterLoading(true);
    setNewsletterStatus("");
    setNewsletterError("");

    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: newsletterEmail.trim() }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Subscription failed.");
      }
      setNewsletterStatus(data.message || "Subscribed to MM Carbon updates.");
      setNewsletterEmail("");
    } catch (err: unknown) {
      setNewsletterError(
        err instanceof Error ? err.message : "Unable to subscribe right now."
      );
    } finally {
      setNewsletterLoading(false);
    }
  };

  return (
    <main ref={pageRef} className="min-h-screen bg-white text-[#101418]">
      {/* 1. HERO SECTION */}
      <section className="border-b border-[#E5E7EB] bg-[#F4F5F6]">
        <div className="mx-auto grid max-w-7xl items-stretch lg:grid-cols-12">
          <div className="flex flex-col justify-center px-4 py-16 sm:px-6 lg:col-span-6 lg:px-8 lg:py-24">
            <p className="gsap-hero-eyebrow text-xs font-bold uppercase tracking-[0.22em] text-[#B52E32]">
              MM Carbon LLC · Automotive Aftermarket
            </p>
            <h1 className="gsap-hero-title mt-4 max-w-xl text-4xl font-extrabold leading-[1.04] tracking-tight text-[#101418] sm:text-5xl xl:text-6xl font-heading">
              Performance Parts.
              <span className="block text-[#101418]">
                Engineered for Your <span className="text-[#B52E32]">Drive.</span>
              </span>
            </h1>
            <p className="gsap-hero-sub mt-6 max-w-lg text-base leading-relaxed text-[#343A40]">
              Discover premium automotive upgrades, custom steering wheels, performance components, and accessories built for enthusiasts.
            </p>

            <div className="gsap-hero-actions mt-9 flex flex-wrap items-center gap-4">
              <Link
                href="/shop"
                className="inline-flex items-center gap-2.5 bg-[#B52E32] px-7 py-4 text-xs font-bold uppercase tracking-[0.14em] text-white transition hover:bg-[#962427]"
              >
                Shop All Parts <ArrowRight size={15} />
              </Link>
              <Link
                href="/vehicle-fitment"
                className="inline-flex items-center gap-2.5 border border-[#101418] bg-white px-7 py-4 text-xs font-bold uppercase tracking-[0.14em] text-[#101418] transition hover:bg-[#101418] hover:text-white"
              >
                Find Your Vehicle
              </Link>
            </div>

            <dl className="mt-12 grid grid-cols-3 gap-6 border-t border-[#E5E7EB] pt-8 max-w-lg">
              <div>
                <dt className="text-[11px] font-semibold uppercase tracking-wider text-[#343A40]">
                  Fitment Standard
                </dt>
                <dd className="mt-1 text-sm font-bold text-[#101418] font-heading">
                  OEM Spec Cores
                </dd>
              </div>
              <div>
                <dt className="text-[11px] font-semibold uppercase tracking-wider text-[#343A40]">
                  Fulfillment
                </dt>
                <dd className="mt-1 text-sm font-bold text-[#101418] font-heading">
                  Tracked USA Ship
                </dd>
              </div>
              <div>
                <dt className="text-[11px] font-semibold uppercase tracking-wider text-[#343A40]">
                  Architecture
                </dt>
                <dd className="mt-1 text-sm font-bold text-[#101418] font-heading">
                  Multi-Category
                </dd>
              </div>
            </dl>
          </div>

          <div className="relative min-h-[360px] bg-[#101418] sm:min-h-[460px] lg:col-span-6 lg:min-h-[620px] lg:border-l lg:border-[#E5E7EB]">
            <Image
              src="/Carbon Fiber Sports Car Cockpit.png"
              alt="Custom carbon fiber steering wheel and performance cockpit interior"
              fill
              preload
              fetchPriority="high"
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover object-center"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#101418]/50 via-transparent to-transparent" />
            <div className="absolute bottom-6 left-6 right-6 flex items-end justify-between border-t border-white/20 pt-4 text-white">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-white/80">
                  Precision Cockpit & Chassis Hardware
                </p>
                <p className="mt-0.5 text-sm font-semibold font-heading">
                  Direct-Fit Aftermarket Engineering
                </p>
              </div>
              <span className="hidden sm:inline-block bg-[#101418]/85 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-white">
                MM Carbon LLC
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* 2. SHOP BY CATEGORY (100% Dynamic from Database) */}
      {categories.length > 0 && (
        <section
          aria-labelledby="shop-by-category-heading"
          className="border-b border-[#E5E7EB] bg-white px-4 py-16 sm:px-6 lg:px-8 lg:py-24"
        >
          <div className="mx-auto max-w-7xl">
            <div className="mb-12 flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#B52E32]">
                  Departments
                </p>
                <h2
                  id="shop-by-category-heading"
                  className="mt-2 text-3xl font-extrabold tracking-tight text-[#101418] sm:text-4xl font-heading"
                >
                  Shop by Category
                </h2>
              </div>
              <Link
                href="/shop"
                className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.14em] text-[#101418] transition hover:text-[#B52E32]"
              >
                View Full Catalog <ArrowUpRight size={15} />
              </Link>
            </div>

            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {categories.map((category) => (
                <Link
                  key={category.id}
                  href={`/categories/${category.slug}`}
                  className="group flex flex-col justify-between border border-[#E5E7EB] bg-white transition-colors duration-200 hover:border-[#101418]"
                >
                  <div>
                    <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#101418]">
                      {category.imageUrl ? (
                        <SmartImage
                          src={category.imageUrl}
                          alt={category.name}
                          fill
                          loading="lazy"
                          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                          className="object-cover object-center transition-transform duration-500 group-hover:scale-[1.04]"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center px-4 text-center">
                          <span className="text-xs font-bold uppercase tracking-[0.2em] text-zinc-400 font-heading">
                            {category.name}
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="p-5 pb-4">
                      <h3 className="text-base font-bold text-[#101418] group-hover:text-[#B52E32] transition-colors font-heading">
                        {category.name}
                      </h3>
                      {category.description && (
                        <p className="mt-2 text-xs leading-relaxed text-[#343A40] line-clamp-2">
                          {category.description}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between border-t border-[#E5E7EB] px-5 py-3.5 text-xs font-bold text-[#101418]">
                    <span className="uppercase tracking-[0.12em] group-hover:text-[#B52E32] transition-colors">
                      Shop Now
                    </span>
                    <ArrowRight
                      size={14}
                      className="transition-transform duration-200 group-hover:translate-x-1 group-hover:text-[#B52E32]"
                    />
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 3. SHOP BY VEHICLE */}
      <section
        id="shop-by-vehicle"
        aria-labelledby="shop-by-vehicle-heading"
        className="border-b border-[#E5E7EB] bg-[#F4F5F6] px-4 py-12 sm:px-6 lg:px-8 lg:py-16"
      >
        <div className="mx-auto max-w-7xl border border-[#E5E7EB] bg-white p-6 sm:p-8 lg:p-10">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#B52E32]">
                Fitment Verification
              </p>
              <h2
                id="shop-by-vehicle-heading"
                className="mt-1.5 text-2xl font-extrabold text-[#101418] sm:text-3xl font-heading"
              >
                Shop by Vehicle
              </h2>
              <p className="mt-1 text-xs text-[#343A40]">
                Filter parts backed by verified database fitment records for your exact platform.
              </p>
            </div>
            {activeModelObj && activeModelObj.verifiedFitmentCount > 0 && (
              <span className="border border-[#E5E7EB] bg-[#F4F5F6] px-3 py-1.5 text-[11px] font-bold text-[#101418]">
                {activeModelObj.verifiedFitmentCount} verified fitment{" "}
                {activeModelObj.verifiedFitmentCount === 1 ? "record" : "records"} for{" "}
                {selectedMake} {selectedModel}
              </span>
            )}
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <div>
              <label
                htmlFor="home-fitment-make"
                className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-[#343A40]"
              >
                Make
              </label>
              <select
                id="home-fitment-make"
                value={selectedMake}
                onChange={(e) => handleMakeChange(e.target.value)}
                className="w-full border border-[#E5E7EB] bg-[#F4F5F6] px-3.5 py-3 text-sm font-medium text-[#101418] outline-none focus:border-[#101418] focus:bg-white"
              >
                {makes.length === 0 ? (
                  <option value="">Select Make</option>
                ) : (
                  makes.map((m) => (
                    <option key={m.id} value={m.name}>
                      {m.name}
                    </option>
                  ))
                )}
              </select>
            </div>

            <div>
              <label
                htmlFor="home-fitment-model"
                className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-[#343A40]"
              >
                Model
              </label>
              <select
                id="home-fitment-model"
                value={selectedModel}
                onChange={(e) => handleModelChange(e.target.value)}
                disabled={!activeMakeObj || activeMakeObj.models.length === 0}
                className="w-full border border-[#E5E7EB] bg-[#F4F5F6] px-3.5 py-3 text-sm font-medium text-[#101418] outline-none focus:border-[#101418] focus:bg-white disabled:opacity-50"
              >
                {!activeMakeObj || activeMakeObj.models.length === 0 ? (
                  <option value="">All Models</option>
                ) : (
                  activeMakeObj.models.map((mod) => (
                    <option key={mod.id} value={mod.name}>
                      {mod.name}
                    </option>
                  ))
                )}
              </select>
            </div>

            <div>
              <label
                htmlFor="home-fitment-year"
                className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-[#343A40]"
              >
                Year
              </label>
              <select
                id="home-fitment-year"
                value={selectedYear}
                onChange={(e) => setSelectedYear(e.target.value)}
                className="w-full border border-[#E5E7EB] bg-[#F4F5F6] px-3.5 py-3 text-sm font-medium text-[#101418] outline-none focus:border-[#101418] focus:bg-white"
              >
                <option value="">All Supported Years</option>
                {(activeModelObj?.years || []).map((yr) => (
                  <option key={yr.year} value={String(yr.year)}>
                    {yr.year}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="home-fitment-trim"
                className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-[#343A40]"
              >
                Trim / Generation
              </label>
              <select
                id="home-fitment-trim"
                value={selectedTrim}
                onChange={(e) => setSelectedTrim(e.target.value)}
                disabled={!activeModelObj || activeModelObj.generations.length === 0}
                className="w-full border border-[#E5E7EB] bg-[#F4F5F6] px-3.5 py-3 text-sm font-medium text-[#101418] outline-none focus:border-[#101418] focus:bg-white disabled:opacity-60"
              >
                <option value="">
                  {activeModelObj && activeModelObj.generations.length > 0
                    ? "All Trims / Generations"
                    : "Standard Fitment"}
                </option>
                {(activeModelObj?.generations || []).map((gen) => (
                  <option key={gen} value={gen}>
                    {gen}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-end">
              <Link
                href={fitmentQueryUrl}
                className="inline-flex w-full items-center justify-center gap-2 bg-[#101418] px-5 py-3 text-xs font-bold uppercase tracking-[0.14em] text-white transition hover:bg-[#B52E32] h-[46px]"
              >
                Search Fitment <ArrowRight size={14} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 4. BEST SELLERS */}
      {bestSellers.length > 0 && (
        <section
          aria-labelledby="best-sellers-heading"
          className="border-b border-[#E5E7EB] bg-white px-4 py-16 sm:px-6 lg:px-8 lg:py-24"
        >
          <div className="mx-auto max-w-7xl">
            <div className="mb-12 flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#B52E32]">
                  Proven Upgrades
                </p>
                <h2
                  id="best-sellers-heading"
                  className="mt-2 text-3xl font-extrabold tracking-tight text-[#101418] sm:text-4xl font-heading"
                >
                  Best Sellers
                </h2>
              </div>
              <Link
                href="/shop?sort=popular"
                className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.14em] text-[#101418] transition hover:text-[#B52E32]"
              >
                Shop Best Sellers <ArrowUpRight size={15} />
              </Link>
            </div>

            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {bestSellers.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 5. FEATURED CATEGORIES (Dynamic Admin-Configured Product Sections; Empty Sections Automatically Omitted) */}
      {featuredSections.map((section, idx) => (
        <section
          key={section.id}
          aria-labelledby={`section-heading-${section.slug}`}
          className={`border-b border-[#E5E7EB] px-4 py-16 sm:px-6 lg:px-8 lg:py-24 ${
            idx % 2 === 0 ? "bg-[#F4F5F6]" : "bg-white"
          }`}
        >
          <div className="mx-auto max-w-7xl">
            <div className="mb-12 flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#B52E32]">
                  {section.name}
                </p>
                <h2
                  id={`section-heading-${section.slug}`}
                  className="mt-2 text-3xl font-extrabold tracking-tight text-[#101418] sm:text-4xl font-heading"
                >
                  {section.sectionTitle}
                </h2>
                {section.description && (
                  <p className="mt-2 max-w-xl text-sm text-[#343A40]">
                    {section.description}
                  </p>
                )}
              </div>
              <Link
                href={`/categories/${section.slug}`}
                className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.14em] text-[#101418] transition hover:text-[#B52E32]"
              >
                Explore {section.name} <ArrowUpRight size={15} />
              </Link>
            </div>

            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {section.products.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          </div>
        </section>
      ))}

      {/* 6. NEW ARRIVALS */}
      {newArrivals.length > 0 && (
        <section
          aria-labelledby="new-arrivals-heading"
          className="border-b border-[#E5E7EB] bg-white px-4 py-16 sm:px-6 lg:px-8 lg:py-24"
        >
          <div className="mx-auto max-w-7xl">
            <div className="mb-12 flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#B52E32]">
                  Latest Releases
                </p>
                <h2
                  id="new-arrivals-heading"
                  className="mt-2 text-3xl font-extrabold tracking-tight text-[#101418] sm:text-4xl font-heading"
                >
                  New Arrivals
                </h2>
                <p className="mt-2 max-w-lg text-sm text-[#343A40]">
                  Recently published parts and components added to the MM Carbon catalog.
                </p>
              </div>
              <Link
                href="/shop?sort=newest"
                className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.14em] text-[#101418] transition hover:text-[#B52E32]"
              >
                View All Releases <ArrowUpRight size={15} />
              </Link>
            </div>

            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {newArrivals.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 7. WHY MM CARBON */}
      <section
        aria-labelledby="why-mm-carbon-heading"
        className="border-b border-[#E5E7EB] bg-[#F4F5F6] px-4 py-16 sm:px-6 lg:px-8 lg:py-24"
      >
        <div className="mx-auto max-w-7xl">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#B52E32]">
              Engineering Standards
            </p>
            <h2
              id="why-mm-carbon-heading"
              className="mt-2 text-3xl font-extrabold tracking-tight text-[#101418] sm:text-4xl font-heading"
            >
              Why MM Carbon
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#343A40]">
              Built for enthusiasts who expect factory-grade tolerances, authentic materials, and transparent USA order fulfillment.
            </p>
          </div>

          <div className="mt-12 grid border-t border-l border-[#E5E7EB] bg-white sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                num: "01",
                title: "Verified Platform Fitment",
                body: "Every vehicle fitment listing is tied to specific chassis, model year, and OEM mounting architecture.",
              },
              {
                num: "02",
                title: "Motorsport-Grade Materials",
                body: "Authentic 3K twill carbon fiber, forged composites, Italian Nappa leather, and precision-machined hardware.",
              },
              {
                num: "03",
                title: "Transparent USA Shipping",
                body: "Clear per-item shipping rates at checkout with live order status synchronization and email tracking.",
              },
              {
                num: "04",
                title: "Enthusiast Technical Support",
                body: "Direct guidance on harness compatibility, brake clearance, and installation from automotive specialists.",
              },
            ].map((pillar) => (
              <div
                key={pillar.num}
                className="border-r border-b border-[#E5E7EB] p-7 lg:p-8"
              >
                <span className="font-mono text-xs font-bold text-[#B52E32]">
                  {pillar.num}
                </span>
                <h3 className="mt-4 text-base font-bold text-[#101418] font-heading">
                  {pillar.title}
                </h3>
                <p className="mt-2.5 text-xs leading-relaxed text-[#343A40]">
                  {pillar.body}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 8. CRAFTSMANSHIP SHOWCASE */}
      <section
        aria-labelledby="craftsmanship-heading"
        className="bg-[#101418] text-white"
      >
        <div className="mx-auto grid max-w-7xl lg:grid-cols-12">
          <div className="flex flex-col justify-center px-4 py-16 sm:px-6 lg:col-span-6 lg:px-8 lg:py-24">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#B52E32]">
              OEM Core Engineering
            </p>
            <h2
              id="craftsmanship-heading"
              className="mt-3 max-w-lg text-3xl font-extrabold leading-tight sm:text-4xl lg:text-5xl font-heading"
            >
              Motorsport Craftsmanship Meets Direct Fitment.
            </h2>
            <p className="mt-5 max-w-lg text-sm leading-7 text-zinc-300">
              Our signature steering wheels and cockpit components are engineered around genuine factory cores to guarantee seamless OEM airbag transfer, multifunction button retention, and purposeful driver ergonomics.
            </p>

            <ul className="mt-8 grid gap-3.5 text-xs text-zinc-200 sm:grid-cols-2">
              {[
                "Authentic 3K Twill & Forged Carbon Fiber",
                "Perforated Italian Leather & Alcantara",
                "Hand-Stitched Motorsport Accents",
                "UV-Protected Gloss & Matte Finishes",
                "Contoured Flat-Bottom Ergonomics",
                "Retains Factory Controls & Paddles",
              ].map((spec) => (
                <li key={spec} className="flex items-center gap-2.5">
                  <Check size={15} className="shrink-0 text-[#B52E32]" />
                  <span>{spec}</span>
                </li>
              ))}
            </ul>

            <div className="mt-10">
              <Link
                href="/categories/steering-wheels"
                className="inline-flex items-center gap-2.5 bg-[#B52E32] px-7 py-4 text-xs font-bold uppercase tracking-[0.14em] text-white transition hover:bg-[#962427]"
              >
                Explore Steering Wheels <ArrowRight size={15} />
              </Link>
            </div>
          </div>

          <div className="relative min-h-[420px] overflow-hidden border-t border-zinc-800 lg:col-span-6 lg:min-h-[580px] lg:border-t-0 lg:border-l">
            <Image
              src="/mm-carbon-craftsmanship.jpg"
              alt="Handcrafted carbon fiber performance steering wheel with red contrast stitching"
              fill
              loading="lazy"
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover object-center"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#101418]/75 via-transparent to-transparent" />
            <div className="absolute bottom-8 left-8 right-8">
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#B52E32]">
                Precision Engineering
              </p>
              <p className="mt-1.5 text-xl font-bold text-white font-heading">
                Crafted Without Compromise.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 9. NEWSLETTER */}
      <section
        aria-labelledby="homepage-newsletter-heading"
        className="border-t border-[#E5E7EB] bg-[#F4F5F6] px-4 py-16 sm:px-6 lg:px-8 lg:py-20"
      >
        <div className="mx-auto grid max-w-7xl items-center gap-8 border border-[#E5E7EB] bg-white p-8 sm:p-10 lg:grid-cols-12 lg:p-12">
          <div className="lg:col-span-6">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#B52E32]">
              Stay in the Loop
            </p>
            <h2
              id="homepage-newsletter-heading"
              className="mt-2 text-2xl font-extrabold text-[#101418] sm:text-3xl font-heading"
            >
              New Category Releases & Platform Fitment Updates.
            </h2>
            <p className="mt-2 max-w-md text-xs leading-relaxed text-[#343A40]">
              Subscribe for new performance part releases, verified chassis compatibility additions, and restock notifications.
            </p>
          </div>

          <div className="lg:col-span-6">
            <form
              onSubmit={handleNewsletterSubmit}
              method="POST"
              className="flex flex-col gap-3 sm:flex-row"
            >
              <label htmlFor="homepage-newsletter-email" className="sr-only">
                Email address
              </label>
              <input
                id="homepage-newsletter-email"
                name="email"
                type="email"
                required
                autoComplete="email"
                value={newsletterEmail}
                onChange={(e) => {
                  setNewsletterEmail(e.target.value);
                  if (newsletterError) setNewsletterError("");
                }}
                placeholder="Enter your email address"
                className="min-w-0 flex-1 border border-[#E5E7EB] bg-[#F4F5F6] px-4 py-3.5 text-sm text-[#101418] outline-none placeholder:text-zinc-400 focus:border-[#101418] focus:bg-white"
              />
              <button
                type="submit"
                disabled={newsletterLoading}
                className="inline-flex shrink-0 items-center justify-center gap-2 bg-[#101418] px-7 py-3.5 text-xs font-bold uppercase tracking-[0.14em] text-white transition hover:bg-[#B52E32] disabled:opacity-50"
              >
                {newsletterLoading ? "Subscribing..." : "Subscribe"}
                <ArrowRight size={14} />
              </button>
            </form>

            {newsletterStatus && (
              <p
                role="status"
                aria-live="polite"
                className="mt-3 flex items-center gap-1.5 text-xs font-semibold text-emerald-700"
              >
                <CheckCircle2 size={14} /> {newsletterStatus}
              </p>
            )}

            {newsletterError && (
              <p role="alert" className="mt-3 text-xs font-semibold text-[#B52E32]">
                {newsletterError}
              </p>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}
