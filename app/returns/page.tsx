export default function ReturnsPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6 space-y-8">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#b52e32]">Customer Care</p>
        <h1 className="mt-2 text-3xl font-extrabold text-[#101418] font-heading">
          Returns & Refund Policy
        </h1>
      </div>

      <div className="space-y-6 text-xs text-zinc-700 leading-relaxed">
        <section className="rounded-xl border border-zinc-200 bg-[#f4f5f6] p-6">
          <h2 className="text-sm font-bold text-[#101418] mb-2">14-Day Return Window for Stock Items</h2>
          <p>
            Catalog in-stock steering wheels may be returned within 14 days of receipt, provided the wheel is in brand-new, uninstalled condition with all original packaging and protective film intact.
          </p>
        </section>

        <section className="rounded-xl border border-zinc-200 bg-[#f4f5f6] p-6">
          <h2 className="text-sm font-bold text-[#101418] mb-2">Bespoke Custom Orders</h2>
          <p>
            Custom bespoke orders built to specific customer specifications (unique leather colors, custom stitching, bespoke carbon patterns) enter manufacturing within 24 hours of payment verification. Once manufacturing commences, custom builds are non-refundable.
          </p>
        </section>

        <section className="rounded-xl border border-zinc-200 bg-[#f4f5f6] p-6">
          <h2 className="text-sm font-bold text-[#101418] mb-2">How to Initiate a Return</h2>
          <p>
            To initiate an authorized return, please contact our support team at <strong>sales@mmcarbonllc.com</strong> with your order number (`MMC-...`) and photographic confirmation of uninstalled condition.
          </p>
        </section>
      </div>
    </div>
  );
}
