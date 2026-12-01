import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getShippingRatesMap } from "@/lib/shipping-rate";
import { Prisma, ProductStatus } from "@prisma/client";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const categorySlug = searchParams.get("category");
    const make = searchParams.get("make");
    const model = searchParams.get("model");
    const year = searchParams.get("year");
    const trim = searchParams.get("trim");
    const featured = searchParams.get("featured");
    const bestSeller = searchParams.get("bestSeller");
    const search = searchParams.get("search");
    const sort = searchParams.get("sort");
    const minPriceRaw = searchParams.get("minPrice");
    const maxPriceRaw = searchParams.get("maxPrice");
    const limitRaw = searchParams.get("limit");

    const where: Prisma.ProductWhereInput = {
      status: ProductStatus.PUBLISHED,
    };

    if (featured === "true") {
      where.isFeatured = true;
    }

    if (bestSeller === "true") {
      where.isBestSeller = true;
    }

    if (search) {
      where.OR = [
        { name: { contains: search, mode: "insensitive" } },
        { description: { contains: search, mode: "insensitive" } },
        { sku: { contains: search, mode: "insensitive" } },
      ];
    }

    if (categorySlug) {
      const targetCat = await prisma.category.findFirst({
        where: { slug: categorySlug.toLowerCase().trim(), isActive: true },
        include: {
          children: { where: { isActive: true }, select: { id: true } },
        },
      });
      if (!targetCat) {
        return NextResponse.json({ success: true, products: [] });
      }
      const catIds = [targetCat.id, ...targetCat.children.map((c) => c.id)];
      where.categories = {
        some: {
          categoryId: { in: catIds },
        },
      };
    }

    const minPrice = minPriceRaw !== null && minPriceRaw !== "" ? Number(minPriceRaw) : null;
    const maxPrice = maxPriceRaw !== null && maxPriceRaw !== "" ? Number(maxPriceRaw) : null;
    if (
      (minPrice !== null && !Number.isNaN(minPrice)) ||
      (maxPrice !== null && !Number.isNaN(maxPrice))
    ) {
      where.basePrice = {
        ...(minPrice !== null && !Number.isNaN(minPrice) ? { gte: minPrice } : {}),
        ...(maxPrice !== null && !Number.isNaN(maxPrice) ? { lte: maxPrice } : {}),
      };
    }

    if (make || model || year || trim) {
      const parsedYear = year ? parseInt(year, 10) : null;
      const andClauses: Prisma.VehicleFitmentWhereInput[] = [];

      if (make || model) {
        andClauses.push({
          model: {
            ...(model ? { name: { contains: model, mode: "insensitive" } } : {}),
            ...(make ? { make: { name: { contains: make, mode: "insensitive" } } } : {}),
          },
        });
      }

      if (parsedYear && !Number.isNaN(parsedYear)) {
        andClauses.push({
          OR: [{ yearId: null }, { year: { year: parsedYear } }],
        });
      }

      if (trim && trim.trim() !== "") {
        const qTrim = trim.trim();
        andClauses.push({
          OR: [
            { generation: { contains: qTrim, mode: "insensitive" } },
            { trim: { name: { contains: qTrim, mode: "insensitive" } } },
          ],
        });
      }

      where.fitments = {
        some: andClauses.length > 0 ? { AND: andClauses } : {},
      };
    }

    let orderBy: Prisma.ProductOrderByWithRelationInput = { createdAt: "desc" };
    if (sort === "price-asc") orderBy = { basePrice: "asc" };
    if (sort === "price-desc") orderBy = { basePrice: "desc" };
    if (sort === "popular") orderBy = { isBestSeller: "desc" };

    const take = limitRaw ? Math.min(48, Math.max(1, parseInt(limitRaw, 10) || 12)) : undefined;

    const products = await prisma.product.findMany({
      where,
      orderBy,
      ...(take ? { take } : {}),
      include: {
        images: {
          orderBy: { displayOrder: "asc" },
        },
        fitments: {
          include: {
            model: { include: { make: true } },
            year: true,
            trim: true,
          },
        },
        categories: {
          where: { category: { isActive: true } },
          include: {
            category: {
              select: { id: true, name: true, slug: true },
            },
          },
        },
        reviews: {
          where: { status: "APPROVED" },
          select: { rating: true },
        },
      },
    });

    const shipMap = await getShippingRatesMap(products.map((p) => p.id));

    const formatted = products.map((p) => {
      const avgRating =
        p.reviews.length > 0
          ? (p.reviews.reduce((sum, r) => sum + r.rating, 0) / p.reviews.length).toFixed(1)
          : null;

      return {
        id: p.id,
        name: p.name,
        slug: p.slug,
        sku: p.sku,
        shortDescription: p.shortDescription,
        basePrice: Number(p.basePrice),
        salePrice: p.salePrice ? Number(p.salePrice) : null,
        shippingRate:
          shipMap[p.id] !== undefined
            ? shipMap[p.id]
            : Number((p as { shippingRate?: unknown }).shippingRate || 0),
        stockQuantity: p.stockQuantity,
        isFeatured: p.isFeatured,
        isBestSeller: p.isBestSeller,
        isCustomizable: p.isCustomizable,
        images: p.images,
        fitments: p.fitments,
        categories: p.categories.map((c) => c.category),
        primaryImage: p.images.find((img) => img.isPrimary) || p.images[0] || null,
        rating: avgRating,
        reviewCount: p.reviews.length,
        createdAt: p.createdAt,
      };
    });

    return NextResponse.json({ success: true, products: formatted });
  } catch (error) {
    console.error("API /products error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to fetch products" },
      { status: 500 }
    );
  }
}
