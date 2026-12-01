import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { logAuditEvent } from "@/lib/audit";

function slugify(val: string): string {
  return val
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function parseYearsInput(input?: string | number | null): number[] {
  if (input === undefined || input === null || String(input).trim() === "") return [];
  const raw = String(input).trim();
  const years = new Set<number>();

  for (const part of raw.split(/[,;]+/)) {
    const trimmed = part.trim();
    const rangeMatch = trimmed.match(/^(\d{4})\s*[-–to]+\s*(\d{4})$/i);
    if (rangeMatch) {
      const start = Math.min(Number(rangeMatch[1]), Number(rangeMatch[2]));
      const end = Math.max(Number(rangeMatch[1]), Number(rangeMatch[2]));
      for (let y = start; y <= end && y - start <= 40; y++) {
        if (y >= 1970 && y <= 2035) years.add(y);
      }
    } else {
      const single = parseInt(trimmed, 10);
      if (!Number.isNaN(single) && single >= 1970 && single <= 2035) {
        years.add(single);
      }
    }
  }

  return Array.from(years).sort((a, b) => b - a);
}

export async function GET() {
  try {
    await requireAuth(["OWNER", "ADMIN", "MANAGER", "STAFF"]);
    const [makes, rawFitments] = await Promise.all([
      prisma.vehicleMake.findMany({
        include: {
          models: {
            orderBy: { name: "asc" },
            include: {
              years: {
                orderBy: { year: "desc" },
              },
            },
          },
        },
        orderBy: { name: "asc" },
      }),
      prisma.vehicleFitment.findMany({
        include: {
          product: {
            select: {
              id: true,
              name: true,
              sku: true,
              slug: true,
              images: { orderBy: { displayOrder: "asc" }, take: 1 },
            },
          },
          model: { include: { make: true } },
          year: true,
        },
        orderBy: { updatedAt: "desc" },
      }),
    ]);

    // Deduplicate display to 1 canonical fitment per product (most recently updated)
    const seenProducts = new Set<string>();
    const fitments = [];
    for (const f of rawFitments) {
      if (!seenProducts.has(f.productId)) {
        seenProducts.add(f.productId);
        fitments.push(f);
      }
    }

    return NextResponse.json({ success: true, makes, fitments });
  } catch {
    return NextResponse.json(
      { success: false, error: "Failed to fetch vehicle fitments" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireAuth(["OWNER", "ADMIN", "MANAGER"]);
    const body = await request.json();
    const { type } = body;

    if (type === "MAKE") {
      const name = String(body.name || "").trim();
      if (!name) {
        return NextResponse.json({ success: false, error: "Make name is required" }, { status: 400 });
      }
      const slug = slugify(body.slug || name);

      const existing = await prisma.vehicleMake.findFirst({
        where: { OR: [{ slug }, { name: { equals: name, mode: "insensitive" } }] },
      });

      const make = existing
        ? await prisma.vehicleMake.update({
            where: { id: existing.id },
            data: { name },
          })
        : await prisma.vehicleMake.create({ data: { name, slug } });

      return NextResponse.json({ success: true, make });
    }

    if (type === "MODEL") {
      const makeId = String(body.makeId || "").trim();
      const name = String(body.name || "").trim();
      if (!makeId || !name) {
        return NextResponse.json(
          { success: false, error: "Make and Model name are required" },
          { status: 400 }
        );
      }
      const slug = slugify(body.slug || name);
      const parsedYears = parseYearsInput(body.years);

      const model = await prisma.vehicleModel.upsert({
        where: { makeId_slug: { makeId, slug } },
        update: { name },
        create: { makeId, name, slug },
      });

      for (const yr of parsedYears) {
        await prisma.vehicleYear.upsert({
          where: { modelId_year: { modelId: model.id, year: yr } },
          update: {},
          create: { modelId: model.id, year: yr },
        });
      }

      return NextResponse.json({ success: true, model });
    }

    if (type === "YEAR") {
      const modelId = String(body.modelId || "").trim();
      const parsedYears = parseYearsInput(body.years);
      if (!modelId || parsedYears.length === 0) {
        return NextResponse.json(
          { success: false, error: "Select a model and enter valid year(s), e.g. 2023 or 2020-2024" },
          { status: 400 }
        );
      }

      for (const yr of parsedYears) {
        await prisma.vehicleYear.upsert({
          where: { modelId_year: { modelId, year: yr } },
          update: {},
          create: { modelId, year: yr },
        });
      }

      return NextResponse.json({ success: true, addedYears: parsedYears });
    }

    if (type === "FITMENT") {
      const { productId, modelId, yearId, generation, compatibilityNotes } = body;
      if (!productId || !modelId) {
        return NextResponse.json(
          { success: false, error: "Both Product and Vehicle Model are required." },
          { status: 400 }
        );
      }

      // Enforce single-fitment-per-product update:
      // If this product already has fitment record(s), update the primary one in place
      // and remove any legacy duplicate fitment rows on this productId.
      const existingFitments = await prisma.vehicleFitment.findMany({
        where: { productId },
        orderBy: { updatedAt: "desc" },
      });

      let fitment;
      if (existingFitments.length > 0) {
        const [primary, ...duplicates] = existingFitments;
        if (duplicates.length > 0) {
          await prisma.vehicleFitment.deleteMany({
            where: { id: { in: duplicates.map((d) => d.id) } },
          });
        }

        fitment = await prisma.vehicleFitment.update({
          where: { id: primary.id },
          data: {
            modelId,
            yearId: yearId || null,
            generation: generation?.trim() || null,
            compatibilityNotes: compatibilityNotes?.trim() || null,
          },
        });
      } else {
        fitment = await prisma.vehicleFitment.create({
          data: {
            productId,
            modelId,
            yearId: yearId || null,
            generation: generation?.trim() || null,
            compatibilityNotes: compatibilityNotes?.trim() || null,
          },
        });
      }

      await logAuditEvent({
        userId: user.id,
        actorEmail: user.email,
        action: existingFitments.length > 0 ? "UPDATE_FITMENT" : "CREATE_FITMENT",
        entityType: "VehicleFitment",
        entityId: fitment.id,
        metadata: { productId, modelId, yearId: yearId || null },
      });

      return NextResponse.json({
        success: true,
        updatedExisting: existingFitments.length > 0,
        fitment,
      });
    }

    return NextResponse.json({ success: false, error: "Invalid action type" }, { status: 400 });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to save vehicle record";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const user = await requireAuth(["OWNER", "ADMIN", "MANAGER"]);
    const { searchParams } = new URL(request.url);
    const type = searchParams.get("type");
    const id = searchParams.get("id");

    if (!type || !id) {
      return NextResponse.json(
        { success: false, error: "Missing type or id parameter" },
        { status: 400 }
      );
    }

    if (type === "FITMENT") {
      const target = await prisma.vehicleFitment.findUnique({ where: { id } });
      if (target) {
        // Delete all fitments for that product so no hidden legacy duplicates reappear
        await prisma.vehicleFitment.deleteMany({ where: { productId: target.productId } });
      }
    } else if (type === "YEAR") {
      await prisma.vehicleYear.delete({ where: { id } });
    } else if (type === "MODEL") {
      await prisma.vehicleModel.delete({ where: { id } });
    } else if (type === "MAKE") {
      await prisma.vehicleMake.delete({ where: { id } });
    } else {
      return NextResponse.json({ success: false, error: "Unsupported delete type" }, { status: 400 });
    }

    await logAuditEvent({
      userId: user.id,
      actorEmail: user.email,
      action: `DELETE_${type}`,
      entityType: `Vehicle${type}`,
      entityId: id,
    });

    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to delete vehicle record";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
