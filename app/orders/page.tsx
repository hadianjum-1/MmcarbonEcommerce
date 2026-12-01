"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  Package,
  RefreshCw,
  CheckCircle2,
  Truck,
  Clock,
  Search,
  ShoppingBag,
  ArrowRight,
  BellRing,
} from "lucide-react";
import {
  BrowserStoredOrder,
  getStoredOrders,
  replaceStoredOrders,
  saveStoredOrder,
} from "@/lib/order-storage";

const PROGRESS_STEPS = [
  { key: "PLACED", label: "Order Placed" },
  { key: "PAID", label: "Payment Verified" },
  { key: "PROCESSING", label: "In Production" },
  { key: "SHIPPED", label: "Shipped" },
  { key: "DELIVERED", label: "Delivered" },
];

function getStepIndex(status: string, paymentStatus: string): number {
  if (status === "DELIVERED") return 4;
  if (status === "SHIPPED") return 3;
  if (
    status === "PROCESSING" ||
    status === "CUSTOMIZATION_IN_PROGRESS" ||
    status === "READY_TO_SHIP"
  ) {
    return 2;
  }
  if (status === "PAID" || paymentStatus === "COMPLETED") return 1;
  return 0;
}

function OrdersTrackerContent() {
  const searchParams = useSearchParams();
  const [orders, setOrders] = useState<BrowserStoredOrder[]>([]);
  const [syncing, setSyncing] = useState(false);
  const [liveUpdateBanner, setLiveUpdateBanner] = useState("");
  const [lookupOrderNumber, setLookupOrderNumber] = useState("");
  const [lookupEmail, setLookupEmail] = useState("");
  const [lookupError, setLookupError] = useState("");
  const [lookingUp, setLookingUp] = useState(false);

  const prevSnapshotRef = useRef<Record<string, string>>({});

  const syncWithServer = useCallback(async (currentOrders?: BrowserStoredOrder[]) => {
    const list = currentOrders ?? getStoredOrders();
    if (list.length === 0) return;

    setSyncing(true);
    try {
      const res = await fetch("/api/orders/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orders: list
            .filter((o) => o.trackingToken)
            .map((o) => ({
              orderNumber: o.orderNumber,
              trackingToken: o.trackingToken,
            })),
        }),
      });
      const data = await res.json();
      if (data.success && Array.isArray(data.orders)) {
        const merged = list.map((localOrd) => {
          const fresh = data.orders.find(
            (s: BrowserStoredOrder) =>
              s.orderNumber.toUpperCase() === localOrd.orderNumber.toUpperCase()
          );
          if (!fresh) return localOrd;

          const prevKey = `${localOrd.status}|${localOrd.paymentStatus}`;
          const nextKey = `${fresh.status}|${fresh.paymentStatus}`;
          if (
            prevSnapshotRef.current[localOrd.orderNumber] &&
            prevSnapshotRef.current[localOrd.orderNumber] !== nextKey
          ) {
            setLiveUpdateBanner(
              `Live Update: Order #${fresh.orderNumber} is now ${fresh.status.replace(
                /_/g,
                " "
              )} (Payment: ${fresh.paymentStatus.replace(/_/g, " ")})`
            );
          }
          prevSnapshotRef.current[localOrd.orderNumber] = nextKey;
          if (!prevKey) prevSnapshotRef.current[localOrd.orderNumber] = nextKey;

          return {
            ...localOrd,
            ...fresh,
            paymentInstructions: localOrd.paymentInstructions || fresh.paymentInstructions,
          };
        });

        replaceStoredOrders(merged);
        setOrders(merged);
      }
    } catch {
      // Keep local orders available offline
    } finally {
      setSyncing(false);
    }
  }, []);

  useEffect(() => {
    const initial = getStoredOrders();
    initial.forEach((o) => {
      prevSnapshotRef.current[o.orderNumber] = `${o.status}|${o.paymentStatus}`;
    });
    setOrders(initial);

    // Auto-import order if buyer clicked tracking link from email
    const urlOrder = searchParams.get("orderNumber");
    const urlToken = searchParams.get("token");

    if (urlOrder && urlToken) {
      fetch("/api/orders/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lookup: { orderNumber: urlOrder, token: urlToken },
        }),
      })
        .then((r) => r.json())
        .then((d) => {
          if (d.success && d.lookedUpOrder) {
            const updated = saveStoredOrder(d.lookedUpOrder);
            setOrders(updated);
          }
        })
        .catch(() => {});
    } else if (initial.length > 0) {
      syncWithServer(initial);
    }

    const interval = setInterval(() => {
      syncWithServer();
    }, 8000);

    const onFocus = () => syncWithServer();
    window.addEventListener("focus", onFocus);

    return () => {
      clearInterval(interval);
      window.removeEventListener("focus", onFocus);
    };
  }, [searchParams, syncWithServer]);

  const handleLookupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLookupError("");
    setLookingUp(true);
    try {
      const res = await fetch("/api/orders/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lookup: {
            orderNumber: lookupOrderNumber.replace(/^#/, "").trim(),
            email: lookupEmail.trim(),
          },
        }),
      });
      const data = await res.json();
      if (!data.success || !data.lookedUpOrder) {
        throw new Error(data.error || "Order not found");
      }
      const updated = saveStoredOrder(data.lookedUpOrder);
      prevSnapshotRef.current[data.lookedUpOrder.orderNumber] = `${data.lookedUpOrder.status}|${data.lookedUpOrder.paymentStatus}`;
      setOrders(updated);
      setLookupOrderNumber("");
      setLookupEmail("");
    } catch (err: unknown) {
      setLookupError(err instanceof Error ? err.message : "Could not find order.");
    } finally {
      setLookingUp(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#b52e32]">
            Browser Synced · Real-Time Updates
          </p>
          <h1 className="mt-1 text-3xl font-extrabold text-[#101418] font-heading">
            Your Orders & Live Status
          </h1>
          <p className="mt-1 text-xs text-zinc-500">
            Orders placed in this browser stay synced automatically whenever MM Carbon updates fulfillment or shipping.
          </p>
        </div>

        {orders.length > 0 && (
          <button
            type="button"
            onClick={() => syncWithServer()}
            disabled={syncing}
            className="inline-flex items-center gap-2 rounded-xl border border-zinc-300 bg-white px-4 py-2.5 text-xs font-bold text-[#101418] hover:border-[#101418] transition"
          >
            <RefreshCw size={14} className={syncing ? "animate-spin text-[#b52e32]" : ""} />
            {syncing ? "Syncing Status..." : "Refresh Status"}
          </button>
        )}
      </div>

      {liveUpdateBanner && (
        <div
          role="status"
          aria-live="polite"
          className="mb-6 flex items-center justify-between gap-3 rounded-2xl bg-[#101418] px-5 py-4 text-xs font-bold text-white shadow-md"
        >
          <div className="flex items-center gap-2.5">
            <BellRing size={16} className="text-[#b52e32]" />
            <span>{liveUpdateBanner}</span>
          </div>
          <button
            type="button"
            onClick={() => setLiveUpdateBanner("")}
            className="text-zinc-400 hover:text-white text-[11px]"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Orders List */}
      {orders.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-300 bg-[#f8f9fa] py-14 px-6 text-center mb-10">
          <ShoppingBag size={44} className="mx-auto text-zinc-400" />
          <h2 className="mt-4 text-lg font-bold text-[#101418]">
            No Orders Saved in This Browser Yet
          </h2>
          <p className="mt-1 text-xs text-zinc-500 max-w-md mx-auto">
            When you place an order, it automatically appears here with real-time status updates. Placed an order on another device? Look it up below.
          </p>
          <Link
            href="/shop"
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#b52e32] px-6 py-3 text-xs font-bold text-white hover:bg-[#962427] transition"
          >
            Explore Steering Wheels <ArrowRight size={14} />
          </Link>
        </div>
      ) : (
        <div className="space-y-6 mb-12">
          {orders.map((ord) => {
            const activeStep = getStepIndex(ord.status, ord.paymentStatus);
            const isCancelled = ord.status === "CANCELLED" || ord.status === "REFUNDED";

            return (
              <article
                key={ord.orderNumber}
                className="rounded-2xl border border-[#e5e7eb] bg-white p-6 shadow-xs"
              >
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-zinc-100 pb-4">
                  <div>
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono text-lg font-extrabold text-[#101418]">
                        #{ord.orderNumber}
                      </span>
                      <span
                        className={`rounded-full px-3 py-0.5 text-[11px] font-bold ${
                          isCancelled
                            ? "bg-red-100 text-[#b52e32]"
                            : ord.status === "DELIVERED"
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-[#101418] text-white"
                        }`}
                      >
                        {ord.status.replace(/_/g, " ")}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                          ord.paymentStatus === "COMPLETED"
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                            : "bg-amber-50 text-amber-700 border border-amber-200"
                        }`}
                      >
                        Payment: {ord.paymentStatus.replace(/_/g, " ")}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-zinc-500">
                      Placed on {new Date(ord.createdAt).toLocaleString()} · Updates sent to{" "}
                      <strong className="text-zinc-700">{ord.customerEmail}</strong>
                    </p>
                  </div>

                  <div className="text-right">
                    <span className="text-[11px] text-zinc-400 block">Grand Total</span>
                    <span className="text-xl font-extrabold text-[#b52e32]">
                      ${Number(ord.grandTotal).toFixed(2)}
                    </span>
                  </div>
                </div>

                {/* Live Progress Bar */}
                {!isCancelled && (
                  <div className="my-6">
                    <div className="grid grid-cols-5 gap-2">
                      {PROGRESS_STEPS.map((step, idx) => {
                        const completed = idx <= activeStep;
                        return (
                          <div key={step.key} className="flex flex-col items-center text-center">
                            <div
                              className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold transition ${
                                completed
                                  ? "bg-[#b52e32] text-white"
                                  : "bg-zinc-100 text-zinc-400"
                              }`}
                            >
                              {completed ? <CheckCircle2 size={16} /> : <Clock size={14} />}
                            </div>
                            <span
                              className={`mt-2 text-[11px] font-semibold ${
                                completed ? "text-[#101418]" : "text-zinc-400"
                              }`}
                            >
                              {step.label}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Shipment Tracking Info */}
                {ord.shipments && ord.shipments.length > 0 && (
                  <div className="mb-4 rounded-xl bg-[#f8f9fa] border border-zinc-200 p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
                    <div className="flex items-center gap-2.5">
                      <Truck size={18} className="text-[#b52e32]" />
                      <div>
                        <p className="font-bold text-[#101418]">
                          Carrier: {ord.shipments[0].carrier}
                        </p>
                        <p className="text-zinc-600 font-mono">
                          Tracking #: {ord.shipments[0].trackingNumber}
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {ord.customerNotes && (
                  <div className="mb-4 rounded-xl bg-red-50/50 border border-red-100 p-3.5 text-xs text-zinc-800">
                    <strong className="text-[#b52e32]">MM Carbon Update Note:</strong>{" "}
                    {ord.customerNotes}
                  </div>
                )}

                {/* Items & Address */}
                <div className="grid gap-6 pt-3 border-t border-zinc-100 sm:grid-cols-2 text-xs">
                  <div>
                    <p className="font-bold uppercase tracking-wider text-zinc-400 text-[10px] mb-2">
                      Ordered Items
                    </p>
                    <div className="space-y-2">
                      {ord.items.map((item, idx) => (
                        <div key={idx} className="flex justify-between">
                          <div>
                            <span className="font-bold text-[#101418]">{item.productName}</span>{" "}
                            <span className="text-zinc-500">× {item.quantity}</span>
                            {item.customizationLabels &&
                              Object.keys(item.customizationLabels).length > 0 && (
                                <div className="text-[11px] text-zinc-500">
                                  {Object.entries(item.customizationLabels)
                                    .map(([k, v]) => `${k}: ${v}`)
                                    .join(" · ")}
                                </div>
                              )}
                          </div>
                          <span className="font-bold text-[#101418]">
                            ${Number(item.totalPrice).toFixed(2)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div>
                    <p className="font-bold uppercase tracking-wider text-zinc-400 text-[10px] mb-2">
                      Delivery Destination
                    </p>
                    <p className="font-semibold text-[#101418]">{ord.customerName}</p>
                    <p className="text-zinc-600 mt-0.5">
                      {ord.shippingAddress.street1}
                      {ord.shippingAddress.street2 ? `, ${ord.shippingAddress.street2}` : ""}
                      <br />
                      {ord.shippingAddress.city}, {ord.shippingAddress.state}{" "}
                      {ord.shippingAddress.postalCode}
                    </p>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Import / Lookup Existing Order by Order # + Email */}
      <div className="rounded-2xl border border-[#e5e7eb] bg-[#f8f9fa] p-6 sm:p-8">
        <div className="flex items-center gap-2.5 mb-2">
          <Package size={18} className="text-[#b52e32]" />
          <h2 className="text-base font-bold font-heading text-[#101418]">
            Import an Order from Your Email Receipt
          </h2>
        </div>
        <p className="text-xs text-zinc-600 mb-5">
          Cleared your browser data or switching devices? Enter your Order Reference and Email to link live updates to this browser.
        </p>

        {lookupError && (
          <div className="mb-4 rounded-xl bg-red-50 border border-red-200 p-3 text-xs font-semibold text-[#b52e32]">
            {lookupError}
          </div>
        )}

        <form onSubmit={handleLookupSubmit} className="grid gap-3 sm:grid-cols-3">
          <div>
            <label htmlFor="lookup-order" className="block text-xs font-bold text-zinc-700 mb-1">
              Order Number
            </label>
            <input
              id="lookup-order"
              type="text"
              required
              autoCorrect="off"
              autoCapitalize="characters"
              spellCheck={false}
              placeholder="MMC-..."
              value={lookupOrderNumber}
              onChange={(e) => setLookupOrderNumber(e.target.value)}
              className="w-full rounded-xl border border-zinc-300 bg-white px-3.5 py-2.5 text-base sm:text-sm outline-none focus:border-[#b52e32]"
            />
          </div>
          <div>
            <label htmlFor="lookup-email" className="block text-xs font-bold text-zinc-700 mb-1">
              Checkout Email
            </label>
            <input
              id="lookup-email"
              type="email"
              required
              autoComplete="email"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              placeholder="you@example.com"
              value={lookupEmail}
              onChange={(e) => setLookupEmail(e.target.value)}
              className="w-full rounded-xl border border-zinc-300 bg-white px-3.5 py-2.5 text-base sm:text-sm outline-none focus:border-[#b52e32]"
            />
          </div>
          <div className="flex items-end">
            <button
              type="submit"
              disabled={lookingUp}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#101418] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#b52e32] transition disabled:opacity-50"
            >
              <Search size={15} /> {lookingUp ? "Searching..." : "Track & Save Order"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function OrdersPage() {
  return (
    <Suspense
      fallback={
        <div className="py-24 text-center text-sm text-zinc-500">Loading your orders...</div>
      }
    >
      <OrdersTrackerContent />
    </Suspense>
  );
}
