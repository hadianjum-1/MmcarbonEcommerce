export default function AboutPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6">
      <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#b52e32]">About MM Carbon LLC</p>
      <h1 className="mt-2 text-4xl font-extrabold text-[#101418] font-heading">
        Engineered for Your Drive
      </h1>
      <div className="mt-8 space-y-6 text-sm text-zinc-700 leading-relaxed">
        <p>
          <strong>MM Carbon LLC</strong> is a United States-focused automotive customization company specializing in handcrafted, ultra-high-grade carbon fiber and performance steering wheels.
        </p>
        <p>
          Founded by motorsport and automotive enthusiasts, our mission is to transform the most intimate point of contact between driver and machine: the steering wheel. Every product is engineered with precision tolerances, OEM core splines, and premium 3K twill, matte, or forged carbon composites.
        </p>
        <div className="rounded-xl border border-zinc-200 bg-[#f4f5f6] p-6">
          <h2 className="text-base font-bold text-[#101418]">Our Engineering Standards</h2>
          <ul className="mt-3 space-y-2 text-xs text-zinc-600">
            <li>• <strong>OEM Cores:</strong> We utilize factory specification cores ensuring 100% factory airbag and steering switch retention.</li>
            <li>• <strong>High-Tensile Carbon Weave:</strong> Coated in UV-resistant protective resin that prevents yellowing or heat degradation.</li>
            <li>• <strong>Ergonomic Hand Grips:</strong> Handcrafted with genuine Italian leather and motorsport-grade Alcantara.</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
