"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Expand,
  ShieldCheck,
  X,
} from "lucide-react";
import { SmartImage } from "@/components/ui/SmartImage";

export interface GalleryBuildItem {
  id: string;
  src: string;
  title: string;
  make: string;
  years?: string;
  finish: string;
  fitmentNote: string;
  badge: string;
}

interface GalleryClientProps {
  items: GalleryBuildItem[];
}

export function GalleryClient({ items }: GalleryClientProps) {
  const [selectedMake, setSelectedMake] = useState<string>("All");
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const makes = useMemo(() => {
    const unique = Array.from(new Set(items.map((item) => item.make))).sort();
    return ["All", ...unique];
  }, [items]);

  const filteredItems = useMemo(() => {
    if (selectedMake === "All") return items;
    return items.filter((item) => item.make === selectedMake);
  }, [items, selectedMake]);

  const activeItem = activeIndex !== null ? filteredItems[activeIndex] ?? null : null;

  useEffect(() => {
    if (activeIndex === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setActiveIndex(null);
      } else if (e.key === "ArrowRight") {
        setActiveIndex((prev) =>
          prev === null ? null : (prev + 1) % filteredItems.length
        );
      } else if (e.key === "ArrowLeft") {
        setActiveIndex((prev) =>
          prev === null ? null : (prev - 1 + filteredItems.length) % filteredItems.length
        );
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeIndex, filteredItems.length]);

  return (
    <div>
      {/* Filter Bar */}
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-[#e5e7eb] pb-5">
        <div className="flex flex-wrap items-center gap-2">
          {makes.map((make) => {
            const count =
              make === "All"
                ? items.length
                : items.filter((i) => i.make === make).length;
            const isActive = selectedMake === make;
            return (
              <button
                key={make}
                type="button"
                onClick={() => {
                  setSelectedMake(make);
                  setActiveIndex(null);
                }}
                className={`px-4 py-2 text-xs font-bold tracking-wide transition border ${
                  isActive
                    ? "border-[#101418] bg-[#101418] text-white"
                    : "border-[#e5e7eb] bg-white text-[#343a40] hover:border-[#101418] hover:text-[#101418]"
                }`}
              >
                {make} <span className={isActive ? "text-zinc-300" : "text-zinc-400"}>({count})</span>
              </button>
            );
          })}
        </div>

        <p className="text-xs text-zinc-500">
          Click any build photo to inspect full finish and stitching details
        </p>
      </div>

      {/* Gallery Grid */}
      {filteredItems.length === 0 ? (
        <div className="border border-dashed border-[#e5e7eb] bg-[#f4f5f6] py-16 text-center text-sm text-zinc-500">
          No gallery builds found for this filter.
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filteredItems.map((item, idx) => (
            <article
              key={item.id}
              className="group flex flex-col overflow-hidden border border-[#e5e7eb] bg-white transition duration-300 hover:border-[#101418] hover:shadow-md"
            >
              <button
                type="button"
                onClick={() => setActiveIndex(idx)}
                aria-label={`Inspect ${item.title} build photo`}
                className="relative aspect-[4/3] w-full overflow-hidden bg-[#f4f5f6] text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#b52e32]"
              >
                <SmartImage
                  src={item.src}
                  alt={`${item.title} — ${item.finish}`}
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                  className="object-cover object-center transition duration-500 group-hover:scale-105"
                  preload={idx < 3}
                />

                {/* Top Badge */}
                <span className="absolute top-3 left-3 inline-flex items-center gap-1.5 bg-[#101418]/90 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white backdrop-blur-xs">
                  <CheckCircle2 size={11} className="text-[#b52e32]" />
                  {item.badge}
                </span>

                {/* Inspect Hint */}
                <span className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 bg-white/95 px-2.5 py-1 text-[10px] font-bold text-[#101418] opacity-90 transition group-hover:bg-[#101418] group-hover:text-white">
                  <Expand size={11} /> Inspect
                </span>
              </button>

              <div className="flex flex-1 flex-col justify-between p-5">
                <div>
                  <div className="flex items-center justify-between gap-2 text-[11px] font-bold uppercase tracking-wider text-[#b52e32]">
                    <span>{item.make}</span>
                    {item.years && <span className="text-zinc-400">{item.years}</span>}
                  </div>
                  <h3 className="mt-1.5 font-heading text-base font-bold text-[#101418] leading-snug">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-xs text-zinc-600 leading-relaxed">
                    {item.finish}
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#e5e7eb] pt-3.5 text-[11px]">
                  <span className="inline-flex items-center gap-1.5 font-medium text-zinc-500">
                    <ShieldCheck size={13} className="text-[#101418] shrink-0" />
                    {item.fitmentNote}
                  </span>
                  <Link
                    href="/shop"
                    className="inline-flex items-center gap-1 font-bold text-[#101418] hover:text-[#b52e32] transition shrink-0"
                  >
                    Shop <ArrowRight size={12} />
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Fullscreen Inspection Lightbox */}
      {activeItem && activeIndex !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activeItem.title}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#101418]/90 p-4 sm:p-6 backdrop-blur-xs"
          onClick={() => setActiveIndex(null)}
        >
          <div
            className="relative grid w-full max-w-5xl overflow-hidden bg-white shadow-2xl lg:grid-cols-[1.4fr_1fr]"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              aria-label="Close image preview"
              onClick={() => setActiveIndex(null)}
              className="absolute right-3 top-3 z-20 flex h-9 w-9 items-center justify-center bg-[#101418] text-white hover:bg-[#b52e32] transition"
            >
              <X size={18} />
            </button>

            {/* Large Image Canvas */}
            <div className="relative aspect-[4/3] lg:aspect-auto lg:min-h-[460px] bg-[#101418]">
              <SmartImage
                src={activeItem.src}
                alt={activeItem.title}
                sizes="(max-width: 1024px) 100vw, 60vw"
                className="object-contain bg-[#101418]"
              />

              {filteredItems.length > 1 && (
                <>
                  <button
                    type="button"
                    aria-label="Previous build photo"
                    onClick={() =>
                      setActiveIndex(
                        (activeIndex - 1 + filteredItems.length) % filteredItems.length
                      )
                    }
                    className="absolute left-3 top-1/2 -translate-y-1/2 flex h-10 w-10 items-center justify-center bg-white/90 text-[#101418] hover:bg-[#101418] hover:text-white transition"
                  >
                    <ChevronLeft size={18} />
                  </button>
                  <button
                    type="button"
                    aria-label="Next build photo"
                    onClick={() =>
                      setActiveIndex((activeIndex + 1) % filteredItems.length)
                    }
                    className="absolute right-3 top-1/2 -translate-y-1/2 flex h-10 w-10 items-center justify-center bg-white/90 text-[#101418] hover:bg-[#101418] hover:text-white transition"
                  >
                    <ChevronRight size={18} />
                  </button>
                </>
              )}
            </div>

            {/* Build Details Sidebar */}
            <div className="flex flex-col justify-between p-6 sm:p-8">
              <div>
                <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-[#b52e32]">
                  <span>{activeItem.make}</span>
                  {activeItem.years && (
                    <>
                      <span className="text-zinc-300">/</span>
                      <span className="text-zinc-500">{activeItem.years}</span>
                    </>
                  )}
                </div>

                <h2 className="mt-2 font-heading text-2xl font-extrabold text-[#101418] leading-tight">
                  {activeItem.title}
                </h2>

                <p className="mt-3 text-sm text-zinc-600 leading-relaxed">
                  {activeItem.finish}
                </p>

                <div className="mt-6 space-y-2.5 border-t border-[#e5e7eb] pt-5 text-xs text-zinc-700">
                  <p className="flex items-start gap-2">
                    <CheckCircle2 size={14} className="mt-0.5 shrink-0 text-[#b52e32]" />
                    <span>{activeItem.fitmentNote}</span>
                  </p>
                  <p className="flex items-start gap-2">
                    <CheckCircle2 size={14} className="mt-0.5 shrink-0 text-[#b52e32]" />
                    <span>Direct transfer of OEM airbag module, buttons, and wiring harness.</span>
                  </p>
                  <p className="flex items-start gap-2">
                    <CheckCircle2 size={14} className="mt-0.5 shrink-0 text-[#b52e32]" />
                    <span>Inspected &amp; photo-verified by MM Carbon LLC prior to insured dispatch.</span>
                  </p>
                </div>
              </div>

              <div className="mt-8 space-y-2.5">
                <Link
                  href="/shop"
                  className="flex w-full items-center justify-center gap-2 bg-[#b52e32] px-5 py-3 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#962427] transition"
                >
                  Shop Steering Wheels &amp; Parts <ArrowRight size={14} />
                </Link>
                <Link
                  href="/contact"
                  className="flex w-full items-center justify-center gap-2 border border-[#101418] bg-white px-5 py-3 text-xs font-bold uppercase tracking-wider text-[#101418] hover:bg-[#101418] hover:text-white transition"
                >
                  Request Custom Build Quote
                </Link>
                <p className="text-center text-[11px] text-zinc-400 pt-1">
                  Photo {activeIndex + 1} of {filteredItems.length}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
