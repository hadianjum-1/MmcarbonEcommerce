"use client";

import { use, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Package,
  Truck,
  CreditCard,
  User,
  Mail,
  Phone,
  MapPin,
  Copy,
  CheckCircle2,
  Clock,
  Send,
  Printer,
  Trash2,
  ExternalLink,
  FileText,
  AlertTriangle,
} from "lucide-react";

const ORDER_STATUSES = [
  "PENDING_PAYMENT",
  "PAYMENT_UNDER_REVIEW",
  "PAID",
  "PROCESSING",
  "CUSTOMIZATION_IN_PROGRESS",
  "READY_TO_SHIP",
  "SHIPPED",
  "DELIVERED",
  "CANCELLED",
  "REFUNDED",
];

const PAYMENT_STATUSES = ["PENDING", "UNDER_REVIEW", "COMPLETED", "FAILED", "REFUNDED"];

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

interface OrderDetailItem {
  id: string;
  productId?: string | null;
  productName: string;
  productSku: string;
  unitPrice: number | string;
  quantity: number;
  totalPrice: number | string;
  customizations?: {
    selections?: Record<string, string>;
    labels?: Record<string, string>;
  } | null;
  productSnapshot?: {
    shippingRate?: number;
  } | null;
  product?: {
    slug: string;
    images?: Array<{ url: string; alt?: string | null }>;
  } | null;
}

interface OrderDetailData {
  id: string;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  customerPhone?: string | null;
  status: string;
  paymentStatus: string;
  currency: string;
  subtotal: number | string;
  discountTotal: number | string;
  shippingTotal: number | string;
  taxTotal: number | string;
  grandTotal: number | string;
  internalNotes?: string | null;
  customerNotes?: string | null;
  createdAt: string;
  updatedAt: string;
  shippingAddress: {
    fullName: string;
    company?: string | null;
    street1: string;
    street2?: string | null;
    city: string;
    state: string;
    postalCode: string;
    country: string;
    phone?: string | null;
  };
  items: OrderDetailItem[];
  payments: Array<{
    id: string;
    provider: string;
    status: string;
    amount: number | string;
    reference?: string | null;
    verifiedAt?: string | null;
    verifiedBy?: string | null;
    metadata?: Record<string, unknown> | null;
    createdAt: string;
  }>;
  shipments: Array<{
    id: string;
    carrier: string;
    trackingNumber: string;
    shippedAt: string;
  }>;
}

