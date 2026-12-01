import prisma from "@/lib/prisma";

interface SqlExecutor {
  $executeRaw: typeof prisma.$executeRaw;
  $queryRaw: typeof prisma.$queryRaw;
}

export async function setProductShippingRate(
  productId: string,
  shippingRate: number,
  db: SqlExecutor = prisma
): Promise<void> {
  const safeRate = Number.isFinite(shippingRate) ? Math.max(0, shippingRate) : 0;
  await db.$executeRaw`UPDATE "Product" SET "shippingRate" = ${safeRate} WHERE "id" = ${productId}`;
}

export async function getShippingRatesMap(
  productIds: string[],
  db: SqlExecutor = prisma
): Promise<Record<string, number>> {
  if (productIds.length === 0) return {};
  try {
    const rows = await db.$queryRaw<Array<{ id: string; shippingRate: string | number | null }>>`
      SELECT "id", "shippingRate" FROM "Product"
    `;
    const map: Record<string, number> = {};
    for (const row of rows) {
      if (productIds.includes(row.id)) {
        map[row.id] = Math.max(0, Number(row.shippingRate ?? 0));
      }
    }
    return map;
  } catch {
    return {};
  }
}
