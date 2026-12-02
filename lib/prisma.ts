import fs from "node:fs";
import path from "node:path";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const PRISMA_SCHEMA_REVISION = "2026-12-02-pg-warm-pool-tx25s-v12";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
  prismaConnectionString: string | undefined;
  prismaSchemaRevision: string | undefined;
};

export function normalizePgConnectionString(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) return "";
  try {
    const parsed = new URL(trimmed);
    const sslmode = parsed.searchParams.get("sslmode");
    if (
      !parsed.searchParams.has("uselibpqcompat") &&
      (sslmode === "prefer" || sslmode === "require" || sslmode === "verify-ca")
    ) {
      parsed.searchParams.set("sslmode", "verify-full");
    }
    return parsed.toString();
  } catch {
    return trimmed.replace(
      /([?&])sslmode=(prefer|require|verify-ca)(?=&|$)/g,
      "$1sslmode=verify-full"
    );
  }
}

function resolveDatabaseUrl(): string {
  if (process.env.DATABASE_URL) {
    return normalizePgConnectionString(process.env.DATABASE_URL);
  }
  try {
    const envLocalPath = path.join(process.cwd(), ".env.local");
    if (fs.existsSync(envLocalPath)) {
      for (const line of fs.readFileSync(envLocalPath, "utf8").split(/\r?\n/)) {
        const match = line.match(/^DATABASE_URL\s*=\s*(.*)$/);
        if (match) {
          return normalizePgConnectionString(
            match[1].trim().replace(/^["']|["']$/g, "")
          );
        }
      }
    }
  } catch {
    // ignore
  }
  return "";
}

export function isTransientConnectionError(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const e = err as { code?: string; message?: string };
  const code = e.code || "";
  const msg = (e.message || "").toLowerCase();
  if (["P1001", "P1002", "P1008", "P1017", "ETIMEDOUT", "ECONNRESET"].includes(code)) {
    return true;
  }
  return (
    msg.includes("server has closed the connection") ||
    msg.includes("connection terminated") ||
    msg.includes("connection closed") ||
    msg.includes("authentication timed out") ||
    msg.includes("timeout exceeded when trying to connect") ||
    msg.includes("08p01") ||
    msg.includes("57p01") ||
    msg.includes("econnreset") ||
    msg.includes("etimedout") ||
    msg.includes("socket hang up")
  );
}

function getPrismaClient(): PrismaClient {
  const connectionString = resolveDatabaseUrl();

  if (
    globalForPrisma.prisma &&
    globalForPrisma.prismaConnectionString === connectionString &&
    globalForPrisma.prismaSchemaRevision === PRISMA_SCHEMA_REVISION
  ) {
    return globalForPrisma.prisma;
  }

  if (globalForPrisma.prisma) {
    globalForPrisma.prisma.$disconnect().catch(() => {});
  }

  // Cold handshakes are slow on some networks, so keep sockets warm for a long
  // time and allow a generous (single) connect attempt instead of stacked retries.
  const adapter = new PrismaPg({
    connectionString,
    max: 5,
    idleTimeoutMillis: 600_000,
    connectionTimeoutMillis: 30_000,
    keepAlive: true,
    keepAliveInitialDelayMillis: 5_000,
  });

  const client = new PrismaClient({
    adapter,
    transactionOptions: {
      maxWait: 10_000,
      timeout: 25_000,
    },
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

  globalForPrisma.prisma = client;
  globalForPrisma.prismaConnectionString = connectionString;
  globalForPrisma.prismaSchemaRevision = PRISMA_SCHEMA_REVISION;
  return client;
}

// Lazy proxy: client is created on first use; a single retry only.
export const prisma = new Proxy({} as PrismaClient, {
  get(_t, prop) {
    const client = getPrismaClient();
    const value = Reflect.get(client, prop, client);
    return typeof value === "function" ? value.bind(client) : value;
  },
});

export default prisma;
