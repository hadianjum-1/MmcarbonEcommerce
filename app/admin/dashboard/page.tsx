"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  DollarSign,
  ShoppingBag,
  TrendingUp,
  Download,
  Filter,
  Package,
  ArrowUpRight,
  Calendar,
  RefreshCw,
} from "lucide-react";

interface SalesPoint {
  label?: string;
  month?: string;
  revenue: number;
  orders: number;
}

interface TopProduct {
  id: string;
  name: string;
  sku: string;
  imageUrl?: string | null;
  price: number;
  stockQuantity: number;
  status: string;
  unitsSold: number;
  revenue?: number;
}

interface OrderRow {
  id: string;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  grandTotal: number | string;
  status: string;
  paymentStatus: string;
  createdAt: string;
  items?: Array<{ productName: string; quantity: number }>;
}

const DATE_PRESETS = [
  { id: "all", label: "All Time" },
  { id: "today", label: "Today" },
  { id: "7d", label: "Last 7 Days" },
  { id: "30d", label: "Last 30 Days" },
  { id: "90d", label: "Last 90 Days" },
  { id: "year", label: "This Year" },
  { id: "custom", label: "Custom Dates" },
];

export default function AdminDashboardPage() {
  const [adminName, setAdminName] = useState("Saad");

  // Past Sales Filter Bar state
  const [dateRange, setDateRange] = useState("all");
  const [customFrom, setCustomFrom] = useState("");
  const [customTo, setCustomTo] = useState("");
  const [paidOnly, setPaidOnly] = useState(false);
  const [loading, setLoading] = useState(false);

  const [metrics, setMetrics] = useState({
    totalRevenue: 0,
    grossOrderValue: 0,
    avgOrderValue: 0,
    totalOrders: 0,
    pendingOrders: 0,
    paidOrders: 0,
    totalCustomers: 0,
    totalProducts: 0,
    lowStockProducts: 0,
    revenueChangePct: null as number | null,
  });
  const [salesSeries, setSalesSeries] = useState<SalesPoint[]>([]);
  const [topProducts, setTopProducts] = useState<TopProduct[]>([]);
  const [recentOrders, setRecentOrders] = useState<OrderRow[]>([]);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [hoveredPoint, setHoveredPoint] = useState<number | null>(null);

  const loadMetrics = useCallback(
    (overrideRange?: string, fromVal?: string, toVal?: string, paidFlag?: boolean) => {
      const activeRange = overrideRange ?? dateRange;
      const activeFrom = fromVal ?? customFrom;
      const activeTo = toVal ?? customTo;
      const activePaid = paidFlag ?? paidOnly;

      const params = new URLSearchParams();
      params.set("range", activeRange);
      if (activeRange === "custom") {
        if (activeFrom) params.set("from", activeFrom);
        if (activeTo) params.set("to", activeTo);
      }
      if (activePaid) params.set("paidOnly", "true");

      setLoading(true);
      fetch(`/api/admin/metrics?${params.toString()}`)
        .then((r) => r.json())
        .then((data) => {
          if (data.success) {
            if (data.admin?.name) setAdminName(data.admin.name);
            setMetrics(data.metrics);
            setSalesSeries(data.salesOvertime || []);
            setTopProducts(data.topProducts || []);
            setRecentOrders(data.recentOrders || []);
          }
        })
        .catch(console.error)
        .finally(() => setLoading(false));
    },
    [dateRange, customFrom, customTo, paidOnly]
  );

  useEffect(() => {
    if (dateRange !== "custom") {
      loadMetrics(dateRange, customFrom, customTo, paidOnly);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dateRange, paidOnly]);

  const filteredOrders = useMemo(() => {
    if (statusFilter === "ALL") return recentOrders;
    return recentOrders.filter((o) => o.status === statusFilter);
  }, [recentOrders, statusFilter]);

  const handleExportCsv = () => {
    const headers = [
      "Order Number",
      "Customer",
      "Email",
      "Product",
      "Total USD",
      "Payment",
      "Status",
      "Date",
    ];
    const rows = filteredOrders.map((o) => [
      o.orderNumber,
      `"${(o.customerName || "").replace(/"/g, '""')}"`,
      o.customerEmail,
      `"${(o.items?.[0]?.productName || "Steering Wheel").replace(/"/g, '""')}"`,
      Number(o.grandTotal).toFixed(2),
      o.paymentStatus,
      o.status,
      new Date(o.createdAt).toISOString().split("T")[0],
    ]);
    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `mm-carbon-sales-${dateRange}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleQuickStatus = async (orderId: string, status: string, paymentStatus?: string) => {
    await fetch("/api/admin/orders", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId, status, paymentStatus }),
    });
    loadMetrics();
  };

  // Build SVG coordinates for Sales Overtime chart
  const chartPoints = useMemo(() => {
    const pts =
      salesSeries.length > 0
        ? salesSeries
        : [
            { label: "Jun", revenue: 0, orders: 0 },
            { label: "Jul", revenue: 0, orders: 0 },
            { label: "Aug", revenue: 0, orders: 0 },
            { label: "Sep", revenue: 0, orders: 0 },
            { label: "Oct", revenue: 0, orders: 0 },
            { label: "Nov", revenue: 0, orders: 0 },
          ];
    const maxRev = Math.max(500, ...pts.map((p) => p.revenue));
    const maxOrd = Math.max(3, ...pts.map((p) => p.orders));
    const w = 520;
    const h = 170;
    const padX = 28;
    const padY = 20;

    return pts.map((p, i) => {
      const x =
        pts.length === 1
          ? w / 2
          : padX + (i * (w - padX * 2)) / Math.max(1, pts.length - 1);
      const yRev = h - padY - (p.revenue / maxRev) * (h - padY * 2);
      const yOrd = h - padY - (p.orders / maxOrd) * (h - padY * 2);
      return {
        label: p.label || p.month || `#${i + 1}`,
        revenue: p.revenue,
        orders: p.orders,
        x,
        yRev,
        yOrd,
      };
    });
  }, [salesSeries]);

  const revPolyline = chartPoints.map((p) => `${p.x},${p.yRev}`).join(" ");
  const ordPolyline = chartPoints.map((p) => `${p.x},${p.yOrd}`).join(" ");
  const revArea =
    chartPoints.length > 1
      ? `${chartPoints[0].x},150 ${revPolyline} ${chartPoints[chartPoints.length - 1].x},150`
      : "";

  const activePresetLabel =
    DATE_PRESETS.find((p) => p.id === dateRange)?.label || "Selected Period";

  return (
    <div className="space-y-6">
      {/* Greeting Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold font-heading text-[#101418]">
            Welcome back, {adminName}!
          </h1>
          <p className="mt-1 text-xs text-zinc-500">
            Track historical sales, analyze revenue trends by date range, and manage fulfillment.
          </p>
        </div>
        <Link
          href="/admin/dashboard/products"
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#b52e32] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#962427] transition shadow-xs"
        >
          Manage Catalog <ArrowUpRight size={14} />
        </Link>
      </div>

      {/* Past Sales Tracking Filter Bar */}
      <div className="rounded-2xl border border-zinc-200/80 bg-white p-4 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1.5 pr-2 text-xs font-extrabold text-[#101418]">
              <Calendar size={14} className="text-[#b52e32]" /> Sales Period:
            </span>
            {DATE_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => setDateRange(preset.id)}
                className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                  dateRange === preset.id
                    ? "bg-[#101418] text-white shadow-xs"
                    : "bg-[#f7f8fa] text-zinc-600 hover:bg-zinc-200/70 hover:text-[#101418]"
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2.5">
            <label className="inline-flex items-center gap-2 rounded-xl border border-zinc-200 bg-[#f7f8fa] px-3 py-1.5 text-xs font-bold text-zinc-700 cursor-pointer">
              <input
                type="checkbox"
                checked={paidOnly}
                onChange={(e) => setPaidOnly(e.target.checked)}
                className="accent-[#b52e32]"
              />
              <span>Paid Sales Only</span>
            </label>

            <button
              type="button"
              onClick={() => loadMetrics()}
              title="Refresh analytics"
              className="inline-flex items-center gap-1 rounded-xl border border-zinc-200 bg-white px-3 py-1.5 text-xs font-bold text-[#101418] hover:bg-zinc-50"
            >
              <RefreshCw size={13} className={loading ? "animate-spin text-[#b52e32]" : ""} />
              Refresh
            </button>
          </div>
        </div>

        {/* Custom Date Range Inputs */}
        {dateRange === "custom" && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              loadMetrics("custom", customFrom, customTo, paidOnly);
            }}
            className="flex flex-wrap items-end gap-3 border-t border-zinc-100 pt-3 text-xs"
          >
            <div>
              <label htmlFor="sales-from" className="block font-bold text-zinc-600 mb-1">
                From Date
              </label>
              <input
                id="sales-from"
                type="date"
                required
                value={customFrom}
                onChange={(e) => setCustomFrom(e.target.value)}
                className="rounded-xl border border-zinc-300 bg-white px-3 py-2 font-semibold text-[#101418] outline-none focus:border-[#101418]"
              />
            </div>
            <div>
              <label htmlFor="sales-to" className="block font-bold text-zinc-600 mb-1">
                To Date
              </label>
              <input
                id="sales-to"
                type="date"
                required
                value={customTo}
                onChange={(e) => setCustomTo(e.target.value)}
                className="rounded-xl border border-zinc-300 bg-white px-3 py-2 font-semibold text-[#101418] outline-none focus:border-[#101418]"
              />
            </div>
            <button
              type="submit"
              className="rounded-xl bg-[#b52e32] px-5 py-2 font-bold text-white hover:bg-[#962427] transition"
            >
              Apply Date Range
            </button>
          </form>
        )}
      </div>

      {/* Top 3 KPI Cards (Dynamic to Selected Sales Period) */}
      <div className="grid gap-5 md:grid-cols-3">
        {/* Card 1: Solid Charcoal Primary Highlight */}
        <div className="rounded-2xl bg-[#101418] p-6 text-white shadow-sm">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-semibold text-zinc-400">
                Gross Sales ({activePresetLabel})
              </p>
              <p className="mt-4 text-3xl font-extrabold font-heading tracking-tight">
                ${metrics.grossOrderValue.toFixed(2)}
              </p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-[#101418]">
              <DollarSign size={20} />
            </div>
          </div>
          <p className="mt-4 text-xs text-zinc-400">
            Avg. Order:{" "}
            <span className="font-bold text-emerald-400">
              ${metrics.avgOrderValue.toFixed(2)}
            </span>
            {metrics.revenueChangePct !== null && (
              <span
                className={`ml-2 font-bold ${
                  metrics.revenueChangePct >= 0 ? "text-emerald-400" : "text-red-400"
                }`}
              >
                ({metrics.revenueChangePct >= 0 ? "+" : ""}
                {metrics.revenueChangePct}% vs prev period)
              </span>
            )}
          </p>
        </div>

        {/* Card 2: Crisp Primary White */}
        <div className="rounded-2xl border border-zinc-200/80 bg-white p-6 shadow-xs">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-semibold text-zinc-500">
                Orders ({activePresetLabel})
              </p>
              <p className="mt-4 text-3xl font-extrabold font-heading text-[#101418]">
                {metrics.totalOrders}
              </p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-zinc-200 bg-[#f7f8fa] text-[#101418]">
              <ShoppingBag size={19} />
            </div>
          </div>
          <p className="mt-4 text-xs text-zinc-500">
            <span className="font-bold text-[#b52e32]">{metrics.pendingOrders} pending</span>{" "}
            · {metrics.paidOrders} verified paid
          </p>
        </div>

        {/* Card 3: Crisp Primary White */}
        <div className="rounded-2xl border border-zinc-200/80 bg-white p-6 shadow-xs">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-semibold text-zinc-500">
                Verified Paid Revenue
              </p>
              <p className="mt-4 text-3xl font-extrabold font-heading text-[#101418]">
                ${metrics.totalRevenue.toFixed(2)}
              </p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-zinc-200 bg-[#f7f8fa] text-[#b52e32]">
              <TrendingUp size={19} />
            </div>
          </div>
          <p className="mt-4 text-xs text-zinc-500">
            <span className="font-bold text-emerald-600">{metrics.totalCustomers}</span>{" "}
            buyers in period · {metrics.totalProducts} catalog SKUs
          </p>
        </div>
      </div>

      {/* Middle Row: Sales Overtime Chart + Top Selling Products */}
      <div className="grid gap-5 lg:grid-cols-[1.35fr_1fr]">
        {/* Sales Overtime SVG Chart */}
        <div className="rounded-2xl border border-zinc-200/80 bg-white p-6 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-sm font-extrabold font-heading text-[#101418]">
                Sales Overtime ({activePresetLabel})
              </h2>
              <p className="text-[11px] text-zinc-400">
                Hover any data point to inspect revenue & order volume
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs font-semibold">
              <span className="flex items-center gap-1.5 text-zinc-700">
                <span className="h-2.5 w-2.5 rounded-full bg-[#b52e32]" /> Revenue
              </span>
              <span className="flex items-center gap-1.5 text-zinc-700">
                <span className="h-2.5 w-2.5 rounded-full bg-[#101418]" /> Orders
              </span>
            </div>
          </div>

          <div className="relative">
            <svg
              viewBox="0 0 520 185"
              className="w-full h-48 overflow-visible"
              role="img"
              aria-label="Sales revenue and order trend chart"
            >
              <defs>
                <linearGradient id="mmRedFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#b52e32" stopOpacity="0.22" />
                  <stop offset="100%" stopColor="#b52e32" stopOpacity="0.0" />
                </linearGradient>
              </defs>

              {[35, 75, 115, 150].map((y) => (
                <line
                  key={y}
                  x1="20"
                  y1={y}
                  x2="500"
                  y2={y}
                  stroke="#f1f5f9"
                  strokeWidth="1"
                />
              ))}

              {revArea && <polygon points={revArea} fill="url(#mmRedFill)" />}

              {chartPoints.length > 1 && (
                <>
                  <polyline
                    fill="none"
                    stroke="#101418"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points={ordPolyline}
                  />
                  <polyline
                    fill="none"
                    stroke="#b52e32"
                    strokeWidth="2.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points={revPolyline}
                  />
                </>
              )}

              {chartPoints.map((pt, idx) => (
                <g
                  key={`${pt.label}-${idx}`}
                  onMouseEnter={() => setHoveredPoint(idx)}
                  onMouseLeave={() => setHoveredPoint(null)}
                  className="cursor-pointer"
                >
                  <circle
                    cx={pt.x}
                    cy={pt.yRev}
                    r={hoveredPoint === idx ? 5.5 : 4}
                    fill="#ffffff"
                    stroke="#b52e32"
                    strokeWidth="2.5"
                  />
                  <text
                    x={pt.x}
                    y="175"
                    textAnchor="middle"
                    className="fill-zinc-400 text-[10px] font-semibold"
                  >
                    {pt.label}
                  </text>
                </g>
              ))}
            </svg>

            {hoveredPoint !== null && chartPoints[hoveredPoint] && (
              <div className="mt-2 inline-flex items-center gap-4 rounded-xl bg-[#101418] px-3.5 py-2 text-[11px] text-white">
                <span className="font-bold text-[#b52e32]">
                  {chartPoints[hoveredPoint].label}
                </span>
                <span>Revenue: ${chartPoints[hoveredPoint].revenue.toFixed(2)}</span>
                <span>Orders: {chartPoints[hoveredPoint].orders}</span>
              </div>
            )}
          </div>
        </div>

        {/* Top Selling Products */}
        <div className="rounded-2xl border border-zinc-200/80 bg-white p-6 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-5">
              <div>
                <h2 className="text-sm font-extrabold font-heading text-[#101418]">
                  Top Selling Products
                </h2>
                <p className="text-[11px] text-zinc-400">Ranked in {activePresetLabel}</p>
              </div>
              <Link
                href="/admin/dashboard/products"
                className="rounded-lg border border-zinc-200 px-3 py-1.5 text-[11px] font-bold text-[#101418] hover:bg-zinc-50 transition"
              >
                See All Products
              </Link>
            </div>

            <div className="space-y-3.5">
              {topProducts.map((prod) => (
                <div
                  key={prod.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-zinc-100 bg-[#f8f9fa] p-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#101418] text-white">
                      {prod.imageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={prod.imageUrl}
                          alt={prod.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <Package size={16} className="text-[#b52e32]" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-[#101418]">{prod.name}</p>
                      <p className="text-[11px] text-zinc-500">
                        {prod.unitsSold} sold · ${(prod.revenue ?? 0).toFixed(2)} rev
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <span
                      className={`inline-block text-[10px] font-bold ${
                        prod.stockQuantity > 3 ? "text-emerald-600" : "text-[#b52e32]"
                      }`}
                    >
                      • {prod.stockQuantity > 0 ? "Available" : "Out of Stock"}
                    </span>
                    <p className="text-[10px] text-zinc-400">{prod.stockQuantity} in stock</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Row: Period Orders Table */}
      <div className="rounded-2xl border border-zinc-200/80 bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div>
            <h2
              id="latest-orders-caption"
              className="text-base font-extrabold font-heading text-[#101418]"
            >
              Sales & Orders ({activePresetLabel})
            </h2>
            <p className="text-xs text-zinc-500">
              Click any order # to open its full inspection view, or export filtered sales as CSV.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-[#f7f8fa] px-3 py-1.5 text-xs">
              <Filter size={13} className="text-zinc-500" />
              <select
                aria-label="Filter orders by status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="bg-transparent font-bold text-[#101418] outline-none"
              >
                <option value="ALL">All Statuses</option>
                <option value="PENDING_PAYMENT">Pending Payment</option>
                <option value="PAID">Paid</option>
                <option value="PROCESSING">In Production</option>
                <option value="SHIPPED">Shipped</option>
                <option value="DELIVERED">Delivered</option>
              </select>
            </div>

            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3.5 py-1.5 text-xs font-bold text-[#101418] hover:bg-zinc-50 transition"
            >
              <Download size={13} /> Export Period CSV
            </button>
          </div>
        </div>

        {filteredOrders.length === 0 ? (
          <div className="rounded-xl border border-dashed border-zinc-200 py-12 text-center text-xs text-zinc-500">
            No sales recorded in {activePresetLabel.toLowerCase()} matching the current filter.
          </div>
        ) : (
          <div
            tabIndex={0}
            role="region"
            aria-labelledby="latest-orders-caption"
            className="overflow-x-auto"
          >
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-zinc-200 text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                  <th className="pb-3 pr-4">Order ID</th>
                  <th className="pb-3 pr-4">Product</th>
                  <th className="pb-3 pr-4">Customer</th>
                  <th className="pb-3 pr-4">Order Date</th>
                  <th className="pb-3 pr-4">Price</th>
                  <th className="pb-3 pr-4">Payment</th>
                  <th className="pb-3 pr-4">Status</th>
                  <th className="pb-3 text-right">Quick Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {filteredOrders.map((ord) => (
                  <tr key={ord.id} className="hover:bg-[#f8f9fa] transition">
                    <th
                      scope="row"
                      className="py-3.5 pr-4 font-mono font-bold text-[#101418] whitespace-nowrap"
                    >
                      <Link
                        href={`/admin/dashboard/orders/${ord.id}`}
                        className="hover:text-[#b52e32] hover:underline"
                      >
                        #{ord.orderNumber}
                      </Link>
                    </th>
                    <td className="py-3.5 pr-4 font-semibold text-zinc-800 whitespace-nowrap">
                      {ord.items?.[0]?.productName || "Steering Wheel"}
                      {(ord.items?.length || 0) > 1 && ` +${(ord.items?.length || 1) - 1}`}
                    </td>
                    <td className="py-3.5 pr-4">
                      <span className="font-semibold text-[#101418] block">
                        {ord.customerName}
                      </span>
                      <span className="text-[11px] text-zinc-400">{ord.customerEmail}</span>
                    </td>
                    <td className="py-3.5 pr-4 text-zinc-500 whitespace-nowrap">
                      {new Date(ord.createdAt).toLocaleDateString()}
                    </td>
                    <td className="py-3.5 pr-4 font-extrabold text-[#101418]">
                      ${Number(ord.grandTotal).toFixed(2)}
                    </td>
                    <td className="py-3.5 pr-4">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                          ord.paymentStatus === "COMPLETED"
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-amber-50 text-amber-700"
                        }`}
                      >
                        {ord.paymentStatus}
                      </span>
                    </td>
                    <td className="py-3.5 pr-4">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                          ord.status === "DELIVERED"
                            ? "bg-emerald-100 text-emerald-800"
                            : ord.status === "CANCELLED"
                            ? "bg-red-100 text-[#b52e32]"
                            : "bg-[#101418] text-white"
                        }`}
                      >
                        {ord.status.replace(/_/g, " ")}
                      </span>
                    </td>
                    <td className="py-3.5 text-right whitespace-nowrap space-x-1.5">
                      {ord.paymentStatus !== "COMPLETED" && (
                        <button
                          type="button"
                          onClick={() => handleQuickStatus(ord.id, "PAID", "COMPLETED")}
                          className="rounded-lg bg-emerald-600 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-700 transition"
                        >
                          Mark Paid
                        </button>
                      )}
                      <Link
                        href={`/admin/dashboard/orders/${ord.id}`}
                        className="inline-block rounded-lg border border-zinc-200 px-3 py-1.5 text-[11px] font-bold text-[#101418] hover:border-[#101418] transition"
                      >
                        View Order →
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
