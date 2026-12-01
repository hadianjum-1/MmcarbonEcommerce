import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { createOrderTrackingToken, verifyOrderTrackingToken } from "@/lib/jwt";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { z } from "zod";

const syncSchema = z.object({
  orders: z
    .array(
      z.object({
        orderNumber: z.string().min(3),
        trackingToken: z.string().min(8),
      })
    )
    .max(25)
    .optional(),
  lookup: z
    .object({
      orderNumber: z.string().min(3),
      email: z.string().email().optional(),
      token: z.string().optional(),
    })
    .optional(),
});

function serializeOrder(order: {
  id: string;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string | null;
  subtotal: unknown;
  shippingTotal: unknown;
  grandTotal: unknown;
  status: string;
  paymentStatus: string;
  customerNotes: string | null;
  createdAt: Date;
  updatedAt: Date;
  shippingAddress: {
    street1: string;
    street2: string | null;
    city: string;
    state: string;
    postalCode: string;
    country: string;
  };
  items: Array<{
    productId: string | null;
    productName: string;
    productSku: string;
    unitPrice: unknown;
    quantity: number;
    totalPrice: unknown;
    customizations: unknown;
  }>;
  payments: Array<{
    provider: string;
  }>;
  shipments: Array<{
    carrier: string;
    trackingNumber: string;
    trackingUrl: string | null;
    shippedAt: Date;
  }>;
}, trackingToken: string) {
  return {
    orderId: order.id,
    orderNumber: order.orderNumber,
    trackingToken,
    customerName: order.customerName,
    customerEmail: order.customerEmail,
    customerPhone: order.customerPhone || "",
    shippingAddress: {
      street1: order.shippingAddress.street1,
      street2: order.shippingAddress.street2 || "",
      city: order.shippingAddress.city,
      state: order.shippingAddress.state,
      postalCode: order.shippingAddress.postalCode,
      country: order.shippingAddress.country,
    },
    items: order.items.map((it) => {
      const cust = it.customizations as { labels?: Record<string, string> } | null;
      return {
        productId: it.productId,
        productName: it.productName,
        productSku: it.productSku,
        unitPrice: Number(it.unitPrice),
        quantity: it.quantity,
        totalPrice: Number(it.totalPrice),
        customizationLabels: cust?.labels || undefined,
      };
    }),
    subtotal: Number(order.subtotal),
    shippingTotal: Number(order.shippingTotal),
    grandTotal: Number(order.grandTotal),
    paymentMethod: order.payments[0]?.provider || "WISE",
    status: order.status,
    paymentStatus: order.paymentStatus,
    customerNotes: order.customerNotes,
    shipments: order.shipments.map((s) => ({
      carrier: s.carrier,
      trackingNumber: s.trackingNumber,
      trackingUrl: s.trackingUrl,
      shippedAt: s.shippedAt.toISOString(),
    })),
    createdAt: order.createdAt.toISOString(),
    updatedAt: order.updatedAt.toISOString(),
  };
}

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rl = checkRateLimit({ key: `order-sync:${ip}`, limit: 120, windowMs: 60 * 1000 });
  if (!rl.allowed) {
    return NextResponse.json({ success: false, error: "Rate limit exceeded" }, { status: 429 });
  }

  try {
    const body = await request.json();
    const parsed = syncSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ success: false, error: "Invalid sync payload" }, { status: 400 });
    }

    const syncedOrders = [];

    // 1. Sync existing localStorage orders via signed trackingToken
    if (parsed.data.orders && parsed.data.orders.length > 0) {
      const orderNumbers = parsed.data.orders.map((o) => o.orderNumber.trim().toUpperCase());
      const dbOrders = await prisma.order.findMany({
        where: { orderNumber: { in: orderNumbers } },
        include: {
          items: true,
          shippingAddress: true,
          payments: true,
          shipments: { orderBy: { shippedAt: "desc" } },
        },
      });

      for (const dbOrder of dbOrders) {
        const clientEntry = parsed.data.orders.find(
          (o) => o.orderNumber.trim().toUpperCase() === dbOrder.orderNumber.toUpperCase()
        );
        if (!clientEntry) continue;

        const valid = await verifyOrderTrackingToken(
          dbOrder.orderNumber,
          dbOrder.customerEmail,
          clientEntry.trackingToken
        );
        if (valid) {
          syncedOrders.push(serializeOrder(dbOrder, clientEntry.trackingToken));
        }
      }
    }

    // 2. Optional Lookup by Order Number + Email (or emailed token link)
    let lookedUpOrder = null;
    if (parsed.data.lookup) {
      const { orderNumber, email, token } = parsed.data.lookup;
      const found = await prisma.order.findUnique({
        where: { orderNumber: orderNumber.trim().toUpperCase() },
        include: {
          items: true,
          shippingAddress: true,
          payments: true,
          shipments: { orderBy: { shippedAt: "desc" } },
        },
      });

      if (found) {
        let authorized = false;
        if (token) {
          authorized = await verifyOrderTrackingToken(found.orderNumber, found.customerEmail, token);
        } else if (email && email.trim().toLowerCase() === found.customerEmail.toLowerCase()) {
          authorized = true;
        }

        if (authorized) {
          const validToken =
            token || (await createOrderTrackingToken(found.orderNumber, found.customerEmail));
          lookedUpOrder = serializeOrder(found, validToken);
        } else {
          return NextResponse.json(
            { success: false, error: "Order number and email did not match our records." },
            { status: 404 }
          );
        }
      } else {
        return NextResponse.json(
          { success: false, error: "Order not found. Check your order reference number." },
          { status: 404 }
        );
      }
    }

    return NextResponse.json({
      success: true,
      orders: syncedOrders,
      lookedUpOrder,
      syncedAt: new Date().toISOString(),
    });
  } catch (error) {
    console.error("Order sync error:", error);
    return NextResponse.json({ success: false, error: "Failed to sync orders" }, { status: 500 });
  }
}
