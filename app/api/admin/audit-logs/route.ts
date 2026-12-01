import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";

export async function GET() {
  try {
    await requireAuth(["OWNER", "ADMIN"]);
    const logs = await prisma.auditLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
    });
    return NextResponse.json({ success: true, logs });
  } catch {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 403 });
  }
}
