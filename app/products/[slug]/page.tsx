"use client";

import { use, useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CarFront,
  Star,
  ShieldCheck,
  Truck,
  RotateCcw,
  Headphones,
  ShoppingBag,
  Heart,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  X,
  Minus,
  Plus,
  Clock,
  AlertTriangle,
  ArrowRight,
  Lock,
} from "lucide-react";
import { useCart } from "@/lib/cart-context";
import { useWishlist } from "@/lib/wishlist-context";
import { ProductCard, type StorefrontProduct } from "@/components/storefront/ProductCard";

interface ProductImageItem {
  id?: string;
  url: string;
  alt?: string | null;
  isPrimary?: boolean;
}

interface CustomizationChoice {
  id: string;
  name: string;
  additionalPrice: number | string;
  colorHex?: string | null;
}

interface CustomizationOption {
  id: string;
  name: string;
  isRequired?: boolean;
  choices: CustomizationChoice[];
}

interface ProductReviewItem {
  id: string;
  authorName: string;
  title?: string | null;
  vehicle?: string | null;
  rating: number;
  comment: string;
  createdAt?: string;
}

interface ProductFitmentItem {
  id?: string;
  generation?: string | null;
  compatibilityNotes?: string | null;
  model?: {
    name: string;
    make?: { name: string };
  };
  year?: { year: number } | null;
}

interface ProductDetailData {
  id: string;
  name: string;
  slug: string;
  sku: string;
  shortDescription?: string | null;
  description: string;
  basePrice: number;
  salePrice?: number | null;
  shippingRate: number;
  stockQuantity: number;
  isBestSeller?: boolean;
  specifications?: Record<string, string> | null;
  images: ProductImageItem[];
  categories?: Array<{ category: { id: string; name: string; slug: string } }>;
  customizationOptions?: CustomizationOption[];
  fitments?: ProductFitmentItem[];
  reviews: ProductReviewItem[];
  rating: string | null;
  reviewCount: number;
  ratingBreakdown?: Record<number, number>;
}

const PRODUCT_FAQS = [
  {
    q: "Does this include an airbag or use my factory OEM airbag?",
    a: "All MM Carbon steering wheels are built on genuine OEM-spec cores. Your factory airbag module, steering wheel buttons, paddle shifters, and wiring harness transfer directly onto the new wheel. An airbag is not included.",
  },
  {
    q: "How do I confirm this part fits my exact vehicle?",
    a: "Check the Vehicle Compatibility section under Product Details or use our Vehicle Fitment Lookup tool. If you are unsure about your trim or airbag shape, contact our team with your VIN or a photo of your current wheel before ordering.",
  },
  {
    q: "How long does shipping and delivery take?",
    a: "In-stock USA-ready parts typically dispatch within 1–2 business days with tracked courier delivery in 5–9 business days. Custom built-to-order configurations include pre-shipment QC inspection prior to dispatch.",
  },
  {
    q: "What is your return policy and warranty?",
    a: "Eligible unused items in original packaging are covered by our 30-day return policy, and every MM Carbon build is backed by a 1-year craftsmanship warranty against carbon delamination or stitching defects.",
  },
  {
    q: "Is checkout secure and what payment methods are accepted?",
    a: "All orders are processed through 256-bit SSL encrypted Stripe Checkout supporting Visa, Mastercard, American Express, Apple Pay, and Google Pay.",
  },
];

function getEstimatedDeliveryRange(): string {
  const now = new Date();
  const addDays = (days: number) => {
    const d = new Date(now);
    d.setDate(d.getDate() + days);
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  };
  return `${addDays(5)} – ${addDays(9)}`;
}

