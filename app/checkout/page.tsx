"use client";

import { useState } from "react";
import { useCart } from "@/lib/cart-context";
import { saveStoredOrder } from "@/lib/order-storage";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ShieldCheck,
  ArrowRight,
  ShoppingBag,
  FlaskConical,
  CreditCard,
  Clock,
  Sparkles,
} from "lucide-react";

export default function CheckoutPage() {
  const { items, subtotal, shippingTotal, clearCart } = useCart();
  const router = useRouter();

  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [street1, setStreet1] = useState("");
  const [street2, setStreet2] = useState("");
  const [city, setCity] = useState("");
  const [state, setState] = useState("");
  const [postalCode, setPostalCode] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"MOCK_PAID" | "MOCK_PENDING">("MOCK_PAID");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const grandTotal = subtotal + shippingTotal;

  const fillSampleShipping = () => {
    setCustomerName("Alex Morgan");
    if (!customerEmail) setCustomerEmail("SaadRedot@gmail.com");
    setCustomerPhone("310-555-0194");
    setStreet1("742 Motorsport Way");
    setStreet2("Suite 200");
    setCity("Los Angeles");
    setState("CA");
    setPostalCode("90015");
    setError("");
  };

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (items.length === 0 || loading) return;
    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName,
          customerEmail,
          customerPhone,
          shippingAddress: {
            fullName: customerName,
            street1,
            street2,
            city,
            state,
            postalCode,
            country: "US",
          },
          items: items.map((i) => ({
            productId: i.productId,
            name: i.name,
            quantity: i.quantity,
            customizations: i.customizations,
            customizationNames: i.customizationNames,
          })),
          paymentMethod,
        }),
      });

      const data = await res.json();
      if (!data.success) {
        throw new Error(data.error || "Checkout failed");
      }

      if (data.orderSnapshot) {
        saveStoredOrder(data.orderSnapshot);
      }

      clearCart();
      router.push(`/checkout/success?orderNumber=${encodeURIComponent(data.orderNumber)}`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "An error occurred during checkout.");
    } finally {
      setLoading(false);
    }
  };

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <ShoppingBag size={48} className="mx-auto text-zinc-400" />
        <h1 className="mt-4 text-2xl font-extrabold text-[#101418] font-heading">
          Your Checkout Cart is Empty
        </h1>
        <p className="mt-2 text-sm text-zinc-500">
          Add a steering wheel to your cart or view orders you already placed in this browser.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link
            href="/shop"
            className="inline-flex items-center gap-2 rounded-full bg-[#b52e32] px-6 py-3 text-sm font-bold text-white hover:bg-[#962427] transition"
          >
            Browse Catalog <ArrowRight size={15} />
          </Link>
          <Link
            href="/orders"
            className="inline-flex items-center gap-2 rounded-full border border-zinc-300 bg-white px-6 py-3 text-sm font-bold text-[#101418] hover:border-[#101418] transition"
          >
            Track My Orders
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#b52e32]">
            Sandbox Checkout · Order Flow Testing
          </p>
          <h1 className="mt-1 text-3xl font-extrabold text-[#101418] font-heading">
            Complete Your Order
          </h1>
          <p className="mt-1 text-xs text-zinc-500">
            Test mode active — orders save in your browser localStorage, appear in the Admin Panel, and send real confirmation emails.
          </p>
        </div>

        <button
          type="button"
          onClick={fillSampleShipping}
          className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-300 bg-[#f8f9fa] px-4 py-2 text-xs font-bold text-[#101418] hover:border-[#101418] transition"
        >
          <Sparkles size={13} className="text-[#b52e32]" /> Auto-Fill Sample Buyer Info
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="mb-6 rounded-xl bg-red-50 border border-red-200 p-4 text-xs font-semibold text-[#b52e32]"
        >
          {error}
        </div>
      )}

      <form onSubmit={handleCheckout} method="POST" className="grid gap-10 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-8">
          {/* 1. Customer Information */}
          <fieldset className="rounded-2xl border border-[#e5e7eb] bg-white p-6">
            <legend className="px-2 text-base font-bold font-heading text-[#101418]">
              1. Contact Information
            </legend>
            <div className="mt-3 grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="co-name" className="block text-xs font-bold text-zinc-700 mb-1">
                  Full Name <span aria-hidden="true" className="text-[#b52e32]">*</span>
                </label>
                <input
                  id="co-name"
                  name="customerName"
                  type="text"
                  required
                  autoComplete="name"
                  value={customerName}
                  onChange={(e) => {
                    setCustomerName(e.target.value);
                    if (error) setError("");
                  }}
                  className="w-full rounded-xl border border-zinc-300 px-3.5 py-2.5 text-base sm:text-sm outline-none focus:border-[#b52e32]"
                />
              </div>
              <div>
                <label htmlFor="co-email" className="block text-xs font-bold text-zinc-700 mb-1">
                  Email Address (for Receipt & Updates) <span aria-hidden="true" className="text-[#b52e32]">*</span>
                </label>
                <input
                  id="co-email"
                  name="customerEmail"
                  type="email"
                  required
                  autoComplete="email"
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  value={customerEmail}
                  onChange={(e) => {
                    setCustomerEmail(e.target.value);
                    if (error) setError("");
                  }}
                  className="w-full rounded-xl border border-zinc-300 px-3.5 py-2.5 text-base sm:text-sm outline-none focus:border-[#b52e32]"
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="co-phone" className="block text-xs font-bold text-zinc-700 mb-1">
                  Phone Number (Required for Courier Delivery) <span aria-hidden="true" className="text-[#b52e32]">*</span>
                </label>
                <input
                  id="co-phone"
                  name="customerPhone"
                  type="tel"
                  required
                  minLength={7}
                  autoComplete="tel"
                  placeholder="e.g. (310) 555-0194"
                  value={customerPhone}
                  onChange={(e) => {
                    setCustomerPhone(e.target.value);
                    if (error) setError("");
                  }}
                  className="w-full rounded-xl border border-zinc-300 px-3.5 py-2.5 text-base sm:text-sm outline-none focus:border-[#b52e32]"
                />
              </div>
            </div>
          </fieldset>

          {/* 2. Shipping Address */}
          <fieldset className="rounded-2xl border border-[#e5e7eb] bg-white p-6">
            <legend className="px-2 text-base font-bold font-heading text-[#101418]">
              2. Shipping Address (USA)
            </legend>
            <div className="mt-3 grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="co-street1" className="block text-xs font-bold text-zinc-700 mb-1">
                  Street Address <span aria-hidden="true" className="text-[#b52e32]">*</span>
                </label>
                <input
                  id="co-street1"
                  name="street1"
                  type="text"
                  required
                  autoComplete="shipping address-line1"
                  value={street1}
                  onChange={(e) => setStreet1(e.target.value)}
                  className="w-full rounded-xl border border-zinc-300 px-3.5 py-2.5 text-base sm:text-sm outline-none focus:border-[#b52e32]"
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="co-street2" className="block text-xs font-bold text-zinc-700 mb-1">
                  Apt, Suite, Unit (Optional)
                </label>
                <input
                  id="co-street2"
                  name="street2"
                  type="text"
                  autoComplete="shipping address-line2"
                  value={street2}
                  onChange={(e) => setStreet2(e.target.value)}
                  className="w-full rounded-xl border border-zinc-300 px-3.5 py-2.5 text-base sm:text-sm outline-none focus:border-[#b52e32]"
                />
              </div>
              <div>
                <label htmlFor="co-city" className="block text-xs font-bold text-zinc-700 mb-1">
                  City <span aria-hidden="true" className="text-[#b52e32]">*</span>
                </label>
                <input
                  id="co-city"
                  name="city"
                  type="text"
                  required
                  autoComplete="shipping address-level2"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full rounded-xl border border-zinc-300 px-3.5 py-2.5 text-base sm:text-sm outline-none focus:border-[#b52e32]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="co-state" className="block text-xs font-bold text-zinc-700 mb-1">
                    State <span aria-hidden="true" className="text-[#b52e32]">*</span>
                  </label>
                  <input
                    id="co-state"
                    name="state"
                    type="text"
                    required
                    autoComplete="shipping address-level1"
                    placeholder="CA"
                    value={state}
                    onChange={(e) => setState(e.target.value)}
                    className="w-full rounded-xl border border-zinc-300 px-3.5 py-2.5 text-base sm:text-sm outline-none focus:border-[#b52e32]"
                  />
                </div>
                <div>
                  <label htmlFor="co-zip" className="block text-xs font-bold text-zinc-700 mb-1">
                    ZIP Code <span aria-hidden="true" className="text-[#b52e32]">*</span>
                  </label>
                  <input
                    id="co-zip"
                    name="postalCode"
                    type="text"
                    inputMode="numeric"
                    required
                    autoComplete="shipping postal-code"
                    value={postalCode}
                    onChange={(e) => setPostalCode(e.target.value)}
                    className="w-full rounded-xl border border-zinc-300 px-3.5 py-2.5 text-base sm:text-sm outline-none focus:border-[#b52e32]"
                  />
                </div>
              </div>
            </div>
          </fieldset>

          {/* 3. Mock Payment Template (For Order Testing) */}
          <fieldset className="rounded-2xl border border-[#e5e7eb] bg-white p-6">
            <legend className="px-2 text-base font-bold font-heading text-[#101418] inline-flex items-center gap-2">
              <FlaskConical size={17} className="text-[#b52e32]" />
              3. Mock Payment Template (Testing Mode)
            </legend>

            <p className="mt-2 text-xs text-zinc-500">
              Live gateways are paused while testing order workflows. Choose how you want this test order simulated:
            </p>

            <div className="mt-4 space-y-3">
              {/* Mock Option 1: Instant Paid */}
              <div
                className={`rounded-xl border p-4 transition ${
                  paymentMethod === "MOCK_PAID"
                    ? "border-[#101418] bg-[#f8f9fa]"
                    : "border-zinc-200 hover:border-zinc-300"
                }`}
              >
                <div className="flex items-start gap-3">
                  <input
                    id="pay-mock-paid"
                    type="radio"
                    name="paymentMethod"
                    value="MOCK_PAID"
                    checked={paymentMethod === "MOCK_PAID"}
                    onChange={() => setPaymentMethod("MOCK_PAID")}
                    className="mt-1 accent-[#b52e32]"
                  />
                  <label htmlFor="pay-mock-paid" className="flex-1 cursor-pointer">
                    <span className="flex flex-wrap items-center gap-2">
                      <CreditCard size={15} className="text-[#b52e32]" />
                      <span className="font-bold text-sm text-[#101418]">
                        Simulate Instant Approved Payment
                      </span>
                      <span className="rounded bg-emerald-600 px-2 py-0.5 text-[9px] font-bold text-white">
                        MARKED PAID
                      </span>
                    </span>
                    <span className="block text-xs text-zinc-500 mt-1">
                      Simulates an approved test card (`4242 •••• •••• 4242`) and immediately sets order status to PAID.
                    </span>
                  </label>
                </div>

                {paymentMethod === "MOCK_PAID" && (
                  <div className="mt-3 ml-7 grid gap-3 sm:grid-cols-3 rounded-xl bg-[#101418] p-3.5 text-xs text-white font-mono">
                    <div>
                      <span className="block text-[9px] uppercase text-zinc-400 font-sans">
                        Mock Card Number
                      </span>
                      <span>4242 •••• •••• 4242</span>
                    </div>
                    <div>
                      <span className="block text-[9px] uppercase text-zinc-400 font-sans">
                        Expiry
                      </span>
                      <span>12 / 28</span>
                    </div>
                    <div>
                      <span className="block text-[9px] uppercase text-zinc-400 font-sans">
                        CVC / Auth
                      </span>
                      <span className="text-emerald-400">424 · AUTO-PASS</span>
                    </div>
                  </div>
                )}
              </div>

              {/* Mock Option 2: Pending Payment */}
              <div
                className={`flex items-start gap-3 rounded-xl border p-4 transition ${
                  paymentMethod === "MOCK_PENDING"
                    ? "border-[#101418] bg-[#f8f9fa]"
                    : "border-zinc-200 hover:border-zinc-300"
                }`}
              >
                <input
                  id="pay-mock-pending"
                  type="radio"
                  name="paymentMethod"
                  value="MOCK_PENDING"
                  checked={paymentMethod === "MOCK_PENDING"}
                  onChange={() => setPaymentMethod("MOCK_PENDING")}
                  className="mt-1 accent-[#b52e32]"
                />
                <label htmlFor="pay-mock-pending" className="flex-1 cursor-pointer">
                  <span className="flex flex-wrap items-center gap-2">
                    <Clock size={15} className="text-amber-600" />
                    <span className="font-bold text-sm text-[#101418]">
                      Simulate Pending Order (Test Admin Approval)
                    </span>
                    <span className="rounded bg-amber-500 px-2 py-0.5 text-[9px] font-bold text-white">
                      PENDING PAYMENT
                    </span>
                  </span>
                  <span className="block text-xs text-zinc-500 mt-1">
                    Places the order in PENDING_PAYMENT state so you can test clicking &ldquo;Verify Paid&rdquo; in Admin → Orders and watch live browser/email updates.
                  </span>
                </label>
              </div>
            </div>
          </fieldset>
        </div>

        {/* Sidebar Summary */}
        <div className="rounded-2xl border border-[#e5e7eb] bg-[#f4f5f6] p-6 h-fit sticky top-24">
          <h2 className="text-lg font-bold font-heading text-[#101418] border-b border-zinc-200 pb-4">
            Order Summary
          </h2>
          <div className="mt-4 space-y-3 divide-y divide-zinc-200 text-xs">
            {items.map((i) => {
              const itemShip = Number(i.shippingRate || 0) * i.quantity;
              return (
                <div
                  key={`${i.productId}-${JSON.stringify(i.customizations || {})}`}
                  className="pt-2 flex justify-between gap-3"
                >
                  <div>
                    <p className="font-bold text-[#101418]">{i.name}</p>
                    <p className="text-zinc-500">
                      Qty: {i.quantity} ·{" "}
                      {itemShip === 0 ? "Free Ship" : `+$${itemShip.toFixed(2)} ship`}
                    </p>
                  </div>
                  <span className="font-extrabold text-[#101418] shrink-0">
                    ${(i.price * i.quantity).toFixed(2)}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="mt-6 border-t border-zinc-200 pt-4 space-y-2 text-sm text-zinc-700">
            <div className="flex justify-between">
              <span>Items Subtotal</span>
              <span className="font-bold">${subtotal.toFixed(2)}</span>
            </div>
            <div className="flex justify-between">
              <span>Shipping Total</span>
              <span className="font-bold">
                {shippingTotal === 0 ? "FREE" : `$${shippingTotal.toFixed(2)}`}
              </span>
            </div>
            <div className="border-t border-zinc-300 pt-3 flex justify-between text-base font-extrabold text-[#101418]">
              <span>Grand Total</span>
              <span className="text-[#b52e32]">${grandTotal.toFixed(2)} USD</span>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-[#b52e32] py-3.5 text-sm font-bold text-white transition hover:bg-[#962427] disabled:opacity-50"
          >
            {loading ? "Placing Test Order..." : `Place Test Order — $${grandTotal.toFixed(2)}`}{" "}
            <ArrowRight size={16} />
          </button>

          <div className="mt-4 flex items-center justify-center gap-2 text-[11px] text-zinc-500">
            <ShieldCheck size={14} className="text-[#b52e32]" />
            <span>Saved to localStorage & emailed via Nodemailer</span>
          </div>
        </div>
      </form>
    </div>
  );
}
