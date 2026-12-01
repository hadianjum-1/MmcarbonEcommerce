import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { verifyAdminJwt } from "./lib/jwt";

const SESSION_COOKIE_NAME = "mm_session_token";
const JWT_COOKIE_NAME = "mm_admin_jwt";

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const isAdminPage =
    pathname.startsWith("/admin/dashboard") || pathname.startsWith("/admin/categories");
  const isAdminApi = pathname.startsWith("/api/admin");

  if (!isAdminPage && !isAdminApi) {
    return NextResponse.next();
  }

  const sessionToken = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const jwtToken = request.cookies.get(JWT_COOKIE_NAME)?.value;
  const allowedEmail = (process.env.ADMIN_EMAIL || "saadredot@gmail.com").toLowerCase().trim();

  if (!sessionToken || !jwtToken) {
    if (isAdminApi) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.redirect(new URL("/admin/login", request.url));
  }

  const payload = await verifyAdminJwt(jwtToken);
  if (
    !payload ||
    payload.sid !== sessionToken ||
    payload.email.toLowerCase().trim() !== allowedEmail
  ) {
    if (isAdminApi) {
      return NextResponse.json({ success: false, error: "Invalid or expired admin token" }, { status: 401 });
    }
    const res = NextResponse.redirect(new URL("/admin/login", request.url));
    res.cookies.delete(SESSION_COOKIE_NAME);
    res.cookies.delete(JWT_COOKIE_NAME);
    return res;
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/admin/dashboard/:path*",
    "/admin/categories",
    "/admin/categories/:path*",
    "/api/admin/:path*",
  ],
};
