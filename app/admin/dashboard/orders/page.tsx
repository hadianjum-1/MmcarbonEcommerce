"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  Search,
  Truck,
  CheckCircle2,
  ArrowUpRight,
  Phone,
  ShoppingBag,
} from "lucide-react";

interface AdminOrderItem {
  id: string;
  productName: string;
  productSku: string;
  quantity: number;
  unitPrice: number | string;
  totalPrice: number | string;
}

interface AdminOrder {
  id: string;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  customerPhone?: string | null;
  subtotal: number | string;
  shippingTotal: number | string;
  grandTotal: number | string;
  status: string;
  paymentStatus: string;
  createdAt: string;
  shippingAddress?: {
    city: string;
    state: string;
    phone?: string | null;
  };
  items?: AdminOrderItem[];
  shipments?: Array<{ carrier: string; trackingNumber: string }>;
}

function OrdersManagerContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get("q") || "";

  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState(initialQuery);
  const [statusTab, setStatusTab] = useState("ALL");
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [toast, setToast] = useState("");

  const fetchOrders = () => {
    setLoading(true);
    fetch("/api/admin/orders")
      .then((r) => r.json())
      .then((data) => {
        if (data.success) {
          setOrders(data.orders || []);
        }
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  const stats = useMemo(() => {
    const total = orders.length;
    const pending = orders.filter(
      (o) => o.status === "PENDING_PAYMENT" || o.paymentStatus === "PENDING"
    ).length;
    const inProgress = orders.filter((o) =>
      ["PAID", "PROCESSING", "CUSTOMIZATION_IN_PROGRESS", "READY_TO_SHIP"].includes(o.status)
    ).length;
    const fulfilled = orders.filter((o) =>
      ["SHIPPED", "DELIVERED"].includes(o.status)
    ).length;
    return { total, pending, inProgress, fulfilled };
  }, [orders]);

  const filtered = useMemo(() => {
    return orders.filter((o) => {
      const matchesTab = statusTab === "ALL" || o.status === statusTab;
      const q = query.toLowerCase().trim();
      const matchesQuery =
        !q ||
        o.orderNumber.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.customerEmail.toLowerCase().includes(q) ||
        (o.customerPhone || "").toLowerCase().includes(q);
      return matchesTab && matchesQuery;
    });
  }, [orders, statusTab, query]);

  const handleQuickVerify = async (e: React.MouseEvent, order: AdminOrder) => {
    e.stopPropagation();
    setUpdatingId(order.id);
    try {
      const res = await fetch("/api/admin/orders", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId: order.id,
          status: "PAID",
          paymentStatus: "COMPLETED",
        }),
      });
      const data = await res.json();
      if (data.success) {
        setToast(`Verified payment for #${order.orderNumber} & notified ${order.customerEmail}.`);
        fetchOrders();
      }
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#b52e32]">
            Order Command Center
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold font-heading text-[#101418]">
            Customer Orders & Fulfillment
          </h1>
          <p className="text-xs text-zinc-500 mt-0.5">
            Click any customer order row to open its full dedicated inspection & fulfillment view.
          </p>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl bg-[#101418] p-5 text-white">
          <p className="text-[11px] font-semibold text-zinc-400">Total Orders</p>
          <p className="mt-2 text-2xl font-extrabold font-heading">{stats.total}</p>
        </div>
        <div className="rounded-2xl border border-zinc-200/80 bg-white p-5">
          <p className="text-[11px] font-semibold text-zinc-500">Pending Payment</p>
          <p className="mt-2 text-2xl font-extrabold font-heading text-[#b52e32]">
            {stats.pending}
          </p>
        </div>
        <div className="rounded-2xl border border-zinc-200/80 bg-white p-5">
          <p className="text-[11px] font-semibold text-zinc-500">Paid / In Production</p>
          <p className="mt-2 text-2xl font-extrabold font-heading text-[#101418]">
            {stats.inProgress}
          </p>
        </div>
        <div className="rounded-2xl border border-zinc-200/80 bg-white p-5">
          <p className="text-[11px] font-semibold text-zinc-500">Shipped & Delivered</p>
          <p className="mt-2 text-2xl font-extrabold font-heading text-emerald-600">
            {stats.fulfilled}
          </p>
        </div>
      </div>

      {toast && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-2xl bg-[#101418] px-5 py-3.5 text-xs font-bold text-white"
        >
          <span className="flex items-center gap-2">
            <CheckCircle2 size={15} className="text-emerald-400" />
            {toast}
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

      {/* Search & Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-200/80 bg-white p-4 shadow-xs">
        <div className="relative flex-1 min-w-[230px] max-w-md">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400" />
          <input
            type="search"
            aria-label="Filter orders"
            placeholder="Search order #, buyer name, email, or phone..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full rounded-xl border border-zinc-200 bg-[#f7f8fa] pl-9 pr-3.5 py-2 text-xs text-[#101418] outline-none focus:bg-white focus:border-[#101418]"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {["ALL", "PENDING_PAYMENT", "PAID", "PROCESSING", "SHIPPED", "DELIVERED"].map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusTab(tab)}
              className={`rounded-xl px-3 py-1.5 text-[11px] font-bold transition ${
                statusTab === tab
                  ? "bg-[#101418] text-white"
                  : "bg-[#f7f8fa] text-zinc-600 hover:bg-zinc-200/60"
              }`}
            >
              {tab.replace(/_/g, " ")}
            </button>
          ))}
        </div>
      </div>

      {/* Clickable Orders Table */}
      <div className="rounded-2xl border border-zinc-200/80 bg-white p-6 shadow-xs">
        <h2 id="admin-orders-caption" className="sr-only">
          Customer Orders Table
        </h2>
        {loading ? (
          <p className="py-12 text-center text-xs text-zinc-500">Loading orders...</p>
        ) : filtered.length === 0 ? (
          <div className="py-14 text-center">
            <ShoppingBag size={36} className="mx-auto text-zinc-300" />
            <p className="mt-2 text-xs text-zinc-500">No matching orders found.</p>
          </div>
        ) : (
          <div
            tabIndex={0}
            role="region"
            aria-labelledby="admin-orders-caption"
            className="overflow-x-auto"
          >
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-zinc-200 text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                  <th className="pb-3 pr-4">Order #</th>
                  <th className="pb-3 pr-4">Customer & Contact</th>
                  <th className="pb-3 pr-4">Ordered Items</th>
                  <th className="pb-3 pr-4">Total</th>
                  <th className="pb-3 pr-4">Payment</th>
                  <th className="pb-3 pr-4">Status</th>
                  <th className="pb-3 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {filtered.map((ord) => {
                  const phone = ord.customerPhone || ord.shippingAddress?.phone;
                  return (
                    <tr
                      key={ord.id}
                      onClick={() => router.push(`/admin/dashboard/orders/${ord.id}`)}
                      className="cursor-pointer hover:bg-[#f8f9fa] transition group"
                    >
                      <th
                        scope="row"
                        className="py-4 pr-4 font-mono font-bold text-[#101418] group-hover:text-[#b52e32] whitespace-nowrap"
                      >
                        #{ord.orderNumber}
                        <span className="block font-sans font-normal text-[10px] text-zinc-400">
                          {new Date(ord.createdAt).toLocaleDateString()}
                        </span>
                      </th>

                      <td className="py-4 pr-4">
                        <p className="font-bold text-[#101418]">{ord.customerName}</p>
                        <p className="text-[11px] text-zinc-500">{ord.customerEmail}</p>
                        {phone && (
                          <p className="text-[11px] text-zinc-500 flex items-center gap-1 mt-0.5">
                            <Phone size={10} className="text-[#b52e32]" /> {phone}
                          </p>
                        )}
                      </td>

                      <td className="py-4 pr-4">
                        {ord.items?.map((i) => (
                          <div key={i.id} className="text-[11px] font-medium text-zinc-700">
                            {i.productName} × {i.quantity}
                          </div>
                        ))}
                        {ord.shippingAddress && (
                          <span className="text-[10px] text-zinc-400">
                            → {ord.shippingAddress.city}, {ord.shippingAddress.state}
                          </span>
                        )}
                      </td>

                      <td className="py-4 pr-4 whitespace-nowrap">
                        <span className="font-extrabold text-[#101418] text-sm block">
                          ${Number(ord.grandTotal).toFixed(2)}
                        </span>
                        <span className="text-[10px] text-zinc-400">
                          Ship:{" "}
                          {Number(ord.shippingTotal || 0) === 0
                            ? "Free"
                            : `$${Number(ord.shippingTotal).toFixed(2)}`}
                        </span>
                      </td>

                      <td className="py-4 pr-4">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                            ord.paymentStatus === "COMPLETED"
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                              : "bg-amber-50 text-amber-700 border border-amber-200"
                          }`}
                        >
                          {ord.paymentStatus}
                        </span>
                      </td>

                      <td className="py-4 pr-4">
                        <span className="rounded-full bg-[#101418] px-2.5 py-1 text-[10px] font-bold text-white whitespace-nowrap">
                          {ord.status.replace(/_/g, " ")}
                        </span>
                        {ord.shipments?.[0]?.trackingNumber && (
                          <span className="block mt-1 font-mono text-[10px] text-zinc-500">
                            <Truck size={10} className="inline mr-1 text-[#b52e32]" />
                            {ord.shipments[0].trackingNumber}
                          </span>
                        )}
                      </td>

                      <td
                        className="py-4 text-right space-x-2 whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {ord.paymentStatus !== "COMPLETED" && (
                          <button
                            type="button"
                            disabled={updatingId === ord.id}
                            onClick={(e) => handleQuickVerify(e, ord)}
                            className="rounded-lg bg-emerald-600 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-700 transition"
                          >
                            Verify Paid
                          </button>
                        )}
                        <Link
                          href={`/admin/dashboard/orders/${ord.id}`}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#101418] px-3 py-1.5 text-[11px] font-bold text-white hover:bg-[#b52e32] transition"
                        >
                          View Order <ArrowUpRight size={12} />
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export default function AdminOrdersPage() {
  return (
    <Suspense fallback={<div className="py-12 text-center text-xs text-zinc-500">Loading...</div>}>
      <OrdersManagerContent />
    </Suspense>
  );
}
