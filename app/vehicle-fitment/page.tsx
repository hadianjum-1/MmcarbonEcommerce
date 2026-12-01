"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  CheckCircle2,
  ArrowRight,
  CarFront,
  ShoppingBag,
  Star,
  Truck,
  ShieldCheck,
  Search,
} from "lucide-react";
import { useCart } from "@/lib/cart-context";
import { SmartImage } from "@/components/ui/SmartImage";

interface MakeOption {
  id: string;
  name: string;
  slug: string;
  models: Array<{
    id: string;
    name: string;
    slug: string;
    years: Array<{ id: string; year: number }>;
    generations?: string[];
  }>;
}

interface FitmentProduct {
  id: string;
  name: string;
  slug: string;
  sku: string;
  shortDescription?: string | null;
  basePrice: number;
  salePrice?: number | null;
  shippingRate?: number;
  rating?: string | null;
  reviewCount: number;
  isBestSeller?: boolean;
  primaryImage?: { url: string; alt?: string | null } | null;
  images?: Array<{ url: string; alt?: string | null }>;
  fitments?: Array<{
    generation?: string | null;
    compatibilityNotes?: string | null;
    model?: { name: string; make?: { name: string } };
    year?: { year: number } | null;
    trim?: { name: string } | null;
  }>;
}

