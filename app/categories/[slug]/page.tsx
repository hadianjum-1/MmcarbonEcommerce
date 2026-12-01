import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import prisma from "@/lib/prisma";
import { getShippingRatesMap } from "@/lib/shipping-rate";
import { ProductStatus } from "@prisma/client";
import { SmartImage } from "@/components/ui/SmartImage";
import { CategoryCatalogClient } from "@/components/storefront/CategoryCatalogClient";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 12;

const getActiveCategoryBySlug = cache(async (slug: string) => {
  return prisma.category.findFirst({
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
        select: { id: true, name: true, slug: true },
      },
    },
  });
});

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const category = await getActiveCategoryBySlug(slug);

  if (!category) {
    return {
      title: "Category Not Found | MM Carbon LLC",
    };
  }

  const title = category.metaTitle || `${category.name} | MM Carbon LLC`;
  const description =
    category.metaDescription ||
    category.description ||
    `Shop ${category.name} engineered for enthusiasts at MM Carbon LLC.`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      ...(category.imageUrl ? { images: [category.imageUrl] } : {}),
    },
  };
}

export default async function CategoryPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const category = await getActiveCategoryBySlug(slug);

  if (!category) {
    notFound();
  }

  const scopeCategoryIds = [category.id, ...category.children.map((c) => c.id)];

  const productWhere = {
    status: ProductStatus.PUBLISHED,
    categories: {
      some: {
        categoryId: { in: scopeCategoryIds },
      },
    },
  };

  const [totalCount, rawProducts] = await Promise.all([
    prisma.product.count({ where: productWhere }),
    prisma.product.findMany({
      where: productWhere,
      orderBy: { createdAt: "desc" },
      take: PAGE_SIZE,
      include: {
        images: { orderBy: { displayOrder: "asc" } },
        reviews: {
          where: { status: "APPROVED" },
          select: { rating: true },
        },
      },
    }),
  ]);

  const shipMap = await getShippingRatesMap(rawProducts.map((p) => p.id));

  const initialProducts = rawProducts.map((p) => ({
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
    images: p.images,
    rating:
      p.reviews.length > 0
        ? (p.reviews.reduce((acc, r) => acc + r.rating, 0) / p.reviews.length).toFixed(1)
        : null,
    reviewCount: p.reviews.length,
  }));

  return (
    <main className="min-h-screen bg-white text-[#101418]">
      {/* Category Banner */}
      <section className="border-b border-[#E5E7EB] bg-[#101418] text-white">
        <div className="mx-auto grid max-w-7xl items-center gap-8 px-4 py-12 sm:px-6 lg:grid-cols-[1.35fr_1fr] lg:px-8 lg:py-16">
          <div>
            <nav aria-label="Breadcrumb" className="mb-4 flex flex-wrap items-center gap-2 text-xs text-zinc-400">
              <Link href="/" className="hover:text-white transition">
                Home
              </Link>
              <span>/</span>
              <Link href="/shop" className="hover:text-white transition">
                Shop
              </Link>
              {category.parent?.isActive && (
                <>
                  <span>/</span>
                  <Link
                    href={`/categories/${category.parent.slug}`}
                    className="hover:text-white transition"
                  >
                    {category.parent.name}
                  </Link>
                </>
              )}
              <span>/</span>
              <span className="font-semibold text-white">{category.name}</span>
            </nav>

            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#B52E32]">
              Automotive Aftermarket Category
            </p>
            <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-white sm:text-4xl lg:text-5xl font-heading">
              {category.name}
            </h1>
            {category.description && (
              <p className="mt-4 max-w-2xl text-sm leading-relaxed text-zinc-300">
                {category.description}
              </p>
            )}
            <p className="mt-5 inline-block border border-zinc-700 bg-white/5 px-3 py-1 text-xs font-semibold text-zinc-200">
              {totalCount} {totalCount === 1 ? "Active Product" : "Active Products"}
            </p>
          </div>

          {category.imageUrl && (
            <div className="relative aspect-[16/10] w-full overflow-hidden border border-zinc-800 bg-[#161B21]">
              <SmartImage
                src={category.imageUrl}
                alt={category.name}
                fill
                preload
                fetchPriority="high"
                sizes="(max-width: 1024px) 100vw, 42vw"
                className="object-cover object-center"
              />
            </div>
          )}
        </div>
      </section>

      {/* Catalog Content */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <CategoryCatalogClient
          slug={category.slug}
          categoryName={category.name}
          subcategories={category.children}
          initialProducts={initialProducts}
          initialTotalCount={totalCount}
          pageSize={PAGE_SIZE}
        />
      </section>
    </main>
  );
}
