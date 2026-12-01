"use client";

import { useCart } from "@/lib/cart-context";
import Link from "next/link";
import { Trash2, ArrowRight, ShoppingBag, Truck } from "lucide-react";

export default function CartPage() {
  const { items, updateQuantity, removeFromCart, subtotal, shippingTotal } = useCart();
  const total = subtotal + shippingTotal;

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-extrabold text-[#101418] font-heading mb-8">
        Your Shopping Cart
      </h1>

      {items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-zinc-300 py-16 text-center">
          <ShoppingBag size={48} className="mx-auto text-zinc-400" />
          <h3 className="mt-4 text-base font-bold text-zinc-800">Your cart is empty</h3>
          <p className="mt-1 text-xs text-zinc-500">
            Explore our handcrafted steering wheels to get started.
          </p>
          <Link
            href="/shop"
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#b52e32] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#962427]"
          >
            Explore Catalog <ArrowRight size={15} />
          </Link>
        </div>
      ) : (
        <div className="grid gap-8 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-4">
            {items.map((item) => {
              const unitShip = Number(item.shippingRate || 0);
              return (
                <div
                  key={`${item.productId}-${JSON.stringify(item.customizations || {})}`}
                  className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 rounded-xl border border-[#e5e7eb] bg-white p-5"
                >
                  <div className="flex items-center gap-4">
                    <div className="h-20 w-20 overflow-hidden rounded-lg bg-[#f4f5f6] flex items-center justify-center font-bold text-xs text-zinc-400 shrink-0">
                      {item.imageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={item.imageUrl}
                          alt={item.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        "MMC"
                      )}
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-[#101418]">{item.name}</h3>
                      <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-zinc-500">
                        <span>${item.price.toFixed(2)} each</span>
                        <span>·</span>
                        <span className="inline-flex items-center gap-1 font-semibold text-zinc-700">
                          <Truck size={12} className="text-[#b52e32]" />
                          {unitShip === 0 ? "Free Shipping" : `+$${unitShip.toFixed(2)} ship / unit`}
                        </span>
                      </div>
                      {item.customizationNames && (
                        <div className="mt-2 text-[11px] text-zinc-600 space-y-0.5">
                          {Object.entries(item.customizationNames).map(([k, v]) => (
                            <div key={k}>
                              <span className="font-semibold">{k}:</span> {v}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-6 self-end sm:self-center">
                    <div className="flex items-center border border-zinc-300 rounded-lg overflow-hidden">
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.productId, item.quantity - 1)}
                        className="px-3 py-1 bg-zinc-100 hover:bg-zinc-200 text-sm font-bold"
                      >
                        -
                      </button>
                      <span className="px-3 py-1 text-sm font-bold">{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.productId, item.quantity + 1)}
                        className="px-3 py-1 bg-zinc-100 hover:bg-zinc-200 text-sm font-bold"
                      >
                        +
                      </button>
                    </div>
                    <span className="text-base font-extrabold text-[#101418] w-24 text-right">
                      ${(item.price * item.quantity).toFixed(2)}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeFromCart(item.productId)}
                      className="text-zinc-400 hover:text-[#b52e32] transition"
                      aria-label="Remove item"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Order Summary */}
          <div className="rounded-xl border border-[#e5e7eb] bg-[#f4f5f6] p-6 h-fit">
            <h2 className="text-lg font-bold font-heading text-[#101418] border-b border-zinc-200 pb-4">
              Order Summary
            </h2>
            <div className="mt-4 space-y-3 text-sm text-zinc-700">
              <div className="flex justify-between">
                <span>Items Subtotal</span>
                <span className="font-bold">${subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span>Shipping (Per-Item Total)</span>
                <span className="font-bold">
                  {shippingTotal === 0 ? "FREE" : `$${shippingTotal.toFixed(2)}`}
                </span>
              </div>
              <div className="border-t border-zinc-200 pt-3 flex justify-between text-base font-extrabold text-[#101418]">
                <span>Grand Total</span>
                <span className="text-[#b52e32]">${total.toFixed(2)} USD</span>
              </div>
            </div>

            <Link
              href="/checkout"
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-lg bg-[#b52e32] py-3.5 text-sm font-bold text-white transition hover:bg-[#962427]"
            >
              Proceed to Checkout <ArrowRight size={16} />
            </Link>
            <p className="mt-3 text-center text-[10px] text-zinc-500">
              Shipping is calculated individually based on each product&apos;s shipping rate.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
