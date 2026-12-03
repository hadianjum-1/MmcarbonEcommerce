import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { createOrderTrackingToken } from "@/lib/jwt";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { getShippingRatesMap } from "@/lib/shipping-rate";
import { StripePaymentProvider } from "@/lib/payments/stripe";
import { z } from "zod";
import crypto from "crypto";

const checkoutSchema = z.object({
  customerName: z.string().trim().min(2, "Full name is required."),
  customerEmail: z.string().trim().email("A valid email address is required."),
  customerPhone: z
    .string()
    .trim()
    .min(7, "Phone number is required so couriers can coordinate delivery."),
  shippingAddress: z.object({
    fullName: z.string().min(2),
    company: z.string().optional(),
    street1: z.string().min(3),
    street2: z.string().optional(),
    city: z.string().min(2),
    state: z.string().min(2),
    postalCode: z.string().min(3),
    country: z.string().default("US"),
  }),
  items: z
    .array(
      z.object({
        productId: z.string(),
        name: z.string().optional(),
        quantity: z.number().int().min(1),
        customizations: z.record(z.string(), z.any()).optional(),
        customizationNames: z.record(z.string(), z.string()).optional(),
      })
    )
    .min(1),
  paymentMethod: z.enum(["STRIPE", "WISE"]).default("STRIPE"),
});

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rl = checkRateLimit({ key: `checkout:${ip}`, limit: 20, windowMs: 15 * 60 * 1000 });
  if (!rl.allowed) {
    return NextResponse.json(
      { success: false, error: "Too many checkout attempts. Please wait a moment." },
      { status: 429 }
    );
  }

  try {
    const body = await request.json();
    const parsed = checkoutSchema.safeParse(body);
    if (!parsed.success) {
      const firstIssue =
        parsed.error.issues?.[0]?.message || "Please check your shipping and contact details.";
      return NextResponse.json({ success: false, error: firstIssue }, { status: 400 });
    }

    const { customerName, customerEmail, customerPhone, shippingAddress, items, paymentMethod } =
      parsed.data;

    if (paymentMethod === "WISE") {
      return NextResponse.json(
        {
          success: false,
          error: "Wise bank transfer is coming soon. Please pay securely with Stripe.",
        },
        { status: 400 }
      );
    }

    let subtotal = 0;
    let shippingTotal = 0;

    const validatedItems: Array<{
      productId: string | null;
      productName: string;
      productSku: string;
      unitPrice: number;
      unitShipping: number;
      quantity: number;
      totalPrice: number;
      customizations?: Record<string, unknown>;
      customizationLabels?: Record<string, string>;
      snapshot: Record<string, unknown>;
    }> = [];

    for (const item of items) {
      let product = await prisma.product.findUnique({
        where: { id: item.productId },
        include: {
          customizationOptions: {
            include: { choices: true },
          },
        },
      });

      if (!product) {
        product = await prisma.product.findFirst({
          where: {
            OR: [
              { slug: item.productId },
              ...(item.name
                ? [{ name: { contains: item.name.split(" ")[0], mode: "insensitive" as const } }]
                : []),
            ],
          },
          include: {
            customizationOptions: {
              include: { choices: true },
            },
          },
        });
      }

      if (!product) {
        return NextResponse.json(
          { success: false, error: `Product not available: ${item.name || item.productId}` },
          { status: 400 }
        );
      }

      const shipMap = await getShippingRatesMap([product.id]);
      const basePrice = Number(product.salePrice ?? product.basePrice);
      const unitShipping = Math.max(
        0,
        shipMap[product.id] !== undefined
          ? shipMap[product.id]
          : Number((product as { shippingRate?: unknown }).shippingRate || 0)
      );
      let addOnTotal = 0;
      const resolvedLabels: Record<string, string> = { ...(item.customizationNames || {}) };

      if (item.customizations) {
        for (const [optionId, choiceId] of Object.entries(item.customizations)) {
          const opt = product.customizationOptions.find((o) => o.id === optionId);
          if (opt) {
            const ch = opt.choices.find((c) => c.id === String(choiceId));
            if (ch) {
              addOnTotal += Number(ch.additionalPrice);
              resolvedLabels[opt.name] = ch.name;
            }
          }
        }
      }

      const unitPrice = basePrice + addOnTotal;
      const itemTotal = unitPrice * item.quantity;
      subtotal += itemTotal;
      shippingTotal += unitShipping * item.quantity;

      validatedItems.push({
        productId: product.id,
        productName: product.name,
        productSku: product.sku,
        unitPrice,
        unitShipping,
        quantity: item.quantity,
        totalPrice: itemTotal,
        customizations: {
          selections: item.customizations || {},
          labels: resolvedLabels,
        },
        customizationLabels: resolvedLabels,
        snapshot: {
          name: product.name,
          sku: product.sku,
          basePrice: Number(product.basePrice),
          salePrice: product.salePrice ? Number(product.salePrice) : null,
          shippingRate: unitShipping,
        },
      });
    }

    const grandTotal = subtotal + shippingTotal;
    const orderNumber = `MMC-${Date.now().toString(36).toUpperCase()}-${crypto
      .randomBytes(2)
      .toString("hex")
      .toUpperCase()}`;

    const origin =
      request.headers.get("origin") || process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

    // Create Stripe Checkout Session first so we fail cleanly if Stripe is unavailable
    const stripeResult = await StripePaymentProvider.createCheckoutSession(
      orderNumber,
      grandTotal,
      customerEmail.trim(),
      `${origin}/checkout/success?orderNumber=${encodeURIComponent(orderNumber)}&session_id={CHECKOUT_SESSION_ID}`,
      `${origin}/checkout?cancelled=true&orderNumber=${encodeURIComponent(orderNumber)}`,
      {
        lineItems: validatedItems.map((vi) => {
          const customDesc =
            vi.customizationLabels && Object.keys(vi.customizationLabels).length > 0
              ? Object.entries(vi.customizationLabels)
                  .map(([k, v]) => `${k}: ${v}`)
                  .join(" · ")
              : `SKU: ${vi.productSku}`;
          return {
            name: vi.productName,
            description: customDesc.slice(0, 200),
            unitAmount: vi.unitPrice,
            quantity: vi.quantity,
          };
        }),
        shippingTotal,
      }
    );

    const order = await prisma.$transaction(
      async (tx) => {
        const address = await tx.orderAddress.create({
          data: {
            fullName: shippingAddress.fullName,
            company: shippingAddress.company,
            street1: shippingAddress.street1,
            street2: shippingAddress.street2,
            city: shippingAddress.city,
            state: shippingAddress.state,
            postalCode: shippingAddress.postalCode,
            country: shippingAddress.country,
            phone: customerPhone,
          },
        });

        const createdOrder = await tx.order.create({
          data: {
            orderNumber,
            customerName,
            customerEmail: customerEmail.trim(),
            customerPhone,
            status: "PENDING_PAYMENT",
            paymentStatus: "PENDING",
            subtotal,
            shippingTotal,
            grandTotal,
            shippingAddressId: address.id,
            items: {
              create: validatedItems.map((vi) => ({
                productId: vi.productId,
                productName: vi.productName,
                productSku: vi.productSku,
                unitPrice: vi.unitPrice,
                quantity: vi.quantity,
                totalPrice: vi.totalPrice,
                customizations: vi.customizations as object,
                productSnapshot: vi.snapshot as object,
              })),
            },
          },
          include: {
            items: true,
            shippingAddress: true,
          },
        });

        await tx.payment.create({
          data: {
            orderId: createdOrder.id,
            provider: "STRIPE",
            status: "PENDING",
            amount: grandTotal,
            reference: stripeResult.reference,
            metadata: (stripeResult.metadata || {}) as object,
          },
        });

        return createdOrder;
      },
      { maxWait: 10_000, timeout: 25_000 }
    );

    const trackingToken = await createOrderTrackingToken(order.orderNumber, customerEmail.trim());

    return NextResponse.json({
      success: true,
      orderNumber: order.orderNumber,
      orderId: order.id,
      trackingToken,
      redirectUrl: stripeResult.redirectUrl,
      orderSnapshot: {
        orderId: order.id,
        orderNumber: order.orderNumber,
        trackingToken,
        customerName,
        customerEmail: customerEmail.trim(),
        customerPhone: customerPhone || "",
        shippingAddress: {
          street1: shippingAddress.street1,
          street2: shippingAddress.street2 || "",
          city: shippingAddress.city,
          state: shippingAddress.state,
          postalCode: shippingAddress.postalCode,
          country: shippingAddress.country || "US",
        },
        items: validatedItems.map((vi) => ({
          productId: vi.productId,
          productName: vi.productName,
          productSku: vi.productSku,
          unitPrice: vi.unitPrice,
          quantity: vi.quantity,
          totalPrice: vi.totalPrice,
          customizationLabels: vi.customizationLabels,
        })),
        subtotal,
        shippingTotal,
        grandTotal,
        paymentMethod: "STRIPE",
        paymentInstructions: "Paid securely via Stripe Checkout.",
        status: order.status,
        paymentStatus: order.paymentStatus,
        shipments: [],
        createdAt: order.createdAt.toISOString(),
        updatedAt: order.updatedAt.toISOString(),
      },
    });
  } catch (error: unknown) {
    console.error("Checkout processing error:", error);
    const message = error instanceof Error ? error.message : "Checkout failed";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
