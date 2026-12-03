import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { logAuditEvent } from "@/lib/audit";
import { isValidSlug, sanitizeSlug } from "@/lib/slug";
import { ProductStatus } from "@prisma/client";
import { z } from "zod";
import { invalidateCache } from "@/lib/cache";

const categoryCreateSchema = z.object({
  name: z.string().trim().min(2, "Category name must be at least 2 characters.").max(80),
  slug: z.string().trim().min(2, "Slug must be at least 2 characters.").max(80).optional(),
  sectionTitle: z.string().trim().max(100).optional().nullable(),
  description: z.string().trim().max(1000).optional().nullable(),
  imageUrl: z.string().trim().max(2048).optional().nullable(),
  imagePublicId: z.string().trim().max(255).optional().nullable(),
  parentId: z.string().trim().optional().nullable(),
  isActive: z.boolean().default(true),
  showOnHomepage: z.boolean().default(true),
  showInNavigation: z.boolean().default(true),
  showAsHomepageSection: z.boolean().default(false),
  displayOrder: z.number().int().min(0).max(9999).default(0),
  metaTitle: z.string().trim().max(120).optional().nullable(),
  metaDescription: z.string().trim().max(320).optional().nullable(),
});

const reorderSchema = z.object({
  orders: z
    .array(
      z.object({
        id: z.string().min(1),
        displayOrder: z.number().int().min(0).max(9999),
      })
    )
    .min(1),
});

function handleAuthError(error: unknown) {
  if (
    error instanceof Error &&
    (error.message === "UNAUTHORIZED" || error.message === "FORBIDDEN")
  ) {
    return NextResponse.json(
      { success: false, error: "Unauthorized admin access." },
      { status: error.message === "FORBIDDEN" ? 403 : 401 }
    );
  }
  return null;
}

