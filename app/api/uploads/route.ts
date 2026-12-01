import { NextResponse } from "next/server";
import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import { generateUploadSignature } from "@/lib/cloudinary";
import { requireAuth } from "@/lib/auth";

const ALLOWED_MIME_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
  "image/gif": "gif",
};

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

export async function POST(request: Request) {
  try {
    await requireAuth(["OWNER", "ADMIN", "MANAGER", "STAFF"]);

    const contentType = request.headers.get("content-type") || "";

    // 1. Direct Multipart File Upload (Cloudinary first -> Local public/uploads fallback)
    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      const file = formData.get("file");
      const rawFolder = String(formData.get("folder") || "mm-carbon/products");
      const allowedFolders: Record<string, string> = {
        "mm-carbon/products": "products",
        "mm-carbon/categories": "categories",
        "mm-carbon/gallery": "gallery",
        "mm-carbon/banners": "banners",
        "mm-carbon/site": "site",
      };
      const folder = allowedFolders[rawFolder] ? rawFolder : "mm-carbon/products";
      const localSubfolder = allowedFolders[folder];

      if (!(file instanceof File)) {
        return NextResponse.json(
          { success: false, error: "No image file provided." },
          { status: 400 }
        );
      }

      const ext = ALLOWED_MIME_TYPES[file.type];
      if (!ext) {
        return NextResponse.json(
          {
            success: false,
            error: "Unsupported image format. Please upload JPG, PNG, WEBP, AVIF, or GIF.",
          },
          { status: 400 }
        );
      }

      if (file.size > MAX_FILE_SIZE_BYTES) {
        return NextResponse.json(
          { success: false, error: "Image exceeds 10 MB maximum file size." },
          { status: 400 }
        );
      }

      const bytes = Buffer.from(await file.arrayBuffer());

      // Attempt Cloudinary upload if credentials are configured
      const cloudName = (process.env.CLOUDINARY_CLOUD_NAME || "").trim();
      const apiKey = (process.env.CLOUDINARY_API_KEY || "").trim();
      const apiSecret = (process.env.CLOUDINARY_API_SECRET || "").trim();

      if (cloudName && apiKey && apiSecret) {
        try {
          const sig = generateUploadSignature(folder);
          const cloudForm = new FormData();
          const dataUri = `data:${file.type};base64,${bytes.toString("base64")}`;
          cloudForm.append("file", dataUri);
          cloudForm.append("api_key", sig.apiKey);
          cloudForm.append("timestamp", String(sig.timestamp));
          cloudForm.append("folder", sig.folder);
          cloudForm.append("signature", sig.signature);

          const cloudRes = await fetch(
            `https://api.cloudinary.com/v1_1/${sig.cloudName}/image/upload`,
            {
              method: "POST",
              body: cloudForm,
            }
          );
          const cloudData = await cloudRes.json();

          if (cloudRes.ok && cloudData.secure_url) {
            return NextResponse.json({
              success: true,
              url: cloudData.secure_url as string,
              publicId: (cloudData.public_id as string) || null,
              provider: "cloudinary",
            });
          }
        } catch (cloudErr) {
          console.warn("Cloudinary upload skipped, falling back to local storage:", cloudErr);
        }
      }

      // Fallback: Save directly to public/uploads/<subfolder> for instant local serving
      try {
        const baseName = file.name
          .replace(/\.[^/.]+$/, "")
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, "")
          .slice(0, 40);
        const fileName = `${Date.now()}-${crypto.randomBytes(3).toString("hex")}-${
          baseName || "asset"
        }.${ext}`;
        const uploadDir = path.join(process.cwd(), "public", "uploads", localSubfolder);
        await fs.mkdir(uploadDir, { recursive: true });
        await fs.writeFile(path.join(uploadDir, fileName), bytes);

        return NextResponse.json({
          success: true,
          url: `/uploads/${localSubfolder}/${fileName}`,
          publicId: null,
          provider: "local",
        });
      } catch {
        // Serverless read-only FS fallback: inline data URI
        return NextResponse.json({
          success: true,
          url: `data:${file.type};base64,${bytes.toString("base64")}`,
          publicId: null,
          provider: "inline",
        });
      }
    }

    // 2. JSON Signature Request (backward compatible)
    const body = await request.json().catch(() => ({}));
    const folder = body.folder || "mm-carbon/products";
    const allowedFolders = [
      "mm-carbon/products",
      "mm-carbon/categories",
      "mm-carbon/gallery",
      "mm-carbon/banners",
      "mm-carbon/site",
    ];
    const targetFolder = allowedFolders.includes(folder) ? folder : "mm-carbon/products";
    const signatureData = generateUploadSignature(targetFolder);

    return NextResponse.json({
      success: true,
      ...signatureData,
    });
  } catch (error: unknown) {
    if (
      error instanceof Error &&
      (error.message === "UNAUTHORIZED" || error.message === "FORBIDDEN")
    ) {
      return NextResponse.json({ success: false, error: "Access denied" }, { status: 403 });
    }
    return NextResponse.json(
      { success: false, error: "Image upload failed" },
      { status: 500 }
    );
  }
}
