import type { Metadata } from "next";
import "./globals.css";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { CartProvider } from "@/lib/cart-context";
import { WishlistProvider } from "@/lib/wishlist-context";

export const metadata: Metadata = {
  title: "MM Carbon LLC | Performance Parts. Engineered for Your Drive.",
  description:
    "Premium automotive aftermarket parts, custom carbon fiber steering wheels, braking systems, forged wheels, lighting, suspension, and performance upgrades.",
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || "https://mmcarbonllc.com"),
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="h-full antialiased">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Space+Grotesk:wght@500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-full flex flex-col font-sans bg-white text-[#101418]">
        <CartProvider>
          <WishlistProvider>
            <Header />
            <div className="flex-1">{children}</div>
            <Footer />
          </WishlistProvider>
        </CartProvider>
      </body>
    </html>
  );
}
