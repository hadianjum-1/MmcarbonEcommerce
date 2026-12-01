import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { logAuditEvent } from "@/lib/audit";
import { sendOrderStatusUpdateEmail } from "@/lib/email";
import { createOrderTrackingToken } from "@/lib/jwt";
import { OrderStatus, PaymentStatus } from "@prisma/client";

export async function GET() {
  try {
    await requireAuth(["OWNER", "ADMIN", "MANAGER", "STAFF"]);

    const orders = await prisma.order.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        items: true,
        payments: true,
        shippingAddress: true,
        shipments: { orderBy: { shippedAt: "desc" } },
      },
    });

    return NextResponse.json({ success: true, orders });
  } catch (error: unknown) {
    if (error instanceof Error && error.message === "UNAUTHORIZED") {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ success: false, error: "Failed to fetch orders" }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const user = await requireAuth(["OWNER", "ADMIN", "MANAGER", "STAFF"]);
    const body = await request.json();
    const {
      orderId,
      status,
      paymentStatus,
      internalNotes,
      customerNotes,
      trackingNumber,
      carrier,
    } = body as {
      orderId: string;
      status?: OrderStatus;
      paymentStatus?: PaymentStatus;
      internalNotes?: string;
      customerNotes?: string;
      trackingNumber?: string;
      carrier?: string;
    };

    const existing = await prisma.order.findUnique({
      where: { id: orderId },
      include: { shipments: true },
    });

    if (!existing) {
      return NextResponse.json({ success: false, error: "Order not found" }, { status: 404 });
    }

    const updated = await prisma.order.update({
      where: { id: orderId },
      data: {
        ...(status ? { status } : {}),
        ...(paymentStatus ? { paymentStatus } : {}),
        ...(internalNotes !== undefined ? { internalNotes } : {}),
        ...(customerNotes !== undefined ? { customerNotes } : {}),
      },
      include: {
        items: true,
        payments: true,
        shippingAddress: true,
        shipments: { orderBy: { shippedAt: "desc" } },
      },
    });

    if (paymentStatus === "COMPLETED") {
      await prisma.payment.updateMany({
        where: { orderId },
        data: {
          status: "COMPLETED",
          verifiedAt: new Date(),
          verifiedBy: user.email,
        },
      });
    }

    if (trackingNumber && trackingNumber.trim()) {
      await prisma.shipment.create({
        data: {
          orderId,
          carrier: carrier?.trim() || "UPS / FedEx Ground",
          trackingNumber: trackingNumber.trim(),
        },
      });
    }

    await logAuditEvent({
      userId: user.id,
      actorEmail: user.email,
      action: "UPDATE_ORDER",
      entityType: "Order",
      entityId: orderId,
      metadata: { status, paymentStatus, trackingNumber },
    });

    // Notify buyer via Nodemailer whenever status, paymentStatus, customerNotes, or tracking changes
    const statusChanged = status && status !== existing.status;
    const paymentChanged = paymentStatus && paymentStatus !== existing.paymentStatus;
    const hasTracking = Boolean(trackingNumber && trackingNumber.trim());

    if (statusChanged || paymentChanged || hasTracking || customerNotes) {
      const origin =
        request.headers.get("origin") || process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
      const token = await createOrderTrackingToken(updated.orderNumber, updated.customerEmail);
      const trackingUrl = `${origin}/orders?orderNumber=${encodeURIComponent(
        updated.orderNumber
      )}&token=${encodeURIComponent(token)}`;

      try {
        await sendOrderStatusUpdateEmail({
          orderNumber: updated.orderNumber,
          customerName: updated.customerName,
          customerEmail: updated.customerEmail,
          status: updated.status,
          paymentStatus: updated.paymentStatus,
          grandTotal: Number(updated.grandTotal),
          trackingNumber: trackingNumber?.trim() || updated.shipments[0]?.trackingNumber || null,
          carrier: carrier?.trim() || updated.shipments[0]?.carrier || null,
          customerNote: customerNotes || null,
          trackingUrl,
        });
      } catch (mailErr) {
        console.error("Order update email failed:", mailErr);
      }
    }

    return NextResponse.json({ success: true, order: updated });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to update order";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
