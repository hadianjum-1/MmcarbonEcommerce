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

    const shipMap = await getShippingRatesMap([product.id]);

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
      },
    });
  } catch (error: any) {
    console.error("Fetch product by slug error:", error);
    return NextResponse.json({ success: false, error: "Internal server error" }, { status: 500 });
  }
}
