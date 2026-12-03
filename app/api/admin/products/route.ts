import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { logAuditEvent } from "@/lib/audit";
import { getShippingRatesMap, setProductShippingRate } from "@/lib/shipping-rate";
import { z } from "zod";
import { invalidateCache } from "@/lib/cache";

const imageInputSchema = z.object({
  url: z.string().min(1),
  publicId: z.string().nullable().optional(),
  alt: z.string().nullable().optional(),
  isPrimary: z.boolean().optional(),
  displayOrder: z.number().int().optional(),
});

const choiceInputSchema = z.object({
  name: z.string().min(1),
  additionalPrice: z.number().min(0).default(0),
  colorHex: z.string().nullable().optional(),
});

const optionGroupSchema = z.object({
  name: z.string().min(1),
  isRequired: z.boolean().default(true),
  choices: z.array(choiceInputSchema).min(1),
});

const createProductSchema = z.object({
  name: z.string().min(2),
  slug: z.string().min(2),
  sku: z.string().min(2),
  basePrice: z.number().positive(),
  salePrice: z.number().positive().optional().nullable(),
  costPrice: z.number().min(0).optional().nullable(),
  shippingRate: z.number().min(0).default(0),
  stockQuantity: z.number().int().min(0),
  shortDescription: z.string().optional().nullable(),
  description: z.string().min(5),
  status: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED", "OUT_OF_STOCK"]).default("PUBLISHED"),
  isFeatured: z.boolean().default(false),
  isBestSeller: z.boolean().default(false),
  isCustomizable: z.boolean().default(true),
  specifications: z.record(z.string(), z.string()).optional().nullable(),
  categoryIds: z.array(z.string()).optional(),
  images: z.array(imageInputSchema).optional(),
  customizationOptions: z.array(optionGroupSchema).optional(),
});

function normalizeImages(
  images: Array<z.infer<typeof imageInputSchema>>,
  productName: string
) {
  if (images.length === 0) return [];
  const hasPrimary = images.some((i) => i.isPrimary);
  return images.map((img, idx) => ({
    url: img.url.trim(),
    publicId: img.publicId || null,
    alt: img.alt?.trim() || `${productName} - View ${idx + 1}`,
    isPrimary: hasPrimary ? Boolean(img.isPrimary) : idx === 0,
    displayOrder: idx,
  }));
}

