"use client";

import { useState } from "react";
import {
  Mail,
  MapPin,
  Clock,
  ShieldCheck,
  Send,
  CheckCircle2,
  CarFront,
  Phone,
} from "lucide-react";

const TOPICS = [
  "Vehicle Fitment Check",
  "Order & Shipping Update",
  "Steering Wheel Specifications",
  "Wholesale / Dealer Inquiry",
];

export default function ContactPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [vehicleModel, setVehicleModel] = useState("");
  const [subject, setSubject] = useState(TOPICS[0]);
  const [message, setMessage] = useState("");
  const [website, setWebsite] = useState(""); // Honeypot

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);

  const validateField = (field: string, value: string) => {
    let msg = "";
    if (field === "name" && value.trim().length > 0 && value.trim().length < 2) {
      msg = "Please enter at least 2 characters.";
    }
    if (field === "email" && value.trim().length > 0 && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
      msg = "Please enter a valid email address.";
    }
    if (field === "message" && value.trim().length > 0 && value.trim().length < 10) {
      msg = "Please include at least 10 characters so our specialists can assist you.";
    }
    setFieldErrors((prev) => ({ ...prev, [field]: msg }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError("");
    setSubmitting(true);

    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          phone,
          vehicleModel,
          subject,
          message,
          website,
        }),
      });
      const data = await res.json();
      if (!data.success) {
        throw new Error(data.error || "Failed to send message.");
      }
      setSubmitted(true);
      setName("");
      setEmail("");
      setPhone("");
      setVehicleModel("");
      setMessage("");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-white">
      {/* Charcoal Accent Header Banner */}
      <section className="bg-[#101418] text-white py-16 px-4 sm:px-6 lg:px-8 border-b border-zinc-800">
        <div className="mx-auto max-w-7xl grid gap-8 lg:grid-cols-2 items-center">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#b52e32]">
              Direct Automotive Specialist Support
            </p>
            <h1 className="mt-3 text-4xl sm:text-5xl font-extrabold font-heading tracking-tight">
              Get in Touch with <span className="text-[#b52e32]">MM Carbon.</span>
            </h1>
            <p className="mt-4 text-sm sm:text-base text-zinc-300 max-w-xl leading-relaxed">
              Need help verifying steering wheel spline compatibility, OEM airbag bracket fitment, or tracking an active order? Message our engineering support team directly.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-zinc-800 bg-[#181d23] p-5">
              <Mail size={20} className="text-[#b52e32]" />
              <p className="mt-3 text-xs uppercase tracking-wider text-zinc-400 font-bold">
                Direct Email
              </p>
              <p className="mt-1 text-sm font-bold text-white break-all">SaadRedot@gmail.com</p>
            </div>
            <div className="rounded-2xl border border-zinc-800 bg-[#181d23] p-5">
              <Clock size={20} className="text-[#b52e32]" />
              <p className="mt-3 text-xs uppercase tracking-wider text-zinc-400 font-bold">
                Response Time
              </p>
              <p className="mt-1 text-sm font-bold text-white">Within 24 Business Hours</p>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-[1fr_1.5fr]">
          {/* Left Column Info Cards */}
          <div className="space-y-5">
            <div className="rounded-2xl border border-[#e5e7eb] bg-[#f8f9fa] p-6">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#101418] text-white">
                  <CarFront size={18} />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-[#101418]">Fitment Verification</h2>
                  <p className="text-xs text-zinc-500">100% Plug-and-Play Guarantee</p>
                </div>
              </div>
              <p className="mt-4 text-xs text-zinc-600 leading-relaxed">
                Include your vehicle Year, Make, Model, and Trim (plus whether your wheel has heating or paddle shifters) for exact harness verification.
              </p>
            </div>

            <div className="rounded-2xl border border-[#e5e7eb] bg-[#f8f9fa] p-6 space-y-4">
              <div className="flex items-start gap-3">
                <MapPin size={18} className="text-[#b52e32] mt-0.5 shrink-0" />
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-500">
                    Headquarters & Fulfillment
                  </h3>
                  <p className="text-sm font-bold text-[#101418] mt-0.5">
                    MM Carbon LLC · United States
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 border-t border-zinc-200 pt-4">
                <Clock size={18} className="text-[#b52e32] mt-0.5 shrink-0" />
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-500">
                    Operating Hours
                  </h3>
                  <p className="text-sm font-bold text-[#101418] mt-0.5">
                    Monday – Saturday · 9:00 AM – 6:00 PM EST
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 border-t border-zinc-200 pt-4">
                <ShieldCheck size={18} className="text-[#b52e32] mt-0.5 shrink-0" />
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-500">
                    Instant Email Confirmation
                  </h3>
                  <p className="text-xs text-zinc-600 mt-0.5">
                    Every submission sends an immediate confirmation copy directly to your inbox.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column Modern Form */}
          <div className="rounded-2xl border border-[#e5e7eb] bg-white p-6 sm:p-8 shadow-sm">
            {submitted ? (
              <div
                role="status"
                aria-live="polite"
                className="py-12 text-center space-y-4"
              >
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                  <CheckCircle2 size={34} />
                </div>
                <h2 className="text-2xl font-extrabold text-[#101418] font-heading">
                  Message Sent Successfully!
                </h2>
                <p className="text-sm text-zinc-600 max-w-md mx-auto">
                  Thank you for contacting MM Carbon LLC. A confirmation receipt has been sent to your email, and our team will respond shortly.
                </p>
                <button
                  type="button"
                  onClick={() => setSubmitted(false)}
                  className="mt-4 inline-flex items-center gap-2 rounded-full bg-[#101418] px-6 py-2.5 text-xs font-bold text-white hover:bg-[#b52e32] transition"
                >
                  Send Another Message
                </button>
              </div>
            ) : (
              <form
                onSubmit={handleSubmit}
                method="POST"
                aria-labelledby="contact-form-heading"
                className="space-y-5"
              >
                <div>
                  <h2
                    id="contact-form-heading"
                    className="text-xl font-extrabold text-[#101418] font-heading"
                  >
                    Send Us a Message
                  </h2>
                  <p className="text-xs text-zinc-500 mt-1">
                    Fields marked with <span className="text-[#b52e32] font-bold">*</span> are required.
                  </p>
                </div>

                {error && (
                  <div
                    role="alert"
                    className="rounded-xl bg-red-50 border border-red-200 p-3.5 text-xs font-semibold text-[#b52e32]"
                  >
                    {error}
                  </div>
                )}

                {/* Honeypot hidden from users & screen readers */}
                <div
                  style={{
                    position: "absolute",
                    clipPath: "inset(50%)",
                    overflow: "hidden",
                    width: "1px",
                    height: "1px",
                  }}
                  aria-hidden="true"
                >
                  <label htmlFor="contact-website">Website</label>
                  <input
                    id="contact-website"
                    name="website"
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    value={website}
                    onChange={(e) => setWebsite(e.target.value)}
                  />
                </div>

                {/* Inquiry Topic Radio Pills (4 options -> visible radios per modern-web-guidance) */}
                <fieldset>
                  <legend className="block text-xs font-bold text-zinc-800 mb-2">
                    Select Topic
                  </legend>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {TOPICS.map((topic) => {
                      const id = `topic-${topic.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
                      const active = subject === topic;
                      return (
                        <div
                          key={topic}
                          className={`flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs transition ${
                            active
                              ? "border-[#101418] bg-[#101418] text-white font-bold"
                              : "border-zinc-200 bg-[#f8f9fa] text-zinc-700 hover:border-zinc-300"
                          }`}
                        >
                          <input
                            id={id}
                            type="radio"
                            name="subject"
                            value={topic}
                            checked={active}
                            onChange={() => setSubject(topic)}
                            className="accent-[#b52e32]"
                          />
                          <label htmlFor={id} className="cursor-pointer flex-1">
                            {topic}
                          </label>
                        </div>
                      );
                    })}
                  </div>
                </fieldset>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="contact-name" className="block text-xs font-bold text-zinc-700 mb-1">
                      Full Name <span aria-hidden="true" className="text-[#b52e32]">*</span>
                    </label>
                    <input
                      id="contact-name"
                      name="name"
                      type="text"
                      required
                      autoComplete="name"
                      aria-invalid={Boolean(fieldErrors.name)}
                      aria-describedby={fieldErrors.name ? "err-contact-name" : undefined}
                      value={name}
                      onBlur={(e) => validateField("name", e.target.value)}
                      onChange={(e) => {
                        setName(e.target.value);
                        if (fieldErrors.name) setFieldErrors((p) => ({ ...p, name: "" }));
                      }}
                      className="w-full rounded-xl border border-zinc-300 px-3.5 py-3 text-base sm:text-sm outline-none focus:border-[#b52e32] focus-visible:ring-2 focus-visible:ring-[#b52e32]/20"
                    />
                    {fieldErrors.name && (
                      <p id="err-contact-name" className="mt-1 text-[11px] font-semibold text-[#b52e32]">
                        {fieldErrors.name}
                      </p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="contact-email" className="block text-xs font-bold text-zinc-700 mb-1">
                      Email Address <span aria-hidden="true" className="text-[#b52e32]">*</span>
                    </label>
                    <input
                      id="contact-email"
                      name="email"
                      type="email"
                      required
                      autoComplete="email"
                      autoCorrect="off"
                      autoCapitalize="none"
                      spellCheck={false}
                      aria-invalid={Boolean(fieldErrors.email)}
                      aria-describedby={fieldErrors.email ? "err-contact-email" : undefined}
                      value={email}
                      onBlur={(e) => validateField("email", e.target.value)}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        if (fieldErrors.email) setFieldErrors((p) => ({ ...p, email: "" }));
                      }}
                      className="w-full rounded-xl border border-zinc-300 px-3.5 py-3 text-base sm:text-sm outline-none focus:border-[#b52e32] focus-visible:ring-2 focus-visible:ring-[#b52e32]/20"
                    />
                    {fieldErrors.email && (
                      <p id="err-contact-email" className="mt-1 text-[11px] font-semibold text-[#b52e32]">
                        {fieldErrors.email}
                      </p>
                    )}
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="contact-phone" className="block text-xs font-bold text-zinc-700 mb-1">
                      <span className="inline-flex items-center gap-1">
                        <Phone size={12} /> Phone Number (Optional)
                      </span>
                    </label>
                    <input
                      id="contact-phone"
                      name="phone"
                      type="tel"
                      autoComplete="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full rounded-xl border border-zinc-300 px-3.5 py-3 text-base sm:text-sm outline-none focus:border-[#b52e32] focus-visible:ring-2 focus-visible:ring-[#b52e32]/20"
                    />
                  </div>

                  <div>
                    <label htmlFor="contact-vehicle" className="block text-xs font-bold text-zinc-700 mb-1">
                      Vehicle Year / Make / Model
                    </label>
                    <input
                      id="contact-vehicle"
                      name="vehicleModel"
                      type="text"
                      placeholder="e.g. 2023 Toyota GR Supra A90"
                      value={vehicleModel}
                      onChange={(e) => setVehicleModel(e.target.value)}
                      className="w-full rounded-xl border border-zinc-300 px-3.5 py-3 text-base sm:text-sm outline-none focus:border-[#b52e32] focus-visible:ring-2 focus-visible:ring-[#b52e32]/20"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="contact-message" className="block text-xs font-bold text-zinc-700 mb-1">
                    Message & Questions <span aria-hidden="true" className="text-[#b52e32]">*</span>
                  </label>
                  <textarea
                    id="contact-message"
                    name="message"
                    required
                    rows={5}
                    minLength={10}
                    aria-invalid={Boolean(fieldErrors.message)}
                    aria-describedby={fieldErrors.message ? "err-contact-message" : undefined}
                    placeholder="Tell us about your vehicle, steering wheel options, or order number..."
                    value={message}
                    onBlur={(e) => validateField("message", e.target.value)}
                    onChange={(e) => {
                      setMessage(e.target.value);
                      if (fieldErrors.message) setFieldErrors((p) => ({ ...p, message: "" }));
                    }}
                    className="w-full rounded-xl border border-zinc-300 px-3.5 py-3 text-base sm:text-sm outline-none focus:border-[#b52e32] focus-visible:ring-2 focus-visible:ring-[#b52e32]/20"
                  />
                  {fieldErrors.message && (
                    <p id="err-contact-message" className="mt-1 text-[11px] font-semibold text-[#b52e32]">
                      {fieldErrors.message}
                    </p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-[#b52e32] px-8 py-3.5 text-sm font-bold text-white transition hover:bg-[#962427] disabled:opacity-50"
                >
                  <Send size={15} />
                  {submitting ? "Sending Inquiry..." : "Send Message"}
                </button>
              </form>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
