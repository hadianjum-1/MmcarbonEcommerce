export default function PoliciesPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6 space-y-12">
      <section>
        <h1 className="text-3xl font-extrabold text-[#101418] font-heading">
          Shipping & Return Policies
        </h1>
        <div className="mt-6 space-y-4 text-xs text-zinc-600 leading-relaxed">
          <h2 className="text-sm font-bold text-[#101418]">Shipping Policy</h2>
          <p>
            • MM Carbon LLC provides <strong>Free Tracked Shipping</strong> on all domestic USA orders over $299. Orders below $299 are subject to a flat $25 standard shipping fee.
          </p>
          <p>
            • In-stock items dispatch within 2-4 business days. Custom bespoke builds require approximately 2-3 weeks of precision handcrafting and clear-coat curing.
          </p>
          <h2 className="text-sm font-bold text-[#101418] pt-4">Return & Warranty Policy</h2>
          <p>
            • Every wheel is backed by our 1-year carbon delamination and structural craftsmanship warranty.
          </p>
          <p>
            • Due to the personalized nature of bespoke builds, custom orders cannot be cancelled once manufacturing begins. Pre-built catalog items may be returned within 14 days of delivery in unused, original condition.
          </p>
        </div>
      </section>
    </div>
  );
}
