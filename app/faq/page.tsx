export default function FAQPage() {
  const faqs = [
    {
      q: "Does this steering wheel come with an airbag?",
      a: "No. Federal regulations and automotive safety standards require that steering wheel cores reuse your factory OEM airbag and harness. You transfer your stock airbag, multifunction buttons, and rear trim onto your new MM Carbon wheel.",
    },
    {
      q: "Will my factory buttons, paddles, and steering wheel controls still work?",
      a: "Yes. Our steering wheel cores are manufactured to factory OEM specifications and spline tolerances, ensuring 100% plug-and-play fitment with your stock button clusters and paddle shifters.",
    },
    {
      q: "What is the delivery time for custom builds?",
      a: "In-stock wheels ship within 2-4 business days. Custom bespoke builds requiring customized carbon fiber, stitching, and leather choices require approximately 2-3 weeks of precision handcrafting and clear-coat UV curing.",
    },
    {
      q: "What warranty is provided?",
      a: "Every MM Carbon LLC wheel is backed by our 1-Year Craftsmanship Warranty covering carbon delamination, clear-coat defects, and structural integrity under normal driving conditions.",
    },
    {
      q: "How does payment work?",
      a: "We currently support verified Wise transfers (providing lowest fees and fast processing) as well as credit/debit card processing via Stripe Checkout.",
    },
  ];

  return (
    <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6">
      <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#b52e32]">Help Center</p>
      <h1 className="mt-2 text-4xl font-extrabold text-[#101418] font-heading">
        Frequently Asked Questions
      </h1>
      <p className="mt-3 text-sm text-zinc-600">
        Everything you need to know about our handcrafted custom steering wheels, fitment verification, and shipping.
      </p>

      <div className="mt-10 space-y-4">
        {faqs.map((faq, idx) => (
          <div key={idx} className="rounded-xl border border-zinc-200 bg-[#f4f5f6] p-6">
            <h3 className="text-sm font-bold text-[#101418]">{faq.q}</h3>
            <p className="mt-2 text-xs text-zinc-600 leading-relaxed">{faq.a}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
