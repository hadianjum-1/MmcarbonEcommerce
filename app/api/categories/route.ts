import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getShippingRatesMap } from "@/lib/shipping-rate";
import { ProductStatus } from "@prisma/client";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const homepage = searchParams.get("homepage") === "true";
    const navigation = searchParams.get("navigation") === "true";
    const sections = searchParams.get("sections") === "true";

    if (sections) {
      const sectionCategories = await prisma.category.findMany({
        where: {
          isActive: true,
          showAsHomepageSection: true,
        },
        orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
        include: {
          children: {
            where: { isActive: true },
            select: { id: true },
          },
        },
      });

      const populatedSections = [];
      for (const cat of sectionCategories) {
        const categoryIds = [cat.id, ...cat.children.map((c) => c.id)];
        const products = await prisma.product.findMany({
          where: {
            status: ProductStatus.PUBLISHED,
            categories: {
              some: {
                categoryId: { in: categoryIds },
              },
            },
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

        if (products.length === 0) continue;

        const shipMap = await getShippingRatesMap(products.map((p) => p.id));
        populatedSections.push({
          id: cat.id,
          name: cat.name,
          sectionTitle: cat.sectionTitle || cat.name,
          slug: cat.slug,
          description: cat.description,
          displayOrder: cat.displayOrder,
          products: products.map((p) => ({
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
            primaryImage: p.images.find((i) => i.isPrimary) || p.images[0] || null,
            rating:
              p.reviews.length > 0
                ? (
                    p.reviews.reduce((acc, r) => acc + r.rating, 0) / p.reviews.length
                  ).toFixed(1)
                : null,
            reviewCount: p.reviews.length,
          })),
        });
      }

      return NextResponse.json({ success: true, sections: populatedSections });
    }

    const where: {
      isActive: boolean;
      showOnHomepage?: boolean;
      showInNavigation?: boolean;
    } = {
      isActive: true,
    };

    if (homepage) where.showOnHomepage = true;
    if (navigation) where.showInNavigation = true;

    const categories = await prisma.category.findMany({
      where,
      orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
      include: {
        parent: {
          select: { id: true, name: true, slug: true },
        },
        children: {
          where: { isActive: true },
          orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
          select: { id: true, name: true, slug: true, imageUrl: true },
        },
        products: {
          where: {
            product: {
              status: ProductStatus.PUBLISHED,
            },
          },
          select: { productId: true },
        },
      },
    });

    const formatted = categories.map((cat) => ({
      id: cat.id,
      name: cat.name,
      slug: cat.slug,
      sectionTitle: cat.sectionTitle,
      description: cat.description,
      imageUrl: cat.imageUrl,
      parentId: cat.parentId,
      parent: cat.parent,
      children: cat.children,
      displayOrder: cat.displayOrder,
      showOnHomepage: cat.showOnHomepage,
      showInNavigation: cat.showInNavigation,
      showAsHomepageSection: cat.showAsHomepageSection,
      productCount: cat.products.length,
    }));

    return NextResponse.json({ success: true, categories: formatted });
  } catch (error) {
    console.error("GET /api/categories error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to fetch categories" },
      { status: 500 }
    );
  }
}
