import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { logAuditEvent } from "@/lib/audit";

export async function GET() {
  try {
    await requireAuth(["OWNER", "ADMIN", "MANAGER", "STAFF"]);
    const reviews = await prisma.review.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        product: { select: { name: true, sku: true, slug: true } },
      },
    });
    return NextResponse.json({ success: true, reviews });
  } catch {
    return NextResponse.json({ success: false, error: "Failed to fetch reviews" }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const user = await requireAuth(["OWNER", "ADMIN", "MANAGER"]);
    const { id, status } = await request.json();

    const review = await prisma.review.update({
      where: { id },
      data: { status },
    });

    await logAuditEvent({
      userId: user.id,
      actorEmail: user.email,
      action: `REVIEW_${status}`,
      entityType: "Review",
      entityId: id,
    });

    return NextResponse.json({ success: true, review });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message || "Failed to update review" }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const user = await requireAuth(["OWNER", "ADMIN"]);
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) return NextResponse.json({ success: false, error: "Missing ID" }, { status: 400 });

    await prisma.review.delete({ where: { id } });

    await logAuditEvent({
      userId: user.id,
      actorEmail: user.email,
      action: "DELETE_REVIEW",
      entityType: "Review",
      entityId: id,
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message || "Failed to delete review" }, { status: 500 });
  }
}
