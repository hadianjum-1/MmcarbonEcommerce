import Image from "next/image";

interface SmartImageProps {
  src: string;
  alt: string;
  fill?: boolean;
  width?: number;
  height?: number;
  sizes?: string;
  className?: string;
  preload?: boolean;
  fetchPriority?: "high" | "low" | "auto";
  loading?: "lazy" | "eager";
}

function shouldSkipOptimization(src: string): boolean {
  if (!src) return true;
  if (src.startsWith("data:") || src.endsWith(".svg")) return true;
  if (src.startsWith("/")) return false;
  try {
    const parsed = new URL(src);
    return parsed.hostname !== "res.cloudinary.com";
  } catch {
    return true;
  }
}

export function SmartImage({
  src,
  alt,
  fill = true,
  width,
  height,
  sizes = "(max-width: 768px) 100vw, (max-width: 1280px) 50vw, 25vw",
  className = "object-cover object-center",
  preload,
  fetchPriority,
  loading,
}: SmartImageProps) {
  const unoptimized = shouldSkipOptimization(src);

  return (
    <Image
      src={src}
      alt={alt}
      {...(fill ? { fill: true, sizes } : { width: width || 800, height: height || 800, sizes })}
      className={className}
      unoptimized={unoptimized}
      {...(preload ? { preload: true } : {})}
      {...(fetchPriority && fetchPriority !== "auto" ? { fetchPriority } : {})}
      {...(!preload && loading ? { loading } : {})}
    />
  );
}
