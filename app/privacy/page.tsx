export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6 space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#b52e32]">Legal</p>
        <h1 className="mt-2 text-3xl font-extrabold text-[#101418] font-heading">
          Privacy Policy
        </h1>
        <p className="mt-2 text-xs text-zinc-500">Effective Date: January 1, 2026</p>
      </div>

      <div className="space-y-4 text-xs text-zinc-700 leading-relaxed">
        <p>
          At <strong>MM Carbon LLC</strong>, we are committed to safeguarding your personal information. This Privacy Policy details how we collect, use, and protect your information when you visit or make a purchase from our website.
        </p>
        <h2 className="text-sm font-bold text-[#101418] pt-2">Information We Collect</h2>
        <p>
          When you place an order, we collect your name, shipping address, email address, and phone number for fulfillment and tracking. We do NOT store credit card numbers on our servers; payments are processed securely through certified PCI-DSS compliant providers (Stripe and Wise).
        </p>
        <h2 className="text-sm font-bold text-[#101418] pt-2">Security Defenses</h2>
        <p>
          We employ database-backed session management, TLS/SSL 256-bit encryption, strict HTTP-only cookies, and progressive delay rate limiting to defend against unauthorized account access.
        </p>
      </div>
    </div>
  );
}
