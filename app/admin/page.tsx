import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function AdminIndexPage() {
  const session = await getSession();
  const allowedRoles = ["OWNER", "ADMIN", "MANAGER", "STAFF"];

  if (session?.user && allowedRoles.includes(session.user.role)) {
    redirect("/admin/dashboard");
  }

  redirect("/admin/login");
}
