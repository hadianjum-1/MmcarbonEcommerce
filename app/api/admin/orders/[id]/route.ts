import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { logAuditEvent } from "@/lib/audit";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAuth(["OWNER", "ADMIN", "MANAGER", "STAFF"]);
    const { id } = await params;

    const order = await prisma.order.findFirst({
      where: {
        OR: [{ id }, { orderNumber: id }],
      },
      include: {
        items: {
          include: {
            product: {
              select: {
                id: true,
                slug: true,
                images: {
                  orderBy: { displayOrder: "asc" },
                  take: 1,
                },
              },
            },
          },
        },
        payments: {
          orderBy: { createdAt: "desc" },
        },
        shippingAddress: true,
        billingAddress: true,
        shipments: {
          orderBy: { shippedAt: "desc" },
        },
      },
    });

    if (!order) {
      return NextResponse.json({ success: false, error: "Order not found" }, { status: 404 });
    }

    const customerOrderCount = await prisma.order.count({
      where: { customerEmail: { equals: order.customerEmail, mode: "insensitive" } },
    });

    return NextResponse.json({
      success: true,
      order,
      customerOrderCount,
    });
  } catch (error: unknown) {
    if (error instanceof Error && error.message === "UNAUTHORIZED") {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ success: false, error: "Failed to load order" }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth(["OWNER", "ADMIN"]);
    const { id } = await params;

    await prisma.order.delete({ where: { id } });

    await logAuditEvent({
      userId: user.id,
      actorEmail: user.email,
      action: "DELETE_ORDER",
      entityType: "Order",
      entityId: id,
    });

    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to delete order";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
