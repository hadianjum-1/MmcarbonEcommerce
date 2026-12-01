"use client";

import { useState, useEffect } from "react";
import { Filter, Search } from "lucide-react";
import { ProductCard, StorefrontProduct } from "@/components/storefront/ProductCard";

interface CategoryOption {
  id: string;
  name: string;
  slug: string;
}

export default function ShopPage() {
  const [products, setProducts] = useState<StorefrontProduct[]>([]);
  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("newest");
  const [category, setCategory] = useState("");

  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const initialCat = params.get("category");
      const initialSort = params.get("sort");
      if (initialCat) setCategory(initialCat);
      if (initialSort) setSort(initialSort);
    }
    fetch("/api/categories")
      .then((r) => r.json())
      .then((d) => {
        if (d.success && Array.isArray(d.categories)) {
          setCategories(d.categories);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (search.trim()) params.set("search", search.trim());
    if (sort) params.set("sort", sort);
    if (category) params.set("category", category);

    fetch(`/api/products?${params.toString()}`)
      .then((r) => r.json())
      .then((d) => {
        if (d.success) setProducts(d.products || []);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [search, sort, category]);

  return (
    <main className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="mb-8 border-b border-[#E5E7EB] pb-8">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#B52E32]">
          Complete Catalog
        </p>
        <h1 className="mt-2 text-3xl font-extrabold text-[#101418] sm:text-4xl font-heading">
          Performance Parts & Upgrades
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-[#343A40]">
          Explore custom steering wheels, braking components, forged wheels, lighting, suspension, and direct-fit automotive upgrades.
        </p>
      </div>

      {/* Filter and Search Bar */}
      <div className="mb-8 flex flex-col gap-4 border border-[#E5E7EB] bg-[#F4F5F6] p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-wrap items-center gap-3">
          <div className="relative min-w-[240px] flex-1 max-w-sm">
            <Search
              size={15}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400"
            />
            <input
              type="search"
              aria-label="Search parts catalog"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search part name, SKU, or platform..."
              className="w-full border border-[#E5E7EB] bg-white py-2.5 pl-9 pr-4 text-sm text-[#101418] outline-none focus:border-[#101418]"
            />
          </div>

          <select
            aria-label="Filter by category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="border border-[#E5E7EB] bg-white px-3.5 py-2.5 text-sm font-medium text-[#101418] outline-none focus:border-[#101418]"
          >
            <option value="">All Categories</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.slug}>
                {cat.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2">
          <Filter size={15} className="text-[#343A40]" />
          <label htmlFor="shop-sort" className="text-xs font-bold text-[#343A40]">
            Sort:
          </label>
          <select
            id="shop-sort"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="border border-[#E5E7EB] bg-white px-3.5 py-2.5 text-sm font-medium text-[#101418] outline-none focus:border-[#101418]"
          >
            <option value="newest">Newest Releases</option>
            <option value="popular">Best Sellers</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
          </select>
        </div>
      </div>

      {/* Product Grid */}
      {loading ? (
        <div className="py-20 text-center text-sm font-semibold text-[#343A40]">
          Loading automotive catalog...
        </div>
      ) : products.length === 0 ? (
        <div className="border border-[#E5E7EB] bg-[#F4F5F6] py-16 text-center">
          <h2 className="text-base font-bold text-[#101418] font-heading">
            No matching parts found
          </h2>
          <p className="mt-1 text-xs text-[#343A40]">
            Try clearing your category filter or search keywords.
          </p>
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {products.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </main>
  );
}