export default function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = use(params);
  const router = useRouter();
  const { addToCart } = useCart();
  const { isWishlisted, toggleWishlist } = useWishlist();

  const [product, setProduct] = useState<ProductDetailData | null>(null);
  const [relatedProducts, setRelatedProducts] = useState<StorefrontProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedImage, setSelectedImage] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const [selections, setSelections] = useState<Record<string, string>>({});
  const [added, setAdded] = useState(false);

  // Accordion states
  const [openDetailsAccordion, setOpenDetailsAccordion] = useState<
    "specs" | "fitment" | "box" | null
  >("specs");
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
  const [showReviewForm, setShowReviewForm] = useState(false);

  // Review Form state
  const [reviewAuthor, setReviewAuthor] = useState("");
  const [reviewTitle, setReviewTitle] = useState("");
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewVehicle, setReviewVehicle] = useState("");
  const [reviewComment, setReviewComment] = useState("");
  const [reviewError, setReviewError] = useState("");
  const [reviewSubmitted, setReviewSubmitted] = useState(false);
  const [submittingReview, setSubmittingReview] = useState(false);

  const deliveryWindow = useMemo(() => getEstimatedDeliveryRange(), []);

  useEffect(() => {
    setLoading(true);
    setSelectedImage(0);
    setQuantity(1);
    setAdded(false);
    fetch(`/api/products/${slug}`)
      .then((r) => r.json())
      .then((data) => {
        if (data.success && data.product) {
          setProduct(data.product);
          setRelatedProducts(data.relatedProducts || []);
          const initialSelections: Record<string, string> = {};
          data.product.customizationOptions?.forEach((opt: CustomizationOption) => {
            if (opt.choices?.length > 0) {
              initialSelections[opt.id] = opt.choices[0].id;
            }
          });
          setSelections(initialSelections);
        } else {
          setProduct(null);
          setRelatedProducts([]);
        }
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [slug]);

  useEffect(() => {
    if (!lightboxOpen || !product?.images?.length) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightboxOpen(false);
      else if (e.key === "ArrowRight") {
        setSelectedImage((prev) => (prev + 1) % product.images.length);
      } else if (e.key === "ArrowLeft") {
        setSelectedImage((prev) => (prev - 1 + product.images.length) % product.images.length);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [lightboxOpen, product?.images?.length]);

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 animate-pulse">
        <div className="h-4 w-56 bg-zinc-200 rounded mb-8" />
        <div className="grid gap-10 lg:grid-cols-2">
          <div className="aspect-square bg-[#f4f5f6] rounded-xl" />
          <div className="space-y-4">
            <div className="h-8 w-3/4 bg-zinc-200 rounded" />
            <div className="h-10 w-1/3 bg-zinc-200 rounded" />
            <div className="h-24 w-full bg-zinc-100 rounded" />
            <div className="h-12 w-full bg-zinc-200 rounded" />
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-24 text-center">
        <h1 className="font-heading text-2xl font-bold text-[#101418]">Product Not Found</h1>
        <p className="mt-2 text-sm text-zinc-500">
          This item may have been removed or updated in our catalog.
        </p>
        <Link
          href="/shop"
          className="mt-6 inline-flex items-center gap-2 bg-[#b52e32] px-6 py-3 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#962427] transition"
        >
          Return to Shop Catalog <ArrowRight size={14} />
        </Link>
      </div>
    );
  }

  const hasDiscount =
    product.salePrice !== null &&
    product.salePrice !== undefined &&
    Number(product.salePrice) < Number(product.basePrice);

  const unitBasePrice = Number(product.salePrice ?? product.basePrice);
  const extraTotal = Object.entries(selections).reduce((sum, [optId, choiceId]) => {
    const opt = product.customizationOptions?.find((o) => o.id === optId);
    const choice = opt?.choices?.find((c) => c.id === choiceId);
    return sum + Number(choice?.additionalPrice || 0);
  }, 0);
  const finalUnitPrice = unitBasePrice + extraTotal;
  const compareAtPrice = Number(product.basePrice) + extraTotal;
  const savingsAmount = hasDiscount ? compareAtPrice - finalUnitPrice : 0;
  const savingsPercent =
    hasDiscount && compareAtPrice > 0
      ? Math.round((savingsAmount / compareAtPrice) * 100)
      : 0;

  const primaryCategory = product.categories?.[0]?.category || null;
  const savedInWishlist = isWishlisted(product.id);
  const primaryImg =
    product.images?.find((i) => i.isPrimary) || product.images?.[0] || null;
  const shippingRate = Number(product.shippingRate || 0);

  const buildCartPayload = () => {
    const customizationNames: Record<string, string> = {};
    for (const [optId, choiceId] of Object.entries(selections)) {
      const opt = product.customizationOptions?.find((o) => o.id === optId);
      const choice = opt?.choices?.find((c) => c.id === choiceId);
      if (opt && choice) {
        customizationNames[opt.name] = choice.name;
      }
    }
    return {
      productId: product.id,
      name: product.name,
      price: finalUnitPrice,
      shippingRate,
      quantity,
      imageUrl: primaryImg?.url,
      customizations: selections,
      customizationNames,
    };
  };

  const handleAddToCart = () => {
    addToCart(buildCartPayload());
    setAdded(true);
    setTimeout(() => setAdded(false), 2200);
  };

  const handleBuyNow = () => {
    addToCart(buildCartPayload());
    router.push("/checkout");
  };

  const handleToggleWishlist = () => {
    toggleWishlist({
      productId: product.id,
      slug: product.slug,
      name: product.name,
      price: finalUnitPrice,
      imageUrl: primaryImg?.url,
    });
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setReviewError("");
    if (!reviewAuthor.trim() || !reviewComment.trim()) {
      setReviewError("Please enter your name and review comment.");
      return;
    }
    setSubmittingReview(true);
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: product.id,
          slug,
          authorName: reviewAuthor.trim(),
          title: reviewTitle.trim() || undefined,
          rating: reviewRating,
          vehicle: reviewVehicle.trim() || undefined,
          comment: reviewComment.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Could not submit review.");
      }
      setReviewSubmitted(true);
      setReviewAuthor("");
      setReviewTitle("");
      setReviewVehicle("");
      setReviewComment("");
      setReviewRating(5);
    } catch (err: unknown) {
      setReviewError(err instanceof Error ? err.message : "Failed to submit review.");
    } finally {
      setSubmittingReview(false);
    }
  };

  // Extract clean bullet highlights from specifications or description
  const specEntries = [
    {
      label: "Material & Finish",
      value: product.specifications?.material || "Genuine 3K Carbon Fiber & Performance Grip",
    },
    {
      label: "Profile / Geometry",
      value: product.specifications?.shape || "Ergonomic Flat-Bottom Sport Contour",
    },
    {
      label: "Stitching",
      value: product.specifications?.stitching || "Hand-Stitched Reinforced Motorsport Seam",
    },
    {
      label: "Center Marker",
      value: product.specifications?.centerStripe || "12 O'Clock Alignment Stripe",
    },
    {
      label: "OEM Integration",
      value:
        product.specifications?.airbagNotice ||
        "Direct transfer of factory OEM airbag, buttons & harness",
    },
    {
      label: "Part SKU",
      value: product.sku,
    },
  ];

  const ratingBreakdown = product.ratingBreakdown || { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };

  return (
    <div className="bg-white text-[#101418]">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
        {/* 1. Breadcrumb */}
        <nav
          aria-label="Breadcrumb"
          className="mb-6 flex flex-wrap items-center gap-1.5 text-xs text-zinc-500"
        >
          <Link href="/" className="hover:text-[#101418] transition">
            Home
          </Link>
          <span>/</span>
          <Link href="/shop" className="hover:text-[#101418] transition">
            Shop
          </Link>
          {primaryCategory && (
            <>
              <span>/</span>
              <Link
                href={`/categories/${primaryCategory.slug}`}
                className="hover:text-[#101418] transition"
              >
                {primaryCategory.name}
              </Link>
            </>
          )}
          <span>/</span>
          <span className="font-semibold text-[#101418] line-clamp-1">{product.name}</span>
        </nav>

        {/* 2. Above-the-Fold Product Hero (Image Gallery + High-Converting Buy Box) */}
        <div className="grid gap-8 lg:grid-cols-12 lg:gap-12 items-start">
          {/* LEFT: Product Image Gallery */}
          <div className="lg:col-span-6">
            <div className="relative aspect-square overflow-hidden rounded-xl border border-[#e5e7eb] bg-[#f4f5f6] flex items-center justify-center group">
              {hasDiscount && savingsPercent > 0 && (
                <span className="absolute top-3.5 left-3.5 z-10 rounded-md bg-[#b52e32] px-2.5 py-1 text-xs font-extrabold text-white shadow-xs">
                  -{savingsPercent}%
                </span>
              )}

              {product.images?.[selectedImage]?.url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={product.images[selectedImage].url}
                  alt={product.images[selectedImage].alt || product.name}
                  onClick={() => setLightboxOpen(true)}
                  className="h-full w-full cursor-zoom-in object-cover object-center transition duration-500 group-hover:scale-[1.03]"
                />
              ) : (
                <CarFront size={110} className="text-zinc-300" strokeWidth={1} />
              )}

              {product.images?.[selectedImage]?.url && (
                <button
                  type="button"
                  onClick={() => setLightboxOpen(true)}
                  aria-label="Zoom product image"
                  className="absolute bottom-3.5 right-3.5 flex h-10 w-10 items-center justify-center rounded-full border border-zinc-200 bg-white/95 text-[#101418] shadow-sm transition hover:bg-[#101418] hover:text-white"
                >
                  <ZoomIn size={17} />
                </button>
              )}
            </div>

            {/* Thumbnail Strip */}
            {product.images?.length > 1 && (
              <div className="mt-3.5 grid grid-cols-5 gap-2.5 sm:gap-3">
                {product.images.map((img, idx) => (
                  <button
                    key={`${img.url}-${idx}`}
                    type="button"
                    onClick={() => setSelectedImage(idx)}
                    aria-label={`View image ${idx + 1}`}
                    className={`aspect-square overflow-hidden rounded-lg border bg-[#f4f5f6] transition ${
                      selectedImage === idx
                        ? "border-[#101418] ring-2 ring-[#101418]/15"
                        : "border-[#e5e7eb] opacity-80 hover:opacity-100 hover:border-zinc-400"
                    }`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={img.url}
                      alt={img.alt || `${product.name} view ${idx + 1}`}
                      className="h-full w-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* RIGHT: Buy Box (Pricing, Variants, Quantity, CTAs, Delivery) */}
          <div className="lg:col-span-6 lg:sticky lg:top-24">
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold uppercase tracking-wider">
              {primaryCategory && (
                <Link
                  href={`/categories/${primaryCategory.slug}`}
                  className="text-[#b52e32] hover:underline"
                >
                  {primaryCategory.name}
                </Link>
              )}
              {primaryCategory && <span className="text-zinc-300">·</span>}
              <span className="text-zinc-400 font-mono">SKU: {product.sku}</span>
              {product.isBestSeller && (
                <span className="rounded bg-[#101418] px-2 py-0.5 text-[10px] text-white">
                  Best Seller
                </span>
              )}
            </div>

            <h1 className="mt-2 font-heading text-2xl font-extrabold tracking-tight text-[#101418] sm:text-3xl leading-tight">
              {product.name}
            </h1>

            {/* Real Rating Row (only shown when real approved reviews exist) */}
            {product.reviewCount > 0 && product.rating && (
              <a
                href="#customer-reviews"
                className="mt-2.5 inline-flex items-center gap-2 text-xs hover:underline"
              >
                <span className="flex items-center text-amber-500">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star
                      key={i}
                      size={14}
                      fill={i < Math.round(Number(product.rating)) ? "currentColor" : "none"}
                    />
                  ))}
                </span>
                <span className="font-bold text-[#101418]">{product.rating}</span>
                <span className="text-zinc-500">
                  ({product.reviewCount} {product.reviewCount === 1 ? "Review" : "Reviews"})
                </span>
              </a>
            )}

            {/* Pricing, Discounts & Offers */}
            <div className="mt-5 border-y border-[#e5e7eb] py-4">
              <div className="flex flex-wrap items-baseline gap-3">
                <span className="font-heading text-3xl font-extrabold text-[#101418]">
                  ${finalUnitPrice.toFixed(2)}
                </span>
                {hasDiscount && (
                  <span className="text-lg text-zinc-400 line-through">
                    ${compareAtPrice.toFixed(2)}
                  </span>
                )}
                <span
                  className={`ml-auto inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold ${
                    product.stockQuantity > 0
                      ? "bg-emerald-50 text-emerald-700"
                      : "bg-zinc-100 text-zinc-700"
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      product.stockQuantity > 0 ? "bg-emerald-600" : "bg-zinc-500"
                    }`}
                  />
                  {product.stockQuantity > 0
                    ? `In Stock (${product.stockQuantity} Ready)`
                    : "Built to Order"}
                </span>
              </div>

              <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs">
                {hasDiscount && savingsAmount > 0 && (
                  <span className="font-bold text-emerald-700">
                    You save ${savingsAmount.toFixed(2)} ({savingsPercent}%)
                  </span>
                )}
                <span className="text-zinc-500">
                  {shippingRate === 0
                    ? "Free Tracked USA Shipping"
                    : `+$${shippingRate.toFixed(2)} Tracked USA Shipping`}
                </span>
              </div>
            </div>

            {/* Short Summary */}
            {product.shortDescription && (
              <p className="mt-4 text-sm text-[#343a40] leading-relaxed">
                {product.shortDescription}
              </p>
            )}

            {/* Dynamic Customization Options / Swatches */}
            {product.customizationOptions && product.customizationOptions.length > 0 && (
              <div className="mt-5 space-y-4">
                {product.customizationOptions.map((opt) => {
                  const selectedChoice = opt.choices?.find(
                    (c) => c.id === selections[opt.id]
                  );
                  const hasSwatches = opt.choices?.some((c) => Boolean(c.colorHex));
                  return (
                    <div key={opt.id}>
                      <div className="flex items-center justify-between text-xs mb-2">
                        <span className="font-bold text-[#101418]">
                          {opt.name}:{" "}
                          <span className="font-normal text-zinc-600">
                            {selectedChoice?.name || "Select"}
                          </span>
                        </span>
                      </div>

                      {hasSwatches ? (
                        <div className="flex flex-wrap items-center gap-2.5">
                          {opt.choices.map((choice) => {
                            const isSelected = selections[opt.id] === choice.id;
                            return (
                              <button
                                key={choice.id}
                                type="button"
                                onClick={() =>
                                  setSelections((p) => ({ ...p, [opt.id]: choice.id }))
                                }
                                title={choice.name}
                                className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs transition ${
                                  isSelected
                                    ? "border-[#101418] bg-[#101418] text-white font-bold"
                                    : "border-[#e5e7eb] bg-white text-[#343a40] hover:border-[#101418]"
                                }`}
                              >
                                {choice.colorHex && (
                                  <span
                                    className="h-3.5 w-3.5 rounded-full border border-black/20 shrink-0"
                                    style={{ backgroundColor: choice.colorHex }}
                                  />
                                )}
                                <span>{choice.name}</span>
                                {Number(choice.additionalPrice) > 0 && (
                                  <span className="text-[10px] opacity-80">
                                    +${Number(choice.additionalPrice)}
                                  </span>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                          {opt.choices.map((choice) => {
                            const isSelected = selections[opt.id] === choice.id;
                            return (
                              <button
                                key={choice.id}
                                type="button"
                                onClick={() =>
                                  setSelections((p) => ({ ...p, [opt.id]: choice.id }))
                                }
                                className={`flex items-center justify-between rounded-lg border px-3 py-2.5 text-left text-xs transition ${
                                  isSelected
                                    ? "border-[#101418] bg-[#101418] text-white font-bold"
                                    : "border-[#e5e7eb] bg-white text-[#343a40] hover:border-[#101418]"
                                }`}
                              >
                                <span className="truncate">{choice.name}</span>
                                {Number(choice.additionalPrice) > 0 && (
                                  <span className="ml-1.5 text-[10px] opacity-80 shrink-0">
                                    +${Number(choice.additionalPrice)}
                                  </span>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* Quantity Selector */}
            <div className="mt-5">
              <label
                htmlFor="pdp-qty"
                className="block text-xs font-bold text-[#101418] mb-2"
              >
                Quantity:
              </label>
              <div className="inline-flex items-center rounded-lg border border-[#e5e7eb] bg-white">
                <button
                  type="button"
                  aria-label="Decrease quantity"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="flex h-10 w-10 items-center justify-center text-zinc-600 hover:bg-[#f4f5f6] hover:text-[#101418] transition"
                >
                  <Minus size={14} />
                </button>
                <input
                  id="pdp-qty"
                  type="number"
                  min={1}
                  max={20}
                  value={quantity}
                  onChange={(e) =>
                    setQuantity(Math.min(20, Math.max(1, Number(e.target.value) || 1)))
                  }
                  className="w-12 text-center text-sm font-bold text-[#101418] outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                />
                <button
                  type="button"
                  aria-label="Increase quantity"
                  onClick={() => setQuantity((q) => Math.min(20, q + 1))}
                  className="flex h-10 w-10 items-center justify-center text-zinc-600 hover:bg-[#f4f5f6] hover:text-[#101418] transition"
                >
                  <Plus size={14} />
                </button>
              </div>
            </div>

            {/* Primary CTA Stack (Add to Cart + Wishlist + Buy Now) */}
            <div className="mt-5 space-y-2.5">
              <div className="flex items-stretch gap-2.5">
                <button
                  type="button"
                  onClick={handleAddToCart}
                  className={`flex flex-1 items-center justify-center gap-2 rounded-lg py-3.5 px-6 text-sm font-bold text-white transition shadow-xs ${
                    added
                      ? "bg-emerald-600 hover:bg-emerald-700"
                      : "bg-[#b52e32] hover:bg-[#962427]"
                  }`}
                >
                  {added ? (
                    <>
                      <Check size={17} /> Added to Cart
                    </>
                  ) : (
                    <>
                      <ShoppingBag size={17} /> Add to Cart — $
                      {(finalUnitPrice * quantity).toFixed(2)}
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleToggleWishlist}
                  aria-label={savedInWishlist ? "Remove from wishlist" : "Save to wishlist"}
                  aria-pressed={savedInWishlist}
                  className={`flex w-12 shrink-0 items-center justify-center rounded-lg border transition ${
                    savedInWishlist
                      ? "border-[#b52e32] bg-red-50 text-[#b52e32]"
                      : "border-[#e5e7eb] bg-white text-zinc-600 hover:border-[#101418] hover:text-[#101418]"
                  }`}
                >
                  <Heart size={18} fill={savedInWishlist ? "currentColor" : "none"} />
                </button>
              </div>

              <button
                type="button"
                onClick={handleBuyNow}
                className="flex w-full items-center justify-center gap-2 rounded-lg border border-[#101418] bg-white py-3.5 px-6 text-sm font-bold text-[#101418] transition hover:bg-[#101418] hover:text-white"
              >
                Buy Now
              </button>
            </div>

            {/* Estimated Delivery & Secure Payment Strip */}
            <div className="mt-4 space-y-2.5">
              <p className="flex items-center gap-2 text-xs text-zinc-600">
                <Clock size={14} className="text-emerald-600 shrink-0" />
                <span>
                  Order now for estimated delivery by{" "}
                  <strong className="text-[#101418]">{deliveryWindow}</strong>
                </span>
              </p>

              <div className="flex flex-wrap items-center gap-2 pt-1 text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                <span className="inline-flex items-center gap-1 text-zinc-600 mr-1">
                  <Lock size={11} className="text-[#b52e32]" /> Stripe Checkout:
                </span>
                {["Visa", "Mastercard", "Amex", "Apple Pay", "Google Pay"].map((badge) => (
                  <span
                    key={badge}
                    className="rounded border border-[#e5e7eb] bg-[#f4f5f6] px-2 py-0.5 text-[#343a40]"
                  >
                    {badge}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* 3. Four-Column Trust & Benefit Bar */}
        <section className="mt-10 grid grid-cols-2 gap-4 rounded-xl border border-[#e5e7eb] bg-[#f4f5f6]/70 p-5 lg:grid-cols-4">
          <div className="flex items-start gap-3">
            <Truck size={18} className="mt-0.5 shrink-0 text-[#b52e32]" />
            <div>
              <p className="text-xs font-bold text-[#101418]">
                {shippingRate === 0 ? "Free Tracked Shipping" : "Insured USA Shipping"}
              </p>
              <p className="mt-0.5 text-[11px] text-zinc-500">
                {shippingRate === 0
                  ? "Complimentary tracked delivery"
                  : `$${shippingRate.toFixed(2)} flat rate per unit`}
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <RotateCcw size={18} className="mt-0.5 shrink-0 text-[#b52e32]" />
            <div>
              <p className="text-xs font-bold text-[#101418]">Easy Returns</p>
              <p className="mt-0.5 text-[11px] text-zinc-500">30-day eligible returns</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <ShieldCheck size={18} className="mt-0.5 shrink-0 text-[#b52e32]" />
            <div>
              <p className="text-xs font-bold text-[#101418]">Secure Payment</p>
              <p className="mt-0.5 text-[11px] text-zinc-500">100% encrypted Stripe checkout</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Headphones size={18} className="mt-0.5 shrink-0 text-[#b52e32]" />
            <div>
              <p className="text-xs font-bold text-[#101418]">Fitment Support</p>
              <p className="mt-0.5 text-[11px] text-zinc-500">Direct specialist assistance</p>
            </div>
          </div>
        </section>

        {/* 4. Three-Column Conversion Bento: Product Details | Customer Reviews | FAQ */}
        <section className="mt-10 grid gap-6 lg:grid-cols-3 items-start">
          {/* COLUMN 1: Product Description + Expandable Specifications / Compatibility / Box */}
          <div className="rounded-xl border border-[#e5e7eb] bg-white p-6">
            <h2 className="font-heading text-base font-extrabold text-[#101418]">
              Product Description
            </h2>
            <p className="mt-3 text-xs text-[#343a40] leading-relaxed whitespace-pre-line">
              {product.description}
            </p>

            <ul className="mt-4 space-y-2 text-xs text-[#343a40]">
              <li className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#b52e32]" />
                <span>Built on OEM-spec core geometry for clean bolt-on fitment</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#b52e32]" />
                <span>Transfers factory airbag module, buttons &amp; wiring harness</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#b52e32]" />
                <span>Studio QC inspected &amp; backed by 1-year craftsmanship warranty</span>
              </li>
            </ul>

            {/* Accordions inside Product Details */}
            <div className="mt-6 divide-y divide-[#e5e7eb] border-t border-[#e5e7eb]">
              {/* Specifications */}
              <div>
                <button
                  type="button"
                  onClick={() =>
                    setOpenDetailsAccordion(openDetailsAccordion === "specs" ? null : "specs")
                  }
                  className="flex w-full items-center justify-between py-3.5 text-left text-xs font-bold text-[#101418]"
                >
                  <span>Specifications</span>
                  <ChevronDown
                    size={15}
                    className={`text-zinc-500 transition ${
                      openDetailsAccordion === "specs" ? "rotate-180" : ""
                    }`}
                  />
                </button>
                {openDetailsAccordion === "specs" && (
                  <dl className="pb-4 space-y-2 text-[11px]">
                    {specEntries.map((spec) => (
                      <div
                        key={spec.label}
                        className="flex justify-between gap-3 border-b border-zinc-100 pb-1.5 last:border-0"
                      >
                        <dt className="font-semibold text-zinc-500 shrink-0">{spec.label}</dt>
                        <dd className="text-right text-[#101418] font-medium">{spec.value}</dd>
                      </div>
                    ))}
                  </dl>
                )}
              </div>

              {/* Vehicle Compatibility */}
              <div>
                <button
                  type="button"
                  onClick={() =>
                    setOpenDetailsAccordion(openDetailsAccordion === "fitment" ? null : "fitment")
                  }
                  className="flex w-full items-center justify-between py-3.5 text-left text-xs font-bold text-[#101418]"
                >
                  <span>
                    Vehicle Compatibility ({product.fitments?.length || 0})
                  </span>
                  <ChevronDown
                    size={15}
                    className={`text-zinc-500 transition ${
                      openDetailsAccordion === "fitment" ? "rotate-180" : ""
                    }`}
                  />
                </button>
                {openDetailsAccordion === "fitment" && (
                  <div className="pb-4 space-y-2 text-[11px] text-zinc-600">
                    {product.fitments && product.fitments.length > 0 ? (
                      product.fitments.map((f, idx) => (
                        <div
                          key={f.id || idx}
                          className="rounded-lg bg-[#f4f5f6] px-3 py-2 flex items-center justify-between gap-2"
                        >
                          <span className="font-bold text-[#101418]">
                            {f.model?.make?.name} {f.model?.name}
                            {f.year?.year ? ` (${f.year.year})` : ""}
                          </span>
                          <span className="text-zinc-500 truncate">
                            {f.generation || "Direct Fit"}
                          </span>
                        </div>
                      ))
                    ) : (
                      <p>
                        Contact our team with your year, make, and model to confirm exact fitment before dispatch.
                      </p>
                    )}
                    <Link
                      href="/vehicle-fitment"
                      className="inline-flex items-center gap-1 pt-1 font-bold text-[#b52e32] hover:underline"
                    >
                      Open Vehicle Fitment Tool <ArrowRight size={12} />
                    </Link>
                  </div>
                )}
              </div>

              {/* What's in the Box & Safety Notice */}
              <div>
                <button
                  type="button"
                  onClick={() =>
                    setOpenDetailsAccordion(openDetailsAccordion === "box" ? null : "box")
                  }
                  className="flex w-full items-center justify-between py-3.5 text-left text-xs font-bold text-[#101418]"
                >
                  <span>What&apos;s in the Box &amp; Safety</span>
                  <ChevronDown
                    size={15}
                    className={`text-zinc-500 transition ${
                      openDetailsAccordion === "box" ? "rotate-180" : ""
                    }`}
                  />
                </button>
                {openDetailsAccordion === "box" && (
                  <div className="pb-4 space-y-3 text-[11px] text-zinc-600 leading-relaxed">
                    <ul className="space-y-1.5">
                      <li>• 1× {product.name}</li>
                      <li>• Foam-cushioned protective shipping packaging</li>
                      <li>• Installation &amp; torque reference checklist</li>
                    </ul>
                    <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50/70 p-2.5 text-amber-900">
                      <AlertTriangle size={14} className="mt-0.5 shrink-0 text-amber-700" />
                      <span>
                        Airbag module is not included. Disconnect negative battery terminal for 15 minutes before installation; professional install recommended.
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* COLUMN 2: Customer Reviews & Star Distribution */}
          <div
            id="customer-reviews"
            className="rounded-xl border border-[#e5e7eb] bg-white p-6 scroll-mt-24"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-heading text-base font-extrabold text-[#101418]">
                Customer Reviews
              </h2>
              <button
                type="button"
                onClick={() => {
                  setShowReviewForm((prev) => !prev);
                  setReviewSubmitted(false);
                }}
                className="text-xs font-bold text-[#b52e32] hover:underline"
              >
                {showReviewForm ? "Close Form" : "Write a Review"}
              </button>
            </div>

            {/* Rating Summary & 5->1 Bars */}
            <div className="mt-4 border-b border-[#e5e7eb] pb-5">
              <div className="flex items-baseline gap-2">
                <span className="font-heading text-3xl font-extrabold text-[#101418]">
                  {product.rating ?? "—"}
                </span>
                <Star size={18} className="text-amber-500" fill="currentColor" />
                <span className="text-xs text-zinc-500">
                  {product.reviewCount > 0
                    ? `Based on ${product.reviewCount} verified ${
                        product.reviewCount === 1 ? "review" : "reviews"
                      }`
                    : "No reviews yet"}
                </span>
              </div>

              <div className="mt-3.5 space-y-1.5">
                {[5, 4, 3, 2, 1].map((star) => {
                  const count = ratingBreakdown[star] || 0;
                  const pct =
                    product.reviewCount > 0
                      ? Math.round((count / product.reviewCount) * 100)
                      : 0;
                  return (
                    <div key={star} className="flex items-center gap-2 text-[11px]">
                      <span className="w-7 font-bold text-zinc-600 flex items-center gap-0.5">
                        {star}
                        <Star size={10} className="text-amber-500" fill="currentColor" />
                      </span>
                      <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#f4f5f6]">
                        <div
                          className="h-full rounded-full bg-amber-400 transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="w-6 text-right text-zinc-400 font-mono">{count}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Inline Write a Review Form */}
            {showReviewForm && (
              <div className="mt-4 rounded-xl border border-[#e5e7eb] bg-[#f4f5f6]/60 p-4">
                {reviewSubmitted ? (
                  <div
                    role="status"
                    className="rounded-lg bg-emerald-50 border border-emerald-200 p-3.5 text-xs text-emerald-800 space-y-2"
                  >
                    <p className="font-bold">Thank you! Your review has been submitted.</p>
                    <p>It will appear publicly once verified by our moderation team.</p>
                  </div>
                ) : (
                  <form onSubmit={handleReviewSubmit} method="POST" className="space-y-3 text-xs">
                    {reviewError && (
                      <div
                        role="alert"
                        className="rounded-lg bg-red-50 border border-red-200 p-2.5 font-semibold text-[#b52e32]"
                      >
                        {reviewError}
                      </div>
                    )}

                    <div>
                      <span className="block font-bold text-zinc-700 mb-1.5">Rating *</span>
                      <div className="flex items-center gap-1.5">
                        {[1, 2, 3, 4, 5].map((val) => (
                          <button
                            key={val}
                            type="button"
                            onClick={() => setReviewRating(val)}
                            aria-label={`${val} stars`}
                            className={`rounded-md border px-2.5 py-1 font-bold transition inline-flex items-center gap-0.5 ${
                              reviewRating === val
                                ? "border-[#101418] bg-[#101418] text-white"
                                : "border-zinc-200 bg-white text-zinc-600"
                            }`}
                          >
                            {val}
                            <Star size={11} className="text-amber-400" fill="currentColor" />
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        required
                        placeholder="Your Name *"
                        value={reviewAuthor}
                        onChange={(e) => setReviewAuthor(e.target.value)}
                        className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs outline-none focus:border-[#101418]"
                      />
                      <input
                        type="text"
                        placeholder="Vehicle (Optional)"
                        value={reviewVehicle}
                        onChange={(e) => setReviewVehicle(e.target.value)}
                        className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs outline-none focus:border-[#101418]"
                      />
                    </div>

                    <input
                      type="text"
                      placeholder="Review Headline (Optional)"
                      value={reviewTitle}
                      onChange={(e) => setReviewTitle(e.target.value)}
                      className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs outline-none focus:border-[#101418]"
                    />

                    <textarea
                      required
                      rows={3}
                      placeholder="Share your feedback on finish, fitment & driving feel *"
                      value={reviewComment}
                      onChange={(e) => setReviewComment(e.target.value)}
                      className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs outline-none focus:border-[#101418]"
                    />

                    <button
                      type="submit"
                      disabled={submittingReview}
                      className="w-full rounded-lg bg-[#b52e32] py-2.5 font-bold text-white hover:bg-[#962427] transition disabled:opacity-50"
                    >
                      {submittingReview ? "Submitting..." : "Submit Review"}
                    </button>
                  </form>
                )}
              </div>
            )}

            {/* Published Reviews List */}
            <div className="mt-4 space-y-4">
              {product.reviews.length > 0 ? (
                product.reviews.slice(0, 4).map((rev) => (
                  <article
                    key={rev.id}
                    className="border-b border-zinc-100 pb-4 last:border-0 last:pb-0 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex items-center text-amber-500">
                        {Array.from({ length: rev.rating }).map((_, i) => (
                          <Star key={i} size={12} fill="currentColor" />
                        ))}
                      </span>
                      {rev.createdAt && (
                        <span className="text-[10px] text-zinc-400">
                          {new Date(rev.createdAt).toLocaleDateString()}
                        </span>
                      )}
                    </div>
                    {rev.title && (
                      <p className="mt-1.5 font-bold text-[#101418]">{rev.title}</p>
                    )}
                    <p className="mt-1 text-zinc-600 leading-relaxed">{rev.comment}</p>
                    <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-zinc-400">
                      <span className="font-semibold text-zinc-600">{rev.authorName}</span>
                      {rev.vehicle && (
                        <span className="text-[#b52e32] font-semibold">· {rev.vehicle}</span>
                      )}
                      <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                        · <Check size={11} /> Verified
                      </span>
                    </div>
                  </article>
                ))
              ) : (
                <div className="rounded-lg border border-dashed border-zinc-200 bg-[#f4f5f6]/60 p-5 text-center text-xs text-zinc-500">
                  <p>No published reviews for this item yet.</p>
                  <button
                    type="button"
                    onClick={() => setShowReviewForm(true)}
                    className="mt-2.5 inline-flex items-center gap-1 rounded-lg border border-[#101418] bg-white px-3.5 py-1.5 font-bold text-[#101418] hover:bg-[#101418] hover:text-white transition"
                  >
                    Be the First to Review
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* COLUMN 3: Frequently Asked Questions */}
          <div className="rounded-xl border border-[#e5e7eb] bg-white p-6">
            <h2 className="font-heading text-base font-extrabold text-[#101418]">
              Frequently Asked Questions
            </h2>

            <div className="mt-4 divide-y divide-[#e5e7eb]">
              {PRODUCT_FAQS.map((faq, idx) => {
                const isOpen = openFaqIndex === idx;
                return (
                  <div key={faq.q}>
                    <button
                      type="button"
                      onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                      className="flex w-full items-start justify-between gap-3 py-3.5 text-left text-xs font-bold text-[#101418] hover:text-[#b52e32] transition"
                    >
                      <span>{faq.q}</span>
                      <ChevronDown
                        size={15}
                        className={`mt-0.5 shrink-0 text-zinc-400 transition ${
                          isOpen ? "rotate-180 text-[#b52e32]" : ""
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <p className="pb-3.5 text-xs text-zinc-600 leading-relaxed">{faq.a}</p>
                    )}
                  </div>
                );
              })}
            </div>

            <Link
              href="/faq"
              className="mt-4 flex w-full items-center justify-center rounded-lg border border-[#e5e7eb] bg-[#f4f5f6] py-2.5 text-xs font-bold text-[#101418] hover:border-[#101418] hover:bg-white transition"
            >
              View All FAQs
            </Link>
          </div>
        </section>

        {/* 5. Related Products */}
        {relatedProducts.length > 0 && (
          <section className="mt-14 border-t border-[#e5e7eb] pt-10">
            <div className="mb-6 flex items-center justify-between gap-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#b52e32]">
                  Complete Your Build
                </p>
                <h2 className="mt-1 font-heading text-2xl font-extrabold text-[#101418]">
                  Related Products
                </h2>
              </div>
              <Link
                href="/shop"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#101418] hover:text-[#b52e32] transition"
              >
                Shop All <ArrowRight size={14} />
              </Link>
            </div>

            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {relatedProducts.map((rp) => (
                <ProductCard key={rp.id} product={rp} />
              ))}
            </div>
          </section>
        )}
      </div>

      {/* Fullscreen Image Lightbox */}
      {lightboxOpen && product.images?.[selectedImage]?.url && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={product.name}
          onClick={() => setLightboxOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#101418]/90 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-4xl w-full bg-[#101418] overflow-hidden rounded-xl"
          >
            <button
              type="button"
              aria-label="Close zoom preview"
              onClick={() => setLightboxOpen(false)}
              className="absolute right-3 top-3 z-20 flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-[#101418] hover:bg-[#b52e32] hover:text-white transition"
            >
              <X size={18} />
            </button>

            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={product.images[selectedImage].url}
              alt={product.images[selectedImage].alt || product.name}
              className="max-h-[82vh] w-full object-contain"
            />

            {product.images.length > 1 && (
              <>
                <button
                  type="button"
                  aria-label="Previous image"
                  onClick={() =>
                    setSelectedImage(
                      (prev) => (prev - 1 + product.images.length) % product.images.length
                    )
                  }
                  className="absolute left-3 top-1/2 -translate-y-1/2 flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-[#101418] hover:bg-[#101418] hover:text-white transition"
                >
                  <ChevronLeft size={18} />
                </button>
                <button
                  type="button"
                  aria-label="Next image"
                  onClick={() =>
                    setSelectedImage((prev) => (prev + 1) % product.images.length)
                  }
                  className="absolute right-3 top-1/2 -translate-y-1/2 flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-[#101418] hover:bg-[#101418] hover:text-white transition"
                >
                  <ChevronRight size={18} />
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
