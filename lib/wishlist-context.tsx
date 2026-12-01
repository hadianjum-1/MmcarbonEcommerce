"use client";

import React, { createContext, useContext, useEffect, useState } from "react";

export interface WishlistEntry {
  productId: string;
  name: string;
  slug: string;
  price: number;
  basePrice?: number;
  shippingRate?: number;
  imageUrl?: string | null;
}

interface WishlistContextType {
  wishlist: WishlistEntry[];
  isWishlisted: (productId: string) => boolean;
  toggleWishlist: (entry: WishlistEntry) => void;
  removeFromWishlist: (productId: string) => void;
  wishlistCount: number;
}

const STORAGE_KEY = "mm_wishlist";

const WishlistContext = createContext<WishlistContextType>({
  wishlist: [],
  isWishlisted: () => false,
  toggleWishlist: () => {},
  removeFromWishlist: () => {},
  wishlistCount: 0,
});

export function WishlistProvider({ children }: { children: React.ReactNode }) {
  const [wishlist, setWishlist] = useState<WishlistEntry[]>([]);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          setWishlist(parsed);
        }
      }
    } catch {
      // ignore localStorage read errors
    }
    setMounted(true);
  }, []);

  useEffect(() => {
    if (mounted) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(wishlist));
      } catch {
        // ignore localStorage write errors
      }
    }
  }, [wishlist, mounted]);

  const isWishlisted = (productId: string) =>
    wishlist.some((item) => item.productId === productId);

  const toggleWishlist = (entry: WishlistEntry) => {
    setWishlist((prev) => {
      const exists = prev.some((item) => item.productId === entry.productId);
      if (exists) {
        return prev.filter((item) => item.productId !== entry.productId);
      }
      return [entry, ...prev];
    });
  };

  const removeFromWishlist = (productId: string) => {
    setWishlist((prev) => prev.filter((item) => item.productId !== productId));
  };

  return (
    <WishlistContext.Provider
      value={{
        wishlist,
        isWishlisted,
        toggleWishlist,
        removeFromWishlist,
        wishlistCount: wishlist.length,
      }}
    >
      {children}
    </WishlistContext.Provider>
  );
}

export function useWishlist() {
  return useContext(WishlistContext);
}