export async function GET() {
  try {
    await requireAuth(["OWNER", "ADMIN", "MANAGER", "STAFF"]);

    const categories = await prisma.category.findMany({
      orderBy: [{ displayOrder: "asc" }, { createdAt: "asc" }],
      include: {
        parent: {
          select: { id: true, name: true, slug: true },
        },
        children: {
          select: { id: true, name: true, slug: true },
        },
        products: {
          include: {
            product: {
              select: { id: true, name: true, status: true },
            },
          },
        },
      },
    });

    const formatted = categories.map((c) => ({
      id: c.id,
      name: c.name,
      slug: c.slug,
      sectionTitle: c.sectionTitle,
      description: c.description,
      imageUrl: c.imageUrl,
      imagePublicId: c.imagePublicId,
      parentId: c.parentId,
      parent: c.parent,
      children: c.children,
      isActive: c.isActive,
      showOnHomepage: c.showOnHomepage,
      showInNavigation: c.showInNavigation,
      showAsHomepageSection: c.showAsHomepageSection,
      displayOrder: c.displayOrder,
      metaTitle: c.metaTitle,
      metaDescription: c.metaDescription,
      createdAt: c.createdAt,
      updatedAt: c.updatedAt,
      assignedProductsCount: c.products.length,
      publishedProductsCount: c.products.filter(
        (p) => p.product.status === ProductStatus.PUBLISHED
      ).length,
      sampleProducts: c.products.slice(0, 5).map((p) => ({
        id: p.product.id,
        name: p.product.name,
        status: p.product.status,
      })),
    }));

    return NextResponse.json({ success: true, categories: formatted });
  } catch (error) {
    const authRes = handleAuthError(error);
    if (authRes) return authRes;
    console.error("GET /api/admin/categories error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to load categories." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  invalidateCache("categories:");
  try {
    const user = await requireAuth(["OWNER", "ADMIN", "MANAGER"]);
    const body = await request.json();
    const parsed = categoryCreateSchema.safeParse(body);

    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0]?.message || "Invalid category fields.";
      return NextResponse.json({ success: false, error: firstIssue }, { status: 400 });
    }

    const data = parsed.data;
    const normalizedSlug = sanitizeSlug(data.slug || data.name);

    if (!isValidSlug(normalizedSlug)) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Slug must contain only lowercase letters, numbers, and hyphens (2–80 characters).",
        },
        { status: 400 }
      );
    }

    const duplicate = await prisma.category.findUnique({
      where: { slug: normalizedSlug },
    });
    if (duplicate) {
      return NextResponse.json(
        {
          success: false,
          error: `A category with slug "${normalizedSlug}" already exists. Choose a unique slug.`,
        },
        { status: 409 }
      );
    }

    const parentId = data.parentId && data.parentId.trim() !== "" ? data.parentId.trim() : null;
    if (parentId) {
      const parentExists = await prisma.category.findUnique({ where: { id: parentId } });
      if (!parentExists) {
        return NextResponse.json(
          { success: false, error: "Selected parent category does not exist." },
          { status: 400 }
        );
      }
    }

    const created = await prisma.category.create({
      data: {
        name: data.name,
        slug: normalizedSlug,
        sectionTitle: data.sectionTitle || null,
        description: data.description || null,
        imageUrl: data.imageUrl || null,
        imagePublicId: data.imagePublicId || null,
        parentId,
        isActive: data.isActive,
        showOnHomepage: data.showOnHomepage,
        showInNavigation: data.showInNavigation,
        showAsHomepageSection: data.showAsHomepageSection,
        displayOrder: data.displayOrder,
        metaTitle: data.metaTitle || null,
        metaDescription: data.metaDescription || null,
      },
    });

    await logAuditEvent({
      userId: user.id,
      actorEmail: user.email,
      action: "CREATE_CATEGORY",
      entityType: "Category",
      entityId: created.id,
      metadata: {
        name: created.name,
        slug: created.slug,
        isActive: created.isActive,
        displayOrder: created.displayOrder,
      },
    });

    return NextResponse.json({ success: true, category: created }, { status: 201 });
  } catch (error) {
    const authRes = handleAuthError(error);
    if (authRes) return authRes;
    console.error("POST /api/admin/categories error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to create category." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  invalidateCache("categories:");
  try {
    const user = await requireAuth(["OWNER", "ADMIN", "MANAGER"]);
    const body = await request.json();

    // 1. Bulk display order update
    if (Array.isArray(body.orders)) {
      const parsedOrder = reorderSchema.safeParse(body);
      if (!parsedOrder.success) {
        return NextResponse.json(
          { success: false, error: "Invalid display order payload." },
          { status: 400 }
        );
      }

      await prisma.$transaction(
        parsedOrder.data.orders.map((entry) =>
          prisma.category.update({
            where: { id: entry.id },
            data: { displayOrder: entry.displayOrder },
          })
        )
      );

      await logAuditEvent({
        userId: user.id,
        actorEmail: user.email,
        action: "REORDER_CATEGORIES",
        entityType: "Category",
        metadata: { count: parsedOrder.data.orders.length },
      });

      return NextResponse.json({ success: true });
    }

    // 2. Single category update / status toggle
    const id = typeof body.id === "string" ? body.id.trim() : "";
    if (!id) {
      return NextResponse.json(
        { success: false, error: "Missing category ID." },
        { status: 400 }
      );
    }

    const existing = await prisma.category.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json(
        { success: false, error: "Category not found." },
        { status: 404 }
      );
    }

    let nextSlug: string | undefined;
    if (body.slug !== undefined) {
      nextSlug = sanitizeSlug(String(body.slug));
      if (!isValidSlug(nextSlug)) {
        return NextResponse.json(
          {
            success: false,
            error:
              "Slug must contain only lowercase letters, numbers, and hyphens (2–80 characters).",
          },
          { status: 400 }
        );
      }

      const conflict = await prisma.category.findFirst({
        where: {
          slug: nextSlug,
          id: { not: id },
        },
      });
      if (conflict) {
        return NextResponse.json(
          {
            success: false,
            error: `Another category already uses the slug "${nextSlug}".`,
          },
          { status: 409 }
        );
      }
    }

    let nextParentId: string | null | undefined = undefined;
    if (body.parentId !== undefined) {
      const candidate = body.parentId ? String(body.parentId).trim() : null;
      if (candidate === id) {
        return NextResponse.json(
          { success: false, error: "A category cannot be its own parent." },
          { status: 400 }
        );
      }
      if (candidate) {
        const parentCat = await prisma.category.findUnique({ where: { id: candidate } });
        if (!parentCat) {
          return NextResponse.json(
            { success: false, error: "Selected parent category does not exist." },
            { status: 400 }
          );
        }
        if (parentCat.parentId === id) {
          return NextResponse.json(
            { success: false, error: "Circular category hierarchy is not allowed." },
            { status: 400 }
          );
        }
      }
      nextParentId = candidate;
    }

    if (body.name !== undefined && String(body.name).trim().length < 2) {
      return NextResponse.json(
        { success: false, error: "Category name must be at least 2 characters." },
        { status: 400 }
      );
    }

    const updated = await prisma.category.update({
      where: { id },
      data: {
        ...(body.name !== undefined ? { name: String(body.name).trim() } : {}),
        ...(nextSlug !== undefined ? { slug: nextSlug } : {}),
        ...(body.sectionTitle !== undefined
          ? { sectionTitle: body.sectionTitle ? String(body.sectionTitle).trim() : null }
          : {}),
        ...(body.description !== undefined
          ? { description: body.description ? String(body.description).trim() : null }
          : {}),
        ...(body.imageUrl !== undefined
          ? { imageUrl: body.imageUrl ? String(body.imageUrl).trim() : null }
          : {}),
        ...(body.imagePublicId !== undefined
          ? { imagePublicId: body.imagePublicId ? String(body.imagePublicId).trim() : null }
          : {}),
        ...(nextParentId !== undefined ? { parentId: nextParentId } : {}),
        ...(body.isActive !== undefined ? { isActive: Boolean(body.isActive) } : {}),
        ...(body.showOnHomepage !== undefined
          ? { showOnHomepage: Boolean(body.showOnHomepage) }
          : {}),
        ...(body.showInNavigation !== undefined
          ? { showInNavigation: Boolean(body.showInNavigation) }
          : {}),
        ...(body.showAsHomepageSection !== undefined
          ? { showAsHomepageSection: Boolean(body.showAsHomepageSection) }
          : {}),
        ...(body.displayOrder !== undefined
          ? { displayOrder: Math.max(0, Math.min(9999, Math.round(Number(body.displayOrder) || 0))) }
          : {}),
        ...(body.metaTitle !== undefined
          ? { metaTitle: body.metaTitle ? String(body.metaTitle).trim() : null }
          : {}),
        ...(body.metaDescription !== undefined
          ? { metaDescription: body.metaDescription ? String(body.metaDescription).trim() : null }
          : {}),
      },
    });

    await logAuditEvent({
      userId: user.id,
      actorEmail: user.email,
      action: "UPDATE_CATEGORY",
      entityType: "Category",
      entityId: updated.id,
      metadata: {
        name: updated.name,
        slug: updated.slug,
        isActive: updated.isActive,
        displayOrder: updated.displayOrder,
      },
    });

    return NextResponse.json({ success: true, category: updated });
  } catch (error) {
    const authRes = handleAuthError(error);
    if (authRes) return authRes;
    console.error("PATCH /api/admin/categories error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to update category." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  invalidateCache("categories:");
  try {
    const user = await requireAuth(["OWNER", "ADMIN"]);
    const { searchParams } = new URL(request.url);
    const queryId = searchParams.get("id") || "";
    const body = await request.json().catch(() => ({}));

    const id = (body.id || queryId || "").trim();
    const resolution = body.resolution as "reassign" | "unassign" | undefined;
    const reassignToCategoryId = body.reassignToCategoryId
      ? String(body.reassignToCategoryId).trim()
      : "";

    if (!id) {
      return NextResponse.json(
        { success: false, error: "Missing category ID." },
        { status: 400 }
      );
    }

    const existing = await prisma.category.findUnique({
      where: { id },
      include: {
        products: { select: { productId: true } },
        children: { select: { id: true } },
      },
    });

    if (!existing) {
      return NextResponse.json(
        { success: false, error: "Category not found." },
        { status: 404 }
      );
    }

    const assignedCount = existing.products.length;

    if (assignedCount > 0 && !resolution) {
      return NextResponse.json(
        {
          success: false,
          requiresResolution: true,
          assignedProductsCount: assignedCount,
          error: `"${existing.name}" currently has ${assignedCount} assigned product${
            assignedCount === 1 ? "" : "s"
          }. Reassign those products to another category or explicitly remove their category assignment before deleting.`,
        },
        { status: 409 }
      );
    }

    if (assignedCount > 0 && resolution === "reassign") {
      if (!reassignToCategoryId || reassignToCategoryId === id) {
        return NextResponse.json(
          {
            success: false,
            error: "Please select a valid target category to reassign products.",
          },
          { status: 400 }
        );
      }

      const targetCategory = await prisma.category.findUnique({
        where: { id: reassignToCategoryId },
      });
      if (!targetCategory) {
        return NextResponse.json(
          { success: false, error: "Target reassignment category was not found." },
          { status: 404 }
        );
      }

      await prisma.$transaction(async (tx) => {
        await tx.productCategory.createMany({
          data: existing.products.map((p) => ({
            productId: p.productId,
            categoryId: reassignToCategoryId,
          })),
          skipDuplicates: true,
        });
        await tx.productCategory.deleteMany({ where: { categoryId: id } });
        await tx.category.updateMany({
          where: { parentId: id },
          data: { parentId: existing.parentId || null },
        });
        await tx.category.delete({ where: { id } });
      });
    } else {
      await prisma.$transaction(async (tx) => {
        if (assignedCount > 0 && resolution === "unassign") {
          await tx.productCategory.deleteMany({ where: { categoryId: id } });
        }
        await tx.category.updateMany({
          where: { parentId: id },
          data: { parentId: existing.parentId || null },
        });
        await tx.category.delete({ where: { id } });
      });
    }

    await logAuditEvent({
      userId: user.id,
      actorEmail: user.email,
      action: "DELETE_CATEGORY",
      entityType: "Category",
      entityId: id,
      metadata: {
        name: existing.name,
        slug: existing.slug,
        assignedCount,
        resolution: resolution || "unused",
        reassignToCategoryId: reassignToCategoryId || null,
      },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    const authRes = handleAuthError(error);
    if (authRes) return authRes;
    console.error("DELETE /api/admin/categories error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to delete category." },
      { status: 500 }
    );
  }
}
