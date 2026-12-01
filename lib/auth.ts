import { cookies } from "next/headers";
import crypto from "crypto";
import bcrypt from "bcryptjs";
import prisma from "./prisma";
import { Role } from "@prisma/client";
import { signAdminJwt, verifyAdminJwt } from "./jwt";

export const SESSION_COOKIE_NAME = "mm_session_token";
export const JWT_COOKIE_NAME = "mm_admin_jwt";
const SESSION_DURATION_DAYS = 7;

export function getAllowedAdminEmail(): string {
  return (process.env.ADMIN_EMAIL || "saadredot@gmail.com").toLowerCase().trim();
}

export function isAllowedAdminEmail(email: string): boolean {
  return email.toLowerCase().trim() === getAllowedAdminEmail();
}

export async function hashPassword(password: string): Promise<string> {
  const salt = await bcrypt.genSalt(12);
  return bcrypt.hash(password, salt);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export async function ensureAdminOwnerAccount() {
  const adminEmail = getAllowedAdminEmail();
  const existing = await prisma.user.findUnique({
    where: { email: adminEmail },
  });

  if (existing) {
    if (existing.role !== Role.OWNER) {
      return prisma.user.update({
        where: { id: existing.id },
        data: { role: Role.OWNER },
      });
    }
    return existing;
  }

  const defaultPass = process.env.INITIAL_OWNER_PASSWORD || "MMCarbonAdmin@2026";
  const passwordHash = await hashPassword(defaultPass);

  return prisma.user.create({
    data: {
      name: process.env.INITIAL_OWNER_NAME || "Saad",
      email: adminEmail,
      passwordHash,
      role: Role.OWNER,
    },
  });
}

export async function createSession(userId: string) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user || !isAllowedAdminEmail(user.email)) {
    throw new Error("FORBIDDEN");
  }

  const sessionToken = crypto.randomBytes(32).toString("hex");
  const expiresInSeconds = SESSION_DURATION_DAYS * 24 * 60 * 60;
  const expires = new Date(Date.now() + expiresInSeconds * 1000);

  await prisma.session.create({
    data: {
      sessionToken,
      userId,
      expires,
    },
  });

  const jwtToken = await signAdminJwt(
    {
      sub: user.id,
      email: user.email.toLowerCase(),
      role: user.role,
      sid: sessionToken,
    },
    expiresInSeconds
  );

  const cookieStore = await cookies();
  const cookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    expires,
  };

  cookieStore.set(SESSION_COOKIE_NAME, sessionToken, cookieOptions);
  cookieStore.set(JWT_COOKIE_NAME, jwtToken, cookieOptions);

  return { sessionToken, jwtToken };
}

export async function getSession() {
  try {
    const cookieStore = await cookies();
    const sessionToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    const jwtToken = cookieStore.get(JWT_COOKIE_NAME)?.value;

    if (!sessionToken || !jwtToken) return null;

    // 1. Verify cryptographic HS256 JWT signature & binding to sessionToken
    const jwtPayload = await verifyAdminJwt(jwtToken);
    if (!jwtPayload) return null;
    if (jwtPayload.sid !== sessionToken) return null;
    if (!isAllowedAdminEmail(jwtPayload.email)) return null;

    // 2. Verify live server-side PostgreSQL session
    const session = await prisma.session.findUnique({
      where: { sessionToken },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
            phone: true,
          },
        },
      },
    });

    if (!session || session.expires < new Date() || session.user.id !== jwtPayload.sub) {
      if (session) {
        await prisma.session.delete({ where: { id: session.id } }).catch(() => {});
      }
      return null;
    }

    if (!isAllowedAdminEmail(session.user.email)) {
      return null;
    }

    return session;
  } catch (error) {
    console.error("getSession error:", error);
    return null;
  }
}

export async function destroySession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  if (token) {
    await prisma.session.delete({ where: { sessionToken: token } }).catch(() => {});
  }
  cookieStore.delete(SESSION_COOKIE_NAME);
  cookieStore.delete(JWT_COOKIE_NAME);
}

export async function requireAuth(allowedRoles?: Role[]) {
  const session = await getSession();
  if (!session || !session.user) {
    throw new Error("UNAUTHORIZED");
  }

  if (!isAllowedAdminEmail(session.user.email)) {
    throw new Error("FORBIDDEN");
  }

  if (allowedRoles && allowedRoles.length > 0) {
    if (!allowedRoles.includes(session.user.role)) {
      throw new Error("FORBIDDEN");
    }
  }

  return session.user;
}
