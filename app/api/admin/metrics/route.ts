import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";

function resolveDateRange(range: string, fromStr?: string | null, toStr?: string | null) {
  const now = new Date();
  let start: Date | null = null;
  let end: Date = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);

  if (range === "today") {
    start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
  } else if (range === "7d") {
    start = new Date(end.getTime() - 6 * 24 * 60 * 60 * 1000);
    start.setHours(0, 0, 0, 0);
  } else if (range === "30d") {
    start = new Date(end.getTime() - 29 * 24 * 60 * 60 * 1000);
    start.setHours(0, 0, 0, 0);
  } else if (range === "90d") {
    start = new Date(end.getTime() - 89 * 24 * 60 * 60 * 1000);
    start.setHours(0, 0, 0, 0);
  } else if (range === "year") {
    start = new Date(now.getFullYear(), 0, 1, 0, 0, 0, 0);
  } else if (range === "custom") {
    if (fromStr) {
      const f = new Date(`${fromStr}T00:00:00`);
      if (!Number.isNaN(f.getTime())) start = f;
    }
    if (toStr) {
      const t = new Date(`${toStr}T23:59:59.999`);
      if (!Number.isNaN(t.getTime())) end = t;
    }
  }

  return { start, end };
}

export async function GET(request: Request) {
  try {
    const admin = await requireAuth(["OWNER", "ADMIN", "MANAGER", "STAFF"]);

    const { searchParams } = new URL(request.url);
    const range = searchParams.get("range") || "all";
    const fromParam = searchParams.get("from");
    const toParam = searchParams.get("to");
    const paidOnly = searchParams.get("paidOnly") === "true";

    const { start, end } = resolveDateRange(range, fromParam, toParam);

    const [
      allOrders,
      totalProducts,
      lowStockProducts,
      allProducts,
      unreadInquiries,
      pendingReviews,
    ] = await Promise.all([
      prisma.order.findMany({
        orderBy: { createdAt: "desc" },
        include: {
          items: true,
          payments: true,
        },
      }),
      prisma.product.count(),
      prisma.product.count({ where: { stockQuantity: { lte: 3 } } }),
      prisma.product.findMany({
        orderBy: { createdAt: "desc" },
        include: {
          images: { orderBy: { displayOrder: "asc" } },
        },
      }),
      prisma.contactInquiry.count({ where: { status: "NEW" } }),
      prisma.review.count({ where: { status: "PENDING" } }),
    ]);

    // Global pending alerts (for AdminShell sidebar badges)
    const globalPendingOrders = allOrders.filter(
      (o) => o.status === "PENDING_PAYMENT" || o.paymentStatus === "PENDING"
    ).length;

    // Filter orders into the requested Past Sales window
    const rangeOrders = allOrders.filter((o) => {
      const ts = new Date(o.createdAt).getTime();
      if (start && ts < start.getTime()) return false;
      if (end && ts > end.getTime()) return false;
      if (paidOnly && o.paymentStatus !== "COMPLETED") return false;
      return true;
    });

    const activeRangeOrders = rangeOrders.filter(
      (o) => o.status !== "CANCELLED" && o.status !== "REFUNDED"
    );

    const totalOrders = rangeOrders.length;
    const pendingOrders = rangeOrders.filter(
      (o) => o.status === "PENDING_PAYMENT" || o.paymentStatus === "PENDING"
    ).length;
    const paidOrders = rangeOrders.filter((o) => o.paymentStatus === "COMPLETED").length;

    const verifiedRevenue = rangeOrders
      .filter((o) => o.paymentStatus === "COMPLETED")
      .reduce((acc, o) => acc + Number(o.grandTotal), 0);

    const grossOrderValue = activeRangeOrders.reduce(
      (acc, o) => acc + Number(o.grandTotal),
      0
    );

    const avgOrderValue =
      activeRangeOrders.length > 0 ? grossOrderValue / activeRangeOrders.length : 0;

    const uniqueCustomerEmails = new Set(
      rangeOrders.map((o) => o.customerEmail.toLowerCase().trim())
    );

    // Previous equivalent period comparison when a bounded range is active
    let revenueChangePct: number | null = null;
    if (start) {
      const spanMs = Math.max(86400000, end.getTime() - start.getTime());
      const prevStart = new Date(start.getTime() - spanMs);
      const prevEnd = new Date(start.getTime() - 1);
      const prevOrders = allOrders.filter((o) => {
        const ts = new Date(o.createdAt).getTime();
        return (
          ts >= prevStart.getTime() &&
          ts <= prevEnd.getTime() &&
          o.status !== "CANCELLED" &&
          o.status !== "REFUNDED" &&
          (!paidOnly || o.paymentStatus === "COMPLETED")
        );
      });
      const prevGross = prevOrders.reduce((s, o) => s + Number(o.grandTotal), 0);
      if (prevGross > 0) {
        revenueChangePct = Math.round(((grossOrderValue - prevGross) / prevGross) * 100);
      }
    }

    // Build Adaptive Sales Overtime Chart Series (Daily vs Monthly)
    const monthNames = [
      "Jan",
      "Feb",
      "Mar",
      "Apr",
      "May",
      "Jun",
      "Jul",
      "Aug",
      "Sep",
      "Oct",
      "Nov",
      "Dec",
    ];

    const daySpan = start
      ? Math.max(1, Math.round((end.getTime() - start.getTime()) / 86400000) + 1)
      : 180;

    const salesOvertime: Array<{ label: string; revenue: number; orders: number }> = [];

    if (start && daySpan <= 45) {
      // Daily buckets (group into max ~12 points if >14 days for crisp chart readability)
      const stepDays = daySpan <= 14 ? 1 : Math.ceil(daySpan / 10);
      for (let offset = 0; offset < daySpan; offset += stepDays) {
        const bucketStart = new Date(start.getTime() + offset * 86400000);
        const bucketEnd = new Date(
          Math.min(end.getTime(), bucketStart.getTime() + stepDays * 86400000 - 1)
        );
        const bucketOrders = activeRangeOrders.filter((o) => {
          const ts = new Date(o.createdAt).getTime();
          return ts >= bucketStart.getTime() && ts <= bucketEnd.getTime();
        });
        const rev = bucketOrders.reduce((s, o) => s + Number(o.grandTotal), 0);
        const label = `${monthNames[bucketStart.getMonth()]} ${bucketStart.getDate()}`;
        salesOvertime.push({
          label,
          revenue: Math.round(rev * 100) / 100,
          orders: bucketOrders.length,
        });
      }
    } else {
      // Monthly buckets (6 or 12 months)
      const monthsCount = range === "year" ? 12 : 6;
      const refEnd = end || new Date();
      for (let i = 0; i < monthsCount; i++) {
        const d = new Date(
          refEnd.getFullYear(),
          refEnd.getMonth() - (monthsCount - 1 - i),
          1
        );
        const m = d.getMonth();
        const y = d.getFullYear();
        const monthOrders = activeRangeOrders.filter((o) => {
          const od = new Date(o.createdAt);
          return od.getMonth() === m && od.getFullYear() === y;
        });
        const rev = monthOrders.reduce((s, o) => s + Number(o.grandTotal), 0);
        salesOvertime.push({
          label: monthNames[m],
          revenue: Math.round(rev * 100) / 100,
          orders: monthOrders.length,
        });
      }
    }

    // Period Top Selling Products calculated from filtered orders
    const salesByProductId = new Map<string, { units: number; rev: number }>();
    for (const ord of activeRangeOrders) {
      for (const item of ord.items) {
        if (!item.productId) continue;
        const curr = salesByProductId.get(item.productId) || { units: 0, rev: 0 };
        curr.units += item.quantity;
        curr.rev += Number(item.totalPrice);
        salesByProductId.set(item.productId, curr);
      }
    }

    const topProducts = allProducts
      .map((p) => {
        const cover = p.images.find((i) => i.isPrimary) || p.images[0];
        const stat = salesByProductId.get(p.id) || { units: 0, rev: 0 };
        return {
          id: p.id,
          name: p.name,
          sku: p.sku,
          imageUrl: cover?.url || null,
          price: Number(p.salePrice ?? p.basePrice),
          stockQuantity: p.stockQuantity,
          status: p.status,
          unitsSold: stat.units,
          revenue: stat.rev,
        };
      })
      .sort((a, b) => b.unitsSold - a.unitsSold || b.revenue - a.revenue)
      .slice(0, 5);

    return NextResponse.json({
      success: true,
      admin: {
        name: admin.name || "Saad",
        email: admin.email,
      },
      period: {
        range,
        from: start ? start.toISOString() : null,
        to: end.toISOString(),
      },
      metrics: {
        totalRevenue: verifiedRevenue,
        grossOrderValue,
        avgOrderValue,
        totalOrders,
        pendingOrders: range === "all" ? globalPendingOrders : pendingOrders,
        globalPendingOrders,
        paidOrders,
        totalCustomers: uniqueCustomerEmails.size,
        totalProducts,
        lowStockProducts,
        unreadInquiries,
        pendingReviews,
        revenueChangePct,
      },
      salesOvertime,
      topProducts,
      recentOrders: rangeOrders.slice(0, 25),
    });
  } catch (error: unknown) {
    if (error instanceof Error && error.message === "UNAUTHORIZED") {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }
    if (error instanceof Error && error.message === "FORBIDDEN") {
      return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });
    }
    console.error("Admin metrics error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to load dashboard metrics" },
      { status: 500 }
    );
  }
}
