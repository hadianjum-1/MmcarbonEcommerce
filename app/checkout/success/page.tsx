"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { CheckCircle2, ArrowRight, Package, Mail, RefreshCw } from "lucide-react";
import { useCart } from "@/lib/cart-context";
import {
  BrowserStoredOrder,
  getStoredOrders,
  saveStoredOrder,
} from "@/lib/order-storage";

function SuccessContent() {
  const searchParams = useSearchParams();
  const { clearCart } = useCart();
  const orderNumber = searchParams.get("orderNumber") || "";
  const sessionId = searchParams.get("session_id") || "";
  const [order, setOrder] = useState<BrowserStoredOrder | null>(null);
  const [verifyingStripe, setVerifyingStripe] = useState(Boolean(sessionId));
  const verifiedRef = useRef(false);

  useEffect(() => {
    const stored = getStoredOrders();
    const match = orderNumber
      ? stored.find((o) => o.orderNumber.toUpperCase() === orderNumber.toUpperCase())
      : stored[0];

    if (match) {
      setOrder(match);
    }

    if (sessionId && !verifiedRef.current) {
      verifiedRef.current = true;
      fetch("/api/checkout/verify-stripe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId }),
      })
        .then((r) => r.json())
        .then((data) => {
          if (data.success && data.order) {
            if (data.paid) {
              clearCart();
            }
            const merged = {
              ...(match || {}),
              ...data.order,
            } as BrowserStoredOrder;
            saveStoredOrder(merged);
            setOrder(merged);
          }
        })
        .catch(() => {})
        .finally(() => setVerifyingStripe(false));
    }

    if (!match?.trackingToken) return;

    const interval = setInterval(async () => {
      try {
        const res = await fetch("/api/orders/sync", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            orders: [{ orderNumber: match.orderNumber, trackingToken: match.trackingToken }],
          }),
        });
        const data = await res.json();
        if (data.success && data.orders?.[0]) {
          saveStoredOrder(data.orders[0]);
          setOrder((prev) => ({ ...prev, ...data.orders[0] }));
        }
      } catch {
        // ignore background network hiccups
      }
    }, 8000);

    return () => clearInterval(interval);
  }, [orderNumber, sessionId, clearCart]);

  return (
    <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
      <div className="rounded-2xl border border-[#e5e7eb] bg-white p-8 shadow-sm text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-red-50 text-[#b52e32]">
          <CheckCircle2 size={36} />
        </div>
        <h1 className="mt-5 text-3xl font-extrabold text-[#101418] font-heading">
          {verifyingStripe ? "Confirming Stripe Payment..." : "Order Confirmed!"}
        </h1>
        <p className="mt-2 text-sm text-zinc-600">
          {verifyingStripe
            ? "Please wait a moment while we verify your Stripe payment and finalize your order."
            : "Your order details have been saved in your browser for live tracking and sent to your email inbox."}
        </p>

        {(orderNumber || order) && (
          <div className="my-8 rounded-2xl border border-zinc-200 bg-[#f8f9fa] p-6 text-left space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 pb-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">
                  Order Reference
                </p>
                <p className="mt-0.5 text-xl font-extrabold font-mono text-[#101418]">
                  #{order?.orderNumber || orderNumber}
                </p>
              </div>
              {order && (
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#101418] px-3 py-1 text-xs font-bold text-white">
                    <RefreshCw size={11} className="animate-spin" />
                    {order.status.replace(/_/g, " ")}
                  </span>
                </div>
              )}
            </div>

            {order && (
              <>
                <div className="space-y-2 text-xs">
                  {order.items.map((item, idx) => (
                    <div key={idx} className="flex justify-between text-zinc-700">
                      <span>
                        <strong>{item.productName}</strong> × {item.quantity}
                      </span>
                      <span className="font-bold text-[#101418]">
                        ${item.totalPrice.toFixed(2)}
                      </span>
                    </div>
                  ))}
                  <div className="border-t border-zinc-200 pt-2 flex justify-between text-sm font-extrabold text-[#101418]">
                    <span>Total</span>
                    <span className="text-[#b52e32]">${order.grandTotal.toFixed(2)} USD</span>
                  </div>
                </div>

                {order.paymentInstructions && (
                  <div className="rounded-xl bg-[#101418] p-4 text-xs text-zinc-200 leading-relaxed whitespace-pre-line">
                    <p className="text-[#b52e32] font-bold uppercase tracking-wider text-[10px] mb-1">
                      Payment Instructions
                    </p>
                    {order.paymentInstructions}
                  </div>
                )}

                <div className="flex items-center gap-2 text-xs text-zinc-600 pt-1">
                  <Mail size={14} className="text-[#b52e32] shrink-0" />
                  <span>
                    Confirmation & live status alerts sent to <strong>{order.customerEmail}</strong>
                  </span>
                </div>
              </>
            )}
          </div>
        )}

        <div className="flex flex-wrap justify-center gap-3">
          <Link
            href="/orders"
            className="inline-flex items-center gap-2 rounded-full bg-[#101418] px-6 py-3 text-sm font-bold text-white transition hover:bg-zinc-800"
          >
            <Package size={16} /> Live Order Tracker
          </Link>
          <Link
            href="/shop"
            className="inline-flex items-center gap-2 rounded-full bg-[#b52e32] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#962427]"
          >
            Continue Shopping <ArrowRight size={16} />
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function CheckoutSuccessPage() {
  return (
    <Suspense
      fallback={
        <div className="py-24 text-center text-sm text-zinc-500">Loading order confirmation...</div>
      }
    >
      <SuccessContent />
    </Suspense>
  );
}
