import { NextResponse } from "next/server";
import crypto from "crypto";
import prisma from "@/lib/prisma";
import {
  verifyPassword,
  hashPassword,
  createSession,
  destroySession,
  getSession,
  ensureAdminOwnerAccount,
  isAllowedAdminEmail,
  getAllowedAdminEmail,
  requireAuth,
} from "@/lib/auth";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { sendAdminOtpEmail } from "@/lib/email";
import { logAuditEvent } from "@/lib/audit";
import { z } from "zod";

const loginSchema = z.discriminatedUnion("mode", [
  z.object({
    mode: z.literal("password"),
    email: z.string().email().optional(),
    password: z.string().min(6),
  }),
  z.object({
    mode: z.literal("request_otp"),
    email: z.string().email().optional(),
  }),
  z.object({
    mode: z.literal("verify_otp"),
    email: z.string().email().optional(),
    code: z.string().regex(/^\d{6}$/, "Enter the 6-digit verification code"),
  }),
]);

function hashOtp(code: string): string {
  const secret = process.env.AUTH_SECRET || "mm-carbon-otp-salt";
  return crypto.createHmac("sha256", secret).update(code.trim()).digest("hex");
}

export async function POST(request: Request) {
  const ip = getClientIp(request);

  try {
    const body = await request.json();

    // Support both explicit mode and standard { email, password }
    const normalizedBody = body.mode ? body : { mode: "password", ...body };
    const parsed = loginSchema.safeParse(normalizedBody);

    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: "Invalid login request format." },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const emailNormalized = (data.email || getAllowedAdminEmail()).toLowerCase().trim();

    // Rate limit per IP for admin authentication endpoints
    const rateKey =
      data.mode === "request_otp" ? `admin-otp-req:${ip}` : `admin-login:${ip}`;
    const rateLimit = checkRateLimit({
      key: rateKey,
      limit: data.mode === "request_otp" ? 4 : 8,
      windowMs: 15 * 60 * 1000,
    });

    if (!rateLimit.allowed) {
      return NextResponse.json(
        {
          success: false,
          error: `Too many authentication attempts. Try again in ${Math.ceil(
            rateLimit.resetInSeconds / 60
          )} minute(s).`,
        },
        {
          status: 429,
          headers: { "Retry-After": String(rateLimit.resetInSeconds) },
        }
      );
    }

    // Strict email allowlist: only configured administrator may access Admin Portal
    if (!isAllowedAdminEmail(emailNormalized)) {
      await logAuditEvent({
        actorEmail: emailNormalized,
        action: "UNAUTHORIZED_ADMIN_ATTEMPT",
        entityType: "Security",
        ipAddress: ip,
      }).catch(() => {});

      return NextResponse.json(
        {
          success: false,
          error: "Access restricted to the authorized administrator.",
        },
        { status: 403 }
      );
    }

    // Ensure Saadredot@gmail.com owner record exists in DB
    const user = await ensureAdminOwnerAccount();

    if (user.lockoutUntil && user.lockoutUntil > new Date()) {
      const waitMin = Math.max(
        1,
        Math.ceil((user.lockoutUntil.getTime() - Date.now()) / 60000)
      );
      return NextResponse.json(
        {
          success: false,
          error: `Account temporarily locked due to failed attempts. Try again in ${waitMin} minute(s).`,
        },
        { status: 429 }
      );
    }

    // MODE 1: Request 6-digit Email OTP to Saadredot@gmail.com
    if (data.mode === "request_otp") {
      const code = String(crypto.randomInt(100000, 999999));
      const codeHash = hashOtp(code);
      const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

      await prisma.adminLoginOtp.updateMany({
        where: { email: emailNormalized, used: false },
        data: { used: true },
      });

      await prisma.adminLoginOtp.create({
        data: {
          email: emailNormalized,
          codeHash,
          expiresAt,
          ipAddress: ip,
        },
      });

      await sendAdminOtpEmail(user.email, code);

      await logAuditEvent({
        userId: user.id,
        actorEmail: user.email,
        action: "ADMIN_OTP_SENT",
        entityType: "User",
        entityId: user.id,
        ipAddress: ip,
      });

      return NextResponse.json({
        success: true,
        otpSent: true,
        message: "A 6-digit security code has been sent to the registered administrator email.",
      });
    }

    // MODE 2: Verify 6-digit Email OTP
    if (data.mode === "verify_otp") {
      const codeHash = hashOtp(data.code);
      const validOtp = await prisma.adminLoginOtp.findFirst({
        where: {
          email: emailNormalized,
          codeHash,
          used: false,
          expiresAt: { gt: new Date() },
        },
        orderBy: { createdAt: "desc" },
      });

      if (!validOtp) {
        const attempts = user.failedLoginAttempts + 1;
        const lockout = attempts >= 5 ? new Date(Date.now() + 15 * 60 * 1000) : null;
        await prisma.user.update({
          where: { id: user.id },
          data: { failedLoginAttempts: attempts, lockoutUntil: lockout },
        });

        return NextResponse.json(
          { success: false, error: "Invalid or expired 6-digit verification code." },
          { status: 401 }
        );
      }

      await prisma.adminLoginOtp.update({
        where: { id: validOtp.id },
        data: { used: true },
      });

      await prisma.user.update({
        where: { id: user.id },
        data: { failedLoginAttempts: 0, lockoutUntil: null },
      });

      await createSession(user.id);

      await logAuditEvent({
        userId: user.id,
        actorEmail: user.email,
        action: "ADMIN_LOGIN_OTP_SUCCESS",
        entityType: "User",
        entityId: user.id,
        ipAddress: ip,
      });

      return NextResponse.json({
        success: true,
        user: {
          id: user.id,
          name: user.name,
          role: user.role,
        },
      });
    }

    // MODE 3: Password Authentication
    if (!user.passwordHash) {
      return NextResponse.json(
        { success: false, error: "Password not set. Please use Email Security Code." },
        { status: 401 }
      );
    }

    const isValid = await verifyPassword(data.password, user.passwordHash);
    if (!isValid) {
      const attempts = user.failedLoginAttempts + 1;
      const lockout = attempts >= 5 ? new Date(Date.now() + 15 * 60 * 1000) : null;

      await prisma.user.update({
        where: { id: user.id },
        data: {
          failedLoginAttempts: attempts,
          lockoutUntil: lockout,
        },
      });

      await logAuditEvent({
        userId: user.id,
        actorEmail: user.email,
        action: "ADMIN_LOGIN_FAILED",
        entityType: "User",
        entityId: user.id,
        ipAddress: ip,
      });

      return NextResponse.json(
        {
          success: false,
          error: `Invalid password (${Math.max(0, 5 - attempts)} attempt(s) remaining before lockout).`,
        },
        { status: 401 }
      );
    }

    await prisma.user.update({
      where: { id: user.id },
      data: {
        failedLoginAttempts: 0,
        lockoutUntil: null,
      },
    });

    await createSession(user.id);

    await logAuditEvent({
      userId: user.id,
      actorEmail: user.email,
      action: "ADMIN_LOGIN_SUCCESS",
      entityType: "User",
      entityId: user.id,
      ipAddress: ip,
    });

    return NextResponse.json({
      success: true,
      user: {
        id: user.id,
        name: user.name,
        role: user.role,
      },
    });
  } catch (error) {
    console.error("Admin auth login error:", error);
    return NextResponse.json({ success: false, error: "Internal server error" }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const admin = await requireAuth(["OWNER", "ADMIN"]);
    const { newPassword, name } = await request.json();

    const updateData: { passwordHash?: string; name?: string } = {};
    if (newPassword && typeof newPassword === "string" && newPassword.length >= 8) {
      updateData.passwordHash = await hashPassword(newPassword);
    }
    if (name && typeof name === "string") {
      updateData.name = name.trim();
    }

    await prisma.user.update({
      where: { id: admin.id },
      data: updateData,
    });

    await logAuditEvent({
      userId: admin.id,
      actorEmail: admin.email,
      action: "ADMIN_CREDENTIALS_UPDATED",
      entityType: "User",
      entityId: admin.id,
    });

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }
}

export async function DELETE() {
  const session = await getSession();
  if (session?.user) {
    await logAuditEvent({
      userId: session.user.id,
      actorEmail: session.user.email,
      action: "ADMIN_LOGOUT",
      entityType: "User",
      entityId: session.user.id,
    });
  }
  await destroySession();
  return NextResponse.json({ success: true });
}

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ authenticated: false, user: null });
  }
  return NextResponse.json({
    authenticated: true,
    user: {
      id: session.user.id,
      name: session.user.name,
      role: session.user.role,
    },
  });
}
