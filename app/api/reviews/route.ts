import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { sendEmail, getAdminEmail } from "@/lib/email";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { z } from "zod";

const reviewSchema = z.object({
  productId: z.string().optional(),
  slug: z.string().optional(),
  authorName: z.string().trim().min(1, "Please enter your name.").max(100),
  title: z.string().trim().max(140).optional(),
  vehicle: z.string().trim().max(120).optional(),
  rating: z.coerce.number().int().min(1, "Rating must be 1 to 5 stars.").max(5),
  comment: z
    .string()
    .trim()
    .min(2, "Please write at least a brief comment about your experience.")
    .max(2000),
});

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const productId = searchParams.get("productId");

    const reviews = await prisma.review.findMany({
      where: {
        status: "APPROVED",
        ...(productId ? { productId } : {}),
      },
      orderBy: { createdAt: "desc" },
      take: 30,
      include: {
        product: {
          select: { name: true, slug: true },
        },
      },
    });

    return NextResponse.json({ success: true, reviews });
  } catch (error) {
    console.error("Fetch public reviews error:", error);
    return NextResponse.json({ success: false, error: "Failed to load reviews" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rl = checkRateLimit({ key: `reviews:${ip}`, limit: 10, windowMs: 15 * 60 * 1000 });
  if (!rl.allowed) {
    return NextResponse.json(
      { success: false, error: "Too many review submissions. Please wait a few minutes." },
      { status: 429 }
    );
  }

  try {
    const body = await request.json();
    const parsed = reviewSchema.safeParse(body);

    if (!parsed.success) {
      const firstIssue = parsed.error.issues?.[0]?.message || "Please check your review fields.";
      return NextResponse.json({ success: false, error: firstIssue }, { status: 400 });
    }

    const { productId, slug, authorName, title, vehicle, rating, comment } = parsed.data;

    // Resolve target product reliably by ID first, then by slug fallback
    let targetProduct = productId
      ? await prisma.product.findUnique({ where: { id: productId } })
      : null;

    if (!targetProduct && slug) {
      targetProduct = await prisma.product.findUnique({ where: { slug } });
    }

    if (!targetProduct && productId) {
      targetProduct = await prisma.product.findUnique({ where: { slug: productId } });
    }

    if (!targetProduct) {
      targetProduct = await prisma.product.findFirst({
        where: { status: "PUBLISHED" },
        orderBy: { createdAt: "asc" },
      });
    }

    if (!targetProduct) {
      return NextResponse.json(
        { success: false, error: "Product not found for this review." },
        { status: 404 }
      );
    }

    const review = await prisma.review.create({
      data: {
        productId: targetProduct.id,
        authorName,
        title: title || null,
        vehicle: vehicle || null,
        rating,
        comment,
        status: "PENDING",
      },
    });

    // Notify Admin via Nodemailer (non-blocking)
    const adminInbox = getAdminEmail();
    if (adminInbox) {
      const stars = "★".repeat(rating) + "☆".repeat(5 - rating);
      sendEmail({
        to: adminInbox,
        subject: `[New Customer Review] ${stars} on ${targetProduct.name}`,
        html: `
          <div style="font-family:'Inter',Arial,sans-serif;max-width:580px;margin:20px auto;background:#ffffff;border:1px solid #e5e7eb;border-radius:16px;overflow:hidden;color:#101418;">
            <div style="background:#101418;padding:18px 24px;color:#ffffff;">
              <span style="color:#b52e32;font-weight:900;font-style:italic;">MM</span>
              <strong style="margin-left:8px;font-size:14px;">NEW CUSTOMER REVIEW PENDING APPROVAL</strong>
            </div>
            <div style="padding:24px;font-size:14px;line-height:1.6;">
              <p style="margin:0 0 8px;"><strong>Product:</strong> ${targetProduct.name}</p>
              <p style="margin:0 0 8px;"><strong>Reviewer:</strong> ${authorName}${vehicle ? ` (${vehicle})` : ""}</p>
              <p style="margin:0 0 12px;"><strong>Rating:</strong> <span style="color:#f59e0b;">${stars}</span> (${rating}/5)</p>
              ${title ? `<p style="margin:0 0 6px;font-weight:700;">${title.replace(/</g, "&lt;")}</p>` : ""}
              <div style="background:#f8f9fa;border:1px solid #e5e7eb;border-radius:10px;padding:14px;">
                ${comment.replace(/</g, "&lt;").replace(/\n/g, "<br/>")}
              </div>
              <p style="margin:16px 0 0;font-size:12px;color:#6b7280;">
                Approve or reject this review in your MM Carbon Admin Panel → Reviews.
              </p>
            </div>
          </div>
        `,
      }).catch((err) => console.error("Review admin alert email warning:", err));
    }

    return NextResponse.json({
      success: true,
      message: "Review submitted for admin approval.",
      reviewId: review.id,
    });
  } catch (error) {
    console.error("Submit review error:", error);
    return NextResponse.json(
      { success: false, error: "Could not submit review right now. Please try again." },
      { status: 500 }
    );
  }
}