export default function AdminOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();

  const [order, setOrder] = useState<OrderDetailData | null>(null);
  const [customerOrderCount, setCustomerOrderCount] = useState(1);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState("");
  const [copiedField, setCopiedField] = useState("");

  // Editable fulfillment fields
  const [status, setStatus] = useState("PENDING_PAYMENT");
  const [paymentStatus, setPaymentStatus] = useState("PENDING");
  const [carrier, setCarrier] = useState("UPS / FedEx Ground");
  const [trackingNumber, setTrackingNumber] = useState("");
  const [customerNotes, setCustomerNotes] = useState("");
  const [internalNotes, setInternalNotes] = useState("");

  const loadOrder = useCallback(() => {
    setLoading(true);
    fetch(`/api/admin/orders/${encodeURIComponent(id)}`)
      .then((r) => r.json())
      .then((data) => {
        if (data.success && data.order) {
          const o: OrderDetailData = data.order;
          setOrder(o);
          setCustomerOrderCount(data.customerOrderCount || 1);
          setStatus(o.status);
          setPaymentStatus(o.paymentStatus);
          setCarrier(o.shipments?.[0]?.carrier || "UPS / FedEx Ground");
          setTrackingNumber("");
          setCustomerNotes(o.customerNotes || "");
          setInternalNotes(o.internalNotes || "");
        }
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    loadOrder();
  }, [loadOrder]);

  const copyText = (label: string, text: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedField(label);
    setTimeout(() => setCopiedField(""), 2000);
  };

  const handleSaveChanges = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!order || saving) return;
    setSaving(true);
    setToast("");

    try {
      const res = await fetch("/api/admin/orders", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId: order.id,
          status,
          paymentStatus,
          carrier: trackingNumber.trim() ? carrier : undefined,
          trackingNumber: trackingNumber.trim() || undefined,
          customerNotes,
          internalNotes,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setToast(
          `Order #${order.orderNumber} saved — ${order.customerEmail} notified by email & live browser tracker updated.`
        );
        loadOrder();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleQuickMarkPaid = async () => {
    if (!order || saving) return;
    setSaving(true);
    try {
      const res = await fetch("/api/admin/orders", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId: order.id,
          status: order.status === "PENDING_PAYMENT" ? "PAID" : order.status,
          paymentStatus: "COMPLETED",
        }),
      });
      const data = await res.json();
      if (data.success) {
        setToast(`Payment verified as COMPLETED for #${order.orderNumber}.`);
        loadOrder();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteOrder = async () => {
    if (!order) return;
    if (!confirm(`Permanently delete order #${order.orderNumber}? This cannot be undone.`)) return;
    const res = await fetch(`/api/admin/orders/${order.id}`, { method: "DELETE" });
    const data = await res.json();
    if (data.success) {
      router.push("/admin/dashboard/orders");
    }
  };

  if (loading) {
    return (
      <div className="rounded-2xl border border-zinc-200 bg-white py-20 text-center text-xs text-zinc-500">
        Loading complete order record...
      </div>
    );
  }

  if (!order) {
    return (
      <div className="rounded-2xl border border-zinc-200 bg-white py-20 text-center space-y-3">
        <p className="text-base font-bold text-[#101418]">Order Not Found</p>
        <Link
          href="/admin/dashboard/orders"
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#101418] px-4 py-2 text-xs font-bold text-white"
        >
          <ArrowLeft size={14} /> Back to Orders
        </Link>
      </div>
    );
  }

  const activeStep = getStepIndex(order.status, order.paymentStatus);
  const isCancelled = order.status === "CANCELLED" || order.status === "REFUNDED";
  const displayPhone = order.customerPhone || order.shippingAddress.phone || "Not provided";

  const fullAddressBlock = [
    order.shippingAddress.fullName,
    order.shippingAddress.company,
    order.shippingAddress.street1,
    order.shippingAddress.street2,
    `${order.shippingAddress.city}, ${order.shippingAddress.state} ${order.shippingAddress.postalCode}`,
    order.shippingAddress.country || "US",
    `Phone: ${displayPhone}`,
  ]
    .filter(Boolean)
    .join("\n");

  return (
    <div className="space-y-6">
      {/* Top Navigation & Order Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link
            href="/admin/dashboard/orders"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-zinc-500 hover:text-[#101418] mb-2 transition"
          >
            <ArrowLeft size={14} /> Back to All Orders
          </Link>

          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl sm:text-3xl font-extrabold font-heading font-mono text-[#101418]">
              #{order.orderNumber}
            </h1>
            <span
              className={`rounded-full px-3 py-1 text-xs font-bold ${
                isCancelled
                  ? "bg-red-100 text-[#b52e32]"
                  : order.status === "DELIVERED"
                  ? "bg-emerald-100 text-emerald-800"
                  : "bg-[#101418] text-white"
              }`}
            >
              {order.status.replace(/_/g, " ")}
            </span>
            <span
              className={`rounded-full px-3 py-1 text-xs font-bold ${
                order.paymentStatus === "COMPLETED"
                  ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                  : "bg-amber-50 text-amber-700 border border-amber-200"
              }`}
            >
              Payment: {order.paymentStatus.replace(/_/g, " ")}
            </span>
          </div>

          <p className="mt-1 text-xs text-zinc-500">
            Placed on <strong>{new Date(order.createdAt).toLocaleString()}</strong> · Last updated{" "}
            {new Date(order.updatedAt).toLocaleString()}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-4 py-2.5 text-xs font-bold text-[#101418] hover:bg-zinc-50 transition"
          >
            <Printer size={14} /> Print Invoice / Slip
          </button>
          <button
            type="button"
            onClick={handleDeleteOrder}
            className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50/70 px-3.5 py-2.5 text-xs font-bold text-[#b52e32] hover:bg-red-100 transition"
          >
            <Trash2 size={14} /> Delete
          </button>
        </div>
      </div>

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="flex items-center justify-between gap-3 rounded-2xl bg-[#101418] px-5 py-3.5 text-xs font-bold text-white"
        >
          <span className="flex items-center gap-2">
            <CheckCircle2 size={15} className="text-emerald-400" /> {toast}
          </span>
          <button
            type="button"
            onClick={() => setToast("")}
            className="text-zinc-400 hover:text-white"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Visual Fulfillment Progress Tracker */}
      <div className="rounded-2xl border border-zinc-200/80 bg-white p-6 shadow-xs">
        {isCancelled ? (
          <div className="flex items-center gap-3 text-xs font-bold text-[#b52e32]">
            <AlertTriangle size={18} />
            <span>This order is currently marked as {order.status.replace(/_/g, " ")}.</span>
          </div>
        ) : (
          <div className="grid grid-cols-5 gap-2">
            {PROGRESS_STEPS.map((step, idx) => {
              const completed = idx <= activeStep;
              return (
                <div key={step.key} className="flex flex-col items-center text-center">
                  <div
                    className={`flex h-9 w-9 items-center justify-center rounded-full text-xs font-bold transition ${
                      completed ? "bg-[#b52e32] text-white" : "bg-zinc-100 text-zinc-400"
                    }`}
                  >
                    {completed ? <CheckCircle2 size={17} /> : <Clock size={15} />}
                  </div>
                  <span
                    className={`mt-2 text-xs font-bold ${
                      completed ? "text-[#101418]" : "text-zinc-400"
                    }`}
                  >
                    {step.label}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Main 2-Column Detail Layout */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* LEFT COLUMN (2/3): Ordered Items, Financials, Payment Log & Shipments */}
        <div className="lg:col-span-2 space-y-6">
          {/* 1. Ordered Items & Customizations */}
          <section className="rounded-2xl border border-zinc-200/80 bg-white p-6 shadow-xs">
            <div className="flex items-center justify-between border-b border-zinc-100 pb-4 mb-4">
              <div className="flex items-center gap-2">
                <Package size={18} className="text-[#b52e32]" />
                <h2 className="text-base font-extrabold font-heading text-[#101418]">
                  Ordered Products ({order.items.reduce((s, i) => s + i.quantity, 0)} unit
                  {order.items.reduce((s, i) => s + i.quantity, 0) === 1 ? "" : "s"})
                </h2>
              </div>
            </div>

            <div className="divide-y divide-zinc-100">
              {order.items.map((item) => {
                const imgUrl = item.product?.images?.[0]?.url;
                const labels = item.customizations?.labels || {};
                const labelEntries = Object.entries(labels);
                const snapShip = item.productSnapshot?.shippingRate;

                return (
                  <div
                    key={item.id}
                    className="py-4 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
                  >
                    <div className="flex items-start gap-4">
                      <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-zinc-200 bg-[#f4f5f6] flex items-center justify-center">
                        {imgUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={imgUrl}
                            alt={item.productName}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <Package size={20} className="text-zinc-400" />
                        )}
                      </div>

                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-bold text-[#101418]">
                            {item.productName}
                          </span>
                          {item.product?.slug && (
                            <Link
                              href={`/products/${item.product.slug}`}
                              target="_blank"
                              className="inline-flex items-center gap-0.5 text-[11px] font-bold text-[#b52e32] hover:underline"
                            >
                              View SKU <ExternalLink size={10} />
                            </Link>
                          )}
                        </div>

                        <p className="font-mono text-[11px] text-zinc-500">
                          SKU: <strong>{item.productSku}</strong> · Unit Price: $
                          {Number(item.unitPrice).toFixed(2)}
                          {snapShip !== undefined && (
                            <>
                              {" "}
                              · Item Shipping:{" "}
                              {Number(snapShip) === 0
                                ? "Free"
                                : `$${Number(snapShip).toFixed(2)}/unit`}
                            </>
                          )}
                        </p>

                        {/* Custom Steering Wheel Selections */}
                        {labelEntries.length > 0 && (
                          <div className="mt-2 flex flex-wrap gap-1.5 pt-1">
                            {labelEntries.map(([optName, choiceName]) => (
                              <span
                                key={optName}
                                className="rounded-lg border border-zinc-200 bg-[#f8f9fa] px-2.5 py-1 text-[11px] text-zinc-700"
                              >
                                <strong className="text-[#101418]">{optName}:</strong> {choiceName}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="sm:text-right shrink-0">
                      <span className="inline-block rounded-lg bg-zinc-100 px-2.5 py-0.5 text-xs font-bold text-[#101418]">
                        Qty: {item.quantity}
                      </span>
                      <p className="mt-1.5 text-base font-extrabold text-[#101418]">
                        ${Number(item.totalPrice).toFixed(2)}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Financial Breakdown */}
            <div className="mt-6 rounded-2xl bg-[#f8f9fa] border border-zinc-200/80 p-5 space-y-2.5 text-xs">
              <div className="flex justify-between text-zinc-600">
                <span>Items Subtotal</span>
                <span className="font-bold text-[#101418]">
                  ${Number(order.subtotal).toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between text-zinc-600">
                <span>Shipping Total (Per-Item Sum)</span>
                <span className="font-bold text-[#101418]">
                  {Number(order.shippingTotal) === 0
                    ? "FREE ($0.00)"
                    : `$${Number(order.shippingTotal).toFixed(2)}`}
                </span>
              </div>
              {Number(order.discountTotal) > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Discount</span>
                  <span className="font-bold">-${Number(order.discountTotal).toFixed(2)}</span>
                </div>
              )}
              <div className="border-t border-zinc-200 pt-3 flex justify-between items-baseline">
                <span className="text-sm font-extrabold text-[#101418]">Grand Total</span>
                <span className="text-xl font-extrabold text-[#b52e32]">
                  ${Number(order.grandTotal).toFixed(2)} {order.currency}
                </span>
              </div>
            </div>
          </section>

          {/* 2. Payment Verification & Transaction Details */}
          <section className="rounded-2xl border border-zinc-200/80 bg-white p-6 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-100 pb-4 mb-4">
              <div className="flex items-center gap-2">
                <CreditCard size={18} className="text-[#b52e32]" />
                <h2 className="text-base font-extrabold font-heading text-[#101418]">
                  Payment & Verification Record
                </h2>
              </div>
              {order.paymentStatus !== "COMPLETED" && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleQuickMarkPaid}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700 transition"
                >
                  <CheckCircle2 size={14} /> Verify & Mark Paid
                </button>
              )}
            </div>

            {order.payments.length === 0 ? (
              <p className="text-xs text-zinc-500">No payment record attached.</p>
            ) : (
              <div className="space-y-3">
                {order.payments.map((pay) => {
                  const isMock = Boolean(pay.metadata && pay.metadata.testMode);
                  return (
                    <div
                      key={pay.id}
                      className="rounded-xl border border-zinc-200 bg-[#f8f9fa] p-4 grid gap-3 sm:grid-cols-4 text-xs"
                    >
                      <div>
                        <span className="block text-[10px] font-bold uppercase text-zinc-400">
                          Method
                        </span>
                        <span className="font-bold text-[#101418]">
                          {isMock ? "Sandbox Mock Test" : pay.provider}
                        </span>
                      </div>
                      <div>
                        <span className="block text-[10px] font-bold uppercase text-zinc-400">
                          Reference
                        </span>
                        <span className="font-mono font-bold text-zinc-700">
                          {pay.reference || "—"}
                        </span>
                      </div>
                      <div>
                        <span className="block text-[10px] font-bold uppercase text-zinc-400">
                          Amount
                        </span>
                        <span className="font-extrabold text-[#101418]">
                          ${Number(pay.amount).toFixed(2)}
                        </span>
                      </div>
                      <div>
                        <span className="block text-[10px] font-bold uppercase text-zinc-400">
                          Status
                        </span>
                        <span
                          className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                            pay.status === "COMPLETED"
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-amber-100 text-amber-800"
                          }`}
                        >
                          {pay.status}
                        </span>
                        {pay.verifiedBy && (
                          <span className="block text-[10px] text-zinc-400 mt-0.5">
                            by {pay.verifiedBy}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* 3. Shipment & Tracking History */}
          <section className="rounded-2xl border border-zinc-200/80 bg-white p-6 shadow-xs">
            <div className="flex items-center gap-2 border-b border-zinc-100 pb-4 mb-4">
              <Truck size={18} className="text-[#b52e32]" />
              <h2 className="text-base font-extrabold font-heading text-[#101418]">
                Courier & Tracking History
              </h2>
            </div>

            {order.shipments.length === 0 ? (
              <p className="text-xs text-zinc-500">
                No tracking numbers dispatched yet. Add a carrier & tracking number in the Fulfillment panel to notify the buyer.
              </p>
            ) : (
              <div className="space-y-3">
                {order.shipments.map((sh) => (
                  <div
                    key={sh.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-200 bg-[#f8f9fa] p-4 text-xs"
                  >
                    <div>
                      <p className="font-bold text-[#101418]">{sh.carrier}</p>
                      <p className="font-mono text-zinc-600 mt-0.5">
                        Tracking #: <strong>{sh.trackingNumber}</strong>
                      </p>
                      <p className="text-[11px] text-zinc-400 mt-0.5">
                        Dispatched {new Date(sh.shippedAt).toLocaleString()}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => copyText(`track-${sh.id}`, sh.trackingNumber)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3 py-1.5 font-bold text-[#101418] hover:bg-zinc-100"
                    >
                      <Copy size={12} />
                      {copiedField === `track-${sh.id}` ? "Copied!" : "Copy Tracking"}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* RIGHT COLUMN (1/3): Customer Contact, Shipping Address & Fulfillment Update Form */}
        <div className="space-y-6">
          {/* 1. Customer Contact Card */}
          <section className="rounded-2xl border border-zinc-200/80 bg-white p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
              <div className="flex items-center gap-2">
                <User size={17} className="text-[#b52e32]" />
                <h2 className="text-sm font-extrabold font-heading text-[#101418]">
                  Customer Information
                </h2>
              </div>
              <span className="rounded-full bg-zinc-100 px-2.5 py-0.5 text-[10px] font-bold text-zinc-700">
                {customerOrderCount} order{customerOrderCount === 1 ? "" : "s"}
              </span>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <span className="block text-[10px] font-bold uppercase text-zinc-400">
                  Full Name
                </span>
                <p className="text-sm font-bold text-[#101418] mt-0.5">{order.customerName}</p>
              </div>

              <div className="flex items-center justify-between gap-2 rounded-xl bg-[#f8f9fa] p-3 border border-zinc-100">
                <div className="min-w-0">
                  <span className="block text-[10px] font-bold uppercase text-zinc-400">
                    Email Address
                  </span>
                  <a
                    href={`mailto:${order.customerEmail}`}
                    className="mt-0.5 flex items-center gap-1.5 font-bold text-[#101418] hover:text-[#b52e32] truncate"
                  >
                    <Mail size={13} className="text-[#b52e32] shrink-0" />
                    <span className="truncate">{order.customerEmail}</span>
                  </a>
                </div>
                <button
                  type="button"
                  onClick={() => copyText("email", order.customerEmail)}
                  className="rounded-lg border border-zinc-200 bg-white px-2 py-1 text-[10px] font-bold text-zinc-600 hover:text-[#101418]"
                >
                  {copiedField === "email" ? "Copied" : "Copy"}
                </button>
              </div>

              <div className="flex items-center justify-between gap-2 rounded-xl bg-[#f8f9fa] p-3 border border-zinc-100">
                <div className="min-w-0">
                  <span className="block text-[10px] font-bold uppercase text-zinc-400">
                    Phone Number
                  </span>
                  <a
                    href={`tel:${displayPhone}`}
                    className="mt-0.5 flex items-center gap-1.5 font-bold text-[#101418] hover:text-[#b52e32]"
                  >
                    <Phone size={13} className="text-[#b52e32] shrink-0" />
                    <span>{displayPhone}</span>
                  </a>
                </div>
                {displayPhone !== "Not provided" && (
                  <button
                    type="button"
                    onClick={() => copyText("phone", displayPhone)}
                    className="rounded-lg border border-zinc-200 bg-white px-2 py-1 text-[10px] font-bold text-zinc-600 hover:text-[#101418]"
                  >
                    {copiedField === "phone" ? "Copied" : "Copy"}
                  </button>
                )}
              </div>
            </div>
          </section>

          {/* 2. Shipping Destination Address Card */}
          <section className="rounded-2xl border border-zinc-200/80 bg-white p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
              <div className="flex items-center gap-2">
                <MapPin size={17} className="text-[#b52e32]" />
                <h2 className="text-sm font-extrabold font-heading text-[#101418]">
                  Shipping Destination
                </h2>
              </div>
              <button
                type="button"
                onClick={() => copyText("address", fullAddressBlock)}
                className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-[#f8f9fa] px-2.5 py-1 text-[10px] font-bold text-[#101418] hover:bg-zinc-100"
              >
                <Copy size={11} />
                {copiedField === "address" ? "Copied Label!" : "Copy Label"}
              </button>
            </div>

            <div className="rounded-xl bg-[#f8f9fa] border border-zinc-100 p-4 text-xs space-y-1 text-zinc-700 leading-relaxed">
              <p className="font-extrabold text-[#101418] text-sm">
                {order.shippingAddress.fullName}
              </p>
              {order.shippingAddress.company && (
                <p className="font-semibold">{order.shippingAddress.company}</p>
              )}
              <p>{order.shippingAddress.street1}</p>
              {order.shippingAddress.street2 && <p>{order.shippingAddress.street2}</p>}
              <p className="font-semibold text-[#101418]">
                {order.shippingAddress.city}, {order.shippingAddress.state}{" "}
                {order.shippingAddress.postalCode}
              </p>
              <p className="text-zinc-500">Country: {order.shippingAddress.country || "US"}</p>
              <p className="pt-1 text-zinc-600">
                <strong>Courier Contact:</strong> {displayPhone}
              </p>
            </div>
          </section>

          {/* 3. Fulfillment Control & Buyer Notification Form */}
          <section className="rounded-2xl border border-zinc-200/80 bg-white p-6 shadow-xs">
            <div className="flex items-center gap-2 border-b border-zinc-100 pb-3 mb-4">
              <FileText size={17} className="text-[#b52e32]" />
              <h2 className="text-sm font-extrabold font-heading text-[#101418]">
                Update Order & Notify Buyer
              </h2>
            </div>

            <form onSubmit={handleSaveChanges} className="space-y-4 text-xs">
              <div>
                <label htmlFor="dt-status" className="block font-bold text-zinc-700 mb-1">
                  Fulfillment Status
                </label>
                <select
                  id="dt-status"
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  className="w-full rounded-xl border border-zinc-300 bg-white p-2.5 font-bold text-[#101418] outline-none focus:border-[#101418]"
                >
                  {ORDER_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st.replace(/_/g, " ")}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="dt-pay" className="block font-bold text-zinc-700 mb-1">
                  Payment Status
                </label>
                <select
                  id="dt-pay"
                  value={paymentStatus}
                  onChange={(e) => setPaymentStatus(e.target.value)}
                  className="w-full rounded-xl border border-zinc-300 bg-white p-2.5 font-bold text-[#101418] outline-none focus:border-[#101418]"
                >
                  {PAYMENT_STATUSES.map((ps) => (
                    <option key={ps} value={ps}>
                      {ps.replace(/_/g, " ")}
                    </option>
                  ))}
                </select>
              </div>

              <div className="border-t border-zinc-100 pt-3 space-y-3">
                <p className="font-bold text-[#101418]">Add New Tracking Dispatch (Optional)</p>
                <div>
                  <label htmlFor="dt-carrier" className="block font-semibold text-zinc-600 mb-1">
                    Carrier
                  </label>
                  <input
                    id="dt-carrier"
                    type="text"
                    value={carrier}
                    onChange={(e) => setCarrier(e.target.value)}
                    placeholder="UPS / FedEx / USPS"
                    className="w-full rounded-xl border border-zinc-300 p-2.5 outline-none focus:border-[#101418]"
                  />
                </div>
                <div>
                  <label htmlFor="dt-track" className="block font-semibold text-zinc-600 mb-1">
                    Tracking Number
                  </label>
                  <input
                    id="dt-track"
                    type="text"
                    value={trackingNumber}
                    onChange={(e) => setTrackingNumber(e.target.value)}
                    placeholder="Enter tracking # to attach"
                    className="w-full rounded-xl border border-zinc-300 p-2.5 font-mono outline-none focus:border-[#101418]"
                  />
                </div>
              </div>

              <div className="border-t border-zinc-100 pt-3 space-y-3">
                <div>
                  <label htmlFor="dt-cust-note" className="block font-bold text-zinc-700 mb-1">
                    Customer Note (Visible in Email & Live Browser)
                  </label>
                  <textarea
                    id="dt-cust-note"
                    rows={3}
                    value={customerNotes}
                    onChange={(e) => setCustomerNotes(e.target.value)}
                    placeholder="Message sent directly to buyer..."
                    className="w-full rounded-xl border border-zinc-300 p-2.5 outline-none focus:border-[#101418]"
                  />
                </div>

                <div>
                  <label htmlFor="dt-int-note" className="block font-bold text-zinc-700 mb-1">
                    Private Internal Staff Note
                  </label>
                  <textarea
                    id="dt-int-note"
                    rows={2}
                    value={internalNotes}
                    onChange={(e) => setInternalNotes(e.target.value)}
                    placeholder="Internal workshop / QC note (hidden from customer)..."
                    className="w-full rounded-xl border border-zinc-300 bg-[#f8f9fa] p-2.5 outline-none focus:border-[#101418]"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={saving}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#b52e32] py-3 text-xs font-bold text-white hover:bg-[#962427] transition disabled:opacity-50"
              >
                <Send size={14} />
                {saving ? "Saving & Emailing Buyer..." : "Save Update & Notify Buyer"}
              </button>
            </form>
          </section>
        </div>
      </div>
    </div>
  );
}