function VehicleFitmentContent() {
  const searchParams = useSearchParams();
  const { addToCart } = useCart();

  const [makes, setMakes] = useState<MakeOption[]>([]);
  const [loadingMakes, setLoadingMakes] = useState(true);

  const [selectedMake, setSelectedMake] = useState("");
  const [selectedModel, setSelectedModel] = useState("");
  const [selectedYear, setSelectedYear] = useState("");
  const [selectedTrim, setSelectedTrim] = useState("");

  const [products, setProducts] = useState<FitmentProduct[]>([]);
  const [searching, setSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);

  const runSearch = useCallback(
    async (makeVal: string, modelVal: string, yearVal: string, trimVal: string) => {
      setSearching(true);
      setHasSearched(true);
      try {
        const params = new URLSearchParams();
        if (makeVal) params.set("make", makeVal);
        if (modelVal) params.set("model", modelVal);
        if (yearVal) params.set("year", yearVal);
        if (trimVal) params.set("trim", trimVal);

        const res = await fetch(`/api/products?${params.toString()}`);
        const data = await res.json();
        if (data.success) {
          setProducts(data.products || []);
        } else {
          setProducts([]);
        }
      } catch {
        setProducts([]);
      } finally {
        setSearching(false);
      }
    },
    []
  );

  useEffect(() => {
    const urlMake = searchParams.get("make") || "";
    const urlModel = searchParams.get("model") || "";
    const urlYear = searchParams.get("year") || "";
    const urlTrim = searchParams.get("trim") || "";

    fetch("/api/fitment")
      .then((r) => r.json())
      .then((data) => {
        const list: MakeOption[] = data.success && data.makes ? data.makes : [];
        setMakes(list);

        if (list.length > 0) {
          const matchedMake =
            list.find((m) => m.name.toLowerCase() === urlMake.toLowerCase()) || list[0];
          const matchedModel =
            matchedMake.models.find((mod) =>
              mod.name.toLowerCase().includes(urlModel.toLowerCase())
            ) || matchedMake.models[0];

          const makeName = matchedMake.name;
          const modelName = matchedModel?.name || "";
          const validYear =
            urlYear &&
            matchedModel?.years?.some((y) => String(y.year) === String(urlYear))
              ? urlYear
              : "";
          const validTrim =
            urlTrim && matchedModel?.generations?.includes(urlTrim) ? urlTrim : "";

          setSelectedMake(makeName);
          setSelectedModel(modelName);
          setSelectedYear(validYear);
          setSelectedTrim(validTrim);

          runSearch(makeName, modelName, validYear, validTrim);
        } else if (urlMake || urlModel) {
          setSelectedMake(urlMake);
          setSelectedModel(urlModel);
          setSelectedYear(urlYear);
          setSelectedTrim(urlTrim);
          runSearch(urlMake, urlModel, urlYear, urlTrim);
        }
      })
      .catch(() => {})
      .finally(() => setLoadingMakes(false));
  }, [searchParams, runSearch]);

  const activeMakeObj = useMemo(
    () => makes.find((m) => m.name === selectedMake) || null,
    [makes, selectedMake]
  );

  const activeModelObj = useMemo(
    () => activeMakeObj?.models.find((mod) => mod.name === selectedModel) || null,
    [activeMakeObj, selectedModel]
  );

  const handleMakeChange = (nextMake: string) => {
    setSelectedMake(nextMake);
    const mObj = makes.find((m) => m.name === nextMake);
    const firstMod = mObj?.models?.[0];
    setSelectedModel(firstMod?.name || "");
    setSelectedYear("");
    setSelectedTrim("");
  };

  const handleModelChange = (nextModel: string) => {
    setSelectedModel(nextModel);
    setSelectedYear("");
    setSelectedTrim("");
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    runSearch(selectedMake, selectedModel, selectedYear, selectedTrim);
  };

  return (
    <main className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="mx-auto mb-10 max-w-2xl text-center">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#B52E32]">
          Live Fitment Verification Database
        </p>
        <h1 className="mt-2 text-3xl font-extrabold text-[#101418] sm:text-4xl font-heading">
          Find Parts for Your Vehicle
        </h1>
        <p className="mt-3 text-sm text-[#343A40]">
          Select your Make, Model, Year, and Trim/Generation to browse parts backed by verified compatibility records.
        </p>
      </div>

      {/* Selector Card */}
      <form
        onSubmit={handleFormSubmit}
        className="mx-auto max-w-5xl border border-[#E5E7EB] bg-[#F4F5F6] p-6 sm:p-8"
      >
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label htmlFor="vf-make" className="mb-1.5 block text-xs font-bold text-[#343A40]">
              1. Make
            </label>
            <select
              id="vf-make"
              value={selectedMake}
              onChange={(e) => handleMakeChange(e.target.value)}
              disabled={loadingMakes}
              className="w-full border border-[#E5E7EB] bg-white px-4 py-3 text-sm font-semibold text-[#101418] outline-none focus:border-[#101418]"
            >
              {makes.length === 0 ? (
                <option value="">No makes configured</option>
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
            <label htmlFor="vf-model" className="mb-1.5 block text-xs font-bold text-[#343A40]">
              2. Model
            </label>
            <select
              id="vf-model"
              value={selectedModel}
              onChange={(e) => handleModelChange(e.target.value)}
              disabled={!activeMakeObj || activeMakeObj.models.length === 0}
              className="w-full border border-[#E5E7EB] bg-white px-4 py-3 text-sm font-semibold text-[#101418] outline-none focus:border-[#101418]"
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
            <label htmlFor="vf-year" className="mb-1.5 block text-xs font-bold text-[#343A40]">
              3. Model Year
            </label>
            <select
              id="vf-year"
              value={selectedYear}
              onChange={(e) => setSelectedYear(e.target.value)}
              className="w-full border border-[#E5E7EB] bg-white px-4 py-3 text-sm font-semibold text-[#101418] outline-none focus:border-[#101418]"
            >
              <option value="">All Supported Years</option>
              {(activeModelObj?.years || []).map((yr) => (
                <option key={yr.id} value={String(yr.year)}>
                  {yr.year}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="vf-trim" className="mb-1.5 block text-xs font-bold text-[#343A40]">
              4. Trim / Generation
            </label>
            <select
              id="vf-trim"
              value={selectedTrim}
              onChange={(e) => setSelectedTrim(e.target.value)}
              disabled={!activeModelObj?.generations || activeModelObj.generations.length === 0}
              className="w-full border border-[#E5E7EB] bg-white px-4 py-3 text-sm font-semibold text-[#101418] outline-none focus:border-[#101418] disabled:opacity-60"
            >
              <option value="">
                {activeModelObj?.generations && activeModelObj.generations.length > 0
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
        </div>

        <button
          type="submit"
          disabled={searching}
          className="mt-6 flex w-full items-center justify-center gap-2 bg-[#B52E32] py-3.5 text-xs font-bold uppercase tracking-[0.14em] text-white transition hover:bg-[#962427] disabled:opacity-50"
        >
          <Search size={15} />
          {searching ? "Checking Fitment Database..." : "Check Compatible Parts"}
          <ArrowRight size={15} />
        </button>

        {/* Quick-Jump Vehicle Pills */}
        {makes.length > 0 && (
          <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-[#E5E7EB] pt-4">
            <span className="text-[11px] font-bold text-[#343A40]">Platforms:</span>
            {makes.flatMap((m) =>
              m.models.slice(0, 2).map((mod) => (
                <button
                  key={mod.id}
                  type="button"
                  onClick={() => {
                    setSelectedMake(m.name);
                    setSelectedModel(mod.name);
                    setSelectedYear("");
                    setSelectedTrim("");
                    runSearch(m.name, mod.name, "", "");
                  }}
                  className={`px-3 py-1 text-[11px] font-bold transition ${
                    selectedMake === m.name && selectedModel === mod.name
                      ? "bg-[#101418] text-white"
                      : "border border-[#E5E7EB] bg-white text-[#343A40] hover:border-[#101418]"
                  }`}
                >
                  {m.name} {mod.name}
                </button>
              ))
            )}
          </div>
        )}
      </form>

      {/* Results Section */}
      {hasSearched && (
        <div className="mt-12 space-y-8">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E5E7EB] pb-4">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 size={20} className="shrink-0 text-emerald-600" />
              <div>
                <h2 className="text-xl font-extrabold font-heading text-[#101418]">
                  {selectedYear ? `${selectedYear} ` : ""}
                  {selectedMake} {selectedModel || "All Models"}
                  {selectedTrim ? ` (${selectedTrim})` : ""}
                </h2>
                <p className="text-xs text-[#343A40]">
                  Showing {products.length} verified compatible{" "}
                  {products.length === 1 ? "part" : "parts"}
                </p>
              </div>
            </div>

            <Link href="/shop" className="text-xs font-bold text-[#B52E32] hover:underline">
              Browse Full Catalog →
            </Link>
          </div>

          {searching ? (
            <div className="py-16 text-center text-sm font-semibold text-[#343A40]">
              Loading compatible parts...
            </div>
          ) : products.length === 0 ? (
            <div className="mx-auto max-w-2xl border border-[#E5E7EB] bg-[#F4F5F6] px-6 py-16 text-center">
              <CarFront size={44} className="mx-auto text-zinc-400" />
              <h3 className="mt-4 text-lg font-extrabold text-[#101418] font-heading">
                No Verified Fitment Record Found for {selectedYear} {selectedMake} {selectedModel}
              </h3>
              <p className="mx-auto mt-2 max-w-md text-xs leading-relaxed text-[#343A40]">
                We only display compatibility claims backed by verified product fitment records. Contact our fitment specialists with your VIN or chassis code to verify availability.
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <Link
                  href="/contact"
                  className="inline-flex items-center gap-2 bg-[#B52E32] px-6 py-3 text-xs font-bold uppercase tracking-wider text-white transition hover:bg-[#962427]"
                >
                  Request Vehicle Fitment Check <ArrowRight size={14} />
                </Link>
                <Link
                  href="/shop"
                  className="inline-flex items-center gap-2 border border-[#101418] bg-white px-6 py-3 text-xs font-bold uppercase tracking-wider text-[#101418] transition hover:bg-[#101418] hover:text-white"
                >
                  View All Parts
                </Link>
              </div>
            </div>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {products.map((p) => {
                const imgUrl = p.primaryImage?.url || p.images?.[0]?.url;
                const matchedFit = p.fitments?.[0];

                return (
                  <article
                    key={p.id}
                    className="group flex flex-col justify-between border border-[#E5E7EB] bg-white transition hover:border-[#343A40] hover:shadow-md"
                  >
                    <div>
                      <Link
                        href={`/products/${p.slug}`}
                        className="relative block aspect-[4/3] overflow-hidden bg-[#F4F5F6]"
                      >
                        {imgUrl ? (
                          <SmartImage
                            src={imgUrl}
                            alt={p.name}
                            fill
                            loading="lazy"
                            sizes="(max-width: 640px) 100vw, 33vw"
                            className="object-cover transition duration-300 group-hover:scale-[1.03]"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center bg-[#101418] px-4 text-center text-xs font-bold text-zinc-300">
                            {p.name}
                          </div>
                        )}
                        <span className="absolute left-3 top-3 inline-flex items-center gap-1 bg-[#101418] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white">
                          <ShieldCheck size={12} className="text-emerald-400" /> Verified Fit
                        </span>
                      </Link>

                      <div className="p-5">
                        <p className="font-mono text-[10px] uppercase text-zinc-400">
                          SKU: {p.sku}
                        </p>
                        <Link
                          href={`/products/${p.slug}`}
                          className="mt-1 block hover:text-[#B52E32] transition"
                        >
                          <h3 className="text-base font-bold text-[#101418] line-clamp-2 font-heading">
                            {p.name}
                          </h3>
                        </Link>

                        {matchedFit && (
                          <div className="mt-3 border border-[#E5E7EB] bg-[#F4F5F6] p-3 text-[11px] text-[#343A40] space-y-1">
                            {(matchedFit.generation || matchedFit.trim?.name) && (
                              <p>
                                <strong className="text-[#101418]">Chassis / Trim:</strong>{" "}
                                {matchedFit.generation || matchedFit.trim?.name}
                              </p>
                            )}
                            <p>
                              <strong className="text-[#101418]">Fitment:</strong>{" "}
                              {matchedFit.compatibilityNotes || "Direct bolt-on OEM fitment."}
                            </p>
                          </div>
                        )}

                        <div className="mt-3 flex items-center justify-between text-xs text-[#343A40]">
                          {p.reviewCount > 0 && p.rating ? (
                            <span className="flex items-center gap-1">
                              <Star size={12} className="text-[#B52E32]" fill="currentColor" />
                              <strong className="text-[#101418]">{p.rating}</strong> ({p.reviewCount})
                            </span>
                          ) : (
                            <span className="text-[11px] text-zinc-400">Direct OEM Fit</span>
                          )}
                          <span className="inline-flex items-center gap-1 font-semibold">
                            <Truck size={12} className="text-[#B52E32]" />
                            {Number(p.shippingRate || 0) === 0
                              ? "Free Ship"
                              : `+$${Number(p.shippingRate).toFixed(2)} ship`}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-3 border-t border-[#E5E7EB] p-5 pt-4">
                      <div>
                        <span className="block text-[11px] text-zinc-400">Price</span>
                        <span className="text-xl font-extrabold text-[#101418] font-heading">
                          ${Number(p.salePrice ?? p.basePrice).toFixed(2)}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <Link
                          href={`/products/${p.slug}`}
                          className="border border-[#E5E7EB] px-3.5 py-2.5 text-xs font-bold text-[#101418] transition hover:border-[#101418]"
                        >
                          Details
                        </Link>
                        <button
                          type="button"
                          onClick={() =>
                            addToCart({
                              productId: p.id,
                              name: p.name,
                              price: Number(p.salePrice ?? p.basePrice),
                              shippingRate: Number(p.shippingRate || 0),
                              quantity: 1,
                              imageUrl: imgUrl,
                            })
                          }
                          aria-label={`Add ${p.name} to cart`}
                          className="inline-flex items-center gap-1.5 bg-[#101418] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#B52E32]"
                        >
                          <ShoppingBag size={14} /> Add
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}
    </main>
  );
}

export default function VehicleFitmentPage() {
  return (
    <Suspense
      fallback={
        <div className="py-24 text-center text-sm text-[#343A40]">
          Loading vehicle fitment engine...
        </div>
      }
    >
      <VehicleFitmentContent />
    </Suspense>
  );
}
