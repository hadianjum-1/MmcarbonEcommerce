"use client";

import Link from "next/link";
import { ShoppingBag, Trash2, Heart } from "lucide-react";
import { useCart } from "@/lib/cart-context";
import { useWishlist } from "@/lib/wishlist-context";
import { SmartImage } from "@/components/ui/SmartImage";

export default function WishlistPage() {
  const { addToCart } = useCart();
  const { wishlist, removeFromWishlist } = useWishlist();

  return (
    <main className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="mb-8 border-b border-[#E5E7EB] pb-6">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#B52E32]">
          Saved Parts
        </p>
        <h1 className="mt-2 text-3xl font-extrabold font-heading text-[#101418]">
          Your Wishlist
        </h1>
      </div>

      {wishlist.length === 0 ? (
        <div className="border border-[#E5E7EB] bg-[#F4F5F6] px-6 py-16 text-center">
          <Heart size={36} className="mx-auto text-zinc-400" />
          <h2 className="mt-4 text-base font-bold text-[#101418] font-heading">
            No saved parts yet
          </h2>
          <p className="mt-1 text-xs text-[#343A40]">
            Tap the heart icon on any product card to save parts for your build.
          </p>
          <Link
            href="/shop"
            className="mt-6 inline-block bg-[#B52E32] px-6 py-3 text-xs font-bold uppercase tracking-wider text-white transition hover:bg-[#962427]"
          >
            Explore Catalog
          </Link>
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {wishlist.map((item) => (
            <article
              key={item.productId}
              className="flex flex-col justify-between border border-[#E5E7EB] bg-white"
            >
              <div>
                <div className="relative aspect-[4/3] overflow-hidden bg-[#F4F5F6]">
                  {item.imageUrl ? (
                    <SmartImage
                      src={item.imageUrl}
                      alt={item.name}
                      fill
                      loading="lazy"
                      sizes="(max-width: 640px) 100vw, 25vw"
                      className="object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-[#101418] px-4 text-center text-xs font-bold text-zinc-300">
                      {item.name}
                    </div>
                  )}
                  <button
                    type="button"
                    aria-label={`Remove ${item.name} from wishlist`}
                    onClick={() => removeFromWishlist(item.productId)}
                    className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center border border-[#E5E7EB] bg-white text-[#343A40] hover:border-[#B52E32] hover:text-[#B52E32]"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>

                <div className="p-5">
                  <Link
                    href={`/products/${item.slug}`}
                    className="text-sm font-bold text-[#101418] hover:text-[#B52E32] line-clamp-2 font-heading"
                  >
                    {item.name}
                  </Link>
                  <p className="mt-2 text-base font-extrabold text-[#101418] font-heading">
                    ${Number(item.price).toFixed(2)}
                  </p>
                </div>
              </div>

              <div className="flex gap-2 border-t border-[#E5E7EB] p-4">
                <button
                  type="button"
                  onClick={() =>
                    addToCart({
                      productId: item.productId,
                      name: item.name,
                      price: item.price,
                      shippingRate: Number(item.shippingRate || 0),
                      quantity: 1,
                      imageUrl: item.imageUrl || undefined,
                    })
                  }
                  className="flex flex-1 items-center justify-center gap-1.5 bg-[#101418] py-2.5 text-xs font-bold text-white transition hover:bg-[#B52E32]"
                >
                  <ShoppingBag size={14} /> Add to Cart
                </button>
                <Link
                  href={`/products/${item.slug}`}
                  className="flex items-center justify-center border border-[#E5E7EB] px-3.5 py-2.5 text-xs font-bold text-[#101418] hover:border-[#101418]"
                >
                  View
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}
    </main>
  );
}
