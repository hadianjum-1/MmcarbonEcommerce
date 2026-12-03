import fs from "node:fs";
import path from "node:path";
import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Camera,
  CheckCircle2,
  PackageCheck,
  ShieldCheck,
  Wrench,
} from "lucide-react";
import { GalleryClient, type GalleryBuildItem } from "@/components/storefront/GalleryClient";

export const metadata: Metadata = {
  title: "Build Gallery | MM Carbon LLC",
  description:
    "Inspect real MM Carbon LLC custom carbon fiber steering wheels and customer builds — OEM core fitment, hand-laid 3K carbon fiber, and pre-shipment QC verification.",
};

const KNOWN_BUILD_METADATA: Record<
  string,
  Omit<GalleryBuildItem, "id" | "src">
> = {
  "honda accord.png": {
    title: "Honda Accord Custom Carbon Fiber Steering Wheel",
    make: "Honda",
    years: "Accord Series",
    finish:
      "Gloss 3K twill carbon fiber top and bottom with sculpted ergonomic side grips and factory-matched center hub geometry.",
    fitmentNote: "Direct OEM Core Fitment",
    badge: "Verified Build",
  },
  "honda civic 2012-2015 9th gen carbon fiber .png": {
    title: "Honda Civic 9th Gen Carbon Fiber Steering Wheel",
    make: "Honda",
    years: "2012–2015 (9th Gen)",
    finish:
      "Hand-laid 3K gloss carbon fiber rim paired with perforated performance side grips and flat-bottom sport contour.",
    fitmentNote: "OEM Airbag & Controls Transfer",
    badge: "Verified Build",
  },
  "mitsubishi lancer evolution 2007-2016 carbon fiber.png": {
    title: "Mitsubishi Lancer Evolution Carbon Fiber Steering Wheel",
    make: "Mitsubishi",
    years: "2007–2016 (Evo X)",
    finish:
      "Motorsport-spec gloss carbon fiber construction with contoured thumb rests engineered for high-grip track and street control.",
    fitmentNote: "Direct Bolt-On Evo Fitment",
    badge: "Verified Build",
  },
  "toyota carroola.jpg": {
    title: "Toyota Corolla Installed Carbon Steering Wheel",
    make: "Toyota",
    years: "Corolla Platform",
    finish:
      "Real cockpit installation showcasing seamless OEM airbag integration, factory steering controls, and deep gloss carbon weave.",
    fitmentNote: "Customer Cockpit Install",
    badge: "Installed Photo",
  },
  "toyota corolla carbon fiber steering wheel.png": {
    title: "Toyota Corolla 3K Carbon Fiber Steering Wheel",
    make: "Toyota",
    years: "Corolla Series",
    finish:
      "Flat-bottom D-shape 3K carbon fiber profile with perforated leather grips and precision hand-stitched seams.",
    fitmentNote: "Direct OEM Core Fitment",
    badge: "Verified Build",
  },
};

const IMAGE_EXTENSIONS = new Set([".png", ".jpg", ".jpeg", ".webp", ".avif"]);

function inferMakeFromFilename(filename: string): string {
  const lower = filename.toLowerCase();
  if (lower.includes("honda")) return "Honda";
  if (lower.includes("toyota") || lower.includes("supra") || lower.includes("corolla")) return "Toyota";
  if (lower.includes("mitsubishi") || lower.includes("lancer") || lower.includes("evo")) return "Mitsubishi";
  if (lower.includes("bmw")) return "BMW";
  if (lower.includes("lexus")) return "Lexus";
  if (lower.includes("subaru") || lower.includes("wrx")) return "Subaru";
  if (lower.includes("nissan") || lower.includes("gtr")) return "Nissan";
  if (lower.includes("ford") || lower.includes("mustang")) return "Ford";
  if (lower.includes("porsche")) return "Porsche";
  if (lower.includes("mercedes") || lower.includes("amg")) return "Mercedes-Benz";
  return "Custom Build";
}

