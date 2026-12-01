import Link from "next/link";
import { CarFront, ArrowRight } from "lucide-react";

export default function GalleryPage() {
  const showcaseItems = [
    { title: "Toyota GR Supra A90", desc: "Gloss 3K Carbon, Alcantara Grips, Red 12 O'Clock Marker" },
    { title: "BMW M3 G80", desc: "Forged Carbon Fiber, Perforated Leather, Tri-Color M Stitching" },
    { title: "Lexus IS500 F-Sport", desc: "Matte Carbon Weave, Smooth Nappa Leather, Silver Stitching" },
    { title: "Honda Civic Type R FL5", desc: "Flat-Bottom Carbon Racing Core, Red Alcantara Grips" },
    { title: "BMW M4 G82 Competition", desc: "Bespoke Carbon Paddle Shifter Extension Integration" },
    { title: "Toyota GR86", desc: "D-Cut Carbon Wheel with Contrast White Racing Marker" },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="mb-10 text-center max-w-2xl mx-auto">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#b52e32]">Customer Showcase</p>
        <h1 className="mt-2 text-3xl font-extrabold text-[#101418] sm:text-4xl font-heading">
          MM Carbon Build Gallery
        </h1>
        <p className="mt-3 text-sm text-zinc-600">
          Real customer installations and custom handcrafted steering wheels engineered for high-performance driving.
        </p>
      </div>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {showcaseItems.map((item, idx) => (
          <div
            key={idx}
            className="group overflow-hidden rounded-xl border border-[#e5e7eb] bg-white transition hover:-translate-y-1 hover:shadow-lg"
          >
            <div className="aspect-[4/3] bg-gradient-to-br from-zinc-800 to-black flex items-center justify-center p-6 text-center text-white relative">
              <CarFront size={48} className="text-zinc-600 group-hover:text-[#b52e32] transition duration-300" />
              <div className="absolute top-3 left-3 bg-[#101418]/80 text-[10px] font-bold px-2 py-0.5 rounded border border-zinc-700">
                Verified Customer Build
              </div>
            </div>
            <div className="p-5">
              <h3 className="text-sm font-bold text-[#101418]">{item.title}</h3>
              <p className="mt-1 text-xs text-zinc-500 leading-relaxed">{item.desc}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-16 rounded-2xl bg-[#101418] p-8 sm:p-12 text-center text-white max-w-3xl mx-auto">
        <h2 className="text-2xl font-bold font-heading">Ready to Upgrade Your Cockpit?</h2>
        <p className="mt-2 text-xs text-zinc-400 max-w-md mx-auto">
          Browse our handcrafted carbon fiber steering wheels engineered for direct OEM fitment.
        </p>
        <Link
          href="/shop"
          className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#b52e32] px-7 py-3 text-xs font-bold text-white hover:bg-[#962427] transition"
        >
          Shop Collection <ArrowRight size={15} />
        </Link>
      </div>
    </div>
  );
}
