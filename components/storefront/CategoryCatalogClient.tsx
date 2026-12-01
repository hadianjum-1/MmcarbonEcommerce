"use client";

import { useState } from "react";
import Link from "next/link";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { ProductCard, StorefrontProduct } from "./ProductCard";

interface SubCategoryItem {
  id: string;
  name: string;
  slug: string;
}

interface CategoryCatalogClientProps {
  slug: string;
  categoryName: string;
  subcategories: SubCategoryItem[];
  initialProducts: StorefrontProduct[];
  initialTotalCount: number;
  pageSize?: number;
}

export function CategoryCatalogClient({
  slug,
  categoryName,
  subcategories,
  initialProducts,
  initialTotalCount,
  pageSize = 12,
}: CategoryCatalogClientProps) {
  const [products, setProducts] = useState<StorefrontProduct[]>(initialProducts);
  const [totalCount, setTotalCount] = useState(initialTotalCount);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);

  const [sort, setSort] = useState("newest");
  const [search, setSearch] = useState("");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [inStockOnly, setInStockOnly] = useState(false);

  const fetchFiltered = async (
    targetPage: number,
    append: boolean,
    overrides?: {
      sort?: string;
      search?: string;
      minPrice?: string;
      maxPrice?: string;
      inStockOnly?: boolean;
    }
  ) => {
    const activeSort = overrides?.sort ?? sort;
    const activeSearch = overrides?.search ?? search;
    const activeMin = overrides?.minPrice ?? minPrice;
    const activeMax = overrides?.maxPrice ?? maxPrice;
    const activeStock = overrides?.inStockOnly ?? inStockOnly;

    if (append) {
      setLoadingMore(true);
    } else {
      setLoading(true);
    }

    try {
      const params = new URLSearchParams();
      params.set("sort", activeSort);
      params.set("page", String(targetPage));
      params.set("limit", String(pageSize));
      if (activeSearch.trim()) params.set("search", activeSearch.trim());
      if (activeMin.trim()) params.set("minPrice", activeMin.trim());
      if (activeMax.trim()) params.set("maxPrice", activeMax.trim());
      if (activeStock) params.set("inStock", "true");

      const res = await fetch(`/api/categories/${encodeURIComponent(slug)}?${params.toString()}`);
      const data = await res.json();
      if (data.success) {
        setProducts((prev) => (append ? [...prev, ...(data.products || [])] : data.products || []));
        setTotalCount(data.pagination?.totalCount ?? 0);
        setPage(targetPage);
      }
    } catch (err) {
      console.error("Category filter error:", err);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  };

  const handleFilterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchFiltered(1, false);
  };

  const handleResetFilters = () => {
    setSort("newest");
    setSearch("");
    setMinPrice("");
    setMaxPrice("");
    setInStockOnly(false);
    fetchFiltered(1, false, {
      sort: "newest",
      search: "",
      minPrice: "",
      maxPrice: "",
      inStockOnly: false,
    });
  };

  const hasActiveFilters =
    search.trim() !== "" ||
    minPrice.trim() !== "" ||
    maxPrice.trim() !== "" ||
    inStockOnly ||
    sort !== "newest";

  const hasMore = products.length < totalCount;

  return (
    <div className="space-y-8">
      {/* Subcategories Bar */}
      {subcategories.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 border-b border-[#E5E7EB] pb-5">
          <span className="mr-2 text-xs font-bold uppercase tracking-wider text-[#343A40]">
            Subcategories:
          </span>
          {subcategories.map((sub) => (
            <Link
              key={sub.id}
              href={`/categories/${sub.slug}`}
              className="border border-[#E5E7EB] bg-[#F4F5F6] px-3.5 py-1.5 text-xs font-semibold text-[#101418] transition hover:border-[#101418] hover:bg-white"
            >
              {sub.name}
            </Link>
          ))}
        </div>
      )}

      {/* Filter & Sort Toolbar */}
      <form
        onSubmit={handleFilterSubmit}
        className="border border-[#E5E7EB] bg-[#F4F5F6] p-4 sm:p-5"
      >
        <div className="grid gap-3 md:grid-cols-[1.5fr_1fr_auto_auto]">
          {/* Search */}
          <div className="relative">
            <Search
              size={15}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400"
            />
            <input
              type="search"
              aria-label={`Search within ${categoryName}`}
              placeholder={`Search ${categoryName.toLowerCase()}...`}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full border border-[#E5E7EB] bg-white py-2.5 pl-9 pr-3.5 text-xs text-[#101418] outline-none focus:border-[#101418]"
            />
          </div>

          {/* Price Range */}
          <div className="grid grid-cols-2 gap-2">
            <input
              type="number"
              min={0}
              step="1"
              aria-label="Minimum price"
              placeholder="Min $"
              value={minPrice}
              onChange={(e) => setMinPrice(e.target.value)}
              className="w-full border border-[#E5E7EB] bg-white px-3 py-2.5 text-xs text-[#101418] outline-none focus:border-[#101418]"
            />
            <input
              type="number"
              min={0}
              step="1"
              aria-label="Maximum price"
              placeholder="Max $"
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
              className="w-full border border-[#E5E7EB] bg-white px-3 py-2.5 text-xs text-[#101418] outline-none focus:border-[#101418]"
            />
          </div>

          {/* In-Stock Toggle & Apply */}
          <div className="flex items-center gap-3">
            <label className="inline-flex items-center gap-2 border border-[#E5E7EB] bg-white px-3 py-2.5 text-xs font-semibold text-[#101418] cursor-pointer">
              <input
                type="checkbox"
                checked={inStockOnly}
                onChange={(e) => {
                  const next = e.target.checked;
                  setInStockOnly(next);
                  fetchFiltered(1, false, { inStockOnly: next });
                }}
                className="accent-[#B52E32]"
              />
              <span>In Stock</span>
            </label>

            <button
              type="submit"
              className="inline-flex items-center gap-1.5 bg-[#101418] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#B52E32]"
            >
              <SlidersHorizontal size={13} /> Apply
            </button>
          </div>

          {/* Sort */}
          <div className="flex items-center gap-2">
            <label htmlFor="cat-sort-select" className="text-xs font-bold text-[#343A40] shrink-0">
              Sort:
            </label>
            <select
              id="cat-sort-select"
              value={sort}
              onChange={(e) => {
                const nextSort = e.target.value;
                setSort(nextSort);
                fetchFiltered(1, false, { sort: nextSort });
              }}
              className="w-full border border-[#E5E7EB] bg-white px-3 py-2.5 text-xs font-semibold text-[#101418] outline-none focus:border-[#101418]"
            >
              <option value="newest">Newest Arrivals</option>
              <option value="popular">Best Sellers</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
            </select>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#343A40]">
          <span>
            Showing <strong className="text-[#101418]">{products.length}</strong> of{" "}
            <strong className="text-[#101418]">{totalCount}</strong> active{" "}
            {totalCount === 1 ? "product" : "products"}
          </span>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="inline-flex items-center gap-1 font-bold text-[#B52E32] hover:underline"
            >
              <X size={13} /> Clear Filters
            </button>
          )}
        </div>
      </form>

      {/* Product Grid */}
      {loading ? (
        <div className="border border-[#E5E7EB] bg-white py-20 text-center text-xs font-semibold text-[#343A40]">
          Updating {categoryName} catalog...
        </div>
      ) : products.length === 0 ? (
        <div className="border border-[#E5E7EB] bg-[#F4F5F6] px-6 py-16 text-center">
          <h2 className="text-lg font-bold text-[#101418] font-heading">
            No Active Products in {categoryName} Yet
          </h2>
          <p className="mx-auto mt-2 max-w-md text-xs leading-relaxed text-[#343A40]">
            {hasActiveFilters
              ? "No products match your current price or search filters. Try clearing filters to view all available items."
              : "New components for this category are currently being cataloged. Explore our full parts catalog or check compatibility by vehicle."}
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="border border-[#101418] bg-white px-5 py-2.5 text-xs font-bold text-[#101418] transition hover:bg-[#101418] hover:text-white"
              >
                Reset Filters
              </button>
            )}
            <Link
              href="/shop"
              className="bg-[#B52E32] px-5 py-2.5 text-xs font-bold text-white transition hover:bg-[#962427]"
            >
              Browse All Parts
            </Link>
            <Link
              href="/vehicle-fitment"
              className="border border-[#E5E7EB] bg-white px-5 py-2.5 text-xs font-bold text-[#101418] transition hover:border-[#101418]"
            >
              Shop by Vehicle
            </Link>
          </div>
        </div>
      ) : (
        <>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {products.map((prod) => (
              <ProductCard key={prod.id} product={prod} />
            ))}
          </div>

          {hasMore && (
            <div className="pt-4 text-center">
              <button
                type="button"
                disabled={loadingMore}
                onClick={() => fetchFiltered(page + 1, true)}
                className="border border-[#101418] bg-white px-8 py-3 text-xs font-bold uppercase tracking-wider text-[#101418] transition hover:bg-[#101418] hover:text-white disabled:opacity-50"
              >
                {loadingMore
                  ? "Loading More..."
                  : `Load More (${totalCount - products.length} Remaining)`}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
