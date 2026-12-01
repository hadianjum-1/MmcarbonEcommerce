"use client";

import { useState } from "react";
import Link from "next/link";
import { Heart, ShoppingBag, Star, Check } from "lucide-react";
import { useCart } from "@/lib/cart-context";
import { useWishlist } from "@/lib/wishlist-context";
import { SmartImage } from "@/components/ui/SmartImage";

export interface StorefrontProduct {
  id: string;
  name: string;
  slug: string;
  sku?: string;
  shortDescription?: string | null;
  basePrice: number;
  salePrice?: number | null;
  shippingRate?: number;
  stockQuantity?: number;
  isBestSeller?: boolean;
  rating?: string | null;
  reviewCount: number;
  primaryImage?: { url: string; alt?: string | null } | null;
  images?: Array<{ url: string; alt?: string | null; isPrimary?: boolean }>;
}

export function ProductCard({ product }: { product: StorefrontProduct }) {
  const { addToCart } = useCart();
  const { isWishlisted, toggleWishlist } = useWishlist();
  const [justAdded, setJustAdded] = useState(false);

  const imageObj =
    product.primaryImage ||
    product.images?.find((i) => i.isPrimary) ||
    product.images?.[0] ||
    null;

  const effectivePrice = Number(product.salePrice ?? product.basePrice);
  const hasDiscount =
    product.salePrice !== null &&
    product.salePrice !== undefined &&
    Number(product.salePrice) < Number(product.basePrice);
  const saved = isWishlisted(product.id);

  const handleAdd = () => {
    addToCart({
      productId: product.id,
      name: product.name,
      price: effectivePrice,
      shippingRate: Number(product.shippingRate || 0),
      quantity: 1,
      imageUrl: imageObj?.url,
    });
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 1400);
  };

  return (
    <article className="group flex flex-col justify-between border border-[#E5E7EB] bg-white transition-shadow duration-200 hover:border-[#343A40] hover:shadow-md">
      <div>
        <div className="relative aspect-[4/3] overflow-hidden bg-[#F4F5F6]">
          <Link
            href={`/products/${product.slug}`}
            className="block h-full w-full focus-visible:outline-2 focus-visible:outline-[#101418]"
          >
            {imageObj?.url ? (
              <SmartImage
                src={imageObj.url}
                alt={imageObj.alt || product.name}
                fill
                loading="lazy"
                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                className="object-cover object-center transition-transform duration-500 group-hover:scale-[1.03]"
              />
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center bg-[#101418] px-4 text-center text-white">
                <span className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#B52E32]">
                  MM Carbon
                </span>
                <span className="mt-1.5 line-clamp-2 text-xs font-medium text-zinc-300">
                  {product.name}
                </span>
              </div>
            )}
          </Link>

          {/* Subtle Top-Left Badges */}
          <div className="pointer-events-none absolute left-3 top-3 flex flex-col items-start gap-1.5">
            {product.isBestSeller && (
              <span className="bg-[#101418] px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-white">
                Best Seller
              </span>
            )}
            {hasDiscount && (
              <span className="bg-[#B52E32] px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em] text-white">
                Sale
              </span>
            )}
          </div>

          {/* Wishlist Toggle */}
          <button
            type="button"
            aria-label={saved ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
            aria-pressed={saved}
            onClick={() =>
              toggleWishlist({
                productId: product.id,
                name: product.name,
                slug: product.slug,
                price: effectivePrice,
                basePrice: Number(product.basePrice),
                shippingRate: Number(product.shippingRate || 0),
                imageUrl: imageObj?.url || null,
              })
            }
            className={`absolute right-3 top-3 flex h-9 w-9 items-center justify-center border bg-white/95 transition ${
              saved
                ? "border-[#B52E32] text-[#B52E32]"
                : "border-[#E5E7EB] text-[#343A40] hover:border-[#101418] hover:text-[#101418]"
            }`}
          >
            <Heart size={15} fill={saved ? "currentColor" : "none"} />
          </button>
        </div>

        <div className="p-5 pb-4">
          {product.sku && (
            <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-400">
              {product.sku}
            </p>
          )}
          <Link
            href={`/products/${product.slug}`}
            className="mt-1 block text-sm font-bold leading-snug text-[#101418] transition-colors hover:text-[#B52E32] line-clamp-2 font-heading"
          >
            {product.name}
          </Link>

          {product.shortDescription && (
            <p className="mt-1.5 text-xs leading-relaxed text-[#343A40]/80 line-clamp-2">
              {product.shortDescription}
            </p>
          )}

          {/* Render rating ONLY when verified customer reviews exist */}
          {product.reviewCount > 0 && product.rating && (
            <div className="mt-3 flex items-center gap-1.5 text-xs text-[#343A40]">
              <Star size={13} className="text-[#B52E32]" fill="currentColor" />
              <span className="font-bold text-[#101418]">{product.rating}</span>
              <span className="text-zinc-400">
                ({product.reviewCount} {product.reviewCount === 1 ? "review" : "reviews"})
              </span>
            </div>
          )}
        </div>
      </div>

      <div className="mt-auto flex items-center justify-between gap-3 border-t border-[#E5E7EB] px-5 py-4">
        <div>
          <div className="flex items-baseline gap-2">
            <span className="text-base font-extrabold text-[#101418] font-heading">
              ${effectivePrice.toFixed(2)}
            </span>
            {hasDiscount && (
              <span className="text-xs text-zinc-400 line-through">
                ${Number(product.basePrice).toFixed(2)}
              </span>
            )}
          </div>
          <span className="block text-[11px] text-zinc-500">
            {Number(product.shippingRate || 0) === 0
              ? "Free USA Shipping"
              : `+$${Number(product.shippingRate).toFixed(2)} Shipping`}
          </span>
        </div>

        <button
          type="button"
          onClick={handleAdd}
          className={`inline-flex items-center gap-1.5 border px-3.5 py-2 text-xs font-bold transition ${
            justAdded
              ? "border-[#101418] bg-[#101418] text-white"
              : "border-[#101418] bg-white text-[#101418] hover:bg-[#101418] hover:text-white"
          }`}
        >
          {justAdded ? (
            <>
              <Check size={14} /> Added
            </>
          ) : (
            <>
              <ShoppingBag size={14} /> Add to Cart
            </>
          )}
        </button>
      </div>
    </article>
  );
}
