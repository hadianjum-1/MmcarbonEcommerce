"use client";

import { use, useState, useEffect } from "react";
import { useCart } from "@/lib/cart-context";
import Link from "next/link";
import {
  CarFront,
  Star,
  ShieldCheck,
  Truck,
  AlertTriangle,
  ShoppingBag,
} from "lucide-react";

export default function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = use(params);
  const { addToCart } = useCart();
  const [product, setProduct] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [selectedImage, setSelectedImage] = useState(0);
  const [activeTab, setActiveTab] = useState<"specs" | "fitment" | "installation" | "reviews">("specs");
  const [selections, setSelections] = useState<Record<string, string>>({});
  const [added, setAdded] = useState(false);

  // Review Form state
  const [reviewAuthor, setReviewAuthor] = useState("");
  const [reviewTitle, setReviewTitle] = useState("");
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewVehicle, setReviewVehicle] = useState("");
  const [reviewComment, setReviewComment] = useState("");
  const [reviewError, setReviewError] = useState("");
  const [reviewSubmitted, setReviewSubmitted] = useState(false);
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    setLoading(true);
    fetch(`/api/products/${slug}`)
      .then((r) => r.json())
      .then((data) => {
        if (data.success && data.product) {
          setProduct(data.product);
          // Set initial option choices
          const initialSelections: Record<string, string> = {};
          data.product.customizationOptions?.forEach((opt: any) => {
            if (opt.choices?.length > 0) {
              initialSelections[opt.id] = opt.choices[0].id;
            }
          });
          setSelections(initialSelections);
        } else {
          setProduct(null);
        }
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-24 text-center text-sm font-semibold text-zinc-500">
        Loading performance product details...
      </div>
    );
  }

  if (!product) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-24 text-center">
        <h1 className="text-2xl font-bold">Product Not Found</h1>
        <Link href="/shop" className="mt-4 inline-block text-sm font-bold text-[#b52e32] hover:underline">
          Return to Shop Catalog
        </Link>
      </div>
    );
  }

  const basePrice = Number(product.salePrice ?? product.basePrice);
  const extraTotal = Object.entries(selections).reduce((sum, [optId, choiceId]) => {
    const opt = product.customizationOptions?.find((o: any) => o.id === optId);
    const choice = opt?.choices?.find((c: any) => c.id === choiceId);
    return sum + Number(choice?.additionalPrice || 0);
  }, 0);
  const finalPrice = basePrice + extraTotal;

  const handleAddToCart = () => {
    const customizationNames: Record<string, string> = {};
    for (const [optId, choiceId] of Object.entries(selections)) {
      const opt = product.customizationOptions?.find((o: any) => o.id === optId);
      const choice = opt?.choices?.find((c: any) => c.id === choiceId);
      if (opt && choice) {
        customizationNames[opt.name] = choice.name;
      }
    }

    const primaryImg =
      product.images?.find((i: { isPrimary?: boolean }) => i.isPrimary) ||
      product.images?.[0];

    addToCart({
      productId: product.id,
      name: product.name,
      price: finalPrice,
      shippingRate: Number(product.shippingRate || 0),
      quantity: 1,
      imageUrl: primaryImg?.url,
      customizations: selections,
      customizationNames,
    });
    setAdded(true);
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

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Breadcrumb */}
      <nav className="mb-6 flex items-center gap-2 text-xs text-zinc-500">
        <Link href="/" className="hover:text-[#101418]">Home</Link>
        <span>/</span>
        <Link href="/shop" className="hover:text-[#101418]">Shop</Link>
        <span>/</span>
        <span className="font-semibold text-[#101418]">{product.name}</span>
      </nav>

      <div className="grid gap-12 lg:grid-cols-2">
        {/* Gallery / Images */}
        <div>
          <div className="relative aspect-square overflow-hidden rounded-2xl border border-[#e5e7eb] bg-[#f4f5f6] flex items-center justify-center">
            {product.images?.[selectedImage]?.url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={product.images[selectedImage].url}
                alt={product.images[selectedImage].alt || product.name}
                className="h-full w-full object-cover"
              />
            ) : (
              <CarFront size={120} className="text-zinc-300" strokeWidth={1} />
            )}
            <div className="absolute bottom-4 left-4 rounded-lg bg-black/60 px-3 py-1.5 text-[11px] font-bold text-white backdrop-blur">
              Handcrafted 3K Carbon Finish
            </div>
          </div>
          {/* Thumbnails */}
          {product.images?.length > 1 && (
            <div className="mt-4 flex flex-wrap gap-3">
              {product.images.map((img: { url: string; alt?: string }, idx: number) => (
                <button
                  key={`${img.url}-${idx}`}
                  type="button"
                  onClick={() => setSelectedImage(idx)}
                  className={`h-20 w-20 overflow-hidden rounded-xl border flex items-center justify-center transition bg-[#f4f5f6] ${
                    selectedImage === idx
                      ? "border-[#b52e32] ring-2 ring-[#b52e32]/20"
                      : "border-zinc-200"
                  }`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={img.url}
                    alt={img.alt || `${product.name} thumbnail ${idx + 1}`}
                    className="h-full w-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Product Details & Options */}
        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-[#b52e32]">
            SKU: {product.sku}
          </span>
          <h1 className="mt-2 text-2xl font-bold font-heading text-[#101418] sm:text-3xl">
            {product.name}
          </h1>

          {product.reviewCount > 0 && product.rating && (
            <div className="mt-3 flex items-center gap-2 text-xs">
              <span className="flex text-amber-500">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star key={i} size={14} fill="currentColor" />
                ))}
              </span>
              <span className="font-bold text-zinc-800">{product.rating}</span>
              <span className="text-zinc-400">({product.reviewCount} customer reviews)</span>
            </div>
          )}

          <div className="mt-6 flex items-baseline gap-3 border-y border-zinc-200 py-4">
            <span className="text-3xl font-extrabold text-[#101418]">
              ${finalPrice.toFixed(2)}
            </span>
            {product.salePrice && (
              <span className="text-base text-zinc-400 line-through">
                ${Number(product.basePrice).toFixed(2)}
              </span>
            )}
            <span className="ml-auto text-xs font-bold text-green-700 bg-green-50 px-2.5 py-1 rounded">
              {product.stockQuantity > 0 ? "In Stock (USA Ready)" : "Custom Built to Order"}
            </span>
          </div>

          <p className="mt-4 text-xs text-zinc-600 leading-relaxed">
            {product.shortDescription || product.description}
          </p>

          {/* Dynamic Customization Options */}
          {product.customizationOptions?.length > 0 && (
            <div className="mt-6 space-y-5">
              {product.customizationOptions.map((opt: any) => (
                <div key={opt.id}>
                  <label className="block text-xs font-bold text-zinc-800 mb-2">
                    {opt.name}
                  </label>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {opt.choices?.map((choice: any) => {
                      const isSelected = selections[opt.id] === choice.id;
                      return (
                        <button
                          key={choice.id}
                          type="button"
                          onClick={() => setSelections((p) => ({ ...p, [opt.id]: choice.id }))}
                          className={`flex items-center justify-between p-3 rounded-lg border text-left text-xs transition ${
                            isSelected
                              ? "border-[#b52e32] bg-red-50/50 font-bold text-[#101418]"
                              : "border-zinc-200 text-zinc-700 hover:border-zinc-300"
                          }`}
                        >
                          <span>{choice.name}</span>
                          {choice.additionalPrice > 0 && (
                            <span className="text-[10px] text-zinc-500 font-semibold">
                              +${choice.additionalPrice}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Airbag & Fitment Safety Disclosure */}
          <div className="mt-6 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50/60 p-4 text-xs text-amber-900">
            <AlertTriangle size={18} className="shrink-0 text-amber-700 mt-0.5" />
            <div>
              <p className="font-bold">OEM Compatibility & Safety Disclosure</p>
              <p className="mt-0.5 text-[11px] text-amber-800 leading-relaxed">
                This custom steering wheel core transfers your factory OEM airbag, wiring harness, and multifunction button assemblies. An airbag is NOT included. Professional automotive installation is recommended.
              </p>
            </div>
          </div>

          {/* Actions */}
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <button
              onClick={handleAddToCart}
              className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-[#b52e32] py-4 text-sm font-bold text-white transition hover:bg-[#962427] shadow-sm"
            >
              <ShoppingBag size={18} />
              {added ? "Added to Cart! (Add Again?)" : "Add to Shopping Cart"}
            </button>
            <Link
              href="/checkout"
              onClick={handleAddToCart}
              className="flex items-center justify-center rounded-lg border border-[#101418] bg-[#101418] px-6 py-4 text-sm font-bold text-white transition hover:bg-zinc-800"
            >
              Buy Now
            </Link>
          </div>

          {/* Trust Guarantees */}
          <div className="mt-8 grid grid-cols-2 gap-4 border-t border-zinc-200 pt-6 text-xs text-zinc-600">
            <div className="flex items-center gap-2">
              <Truck size={16} className="text-[#b52e32]" />
              <span>
                {Number(product.shippingRate || 0) === 0
                  ? "Free Tracked USA Shipping"
                  : `Tracked USA Shipping: $${Number(product.shippingRate).toFixed(2)}`}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <ShieldCheck size={16} className="text-[#b52e32]" />
              <span>1-Year Craftsmanship Warranty</span>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs Section */}
      <div className="mt-16 border-t border-zinc-200 pt-10">
        <div className="flex gap-8 border-b border-zinc-200 text-sm font-bold">
          <button
            onClick={() => setActiveTab("specs")}
            className={`pb-3 transition ${
              activeTab === "specs"
                ? "border-b-2 border-[#b52e32] text-[#b52e32]"
                : "text-zinc-500 hover:text-zinc-900"
            }`}
          >
            Specifications
          </button>
          <button
            onClick={() => setActiveTab("fitment")}
            className={`pb-3 transition ${
              activeTab === "fitment"
                ? "border-b-2 border-[#b52e32] text-[#b52e32]"
                : "text-zinc-500 hover:text-zinc-900"
            }`}
          >
            Vehicle Compatibility
          </button>
          <button
            onClick={() => setActiveTab("installation")}
            className={`pb-3 transition ${
              activeTab === "installation"
                ? "border-b-2 border-[#b52e32] text-[#b52e32]"
                : "text-zinc-500 hover:text-zinc-900"
            }`}
          >
            Installation Instructions
          </button>
          <button
            onClick={() => setActiveTab("reviews")}
            className={`pb-3 transition ${
              activeTab === "reviews"
                ? "border-b-2 border-[#b52e32] text-[#b52e32]"
                : "text-zinc-500 hover:text-zinc-900"
            }`}
          >
            Reviews ({product.reviewCount || 0})
          </button>
        </div>

        <div className="py-8">
          {activeTab === "specs" && (
            <div className="max-w-2xl text-xs space-y-3 text-zinc-700">
              <div className="grid grid-cols-2 py-2 border-b border-zinc-100">
                <span className="font-semibold text-zinc-500">Material & Carbon Weave:</span>
                <span>{product.specifications?.material || "Authentic 3K Japanese High-Tensile Carbon"}</span>
              </div>
              <div className="grid grid-cols-2 py-2 border-b border-zinc-100">
                <span className="font-semibold text-zinc-500">Wheel Geometry:</span>
                <span>{product.specifications?.shape || "D-Shape Flat Bottom"}</span>
              </div>
              <div className="grid grid-cols-2 py-2 border-b border-zinc-100">
                <span className="font-semibold text-zinc-500">Stitching:</span>
                <span>{product.specifications?.stitching || "Motorsport Reinforced Cross-Stitch"}</span>
              </div>
              <div className="grid grid-cols-2 py-2 border-b border-zinc-100">
                <span className="font-semibold text-zinc-500">12 O&apos;Clock Marker:</span>
                <span>{product.specifications?.centerStripe || "Performance Red Stripe"}</span>
              </div>
              <div className="grid grid-cols-2 py-2 border-b border-zinc-100">
                <span className="font-semibold text-zinc-500">OEM Fitment:</span>
                <span>{product.specifications?.airbagNotice || "OEM Factory Spline & Harness Specification"}</span>
              </div>
            </div>
          )}

          {activeTab === "fitment" && (
            <div className="max-w-3xl">
              <h3 className="text-sm font-bold text-[#101418] mb-3">Verified Vehicle Fitments</h3>
              <div className="overflow-x-auto rounded-lg border border-zinc-200">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#f4f5f6] text-zinc-700 font-bold">
                    <tr>
                      <th className="p-3">Make</th>
                      <th className="p-3">Model</th>
                      <th className="p-3">Year</th>
                      <th className="p-3">Generation</th>
                      <th className="p-3">Compatibility Notes</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-200">
                    {product.fitments?.map((f: any, idx: number) => (
                      <tr key={idx} className="text-zinc-600">
                        <td className="p-3 font-semibold text-[#101418]">{f.model?.make?.name}</td>
                        <td className="p-3 font-semibold text-[#101418]">{f.model?.name}</td>
                        <td className="p-3">{f.year?.year || "All"}</td>
                        <td className="p-3">{f.generation || "Standard"}</td>
                        <td className="p-3 text-[11px]">{f.compatibilityNotes || "Direct bolt-on."}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === "installation" && (
            <div className="max-w-2xl text-xs space-y-4 text-zinc-700 leading-relaxed">
              <p>
                <strong>Step 1: Safety First:</strong> Disconnect the vehicle negative battery terminal and wait at least 15 minutes before unbolting the airbag module.
              </p>
              <p>
                <strong>Step 2: Removal:</strong> Use the appropriate steering wheel release pins/screws to release the airbag. Carefully disconnect the clockspring and control harnesses.
              </p>
              <p>
                <strong>Step 3: Transfer:</strong> Transfer the factory control buttons, harness, and rear plastic shrouds onto your new MM Carbon steering wheel core.
              </p>
              <p>
                <strong>Step 4: Torque & Reconnect:</strong> Center the steering wheel spline, torque the center bolt to factory torque specs, connect harnesses, and clip the airbag into place.
              </p>
            </div>
          )}

          {activeTab === "reviews" && (
            <div className="grid gap-10 lg:grid-cols-[1.2fr_1fr]">
              {/* Approved Customer Reviews List */}
              <div className="space-y-4">
                <div className="flex items-center justify-between border-b border-zinc-100 pb-4">
                  <div>
                    <h3 className="text-base font-extrabold font-heading text-[#101418]">
                      Verified Driver Feedback
                    </h3>
                    <p className="text-xs text-zinc-500 mt-0.5">
                      {product.reviewCount || 0} published review{product.reviewCount === 1 ? "" : "s"} · Average {product.rating} / 5.0
                    </p>
                  </div>
                  <div className="flex items-center gap-1 text-amber-500">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star key={i} size={16} fill="currentColor" />
                    ))}
                  </div>
                </div>

                {product.reviews?.length > 0 ? (
                  product.reviews.map(
                    (rev: {
                      id: string;
                      authorName: string;
                      title?: string | null;
                      vehicle?: string | null;
                      rating: number;
                      comment: string;
                      createdAt?: string;
                    }) => (
                      <article
                        key={rev.id}
                        className="rounded-2xl border border-zinc-200 bg-[#f8f9fa] p-5 text-xs space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[#101418] text-[11px] font-extrabold text-white">
                              {rev.authorName.charAt(0).toUpperCase()}
                            </div>
                            <div>
                              <span className="font-bold text-[#101418] block">
                                {rev.authorName}
                              </span>
                              {rev.vehicle && (
                                <span className="text-[11px] text-[#b52e32] font-semibold">
                                  {rev.vehicle}
                                </span>
                              )}
                            </div>
                          </div>
                          <div className="text-right">
                            <span className="flex justify-end text-amber-500">
                              {Array.from({ length: rev.rating }).map((_, i) => (
                                <Star key={i} size={12} fill="currentColor" />
                              ))}
                            </span>
                            {rev.createdAt && (
                              <span className="text-[10px] text-zinc-400 block mt-0.5">
                                {new Date(rev.createdAt).toLocaleDateString()}
                              </span>
                            )}
                          </div>
                        </div>

                        {rev.title && (
                          <p className="font-bold text-sm text-[#101418] pt-1">{rev.title}</p>
                        )}
                        <p className="text-zinc-700 leading-relaxed">{rev.comment}</p>
                      </article>
                    )
                  )
                ) : (
                  <div className="rounded-2xl border border-dashed border-zinc-300 bg-[#f8f9fa] p-8 text-center text-xs text-zinc-500">
                    No public reviews published for this wheel yet. Be the first to share your build experience!
                  </div>
                )}
              </div>

              {/* Submit Review Card */}
              <div className="rounded-2xl border border-[#e5e7eb] bg-white p-6 shadow-xs h-fit">
                <h4 className="text-base font-extrabold font-heading text-[#101418]">
                  Write a Customer Review
                </h4>
                <p className="text-xs text-zinc-500 mt-1 mb-5">
                  Reviews are verified by MM Carbon before appearing publicly on this page.
                </p>

                {reviewSubmitted ? (
                  <div
                    role="status"
                    aria-live="polite"
                    className="rounded-xl bg-emerald-50 border border-emerald-200 p-5 text-xs space-y-3"
                  >
                    <p className="font-bold text-emerald-800 text-sm">
                      Thank you! Your review has been received.
                    </p>
                    <p className="text-emerald-700 leading-relaxed">
                      Our team has been notified and your review will appear here once approved in the moderation queue.
                    </p>
                    <button
                      type="button"
                      onClick={() => setReviewSubmitted(false)}
                      className="rounded-lg bg-[#101418] px-4 py-2 font-bold text-white hover:bg-[#b52e32] transition"
                    >
                      Write Another Review
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleReviewSubmit} method="POST" className="space-y-4 text-xs">
                    {reviewError && (
                      <div
                        role="alert"
                        className="rounded-xl bg-red-50 border border-red-200 p-3 font-semibold text-[#b52e32]"
                      >
                        {reviewError}
                      </div>
                    )}

                    {/* Visible Interactive Star Radio Group */}
                    <fieldset>
                      <legend className="block font-bold text-zinc-700 mb-2">
                        Overall Rating <span className="text-[#b52e32]">*</span>
                      </legend>
                      <div className="flex flex-wrap gap-2">
                        {[5, 4, 3, 2, 1].map((starVal) => {
                          const active = reviewRating === starVal;
                          const rId = `rev-star-${starVal}`;
                          return (
                            <div
                              key={starVal}
                              className={`flex items-center gap-1.5 rounded-xl border px-3 py-2 transition ${
                                active
                                  ? "border-[#101418] bg-[#101418] text-white font-bold"
                                  : "border-zinc-200 bg-[#f8f9fa] text-zinc-700 hover:border-zinc-300"
                              }`}
                            >
                              <input
                                id={rId}
                                type="radio"
                                name="rating"
                                value={starVal}
                                checked={active}
                                onChange={() => setReviewRating(starVal)}
                                className="accent-[#b52e32]"
                              />
                              <label htmlFor={rId} className="cursor-pointer inline-flex items-center gap-1">
                                <span>{starVal}</span>
                                <Star size={12} className="text-amber-400" fill="currentColor" />
                              </label>
                            </div>
                          );
                        })}
                      </div>
                    </fieldset>

                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <label htmlFor="rev-author" className="block font-bold text-zinc-700 mb-1">
                          Your Name <span className="text-[#b52e32]">*</span>
                        </label>
                        <input
                          id="rev-author"
                          name="authorName"
                          type="text"
                          required
                          autoComplete="name"
                          placeholder="Alex M."
                          value={reviewAuthor}
                          onChange={(e) => {
                            setReviewAuthor(e.target.value);
                            if (reviewError) setReviewError("");
                          }}
                          className="w-full rounded-xl border border-zinc-300 p-2.5 text-base sm:text-xs outline-none focus:border-[#b52e32]"
                        />
                      </div>
                      <div>
                        <label htmlFor="rev-vehicle" className="block font-bold text-zinc-700 mb-1">
                          Vehicle Driven
                        </label>
                        <input
                          id="rev-vehicle"
                          name="vehicle"
                          type="text"
                          placeholder="e.g. 2023 GR Supra A90"
                          value={reviewVehicle}
                          onChange={(e) => setReviewVehicle(e.target.value)}
                          className="w-full rounded-xl border border-zinc-300 p-2.5 text-base sm:text-xs outline-none focus:border-[#b52e32]"
                        />
                      </div>
                    </div>

                    <div>
                      <label htmlFor="rev-title" className="block font-bold text-zinc-700 mb-1">
                        Review Headline (Optional)
                      </label>
                      <input
                        id="rev-title"
                        name="title"
                        type="text"
                        placeholder="e.g. Flawless 3K carbon weave and OEM fitment!"
                        value={reviewTitle}
                        onChange={(e) => setReviewTitle(e.target.value)}
                        className="w-full rounded-xl border border-zinc-300 p-2.5 text-base sm:text-xs outline-none focus:border-[#b52e32]"
                      />
                    </div>

                    <div>
                      <label htmlFor="rev-comment" className="block font-bold text-zinc-700 mb-1">
                        Your Review <span className="text-[#b52e32]">*</span>
                      </label>
                      <textarea
                        id="rev-comment"
                        name="comment"
                        required
                        rows={4}
                        value={reviewComment}
                        onChange={(e) => {
                          setReviewComment(e.target.value);
                          if (reviewError) setReviewError("");
                        }}
                        placeholder="Share details on carbon finish, grip feel, and installation..."
                        className="w-full rounded-xl border border-zinc-300 p-2.5 text-base sm:text-xs outline-none focus:border-[#b52e32]"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={submittingReview}
                      className="w-full rounded-xl bg-[#b52e32] px-6 py-3 font-bold text-white transition hover:bg-[#962427] disabled:opacity-50"
                    >
                      {submittingReview ? "Submitting Review..." : "Submit Review"}
                    </button>
                  </form>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
