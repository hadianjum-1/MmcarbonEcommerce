import { NextResponse } from "next/server";
import crypto from "node:crypto";
import prisma from "@/lib/prisma";
import { sendEmail, getAdminEmail } from "@/lib/email";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { z } from "zod";

const newsletterSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address."),
});

function signUnsubscribe(email: string): string {
  const secret = process.env.AUTH_SECRET || "mm-carbon-newsletter-secret";
  return crypto
    .createHmac("sha256", secret)
    .update(`unsub:${email.toLowerCase().trim()}`)
    .digest("hex")
    .slice(0, 24);
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const email = (searchParams.get("unsubscribe") || "").toLowerCase().trim();
  const sig = searchParams.get("sig") || "";

  if (!email || sig !== signUnsubscribe(email)) {
    return new NextResponse("Invalid unsubscribe link.", { status: 400 });
  }

  await prisma.newsletterSubscriber
    .update({
      where: { email },
      data: { isActive: false },
    })
    .catch(() => {});

  return new NextResponse(
    `<!DOCTYPE html>
    <html lang="en">
      <head><meta charset="utf-8" /><title>Unsubscribed — MM Carbon LLC</title></head>
      <body style="font-family:Inter,Arial,sans-serif;background:#f7f8fa;color:#101418;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0;">
        <div style="background:#fff;border:1px solid #e5e7eb;border-radius:16px;padding:36px;max-width:420px;text-align:center;">
          <h1 style="font-size:20px;margin:0 0 8px;">You Have Been Unsubscribed</h1>
          <p style="font-size:13px;color:#6b7280;margin:0 0 20px;">${email} will no longer receive MM Carbon newsletter updates.</p>
          <a href="/" style="display:inline-block;background:#b52e32;color:#fff;text-decoration:none;padding:10px 22px;border-radius:999px;font-size:13px;font-weight:700;">Return to Storefront</a>
        </div>
      </body>
    </html>`,
    { headers: { "Content-Type": "text/html; charset=utf-8" } }
  );
}

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rl = checkRateLimit({ key: `newsletter:${ip}`, limit: 8, windowMs: 15 * 60 * 1000 });
  if (!rl.allowed) {
    return NextResponse.json(
      { success: false, error: "Too many attempts. Please wait a few minutes." },
      { status: 429 }
    );
  }

  try {
    const body = await request.json();
    const parsed = newsletterSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: "Please enter a valid email address." },
        { status: 400 }
      );
    }

    const email = parsed.data.email.toLowerCase().trim();
    const existing = await prisma.newsletterSubscriber.findUnique({ where: { email } });

    if (existing?.isActive) {
      return NextResponse.json({
        success: true,
        alreadySubscribed: true,
        message: "You're already on the MM Carbon insider list!",
      });
    }

    await prisma.newsletterSubscriber.upsert({
      where: { email },
      update: { isActive: true },
      create: { email, isActive: true },
    });

    const origin =
      request.headers.get("origin") || process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    const unsubUrl = `${origin}/api/newsletter?unsubscribe=${encodeURIComponent(
      email
    )}&sig=${signUnsubscribe(email)}`;

    // Send Welcome Email via Nodemailer
    await sendEmail({
      to: email,
      subject: "Welcome to MM Carbon LLC — You're in the Loop!",
      html: `
        <div style="font-family:'Inter',Arial,sans-serif;max-width:600px;margin:24px auto;background:#ffffff;border:1px solid #e5e7eb;border-radius:16px;overflow:hidden;color:#101418;">
          <div style="background:#101418;padding:22px 28px;color:#ffffff;">
            <span style="color:#b52e32;font-weight:900;font-style:italic;font-size:22px;">MM</span>
            <strong style="margin-left:8px;font-size:16px;">MM CARBON LLC</strong>
          </div>
          <div style="padding:28px;">
            <h1 style="margin:0 0 12px;font-size:22px;font-weight:800;">You're Officially in the Loop!</h1>
            <p style="font-size:14px;line-height:1.6;color:#343a40;margin:0 0 18px;">
              Thank you for subscribing to <strong>MM Carbon LLC</strong>. You'll be the first to receive exclusive carbon fiber steering wheel releases, new vehicle compatibility updates, and enthusiast build showcases.
            </p>
            <div style="text-align:center;margin:24px 0;">
              <a href="${origin}/shop" style="display:inline-block;background:#b52e32;color:#ffffff;text-decoration:none;font-weight:700;font-size:14px;padding:12px 26px;border-radius:999px;">
                Explore Steering Wheels
              </a>
            </div>
            <p style="font-size:11px;color:#9ca3af;text-align:center;margin:20px 0 0;">
              Don't want updates anymore? <a href="${unsubUrl}" style="color:#6b7280;text-decoration:underline;">Unsubscribe in one click</a>.
            </p>
          </div>
        </div>
      `,
    }).catch((err) => console.error("Newsletter welcome email warning:", err));

    // Notify Admin inbox
    const adminInbox = getAdminEmail();
    if (adminInbox && adminInbox.toLowerCase() !== email) {
      sendEmail({
        to: adminInbox,
        subject: `[New Newsletter Subscriber] ${email}`,
        html: `<p style="font-family:Arial,sans-serif;font-size:14px;">New subscriber joined Stay in the Loop: <strong>${email}</strong></p>`,
      }).catch(() => {});
    }

    return NextResponse.json({
      success: true,
      message: "Subscribed! Check your inbox for a welcome confirmation from MM Carbon.",
    });
  } catch (error) {
    console.error("Newsletter error:", error);
    return NextResponse.json(
      { success: false, error: "Could not subscribe right now. Please try again." },
      { status: 500 }
    );
  }
}
