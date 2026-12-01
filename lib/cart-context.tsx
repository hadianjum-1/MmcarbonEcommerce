"use client";

import React, { createContext, useContext, useState, useEffect } from "react";

export interface CartItem {
  productId: string;
  name: string;
  price: number;
  shippingRate?: number;
  quantity: number;
  imageUrl?: string;
  customizations?: Record<string, string>;
  customizationNames?: Record<string, string>;
}

interface CartContextType {
  items: CartItem[];
  addToCart: (item: CartItem) => void;
  removeFromCart: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
  cartCount: number;
  subtotal: number;
  shippingTotal: number;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("mm_cart");
      if (saved) {
        setItems(JSON.parse(saved));
      }
    } catch (e) {
      console.error("Cart localStorage error:", e);
    }
    setMounted(true);
  }, []);

  useEffect(() => {
    if (mounted) {
      localStorage.setItem("mm_cart", JSON.stringify(items));
    }
  }, [items, mounted]);

  const addToCart = (newItem: CartItem) => {
    setItems((current) => {
      const index = current.findIndex(
        (i) =>
          i.productId === newItem.productId &&
          JSON.stringify(i.customizations) === JSON.stringify(newItem.customizations)
      );
      if (index > -1) {
        const copy = [...current];
        copy[index] = {
          ...copy[index],
          quantity: copy[index].quantity + newItem.quantity,
          shippingRate: newItem.shippingRate ?? copy[index].shippingRate ?? 0,
        };
        return copy;
      }
      return [...current, { ...newItem, shippingRate: newItem.shippingRate ?? 0 }];
    });
  };

  const removeFromCart = (productId: string) => {
    setItems((current) => current.filter((i) => i.productId !== productId));
  };

  const updateQuantity = (productId: string, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(productId);
      return;
    }
    setItems((current) =>
      current.map((item) => (item.productId === productId ? { ...item, quantity } : item))
    );
  };

  const clearCart = () => setItems([]);

  const cartCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const shippingTotal = items.reduce(
    (sum, item) => sum + Number(item.shippingRate || 0) * item.quantity,
    0
  );

  return (
    <CartContext.Provider
      value={{
        items,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        cartCount,
        subtotal,
        shippingTotal,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return context;
}
