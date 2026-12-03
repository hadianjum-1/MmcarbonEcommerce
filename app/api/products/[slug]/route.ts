import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getShippingRatesMap } from "@/lib/shipping-rate";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const product = await prisma.product.findUnique({
      where: { slug },
      include: {
        images: {
          orderBy: { displayOrder: "asc" },
        },
        categories: {
          include: { category: true },
        },
        fitments: {
          include: {
            model: {
              include: { make: true },
            },
            year: true,
            trim: true,
          },
        },
        customizationOptions: {
          where: { isActive: true },
          orderBy: { displayOrder: "asc" },
          include: {
            choices: {
              where: { isActive: true },
              orderBy: { displayOrder: "asc" },
            },
          },
        },
        reviews: {
          where: { status: "APPROVED" },
          orderBy: { createdAt: "desc" },
        },
      },
    });

    if (!product || product.status !== "PUBLISHED") {
      return NextResponse.json({ success: false, error: "Product not found" }, { status: 404 });
    }

    const avgRating =
      product.reviews.length > 0
        ? (product.reviews.reduce((acc, r) => acc + r.rating, 0) / product.reviews.length).toFixed(1)
        : null;

    const ratingBreakdown: Record<number, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    for (const r of product.reviews) {
      const clamped = Math.min(5, Math.max(1, Math.round(r.rating)));
      ratingBreakdown[clamped] = (ratingBreakdown[clamped] || 0) + 1;
    }

    // Fetch up to 4 related published products (same category first, then fallback)
    const categoryIds = product.categories.map((c) => c.categoryId);
    let rawRelated = await prisma.product.findMany({
      where: {
        status: "PUBLISHED",
        id: { not: product.id },
        ...(categoryIds.length > 0
          ? { categories: { some: { categoryId: { in: categoryIds } } } }
          : {}),
      },
      orderBy: [{ isBestSeller: "desc" }, { createdAt: "desc" }],
      take: 4,
      include: {
        images: { orderBy: { displayOrder: "asc" } },
        reviews: {
          where: { status: "APPROVED" },
          select: { rating: true },
        },
      },
    });

    if (rawRelated.length < 4) {
      const excludeIds = [product.id, ...rawRelated.map((r) => r.id)];
      const extra = await prisma.product.findMany({
        where: {
          status: "PUBLISHED",
          id: { notIn: excludeIds },
        },
        orderBy: [{ isBestSeller: "desc" }, { createdAt: "desc" }],
        take: 4 - rawRelated.length,
        include: {
          images: { orderBy: { displayOrder: "asc" } },
          reviews: {
            where: { status: "APPROVED" },
            select: { rating: true },
          },
        },
      });
      rawRelated = [...rawRelated, ...extra];
    }

    const allIds = [product.id, ...rawRelated.map((r) => r.id)];
    const shipMap = await getShippingRatesMap(allIds);

    const relatedProducts = rawRelated.map((rp) => ({
      id: rp.id,
      name: rp.name,
      slug: rp.slug,
      sku: rp.sku,
      shortDescription: rp.shortDescription,
      basePrice: Number(rp.basePrice),
      salePrice: rp.salePrice ? Number(rp.salePrice) : null,
      shippingRate:
        shipMap[rp.id] !== undefined
          ? shipMap[rp.id]
          : Number((rp as { shippingRate?: unknown }).shippingRate || 0),
      stockQuantity: rp.stockQuantity,
      isBestSeller: rp.isBestSeller,
      primaryImage: rp.images.find((i) => i.isPrimary) || rp.images[0] || null,
      images: rp.images,
      rating:
        rp.reviews.length > 0
          ? (rp.reviews.reduce((sum, r) => sum + r.rating, 0) / rp.reviews.length).toFixed(1)
          : null,
      reviewCount: rp.reviews.length,
    }));

    return NextResponse.json({
      success: true,
      product: {
        ...product,
        basePrice: Number(product.basePrice),
        salePrice: product.salePrice ? Number(product.salePrice) : null,
        shippingRate:
          shipMap[product.id] !== undefined
            ? shipMap[product.id]
            : Number((product as { shippingRate?: unknown }).shippingRate || 0),
        rating: avgRating,
        reviewCount: product.reviews.length,
        ratingBreakdown,
      },
      relatedProducts,
    });
  } catch (error: unknown) {
    console.error("Fetch product by slug error:", error);
    return NextResponse.json({ success: false, error: "Internal server error" }, { status: 500 });
  }
}
