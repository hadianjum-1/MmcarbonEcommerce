import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { sendEmail, getAdminEmail } from "@/lib/email";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { z } from "zod";

const contactSchema = z.object({
  name: z.string().min(2, "Please enter your name.").max(100),
  email: z.string().email("Please enter a valid email address."),
  phone: z.string().max(40).optional(),
  vehicleModel: z.string().max(120).optional(),
  subject: z.string().max(120).optional(),
  message: z.string().min(10, "Message must be at least 10 characters.").max(3000),
  website: z.string().optional(), // Honeypot spam trap
});

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rl = checkRateLimit({ key: `contact:${ip}`, limit: 6, windowMs: 15 * 60 * 1000 });

  if (!rl.allowed) {
    return NextResponse.json(
      {
        success: false,
        error: "Too many messages submitted recently. Please wait a few minutes and try again.",
      },
      { status: 429 }
    );
  }

  try {
    const body = await request.json();
    const parsed = contactSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: "Please check all required fields and try again." },
        { status: 400 }
      );
    }

    const { name, email, phone, vehicleModel, subject, message, website } = parsed.data;

    // Silent drop if honeypot triggered
    if (website && website.trim().length > 0) {
      return NextResponse.json({ success: true });
    }

    const inquiry = await prisma.contactInquiry.create({
      data: {
        name: name.trim(),
        email: email.trim(),
        phone: phone?.trim() || null,
        vehicleModel: vehicleModel?.trim() || null,
        subject: subject?.trim() || "General Fitment & Product Inquiry",
        message: message.trim(),
      },
    });

    const adminInbox = getAdminEmail();
    const safeMessageHtml = message
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/\n/g, "<br/>");

    // 1. Send full inquiry directly to Admin (Saadredot@gmail.com) via Nodemailer
    await sendEmail({
      to: adminInbox,
      replyTo: email.trim(),
      subject: `[MM Carbon Inquiry] ${subject || "Customer Support"} — ${name}`,
      html: `
        <div style="font-family:'Inter',Arial,sans-serif;max-width:620px;margin:20px auto;background:#ffffff;border:1px solid #e5e7eb;border-radius:16px;overflow:hidden;color:#101418;">
          <div style="background:#101418;padding:20px 28px;color:#ffffff;">
            <span style="color:#b52e32;font-weight:900;font-style:italic;font-size:20px;">MM</span>
            <strong style="margin-left:8px;font-size:15px;">NEW WEBSITE CONTACT INQUIRY</strong>
          </div>
          <div style="padding:28px;">
            <p style="margin:0 0 8px;font-size:14px;"><strong>From:</strong> ${name} (${email})</p>
            ${phone ? `<p style="margin:0 0 8px;font-size:14px;"><strong>Phone:</strong> ${phone}</p>` : ""}
            ${vehicleModel ? `<p style="margin:0 0 8px;font-size:14px;"><strong>Vehicle:</strong> ${vehicleModel}</p>` : ""}
            <p style="margin:0 0 16px;font-size:14px;"><strong>Topic:</strong> ${subject || "General Inquiry"}</p>
            <div style="background:#f8f9fa;border:1px solid #e5e7eb;border-radius:12px;padding:18px;font-size:14px;line-height:1.6;">
              ${safeMessageHtml}
            </div>
            <p style="margin:16px 0 0;font-size:12px;color:#6b7280;">
              Hit "Reply" in your email client to respond directly to ${email}.
            </p>
          </div>
        </div>
      `,
    });

    // 2. Send instant acknowledgment receipt to customer
    await sendEmail({
      to: email.trim(),
      subject: `We received your inquiry — MM Carbon LLC`,
      html: `
        <div style="font-family:'Inter',Arial,sans-serif;max-width:600px;margin:20px auto;background:#ffffff;border:1px solid #e5e7eb;border-radius:16px;overflow:hidden;color:#101418;">
          <div style="background:#101418;padding:20px 28px;color:#ffffff;">
            <span style="color:#b52e32;font-weight:900;font-style:italic;font-size:20px;">MM</span>
            <strong style="margin-left:8px;font-size:15px;">MM CARBON LLC SUPPORT</strong>
          </div>
          <div style="padding:28px;">
            <h2 style="margin:0 0 12px;font-size:20px;">Thanks for reaching out, ${name}!</h2>
            <p style="font-size:14px;line-height:1.6;color:#343a40;">
              Our automotive fitment specialists have received your message regarding <strong>${
                vehicleModel || subject || "your steering wheel inquiry"
              }</strong> and will get back to you within 1 business day.
            </p>
            <div style="margin-top:18px;background:#f8f9fa;border-left:4px solid #b52e32;padding:14px 16px;font-size:13px;color:#4b5563;">
              ${safeMessageHtml}
            </div>
          </div>
        </div>
      `,
    }).catch((err) => console.error("Contact confirmation email warning:", err));

    return NextResponse.json({
      success: true,
      inquiryId: inquiry.id,
      message: "Your inquiry has been sent! Check your email for confirmation.",
    });
  } catch (error) {
    console.error("Contact API error:", error);
    return NextResponse.json(
      { success: false, error: "Could not send message right now. Please try again." },
      { status: 500 }
    );
  }
}
