import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { logAuditEvent } from "@/lib/audit";

export async function GET() {
  try {
    await requireAuth(["OWNER", "ADMIN"]);
    const settings = await prisma.storeSetting.findMany();
    const settingsMap: Record<string, string> = {};
    settings.forEach((s) => {
      settingsMap[s.key] = s.value;
    });

    return NextResponse.json({
      success: true,
      settings: {
        storeName: settingsMap["storeName"] || "MM Carbon LLC",
        contactEmail: settingsMap["contactEmail"] || "sales@mmcarbonllc.com",
        currency: settingsMap["currency"] || "USD",
        freeShippingThreshold: settingsMap["freeShippingThreshold"] || "299",
        wisePaymentUrl: settingsMap["wisePaymentUrl"] || process.env.WISE_PAYMENT_URL || "https://wise.com/pay/me/mmcarbonllc",
        wiseAccountHolder: settingsMap["wiseAccountHolder"] || "MM Carbon LLC",
      },
    });
  } catch {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 403 });
  }
}

export async function PATCH(request: Request) {
  try {
    const user = await requireAuth(["OWNER", "ADMIN"]);
    const body = await request.json();

    for (const [key, value] of Object.entries(body)) {
      if (typeof value === "string") {
        await prisma.storeSetting.upsert({
          where: { key },
          update: { value },
          create: { key, value },
        });
      }
    }

    await logAuditEvent({
      userId: user.id,
      actorEmail: user.email,
      action: "UPDATE_STORE_SETTINGS",
      entityType: "StoreSetting",
      metadata: body,
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message || "Failed to update settings" }, { status: 500 });
  }
}
