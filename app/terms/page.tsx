export default function TermsPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6 space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#b52e32]">Legal</p>
        <h1 className="mt-2 text-3xl font-extrabold text-[#101418] font-heading">
          Terms & Conditions of Service
        </h1>
        <p className="mt-2 text-xs text-zinc-500">Effective Date: January 1, 2026</p>
      </div>

      <div className="space-y-4 text-xs text-zinc-700 leading-relaxed">
        <p>
          By accessing or purchasing from <strong>MM Carbon LLC</strong>, you agree to be bound by these Terms and Conditions.
        </p>
        <h2 className="text-sm font-bold text-[#101418] pt-2">Automotive Aftermarket & Airbag Disclosures</h2>
        <p>
          MM Carbon LLC produces custom aftermarket steering wheel cores. The customer acknowledges that steering wheel cores do NOT include an airbag module, and requires transferring the factory OEM airbag and harness. Professional automotive installation by a certified technician is strongly recommended.
        </p>
        <h2 className="text-sm font-bold text-[#101418] pt-2">Governing Law</h2>
        <p>
          These Terms and any agreements whereby we provide you products shall be governed by and construed in accordance with the laws of the United States.
        </p>
      </div>
    </div>
  );
}
