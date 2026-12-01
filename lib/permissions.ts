import { Role } from "@prisma/client";

export const ROLE_HIERARCHY: Record<Role, number> = {
  OWNER: 5,
  ADMIN: 4,
  MANAGER: 3,
  STAFF: 2,
  CUSTOMER: 1,
};

export function hasPermission(userRole: Role, requiredRole: Role): boolean {
  return ROLE_HIERARCHY[userRole] >= ROLE_HIERARCHY[requiredRole];
}

export function canManageStaff(role: Role): boolean {
  return role === "OWNER";
}

export function canManageSettings(role: Role): boolean {
  return role === "OWNER" || role === "ADMIN";
}

export function canViewAuditLogs(role: Role): boolean {
  return role === "OWNER" || role === "ADMIN";
}

export function canManagePayments(role: Role): boolean {
  return role === "OWNER" || role === "ADMIN";
}
