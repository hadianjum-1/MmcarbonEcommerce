import crypto from "crypto";

export interface CloudinarySignatureResult {
  signature: string;
  timestamp: number;
  cloudName: string;
  apiKey: string;
  folder: string;
}

export function generateUploadSignature(folder: string = "mm-carbon/products"): CloudinarySignatureResult {
  const timestamp = Math.round(new Date().getTime() / 1000);
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME || "mm-carbon";
  const apiKey = process.env.CLOUDINARY_API_KEY || "";
  const apiSecret = process.env.CLOUDINARY_API_SECRET || "";

  // Cloudinary signature is sha1 of sorted parameters: folder=...&timestamp=... + apiSecret
  const paramsToSign = `folder=${folder}&timestamp=${timestamp}${apiSecret}`;
  const signature = crypto.createHash("sha1").update(paramsToSign).digest("hex");

  return {
    signature,
    timestamp,
    cloudName,
    apiKey,
    folder,
  };
}

export function getOptimizedImageUrl(
  publicIdOrUrl: string,
  options?: { width?: number; height?: number; crop?: string; quality?: string }
): string {
  if (!publicIdOrUrl) return "/placeholders/steering-wheel.png";
  if (!publicIdOrUrl.includes("res.cloudinary.com")) {
    return publicIdOrUrl;
  }

  const { width = 800, height, crop = "fill", quality = "auto" } = options || {};
  const transformation = `f_auto,q_${quality},w_${width}${height ? `,h_${height},c_${crop}` : ""}`;

  return publicIdOrUrl.replace("/upload/", `/upload/${transformation}/`);
}
