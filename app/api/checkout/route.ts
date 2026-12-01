import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { sendOrderConfirmationEmail } from "@/lib/email";
import { createOrderTrackingToken } from "@/lib/jwt";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { getShippingRatesMap } from "@/lib/shipping-rate";
import { OrderStatus, PaymentStatus } from "@prisma/client";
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
  paymentMethod: z.enum(["MOCK_PAID", "MOCK_PENDING"]).default("MOCK_PAID"),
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

    const isInstantMockPaid = paymentMethod === "MOCK_PAID";
    const initialOrderStatus: OrderStatus = isInstantMockPaid ? "PAID" : "PENDING_PAYMENT";
    const initialPaymentStatus: PaymentStatus = isInstantMockPaid ? "COMPLETED" : "PENDING";

    const order = await prisma.$transaction(async (tx) => {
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

      return tx.order.create({
        data: {
          orderNumber,
          customerName,
          customerEmail: customerEmail.trim(),
          customerPhone,
          status: initialOrderStatus,
          paymentStatus: initialPaymentStatus,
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
    });

    const mockRef = `TEST-${order.orderNumber}`;
    const paymentNote = isInstantMockPaid
      ? `Sandbox Test Payment Approved (Mock Card •••• 4242) — Reference: ${mockRef}`
      : `Sandbox Pending Order Test — Reference: ${mockRef} (Awaiting Admin Verification in Orders Panel)`;

    await prisma.payment.create({
      data: {
        orderId: order.id,
        provider: "MANUAL",
        status: initialPaymentStatus,
        amount: grandTotal,
        reference: mockRef,
        verifiedAt: isInstantMockPaid ? new Date() : null,
        verifiedBy: isInstantMockPaid ? "MOCK_SANDBOX" : null,
        metadata: {
          testMode: true,
          mockMethod: paymentMethod,
          cardLast4: isInstantMockPaid ? "4242" : null,
        },
      },
    });

    const origin =
      request.headers.get("origin") || process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    const trackingToken = await createOrderTrackingToken(order.orderNumber, customerEmail);
    const trackingUrl = `${origin}/orders?orderNumber=${encodeURIComponent(
      order.orderNumber
    )}&token=${encodeURIComponent(trackingToken)}`;

    try {
      await sendOrderConfirmationEmail({
        orderNumber: order.orderNumber,
        customerName,
        customerEmail,
        customerPhone,
        shippingAddress: {
          street1: shippingAddress.street1,
          street2: shippingAddress.street2,
          city: shippingAddress.city,
          state: shippingAddress.state,
          postalCode: shippingAddress.postalCode,
          country: shippingAddress.country,
        },
        items: validatedItems.map((vi) => ({
          productName: vi.productName,
          productSku: vi.productSku,
          quantity: vi.quantity,
          unitPrice: vi.unitPrice,
          totalPrice: vi.totalPrice,
          customizationLabels: vi.customizationLabels,
        })),
        subtotal,
        shippingTotal,
        grandTotal,
        paymentMethod: isInstantMockPaid ? "Test Card (Mock Paid)" : "Test Order (Pending Review)",
        paymentInstructions: paymentNote,
        trackingUrl,
      });
    } catch (emailErr) {
      console.error("Confirmation email send error:", emailErr);
    }

    return NextResponse.json({
      success: true,
      orderNumber: order.orderNumber,
      orderId: order.id,
      trackingToken,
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
        paymentMethod: isInstantMockPaid ? "MOCK_PAID" : "MOCK_PENDING",
        paymentInstructions: paymentNote,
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