export async function GET() {
  try {
    await requireAuth(["OWNER", "ADMIN", "MANAGER", "STAFF"]);
    const [products, categories] = await Promise.all([
      prisma.product.findMany({
        orderBy: { createdAt: "desc" },
        include: {
          images: {
            orderBy: { displayOrder: "asc" },
          },
          categories: {
            include: { category: true },
          },
          customizationOptions: {
            orderBy: { displayOrder: "asc" },
            include: {
              choices: { orderBy: { displayOrder: "asc" } },
            },
          },
          fitments: {
            include: { model: { include: { make: true } }, year: true },
          },
          _count: {
            select: { orderItems: true, reviews: true },
          },
        },
      }),
      prisma.category.findMany({
        orderBy: { displayOrder: "asc" },
      }),
    ]);

    const shipMap = await getShippingRatesMap(products.map((p) => p.id));
    const hydratedProducts = products.map((p) => ({
      ...p,
      shippingRate:
        shipMap[p.id] !== undefined ? shipMap[p.id] : Number((p as { shippingRate?: unknown }).shippingRate || 0),
    }));

    return NextResponse.json({ success: true, products: hydratedProducts, categories });
  } catch (error: unknown) {
    if (
      error instanceof Error &&
      (error.message === "UNAUTHORIZED" || error.message === "FORBIDDEN")
    ) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json(
      { success: false, error: "Failed to fetch products" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  invalidateCache("categories:");
  try {
    const user = await requireAuth(["OWNER", "ADMIN", "MANAGER"]);
    const body = await request.json();
    const parsed = createProductSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: "Please check all required product fields." },
        { status: 400 }
      );
    }

    const {
      name,
      slug,
      sku,
      basePrice,
      salePrice,
      costPrice,
      shippingRate,
      stockQuantity,
      shortDescription,
      description,
      status,
      isFeatured,
      isBestSeller,
      isCustomizable,
      specifications,
      categoryIds,
      images,
      customizationOptions,
    } = parsed.data;

    const normalizedImgs = normalizeImages(images || [], name);

    const product = await prisma.product.create({
      data: {
        name: name.trim(),
        slug: slug.trim().toLowerCase(),
        sku: sku.trim().toUpperCase(),
        basePrice,
        salePrice: salePrice || null,
        costPrice: costPrice ?? null,
        stockQuantity,
        shortDescription: shortDescription || null,
        description,
        status,
        isFeatured,
        isBestSeller,
        isCustomizable,
        specifications: specifications ? (specifications as object) : undefined,
        ...(normalizedImgs.length > 0
          ? {
              images: {
                create: normalizedImgs,
              },
            }
          : {}),
        ...(categoryIds && categoryIds.length > 0
          ? {
              categories: {
                create: categoryIds.map((categoryId) => ({ categoryId })),
              },
            }
          : {}),
        ...(customizationOptions && customizationOptions.length > 0
          ? {
              customizationOptions: {
                create: customizationOptions.map((opt, optIdx) => ({
                  name: opt.name,
                  isRequired: opt.isRequired,
                  displayOrder: optIdx,
                  choices: {
                    create: opt.choices.map((ch, chIdx) => ({
                      name: ch.name,
                      additionalPrice: ch.additionalPrice,
                      colorHex: ch.colorHex || null,
                      displayOrder: chIdx,
                    })),
                  },
                })),
              },
            }
          : {}),
      },
      include: {
        images: { orderBy: { displayOrder: "asc" } },
        categories: { include: { category: true } },
        customizationOptions: { include: { choices: true } },
      },
    });

    await setProductShippingRate(product.id, Number(shippingRate ?? 0));

    await prisma.inventoryLog.create({
      data: {
        productId: product.id,
        change: stockQuantity,
        balance: stockQuantity,
        reason: "Initial stock on product creation",
        performedBy: user.email,
      },
    });

    await logAuditEvent({
      userId: user.id,
      actorEmail: user.email,
      action: "CREATE_PRODUCT",
      entityType: "Product",
      entityId: product.id,
      metadata: { sku, name, imageCount: normalizedImgs.length },
    });

    return NextResponse.json({
      success: true,
      product: { ...product, shippingRate: Number(shippingRate ?? 0) },
    });
  } catch (error: unknown) {
    console.error("Create product error:", error);
    const message = error instanceof Error ? error.message : "Failed to create product";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  invalidateCache("categories:");
  try {
    const user = await requireAuth(["OWNER", "ADMIN", "MANAGER"]);
    const body = await request.json();
    const {
      id,
      ids,
      name,
      slug,
      sku,
      basePrice,
      salePrice,
      costPrice,
      shippingRate,
      stockQuantity,
      status,
      shortDescription,
      description,
      isFeatured,
      isBestSeller,
      isCustomizable,
      specifications,
      categoryIds,
      images,
      customizationOptions,
    } = body;

    // Bulk status update support
    if (Array.isArray(ids) && ids.length > 0 && status) {
      await prisma.product.updateMany({
        where: { id: { in: ids } },
        data: { status },
      });
      await logAuditEvent({
        userId: user.id,
        actorEmail: user.email,
        action: "BULK_UPDATE_PRODUCTS",
        entityType: "Product",
        metadata: { count: ids.length, status },
      });
      return NextResponse.json({ success: true });
    }

    if (!id) {
      return NextResponse.json({ success: false, error: "Missing product ID" }, { status: 400 });
    }

    const existing = await prisma.product.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ success: false, error: "Product not found" }, { status: 404 });
    }

    const normalizedImgs = Array.isArray(images)
      ? normalizeImages(images, name || existing.name)
      : null;

    const updated = await prisma.$transaction(
      async (tx) => {
        // 1. Delete replaced child records in parallel to minimize round-trips
        const deleteOps: Array<Promise<unknown>> = [];
        if (Array.isArray(images)) {
          deleteOps.push(tx.productImage.deleteMany({ where: { productId: id } }));
        }
        if (Array.isArray(categoryIds)) {
          deleteOps.push(tx.productCategory.deleteMany({ where: { productId: id } }));
        }
        if (Array.isArray(customizationOptions)) {
          deleteOps.push(tx.customizationOption.deleteMany({ where: { productId: id } }));
        }
        if (deleteOps.length > 0) {
          await Promise.all(deleteOps);
        }

        // 2. Recreate images, categories, and customization options in parallel
        const createOps: Array<Promise<unknown>> = [];
        if (normalizedImgs && normalizedImgs.length > 0) {
          createOps.push(
            tx.productImage.createMany({
              data: normalizedImgs.map((img) => ({ ...img, productId: id })),
            })
          );
        }
        if (Array.isArray(categoryIds) && categoryIds.length > 0) {
          createOps.push(
            tx.productCategory.createMany({
              data: categoryIds.map((categoryId: string) => ({
                productId: id,
                categoryId,
              })),
            })
          );
        }
        if (Array.isArray(customizationOptions)) {
          for (let i = 0; i < customizationOptions.length; i++) {
            const opt = customizationOptions[i];
            if (!opt.name || !Array.isArray(opt.choices) || opt.choices.length === 0) continue;
            createOps.push(
              tx.customizationOption.create({
                data: {
                  productId: id,
                  name: opt.name,
                  isRequired: opt.isRequired ?? true,
                  displayOrder: i,
                  choices: {
                    create: opt.choices.map(
                      (
                        ch: { name: string; additionalPrice?: number; colorHex?: string | null },
                        chIdx: number
                      ) => ({
                        name: ch.name,
                        additionalPrice: Number(ch.additionalPrice || 0),
                        colorHex: ch.colorHex || null,
                        displayOrder: chIdx,
                      })
                    ),
                  },
                },
              })
            );
          }
        }
        if (createOps.length > 0) {
          await Promise.all(createOps);
        }

        // 3. Update core product fields (including shippingRate) & log inventory change
        const nextShip =
          shippingRate !== undefined
            ? shippingRate === null || shippingRate === ""
              ? 0
              : Math.max(0, Number(shippingRate))
            : undefined;

        const [prod] = await Promise.all([
          tx.product.update({
            where: { id },
            data: {
              ...(name !== undefined ? { name: String(name).trim() } : {}),
              ...(slug !== undefined ? { slug: String(slug).trim().toLowerCase() } : {}),
              ...(sku !== undefined ? { sku: String(sku).trim().toUpperCase() } : {}),
              ...(basePrice !== undefined ? { basePrice: Number(basePrice) } : {}),
              ...(salePrice !== undefined
                ? { salePrice: salePrice === null || salePrice === "" ? null : Number(salePrice) }
                : {}),
              ...(costPrice !== undefined
                ? { costPrice: costPrice === null || costPrice === "" ? null : Number(costPrice) }
                : {}),
              ...(nextShip !== undefined ? { shippingRate: nextShip } : {}),
              ...(stockQuantity !== undefined ? { stockQuantity: Number(stockQuantity) } : {}),
              ...(status !== undefined ? { status } : {}),
              ...(shortDescription !== undefined ? { shortDescription } : {}),
              ...(description !== undefined ? { description } : {}),
              ...(isFeatured !== undefined ? { isFeatured: Boolean(isFeatured) } : {}),
              ...(isBestSeller !== undefined ? { isBestSeller: Boolean(isBestSeller) } : {}),
              ...(isCustomizable !== undefined ? { isCustomizable: Boolean(isCustomizable) } : {}),
              ...(specifications !== undefined ? { specifications: specifications as object } : {}),
            },
            include: {
              images: { orderBy: { displayOrder: "asc" } },
              categories: { include: { category: true } },
              customizationOptions: { include: { choices: true } },
            },
          }),
          ...(stockQuantity !== undefined && Number(stockQuantity) !== existing.stockQuantity
            ? [
                tx.inventoryLog.create({
                  data: {
                    productId: id,
                    change: Number(stockQuantity) - existing.stockQuantity,
                    balance: Number(stockQuantity),
                    reason: "Admin inventory adjustment",
                    performedBy: user.email,
                  },
                }),
              ]
            : []),
        ]);

        return prod;
      },
      { maxWait: 10_000, timeout: 30_000 }
    );

    await logAuditEvent({
      userId: user.id,
      actorEmail: user.email,
      action: "UPDATE_PRODUCT",
      entityType: "Product",
      entityId: id,
      metadata: {
        stockQuantity,
        status,
        basePrice,
        imageCount: Array.isArray(images) ? images.length : undefined,
      },
    });

    const updatedShipMap = await getShippingRatesMap([id]);
    return NextResponse.json({
      success: true,
      product: {
        ...updated,
        shippingRate: updatedShipMap[id] ?? 0,
      },
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to update product";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  invalidateCache("categories:");
  try {
    const user = await requireAuth(["OWNER", "ADMIN"]);
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    const idsParam = searchParams.get("ids");

    if (idsParam) {
      const ids = idsParam.split(",").filter(Boolean);
      await prisma.product.deleteMany({ where: { id: { in: ids } } });
      await logAuditEvent({
        userId: user.id,
        actorEmail: user.email,
        action: "BULK_DELETE_PRODUCTS",
        entityType: "Product",
        metadata: { count: ids.length },
      });
      return NextResponse.json({ success: true });
    }

    if (!id) {
      return NextResponse.json({ success: false, error: "Missing product ID" }, { status: 400 });
    }

    await prisma.product.delete({ where: { id } });

    await logAuditEvent({
      userId: user.id,
      actorEmail: user.email,
      action: "DELETE_PRODUCT",
      entityType: "Product",
      entityId: id,
    });

    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to delete product";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
