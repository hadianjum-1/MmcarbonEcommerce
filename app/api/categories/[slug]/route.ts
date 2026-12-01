import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getShippingRatesMap } from "@/lib/shipping-rate";
import { Prisma, ProductStatus } from "@prisma/client";

export async function GET(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const { searchParams } = new URL(request.url);

    const sort = searchParams.get("sort") || "newest";
    const search = (searchParams.get("search") || "").trim();
    const minPriceRaw = searchParams.get("minPrice");
    const maxPriceRaw = searchParams.get("maxPrice");
    const inStock = searchParams.get("inStock") === "true";
    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10) || 1);
    const limit = Math.min(48, Math.max(1, parseInt(searchParams.get("limit") || "12", 10) || 12));

    const category = await prisma.category.findFirst({
      where: {
        slug: slug.toLowerCase().trim(),
        isActive: true,
      },
      include: {
        parent: {
          select: { id: true, name: true, slug: true, isActive: true },
        },
        children: {
          where: { isActive: true },
          orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
          select: {
            id: true,
            name: true,
            slug: true,
            description: true,
            imageUrl: true,
          },
        },
      },
    });

    if (!category) {
      return NextResponse.json(
        { success: false, error: "Category not found" },
        { status: 404 }
      );
    }

    const categoryScopeIds = [category.id, ...category.children.map((c) => c.id)];

    const productWhere: Prisma.ProductWhereInput = {
      status: ProductStatus.PUBLISHED,
      categories: {
        some: {
          categoryId: { in: categoryScopeIds },
        },
      },
    };

    if (inStock) {
      productWhere.stockQuantity = { gt: 0 };
    }

    if (search) {
      productWhere.OR = [
        { name: { contains: search, mode: "insensitive" } },
        { description: { contains: search, mode: "insensitive" } },
        { sku: { contains: search, mode: "insensitive" } },
      ];
    }

    const minPrice = minPriceRaw !== null && minPriceRaw !== "" ? Number(minPriceRaw) : null;
    const maxPrice = maxPriceRaw !== null && maxPriceRaw !== "" ? Number(maxPriceRaw) : null;

    if (
      (minPrice !== null && !Number.isNaN(minPrice)) ||
      (maxPrice !== null && !Number.isNaN(maxPrice))
    ) {
      productWhere.basePrice = {
        ...(minPrice !== null && !Number.isNaN(minPrice) ? { gte: minPrice } : {}),
        ...(maxPrice !== null && !Number.isNaN(maxPrice) ? { lte: maxPrice } : {}),
      };
    }

    let orderBy: Prisma.ProductOrderByWithRelationInput = { createdAt: "desc" };
    if (sort === "price-asc") orderBy = { basePrice: "asc" };
    if (sort === "price-desc") orderBy = { basePrice: "desc" };
    if (sort === "popular") orderBy = { isBestSeller: "desc" };

    const [totalCount, products] = await Promise.all([
      prisma.product.count({ where: productWhere }),
      prisma.product.findMany({
        where: productWhere,
        orderBy,
        skip: (page - 1) * limit,
        take: limit,
        include: {
          images: { orderBy: { displayOrder: "asc" } },
          reviews: {
            where: { status: "APPROVED" },
            select: { rating: true },
          },
          fitments: {
            include: {
              model: { include: { make: true } },
              year: true,
            },
          },
        },
      }),
    ]);

    const shipMap = await getShippingRatesMap(products.map((p) => p.id));

    const formattedProducts = products.map((p) => ({
      id: p.id,
      name: p.name,
      slug: p.slug,
      sku: p.sku,
      shortDescription: p.shortDescription,
      basePrice: Number(p.basePrice),
      salePrice: p.salePrice ? Number(p.salePrice) : null,
      shippingRate: shipMap[p.id] ?? Number(p.shippingRate || 0),
      stockQuantity: p.stockQuantity,
      isBestSeller: p.isBestSeller,
      isFeatured: p.isFeatured,
      images: p.images,
      primaryImage: p.images.find((i) => i.isPrimary) || p.images[0] || null,
      fitments: p.fitments,
      rating:
        p.reviews.length > 0
          ? (p.reviews.reduce((sum, r) => sum + r.rating, 0) / p.reviews.length).toFixed(1)
          : null,
      reviewCount: p.reviews.length,
    }));

    return NextResponse.json({
      success: true,
      category: {
        id: category.id,
        name: category.name,
        slug: category.slug,
        sectionTitle: category.sectionTitle,
        description: category.description,
        imageUrl: category.imageUrl,
        metaTitle: category.metaTitle,
        metaDescription: category.metaDescription,
        parent: category.parent?.isActive ? category.parent : null,
        children: category.children,
      },
      products: formattedProducts,
      pagination: {
        page,
        limit,
        totalCount,
        totalPages: Math.max(1, Math.ceil(totalCount / limit)),
        hasMore: page * limit < totalCount,
      },
    });
  } catch (error) {
    console.error("GET /api/categories/[slug] error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to load category" },
      { status: 500 }
    );
  }
}