function formatFallbackTitle(filename: string): string {
  return filename
    .replace(/\.[^.]+$/, "")
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

function loadGalleryBuilds(): GalleryBuildItem[] {
  const galleryDir = path.join(process.cwd(), "public", "gallery");
  if (!fs.existsSync(galleryDir)) return [];

  const files = fs
    .readdirSync(galleryDir, { withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => entry.name)
    .filter((name) => IMAGE_EXTENSIONS.has(path.extname(name).toLowerCase()))
    .sort((a, b) => a.localeCompare(b));

  return files.map((filename) => {
    const key = filename.toLowerCase();
    const known = KNOWN_BUILD_METADATA[key];
    const encodedSrc = `/gallery/${encodeURIComponent(filename)}`;

    if (known) {
      return {
        id: filename,
        src: encodedSrc,
        ...known,
      };
    }

    return {
      id: filename,
      src: encodedSrc,
      title: formatFallbackTitle(filename),
      make: inferMakeFromFilename(filename),
      finish:
        "Handcrafted MM Carbon LLC build finished in genuine carbon fiber with OEM-grade fitment.",
      fitmentNote: "OEM Core Verified",
      badge: "Verified Build",
    };
  });
}

const TRUST_PILLARS = [
  {
    icon: ShieldCheck,
    title: "Genuine OEM Cores",
    desc: "Built on factory-spec steering cores so your OEM airbag, buttons, and wiring harness transfer cleanly.",
  },
  {
    icon: Wrench,
    title: "Real 3K Carbon Fiber",
    desc: "Hand-laid carbon weave sealed in UV-resistant clear coat — never hydro-dipped plastic or vinyl wrap.",
  },
  {
    icon: Camera,
    title: "Pre-Shipment Photo QC",
    desc: "Every finished build undergoes stitch, weave, and spline inspection before it leaves our facility.",
  },
  {
    icon: PackageCheck,
    title: "Insured & Tracked Shipping",
    desc: "Protected in custom foam packaging with live order tracking and Stripe-protected checkout.",
  },
];

const QC_STEPS = [
  {
    step: "01",
    title: "Fitment Verification",
    desc: "We match your exact vehicle make, model, year, and steering control layout before production starts.",
  },
  {
    step: "02",
    title: "Carbon & Grip Layup",
    desc: "Each rim is shaped, wrapped in genuine carbon fiber, wet-sanded, clear-coated, and hand-stitched.",
  },
  {
    step: "03",
    title: "Final QC Inspection",
    desc: "Spline alignment, clear-coat gloss, button cutouts, and stitch tension are verified under bright studio lighting.",
  },
  {
    step: "04",
    title: "Protective Dispatch",
    desc: "Packed in high-density protective foam and shipped with carrier tracking sent directly to your inbox.",
  },
];

export default function GalleryPage() {
  const galleryItems = loadGalleryBuilds();

  return (
    <div className="bg-white text-[#101418]">
      {/* Hero Banner */}
      <section className="border-b border-[#e5e7eb] bg-[#f4f5f6]">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-16">
          <div className="max-w-3xl">
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#b52e32]">
              Real Craftsmanship · Real Installations
            </p>
            <h1 className="mt-3 font-heading text-3xl font-extrabold tracking-tight text-[#101418] sm:text-5xl leading-[1.08]">
              MM Carbon Build Gallery
            </h1>
            <p className="mt-4 text-sm sm:text-base text-[#343a40] leading-relaxed">
              Every photograph below is a real MM Carbon LLC build — showcasing our carbon weave clarity, hand-stitched ergonomic grips, and direct OEM cockpit fitment before and after installation.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link
                href="/shop"
                className="inline-flex items-center gap-2 bg-[#b52e32] px-6 py-3 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#962427] transition"
              >
                Shop All Parts <ArrowRight size={14} />
              </Link>
              <Link
                href="/vehicle-fitment"
                className="inline-flex items-center gap-2 border border-[#101418] bg-white px-6 py-3 text-xs font-bold uppercase tracking-wider text-[#101418] hover:bg-[#101418] hover:text-white transition"
              >
                Check Vehicle Fitment
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Trust Pillars Bar */}
      <section className="border-b border-[#e5e7eb] bg-white">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {TRUST_PILLARS.map((pillar) => {
              const Icon = pillar.icon;
              return (
                <div key={pillar.title} className="flex items-start gap-3.5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center border border-[#e5e7eb] bg-[#f4f5f6] text-[#101418]">
                    <Icon size={18} className="text-[#b52e32]" />
                  </div>
                  <div>
                    <h2 className="font-heading text-sm font-bold text-[#101418]">
                      {pillar.title}
                    </h2>
                    <p className="mt-1 text-xs text-zinc-500 leading-relaxed">
                      {pillar.desc}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Main Interactive Gallery */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <GalleryClient items={galleryItems} />
      </section>

      {/* Transparent 4-Step Quality Assurance Section */}
      <section className="border-t border-[#e5e7eb] bg-[#f4f5f6]">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-16">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#b52e32]">
              Quality Assurance Process
            </p>
            <h2 className="mt-2 font-heading text-2xl font-extrabold text-[#101418] sm:text-3xl">
              How Every Build Is Verified Before It Ships
            </h2>
            <p className="mt-2 text-sm text-zinc-600">
              Ordering custom automotive parts online requires complete confidence. Here is our exact quality standard on every order.
            </p>
          </div>

          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {QC_STEPS.map((item) => (
              <div
                key={item.step}
                className="border border-[#e5e7eb] bg-white p-6"
              >
                <span className="font-mono text-xs font-extrabold text-[#b52e32]">
                  STEP {item.step}
                </span>
                <h3 className="mt-2 font-heading text-base font-bold text-[#101418]">
                  {item.title}
                </h3>
                <p className="mt-2 text-xs text-zinc-600 leading-relaxed">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Bottom CTA Banner */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-16">
        <div className="bg-[#101418] px-6 py-10 sm:px-12 sm:py-14 text-white flex flex-col lg:flex-row lg:items-center lg:justify-between gap-8">
          <div className="max-w-2xl">
            <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.2em] text-[#b52e32]">
              <CheckCircle2 size={14} /> Built to Order or Ready to Ship
            </p>
            <h2 className="mt-2 font-heading text-2xl sm:text-3xl font-extrabold leading-tight">
              Want a Custom Build for Your Vehicle?
            </h2>
            <p className="mt-2 text-sm text-zinc-400 leading-relaxed">
              Browse in-stock carbon steering wheels and performance parts, or message our team with your vehicle year, make, and model for a tailored recommendation.
            </p>
          </div>

          <div className="flex flex-wrap gap-3 shrink-0">
            <Link
              href="/shop"
              className="inline-flex items-center gap-2 bg-[#b52e32] px-6 py-3.5 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#962427] transition"
            >
              Browse Catalog <ArrowRight size={14} />
            </Link>
            <Link
              href="/contact"
              className="inline-flex items-center gap-2 border border-zinc-600 bg-transparent px-6 py-3.5 text-xs font-bold uppercase tracking-wider text-white hover:border-white transition"
            >
              Ask About Fitment
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
