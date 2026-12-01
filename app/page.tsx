import type { Metadata } from "next";
import prisma, { isTransientConnectionError } from "@/lib/prisma";
import { ProductStatus } from "@prisma/client";
import HomePage, {
  HomepageCategoryCard,
  HomepageFeaturedSection,
  HomepageMakeItem,
  HomePageInitialData,
} from "@/components/Home/home";
import type { StorefrontProduct } from "@/components/storefront/ProductCard";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "MM Carbon LLC | Performance Parts. Engineered for Your Drive.",
  description:
    "Discover premium automotive upgrades, custom steering wheels, performance components, braking systems, forged wheels, lighting, and accessories built for enthusiasts.",
  openGraph: {
    title: "MM Carbon LLC | Performance Parts. Engineered for Your Drive.",
    description:
      "Discover premium automotive upgrades, custom steering wheels, performance components, and accessories built for enthusiasts.",
    images: ["/Carbon Fiber Sports Car Cockpit.png"],
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "MM Carbon LLC | Performance Parts. Engineered for Your Drive.",
    description:
      "Discover premium automotive upgrades, custom steering wheels, performance components, and accessories built for enthusiasts.",
    images: ["/Carbon Fiber Sports Car Cockpit.png"],
  },
};

async function loadHomePageData(): Promise<HomePageInitialData> {
  const [
    rawHomepageCategories,
    rawSectionCategories,
    rawBestSellers,
    rawNewArrivals,
    rawMakes,
  ] = await Promise.all([
    prisma.category.findMany({
      where: {
        isActive: true,
        showOnHomepage: true,
      },
      orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
      include: {
        products: {
          where: { product: { status: ProductStatus.PUBLISHED } },
          select: { productId: true },
        },
      },
    }),
    prisma.category.findMany({
      where: {
        isActive: true,
        showAsHomepageSection: true,
      },
      orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
      include: {
        products: {
          where: { product: { status: ProductStatus.PUBLISHED } },
          select: { productId: true },
          take: 1,
        },
        children: {
          where: { isActive: true },
          select: {
            id: true,
            products: {
              where: { product: { status: ProductStatus.PUBLISHED } },
              select: { productId: true },
              take: 1,
            },
          },
        },
      },
    }),
    prisma.product.findMany({
      where: {
        status: ProductStatus.PUBLISHED,
        isBestSeller: true,
      },
      orderBy: { createdAt: "desc" },
      take: 4,
      include: {
        images: { orderBy: { displayOrder: "asc" } },
        reviews: {
          where: { status: "APPROVED" },
          select: { rating: true },
        },
      },
    }),
    prisma.product.findMany({
      where: {
        status: ProductStatus.PUBLISHED,
      },
      orderBy: { createdAt: "desc" },
      take: 4,
      include: {
        images: { orderBy: { displayOrder: "asc" } },
        reviews: {
          where: { status: "APPROVED" },
          select: { rating: true },
        },
      },
    }),
    prisma.vehicleMake.findMany({
      orderBy: { name: "asc" },
      include: {
        models: {
          orderBy: { name: "asc" },
          include: {
            years: {
              orderBy: { year: "desc" },
              include: {
                trims: { orderBy: { name: "asc" } },
              },
            },
            fitments: {
              where: { product: { status: ProductStatus.PUBLISHED } },
              select: {
                id: true,
                generation: true,
                trim: { select: { name: true } },
              },
            },
          },
        },
      },
    }),
  ]);

  // Only query products for featured section categories that actually contain published products
  const nonEmptySectionCategories = rawSectionCategories.filter(
    (cat) =>
      cat.products.length > 0 ||
      cat.children.some((child) => child.products.length > 0)
  );

  const sectionResults = await Promise.all(
    nonEmptySectionCategories.map(async (cat) => {
      const scopeIds = [cat.id, ...cat.children.map((c) => c.id)];
      const prods = await prisma.product.findMany({
        where: {
          status: ProductStatus.PUBLISHED,
          categories: {
            some: { categoryId: { in: scopeIds } },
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
      return { cat, prods };
    })
  );

  const rawSectionsWithProducts = sectionResults.filter(
    (entry) => entry.prods.length > 0
  );

  const mapProduct = (p: (typeof rawNewArrivals)[number]): StorefrontProduct => ({
    id: p.id,
    name: p.name,
    slug: p.slug,
    sku: p.sku,
    shortDescription: p.shortDescription,
    basePrice: Number(p.basePrice),
    salePrice: p.salePrice ? Number(p.salePrice) : null,
    shippingRate: Number(p.shippingRate ?? 0),
    stockQuantity: p.stockQuantity,
    isBestSeller: p.isBestSeller,
    primaryImage: p.images.find((i) => i.isPrimary) || p.images[0] || null,
    images: p.images,
    rating:
      p.reviews.length > 0
        ? (p.reviews.reduce((sum, r) => sum + r.rating, 0) / p.reviews.length).toFixed(1)
        : null,
    reviewCount: p.reviews.length,
  });

  const categories: HomepageCategoryCard[] = rawHomepageCategories.map((c) => ({
    id: c.id,
    name: c.name,
    slug: c.slug,
    description: c.description,
    imageUrl: c.imageUrl,
    productCount: c.products.length,
  }));

  const bestSellers =
    rawBestSellers.length > 0
      ? rawBestSellers.map(mapProduct)
      : rawNewArrivals.slice(0, 4).map(mapProduct);

  const newArrivals = rawNewArrivals.map(mapProduct);

  const featuredSections: HomepageFeaturedSection[] = rawSectionsWithProducts.map(
    ({ cat, prods }) => ({
      id: cat.id,
      name: cat.name,
      sectionTitle: cat.sectionTitle || cat.name,
      slug: cat.slug,
      description: cat.description,
      products: prods.map(mapProduct),
    })
  );

  const makes: HomepageMakeItem[] = rawMakes.map((make) => ({
    id: make.id,
    name: make.name,
    models: make.models.map((mod) => {
      const genSet = new Set<string>();
      for (const fit of mod.fitments) {
        if (fit.generation?.trim()) genSet.add(fit.generation.trim());
        if (fit.trim?.name?.trim()) genSet.add(fit.trim.name.trim());
      }
      for (const yr of mod.years) {
        for (const tr of yr.trims) {
          if (tr.name.trim()) genSet.add(tr.name.trim());
        }
      }
      return {
        id: mod.id,
        name: mod.name,
        years: mod.years.map((y) => ({ year: y.year })),
        generations: Array.from(genSet),
        verifiedFitmentCount: mod.fitments.length,
      };
    }),
  }));

  return {
    categories,
    bestSellers,
    featuredSections,
    newArrivals,
    makes,
  };
}

const homeCache = globalThis as unknown as {
  __homeData?: { data: HomePageInitialData; at: number };
  __homeRefresh?: Promise<HomePageInitialData> | null;
};

function refreshHomeData(): Promise<HomePageInitialData> {
  if (!homeCache.__homeRefresh) {
    homeCache.__homeRefresh = loadHomePageData()
      .then((data) => {
        homeCache.__homeData = { data, at: Date.now() };
        return data;
      })
      .finally(() => {
        homeCache.__homeRefresh = null;
      });
    homeCache.__homeRefresh.catch(() => {});
  }
  return homeCache.__homeRefresh;
}

async function getHomeData(): Promise<HomePageInitialData> {
  const cached = homeCache.__homeData;
  if (cached) {
    // Serve instantly; refresh in background when older than 60s.
    if (Date.now() - cached.at > 60_000) void refreshHomeData();
    return cached.data;
  }
  // Cold start: wait up to 20s, then fall back to empty while load continues.
  const pending = refreshHomeData();
  return Promise.race([
    pending,
    new Promise<HomePageInitialData>((_, reject) =>
      setTimeout(
        () => reject(Object.assign(new Error("etimedout: homepage load"), { code: "ETIMEDOUT" })),
        20_000
      )
    ),
  ]);
}

export default async function Home() {
  let initialData: HomePageInitialData;

  try {
    initialData = await getHomeData();
  } catch (error) {
    if (!isTransientConnectionError(error)) {
      throw error;
    }

    console.error(
      "Unable to load homepage catalog because the database connection failed.",
      error
    );

    initialData = {
      categories: [],
      bestSellers: [],
      featuredSections: [],
      newArrivals: [],
      makes: [],
    };
  }

  return <HomePage initialData={initialData} />;
}
