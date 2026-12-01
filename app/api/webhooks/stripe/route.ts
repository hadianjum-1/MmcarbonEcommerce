import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { stripe } from "@/lib/payments/stripe";
import { sendEmail } from "@/lib/email";
import { logAuditEvent } from "@/lib/audit";

export async function POST(request: Request) {
  if (!stripe) {
    return NextResponse.json({ error: "Stripe not configured" }, { status: 500 });
  }

  const signature = request.headers.get("stripe-signature");
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!signature || !webhookSecret) {
    return NextResponse.json({ error: "Missing webhook secret or signature" }, { status: 400 });
  }

  let event;
  try {
    const rawBody = await request.text();
    event = stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);
  } catch (err: any) {
    console.error("Stripe webhook signature verification failed:", err.message);
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  try {
    // Idempotency check: see if event was already handled
    const existingEvent = await prisma.paymentEvent.findFirst({
      where: {
        eventType: event.type,
        payload: {
          path: ["id"],
          equals: event.id,
        },
      },
    });

    if (existingEvent) {
      return NextResponse.json({ received: true, deduplicated: true });
    }

    if (event.type === "checkout.session.completed") {
      const session = event.data.object as any;
      const orderNumber = session.client_reference_id || session.metadata?.orderNumber;

      if (orderNumber) {
        const order = await prisma.order.findUnique({
          where: { orderNumber },
          include: { payments: true },
        });

        if (order) {
          await prisma.$transaction(async (tx) => {
            // Update order status
            await tx.order.update({
              where: { id: order.id },
              data: {
                status: "PAID",
                paymentStatus: "COMPLETED",
              },
            });

            // Update or create payment record
            let payment = order.payments.find((p) => p.provider === "STRIPE");
            if (payment) {
              await tx.payment.update({
                where: { id: payment.id },
                data: {
                  status: "COMPLETED",
                  externalId: session.payment_intent,
                  verifiedAt: new Date(),
                  verifiedBy: "STRIPE_WEBHOOK",
                },
              });
            } else {
              payment = await tx.payment.create({
                data: {
                  orderId: order.id,
                  provider: "STRIPE",
                  status: "COMPLETED",
                  amount: order.grandTotal,
                  reference: session.id,
                  externalId: session.payment_intent,
                  verifiedAt: new Date(),
                  verifiedBy: "STRIPE_WEBHOOK",
                },
              });
            }

            // Log payment event for idempotency & auditing
            await tx.paymentEvent.create({
              data: {
                paymentId: payment.id,
                eventType: event.type,
                payload: event as any,
              },
            });
          });

          await logAuditEvent({
            actorEmail: "system@stripe.com",
            action: "STRIPE_PAYMENT_SUCCESS",
            entityType: "Order",
            entityId: order.id,
            metadata: { orderNumber, sessionId: session.id },
          });

          // Send payment confirmation email
          await sendEmail({
            to: order.customerEmail,
            subject: `Payment Confirmed: Order #${order.orderNumber} - MM Carbon LLC`,
            html: `
              <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; color: #101418;">
                <h1 style="color: #b52e32;">MM Carbon LLC</h1>
                <h2>Your payment has been confirmed!</h2>
                <p>Order Reference: <strong>#${order.orderNumber}</strong></p>
                <p>Amount Paid: <strong>$${Number(order.grandTotal).toFixed(2)} USD</strong></p>
                <p>Status: <strong>Manufacturing Preparation / Ready to Process</strong></p>
                <p>Thank you for choosing MM Carbon. We will notify you once tracking information is assigned.</p>
              </div>
            `,
          });
        }
      }
    }

    return NextResponse.json({ received: true });
  } catch (error: any) {
    console.error("Webhook processing error:", error);
    return NextResponse.json({ error: "Webhook handler failed" }, { status: 500 });
  }
}
