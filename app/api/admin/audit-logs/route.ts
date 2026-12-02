import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAuth, isAllowedAdminEmail } from "@/lib/auth";

export async function GET() {
  try {
    await requireAuth(["OWNER", "ADMIN"]);
    const rawLogs = await prisma.auditLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
    });
    const logs = rawLogs.map((log) => ({
      ...log,
      actorEmail:
        log.actorEmail && isAllowedAdminEmail(log.actorEmail)
          ? "Administrator"
          : log.actorEmail,
    }));
    return NextResponse.json({ success: true, logs });
  } catch {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 403 });
  }
}
