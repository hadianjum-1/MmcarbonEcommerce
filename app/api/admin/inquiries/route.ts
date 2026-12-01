import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { sendEmail } from "@/lib/email";
import { logAuditEvent } from "@/lib/audit";

export async function GET() {
  try {
    await requireAuth(["OWNER", "ADMIN", "MANAGER", "STAFF"]);
    const inquiries = await prisma.contactInquiry.findMany({
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json({ success: true, inquiries });
  } catch {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }
}

export async function PATCH(request: Request) {
  try {
    const admin = await requireAuth(["OWNER", "ADMIN", "MANAGER", "STAFF"]);
    const { id, status, replyMessage } = await request.json();

    const inquiry = await prisma.contactInquiry.findUnique({ where: { id } });
    if (!inquiry) {
      return NextResponse.json({ success: false, error: "Inquiry not found" }, { status: 404 });
    }

    if (replyMessage && typeof replyMessage === "string" && replyMessage.trim()) {
      const safeReply = replyMessage
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/\n/g, "<br/>");

      await sendEmail({
        to: inquiry.email,
        subject: `Re: ${inquiry.subject || "Your MM Carbon LLC Inquiry"}`,
        html: `
          <div style="font-family:'Inter',Arial,sans-serif;max-width:600px;margin:20px auto;background:#ffffff;border:1px solid #e5e7eb;border-radius:16px;overflow:hidden;color:#101418;">
            <div style="background:#101418;padding:20px 28px;color:#ffffff;">
              <span style="color:#b52e32;font-weight:900;font-style:italic;font-size:20px;">MM</span>
              <strong style="margin-left:8px;font-size:15px;">MM CARBON LLC SUPPORT</strong>
            </div>
            <div style="padding:28px;">
              <p style="font-size:14px;color:#343a40;">Hi <strong>${inquiry.name}</strong>,</p>
              <div style="font-size:14px;line-height:1.6;color:#101418;margin:16px 0;">
                ${safeReply}
              </div>
              <div style="margin-top:24px;padding-top:16px;border-top:1px solid #e5e7eb;font-size:12px;color:#6b7280;">
                <strong>Your original message:</strong><br/>
                ${inquiry.message.replace(/</g, "&lt;")}
              </div>
            </div>
          </div>
        `,
      });
    }

    const updated = await prisma.contactInquiry.update({
      where: { id },
      data: {
        status: replyMessage ? "REPLIED" : status || "READ",
      },
    });

    await logAuditEvent({
      userId: admin.id,
      actorEmail: admin.email,
      action: replyMessage ? "REPLY_INQUIRY" : "UPDATE_INQUIRY",
      entityType: "ContactInquiry",
      entityId: id,
    });

    return NextResponse.json({ success: true, inquiry: updated });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to update inquiry";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    await requireAuth(["OWNER", "ADMIN"]);
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ success: false, error: "Missing inquiry ID" }, { status: 400 });
    }
    await prisma.contactInquiry.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ success: false, error: "Failed to delete inquiry" }, { status: 500 });
  }
}
