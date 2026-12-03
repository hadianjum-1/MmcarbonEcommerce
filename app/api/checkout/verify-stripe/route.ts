import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { StripePaymentProvider } from "@/lib/payments/stripe";
import { sendOrderConfirmationEmail } from "@/lib/email";
import { createOrderTrackingToken } from "@/lib/jwt";
import { logAuditEvent } from "@/lib/audit";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const sessionId = typeof body?.sessionId === "string" ? body.sessionId.trim() : "";

    if (!sessionId) {
      return NextResponse.json({ success: false, error: "Missing Stripe session ID." }, { status: 400 });
    }

    const session = await StripePaymentProvider.retrieveCheckoutSession(sessionId);
    const orderNumber = session.client_reference_id || session.metadata?.orderNumber;

    if (!orderNumber) {
      return NextResponse.json(
        { success: false, error: "Could not match Stripe session to an order." },
        { status: 404 }
      );
    }

    const order = await prisma.order.findUnique({
      where: { orderNumber },
      include: {
        items: true,
        payments: true,
        shippingAddress: true,
        shipments: true,
      },
    });

    if (!order) {
      return NextResponse.json({ success: false, error: "Order not found." }, { status: 404 });
    }

    const isPaid = session.payment_status === "paid";
    const paymentIntentId =
      typeof session.payment_intent === "string"
        ? session.payment_intent
        : session.payment_intent?.id || null;

    let justConfirmed = false;

    if (isPaid && order.paymentStatus !== "COMPLETED") {
      await prisma.$transaction(
        async (tx) => {
          await tx.order.update({
            where: { id: order.id },
            data: {
              status: "PAID",
              paymentStatus: "COMPLETED",
            },
          });

          const existingPayment = order.payments.find((p) => p.provider === "STRIPE");
          if (existingPayment) {
            await tx.payment.update({
              where: { id: existingPayment.id },
              data: {
                status: "COMPLETED",
                externalId: paymentIntentId,
                verifiedAt: new Date(),
                verifiedBy: "STRIPE_SESSION_VERIFY",
              },
            });
          } else {
            await tx.payment.create({
              data: {
                orderId: order.id,
                provider: "STRIPE",
                status: "COMPLETED",
                amount: order.grandTotal,
                reference: session.id,
                externalId: paymentIntentId,
                verifiedAt: new Date(),
                verifiedBy: "STRIPE_SESSION_VERIFY",
              },
            });
          }
        },
        { maxWait: 10_000, timeout: 25_000 }
      );

      justConfirmed = true;

      await logAuditEvent({
        actorEmail: "system@stripe.com",
        action: "STRIPE_PAYMENT_VERIFIED",
        entityType: "Order",
        entityId: order.id,
        metadata: { orderNumber: order.orderNumber, sessionId: session.id },
      }).catch(() => {});

      const origin =
        request.headers.get("origin") ||
        process.env.NEXT_PUBLIC_APP_URL ||
        "http://localhost:3000";
      const trackingToken = await createOrderTrackingToken(order.orderNumber, order.customerEmail);
      const trackingUrl = `${origin}/orders?orderNumber=${encodeURIComponent(
        order.orderNumber
      )}&token=${encodeURIComponent(trackingToken)}`;

      if (order.shippingAddress) {
        await sendOrderConfirmationEmail({
          orderNumber: order.orderNumber,
          customerName: order.customerName,
          customerEmail: order.customerEmail,
          customerPhone: order.customerPhone || "",
          shippingAddress: {
            street1: order.shippingAddress.street1,
            street2: order.shippingAddress.street2 || undefined,
            city: order.shippingAddress.city,
            state: order.shippingAddress.state,
            postalCode: order.shippingAddress.postalCode,
            country: order.shippingAddress.country,
          },
          items: order.items.map((item) => {
            const cust = item.customizations as { labels?: Record<string, string> } | null;
            return {
              productName: item.productName,
              productSku: item.productSku,
              quantity: item.quantity,
              unitPrice: Number(item.unitPrice),
              totalPrice: Number(item.totalPrice),
              customizationLabels: cust?.labels,
            };
          }),
          subtotal: Number(order.subtotal),
          shippingTotal: Number(order.shippingTotal),
          grandTotal: Number(order.grandTotal),
          paymentMethod: "Stripe (Card / Express Checkout)",
          paymentInstructions: `Payment verified via Stripe (Reference: ${paymentIntentId || session.id}).`,
          trackingUrl,
        }).catch((err) => {
          console.error("Stripe confirmation email error:", err);
        });
      }
    }

    const updatedStatus = isPaid ? "PAID" : order.status;
    const updatedPaymentStatus = isPaid ? "COMPLETED" : order.paymentStatus;

    return NextResponse.json({
      success: true,
      paid: isPaid,
      justConfirmed,
      order: {
        orderId: order.id,
        orderNumber: order.orderNumber,
        status: updatedStatus,
        paymentStatus: updatedPaymentStatus,
        customerName: order.customerName,
        customerEmail: order.customerEmail,
        customerPhone: order.customerPhone || "",
        subtotal: Number(order.subtotal),
        shippingTotal: Number(order.shippingTotal),
        grandTotal: Number(order.grandTotal),
        paymentMethod: "STRIPE",
        paymentInstructions: isPaid
          ? `Payment confirmed via Stripe (${paymentIntentId || session.id}).`
          : "Awaiting Stripe payment confirmation.",
        items: order.items.map((i) => ({
          productId: i.productId,
          productName: i.productName,
          productSku: i.productSku,
          unitPrice: Number(i.unitPrice),
          quantity: i.quantity,
          totalPrice: Number(i.totalPrice),
        })),
        shipments: order.shipments,
        createdAt: order.createdAt.toISOString(),
        updatedAt: new Date().toISOString(),
      },
    });
  } catch (error: unknown) {
    console.error("Stripe session verification error:", error);
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : "Verification failed" },
      { status: 500 }
    );
  }
}
