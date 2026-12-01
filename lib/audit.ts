import prisma from "./prisma";

interface AuditLogOptions {
  userId?: string;
  actorEmail: string;
  action: string;
  entityType: string;
  entityId?: string;
  metadata?: Record<string, any>;
  ipAddress?: string;
}

export async function logAuditEvent(options: AuditLogOptions) {
  try {
    await prisma.auditLog.create({
      data: {
        userId: options.userId,
        actorEmail: options.actorEmail,
        action: options.action,
        entityType: options.entityType,
        entityId: options.entityId,
        metadata: options.metadata ? (options.metadata as any) : undefined,
        ipAddress: options.ipAddress,
      },
    });
  } catch (error) {
    console.error("Failed to write audit log:", error);
  }
}
