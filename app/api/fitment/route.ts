import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { ProductStatus } from "@prisma/client";

export async function GET() {
  try {
    const makes = await prisma.vehicleMake.findMany({
      include: {
        models: {
          orderBy: { name: "asc" },
          include: {
            years: {
              orderBy: { year: "desc" },
              include: {
                trims: {
                  orderBy: { name: "asc" },
                },
              },
            },
            fitments: {
              where: {
                product: { status: ProductStatus.PUBLISHED },
              },
              select: {
                id: true,
                generation: true,
                yearId: true,
                trim: { select: { id: true, name: true, chassisCode: true } },
              },
            },
          },
        },
      },
      orderBy: { name: "asc" },
    });

    const formatted = makes.map((make) => ({
      id: make.id,
      name: make.name,
      slug: make.slug,
      logoUrl: make.logoUrl,
      models: make.models.map((mod) => {
        const generationSet = new Set<string>();
        for (const f of mod.fitments) {
          if (f.generation?.trim()) generationSet.add(f.generation.trim());
          if (f.trim?.name?.trim()) generationSet.add(f.trim.name.trim());
        }
        return {
          id: mod.id,
          name: mod.name,
          slug: mod.slug,
          years: mod.years,
          generations: Array.from(generationSet),
          _count: {
            fitments: mod.fitments.length,
          },
        };
      }),
    }));

    return NextResponse.json({ success: true, makes: formatted });
  } catch (error) {
    console.error("Fitment fetch error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to fetch fitments" },
      { status: 500 }
    );
  }
}
