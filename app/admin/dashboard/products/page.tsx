"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  Plus,
  Trash2,
  Package,
  Edit3,
  Search,
  X,
  Upload,
  Image as ImageIcon,
  Star,
  ArrowLeft,
  ArrowRight,
  ExternalLink,
  Copy,
  LayoutGrid,
  List,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  Link2,
} from "lucide-react";

interface ProductImageItem {
  id?: string;
  url: string;
  publicId?: string | null;
  alt?: string | null;
  isPrimary?: boolean;
  displayOrder?: number;
}

interface OptionChoiceDraft {
  name: string;
  additionalPrice: number;
  colorHex?: string | null;
}

interface OptionGroupDraft {
  name: string;
  isRequired: boolean;
  choices: OptionChoiceDraft[];
}

interface CategoryItem {
  id: string;
  name: string;
  slug: string;
  isActive?: boolean;
  parentId?: string | null;
}

interface ProductRow {
  id: string;
  name: string;
  slug: string;
  sku: string;
  basePrice: number | string;
  salePrice?: number | string | null;
  costPrice?: number | string | null;
  shippingRate?: number | string | null;
  stockQuantity: number;
  shortDescription?: string | null;
  description: string;
  status: "DRAFT" | "PUBLISHED" | "ARCHIVED" | "OUT_OF_STOCK";
  isFeatured?: boolean;
  isBestSeller?: boolean;
  isCustomizable?: boolean;
  specifications?: Record<string, string> | null;
  images?: ProductImageItem[];
  categories?: Array<{ category: CategoryItem }>;
  customizationOptions?: Array<{
    id: string;
    name: string;
    isRequired: boolean;
    choices: Array<{
      id: string;
      name: string;
      additionalPrice: number | string;
      colorHex?: string | null;
    }>;
  }>;
  _count?: {
    orderItems: number;
    reviews: number;
  };
}

const DEFAULT_OPTION_GROUPS: OptionGroupDraft[] = [
  {
    name: "Carbon Fiber Finish",
    isRequired: true,
    choices: [
      { name: "Gloss 3K Twill Carbon", additionalPrice: 0 },
      { name: "Matte 3K Twill Carbon", additionalPrice: 30 },
      { name: "Forged Carbon Fiber", additionalPrice: 65 },
    ],
  },
  {
    name: "Grip Material",
    isRequired: true,
    choices: [
      { name: "Perforated Italian Leather", additionalPrice: 0 },
      { name: "Smooth Nappa Leather", additionalPrice: 0 },
      { name: "Motorsport Alcantara", additionalPrice: 45 },
    ],
  },
  {
    name: "Stitching Color",
    isRequired: true,
    choices: [
      { name: "Performance Red", additionalPrice: 0, colorHex: "#B52E32" },
      { name: "Stealth Black", additionalPrice: 0, colorHex: "#101418" },
      { name: "Apex Blue", additionalPrice: 0, colorHex: "#1E40AF" },
    ],
  },
];

export default function AdminProductsPage() {
  const [products, setProducts] = useState<ProductRow[]>([]);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState("");

  // Filters & View Controls
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [viewMode, setViewMode] = useState<"table" | "grid">("table");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Studio Modal State
  const dialogRef = useRef<HTMLDialogElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [studioTab, setStudioTab] = useState<"media" | "details" | "specs" | "options">("media");
  const [editingId, setEditingId] = useState<string | null>(null);

  // Core Fields
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [sku, setSku] = useState("");
  const [basePrice, setBasePrice] = useState("");
  const [salePrice, setSalePrice] = useState("");
  const [costPrice, setCostPrice] = useState("");
  const [shippingRate, setShippingRate] = useState("0");
  const [stockQuantity, setStockQuantity] = useState("10");
  const [shortDescription, setShortDescription] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState<ProductRow["status"]>("PUBLISHED");
  const [isFeatured, setIsFeatured] = useState(true);
  const [isBestSeller, setIsBestSeller] = useState(false);
  const [selectedCategoryIds, setSelectedCategoryIds] = useState<string[]>([]);

  // Media / Images State
  const [images, setImages] = useState<ProductImageItem[]>([]);
  const [externalImageUrl, setExternalImageUrl] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [dragActive, setDragActive] = useState(false);

  // Technical Specifications State
  const [specs, setSpecs] = useState({
    material: "3K Gloss Carbon Fiber & Perforated Leather",
    shape: "D-Shape Flat Bottom",
    stitching: "Performance Red Hand Stitching",
    centerStripe: "Red 12 O'Clock Racing Stripe",
    airbagNotice: "OEM airbag module & harness transfer directly from factory wheel.",
  });

  // Customization Options State
  const [optionGroups, setOptionGroups] = useState<OptionGroupDraft[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");

  const fetchProducts = () => {
    setLoading(true);
    fetch("/api/admin/products")
      .then((r) => r.json())
      .then((data) => {
        if (data.success) {
          setProducts(data.products || []);
          setCategories(data.categories || []);
        }
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const initialCat = params.get("category");
      if (initialCat) {
        setCategoryFilter(initialCat);
      }
    }
    fetchProducts();
  }, []);

  // Catalog KPI Metrics
  const kpis = useMemo(() => {
    const total = products.length;
    const published = products.filter((p) => p.status === "PUBLISHED").length;
    const lowStock = products.filter((p) => p.stockQuantity <= 3).length;
    const inventoryValue = products.reduce(
      (acc, p) => acc + Number(p.salePrice ?? p.basePrice) * p.stockQuantity,
      0
    );
    return { total, published, lowStock, inventoryValue };
  }, [products]);

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const q = search.toLowerCase().trim();
      const matchesSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.slug.toLowerCase().includes(q);
      const matchesStatus = statusFilter === "ALL" || p.status === statusFilter;
      const matchesCat =
        categoryFilter === "ALL" ||
        (categoryFilter === "UNCATEGORIZED"
          ? (p.categories?.length || 0) === 0
          : p.categories?.some((c) => c.category.id === categoryFilter));
      return matchesSearch && matchesStatus && matchesCat;
    });
  }, [products, search, statusFilter, categoryFilter]);

  const generateAutoSku = (prodName: string) => {
    const prefix = prodName
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w.replace(/[^a-zA-Z0-9]/g, "").slice(0, 3).toUpperCase())
      .join("-");
    const num = String(Math.floor(100 + Math.random() * 900));
    return `MMC-${prefix || "WHL"}-${num}`;
  };

  const openCreateModal = () => {
    setEditingId(null);
    setStudioTab("media");
    setFormError("");
    setName("");
    setSlug("");
    setSku("");
    setBasePrice("499");
    setSalePrice("");
    setCostPrice("");
    setShippingRate("0");
    setStockQuantity("10");
    setShortDescription("");
    setDescription("");
    setStatus("PUBLISHED");
    setIsFeatured(true);
    setIsBestSeller(false);
    setSelectedCategoryIds([]);
    setImages([]);
    setSpecs({
      material: "3K Gloss Carbon Fiber & Perforated Leather",
      shape: "D-Shape Flat Bottom",
      stitching: "Performance Red Hand Stitching",
      centerStripe: "Red 12 O'Clock Racing Stripe",
      airbagNotice: "OEM airbag module & harness transfer directly from factory wheel.",
    });
    setOptionGroups(DEFAULT_OPTION_GROUPS);
    dialogRef.current?.showModal();
  };

  const openEditModal = (p: ProductRow, initialTab: "media" | "details" | "specs" | "options" = "details") => {
    setEditingId(p.id);
    setStudioTab(initialTab);
    setFormError("");
    setName(p.name);
    setSlug(p.slug);
    setSku(p.sku);
    setBasePrice(String(p.basePrice));
    setSalePrice(p.salePrice ? String(p.salePrice) : "");
    setCostPrice(p.costPrice ? String(p.costPrice) : "");
    setShippingRate(String(Number(p.shippingRate || 0)));
    setStockQuantity(String(p.stockQuantity));
    setShortDescription(p.shortDescription || "");
    setDescription(p.description || "");
    setStatus(p.status);
    setIsFeatured(Boolean(p.isFeatured));
    setIsBestSeller(Boolean(p.isBestSeller));
    setSelectedCategoryIds(p.categories?.map((c) => c.category.id) || []);
    setImages(
      (p.images || []).map((img, i) => ({
        url: img.url,
        publicId: img.publicId || null,
        alt: img.alt || `${p.name} - View ${i + 1}`,
        isPrimary: Boolean(img.isPrimary),
        displayOrder: i,
      }))
    );
    const existingSpecs = (p.specifications || {}) as Record<string, string>;
    setSpecs({
      material: existingSpecs.material || "3K Gloss Carbon Fiber & Perforated Leather",
      shape: existingSpecs.shape || "D-Shape Flat Bottom",
      stitching: existingSpecs.stitching || "Performance Red Hand Stitching",
      centerStripe: existingSpecs.centerStripe || "Red 12 O'Clock Racing Stripe",
      airbagNotice:
        existingSpecs.airbagNotice ||
        "OEM airbag module & harness transfer directly from factory wheel.",
    });
    setOptionGroups(
      (p.customizationOptions || []).map((opt) => ({
        name: opt.name,
        isRequired: opt.isRequired,
        choices: opt.choices.map((ch) => ({
          name: ch.name,
          additionalPrice: Number(ch.additionalPrice),
          colorHex: ch.colorHex || null,
        })),
      }))
    );
    dialogRef.current?.showModal();
  };

  // Multi-File Upload Handler
  const uploadFiles = async (fileList: FileList | File[]) => {
    const files = Array.from(fileList).filter((f) => f.type.startsWith("image/"));
    if (files.length === 0) return;

    setUploading(true);
    setUploadProgress(5);
    setFormError("");

    const uploadedItems: ProductImageItem[] = [];

    try {
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const fd = new FormData();
        fd.append("file", file);
        fd.append("folder", "mm-carbon/products");

        const res = await fetch("/api/uploads", {
          method: "POST",
          body: fd,
        });
        const data = await res.json();
        if (!data.success || !data.url) {
          throw new Error(data.error || `Failed to upload ${file.name}`);
        }

        uploadedItems.push({
          url: data.url,
          publicId: data.publicId || null,
          alt: name ? `${name} - Angle ${images.length + i + 1}` : file.name.replace(/\.[^/.]+$/, ""),
          isPrimary: images.length === 0 && i === 0,
        });

        setUploadProgress(Math.round(((i + 1) / files.length) * 100));
      }

      setImages((prev) => {
        const merged = [...prev, ...uploadedItems];
        if (!merged.some((m) => m.isPrimary) && merged[0]) {
          merged[0].isPrimary = true;
        }
        return merged;
      });
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : "Image upload failed.");
    } finally {
      setTimeout(() => {
        setUploading(false);
        setUploadProgress(0);
      }, 350);
    }
  };

  const handleAddExternalUrl = () => {
    const trimmed = externalImageUrl.trim();
    if (!trimmed) return;
    if (!/^https?:\/\/|^\//i.test(trimmed)) {
      setFormError("Enter a valid https:// or / image URL.");
      return;
    }
    setFormError("");
    setImages((prev) => [
      ...prev,
      {
        url: trimmed,
        alt: name ? `${name} - Photo ${prev.length + 1}` : "Steering Wheel Photo",
        isPrimary: prev.length === 0,
      },
    ]);
    setExternalImageUrl("");
  };

  const setPrimaryImage = (idx: number) => {
    setImages((prev) => prev.map((img, i) => ({ ...img, isPrimary: i === idx })));
  };

  const moveImage = (idx: number, dir: -1 | 1) => {
    setImages((prev) => {
      const nextIdx = idx + dir;
      if (nextIdx < 0 || nextIdx >= prev.length) return prev;
      const copy = [...prev];
      const [moved] = copy.splice(idx, 1);
      copy.splice(nextIdx, 0, moved);
      return copy;
    });
  };

  const removeImage = (idx: number) => {
    setImages((prev) => {
      const next = prev.filter((_, i) => i !== idx);
      if (next.length > 0 && !next.some((m) => m.isPrimary)) {
        next[0] = { ...next[0], isPrimary: true };
      }
      return next;
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");

    if (!name.trim() || !slug.trim() || !sku.trim() || !basePrice) {
      setStudioTab("details");
      setFormError("Please fill in Product Name, Slug, SKU, and Base Price.");
      return;
    }

    if (!description.trim() || description.trim().length < 5) {
      setStudioTab("details");
      setFormError("Please add a product description (at least 5 characters).");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/admin/products", {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(editingId ? { id: editingId } : {}),
          name: name.trim(),
          slug: slug.trim(),
          sku: sku.trim(),
          basePrice: parseFloat(basePrice),
          salePrice: salePrice ? parseFloat(salePrice) : null,
          costPrice: costPrice ? parseFloat(costPrice) : null,
          shippingRate: shippingRate ? Math.max(0, parseFloat(shippingRate)) : 0,
          stockQuantity: parseInt(stockQuantity || "0", 10),
          shortDescription: shortDescription.trim(),
          description: description.trim(),
          status,
          isFeatured,
          isBestSeller,
          categoryIds: selectedCategoryIds,
          images,
          specifications: specs,
          customizationOptions: optionGroups,
        }),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error || "Failed to save product");

      dialogRef.current?.close();
      setToast(
        editingId
          ? `Updated "${name}" (${images.length} photo${images.length === 1 ? "" : "s"} synced).`
          : `Created "${name}" and published to catalog.`
      );
      fetchProducts();
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : "Error saving product");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDuplicate = async (p: ProductRow) => {
    const suffix = Math.floor(100 + Math.random() * 900);
    const res = await fetch("/api/admin/products", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: `${p.name} (Copy)`,
        slug: `${p.slug}-copy-${suffix}`,
        sku: `${p.sku}-${suffix}`,
        basePrice: Number(p.basePrice),
        salePrice: p.salePrice ? Number(p.salePrice) : null,
        costPrice: p.costPrice ? Number(p.costPrice) : null,
        shippingRate: Number(p.shippingRate || 0),
        stockQuantity: p.stockQuantity,
        shortDescription: p.shortDescription || "",
        description: p.description,
        status: "DRAFT",
        isFeatured: Boolean(p.isFeatured),
        isBestSeller: false,
        categoryIds: p.categories?.map((c) => c.category.id) || [],
        images: (p.images || []).map((img, i) => ({
          url: img.url,
          publicId: img.publicId || null,
          alt: img.alt || p.name,
          isPrimary: Boolean(img.isPrimary),
          displayOrder: i,
        })),
        specifications: (p.specifications as Record<string, string>) || undefined,
      }),
    });
    const data = await res.json();
    if (data.success) {
      setToast(`Duplicated "${p.name}" as a Draft.`);
      fetchProducts();
    }
  };

  const handleStockAdjust = async (p: ProductRow, delta: number) => {
    const nextStock = Math.max(0, p.stockQuantity + delta);
    await fetch("/api/admin/products", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: p.id, stockQuantity: nextStock }),
    });
    fetchProducts();
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Permanently delete this product from catalog?")) return;
    const res = await fetch(`/api/admin/products?id=${id}`, { method: "DELETE" });
    const data = await res.json();
    if (data.success) {
      setSelectedIds((prev) => prev.filter((x) => x !== id));
      fetchProducts();
    }
  };

  const handleBulkStatus = async (nextStatus: ProductRow["status"]) => {
    if (selectedIds.length === 0) return;
    await fetch("/api/admin/products", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ids: selectedIds, status: nextStatus }),
    });
    setToast(`Updated ${selectedIds.length} product(s) to ${nextStatus}.`);
    setSelectedIds([]);
    fetchProducts();
  };

  const handleBulkDelete = async () => {
    if (selectedIds.length === 0) return;
    if (!confirm(`Delete ${selectedIds.length} selected product(s)?`)) return;
    await fetch(`/api/admin/products?ids=${selectedIds.join(",")}`, { method: "DELETE" });
    setToast(`Deleted ${selectedIds.length} product(s).`);
    setSelectedIds([]);
    fetchProducts();
  };

  // Live Pricing Preview
  const activeSellPrice = parseFloat(salePrice || basePrice || "0");
  const activeBase = parseFloat(basePrice || "0");
  const activeCost = parseFloat(costPrice || "0");
  const discountPct =
    salePrice && activeBase > 0 && activeSellPrice < activeBase
      ? Math.round(((activeBase - activeSellPrice) / activeBase) * 100)
      : 0;
  const grossMarginPct =
    activeCost > 0 && activeSellPrice > 0
      ? Math.round(((activeSellPrice - activeCost) / activeSellPrice) * 100)
      : null;

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#b52e32]">
            Product & Media Studio
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold font-heading text-[#101418]">
            Automotive Parts & Product Catalog
          </h1>
          <p className="mt-1 text-xs text-zinc-500">
            Manage products across multiple categories, multi-angle photos, inventory, shipping rates, technical specs, and custom options.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/admin/categories"
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-300 bg-white px-4 py-3 text-xs font-bold text-[#101418] transition hover:border-[#101418]"
          >
            Manage Categories
          </Link>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 rounded-xl bg-[#b52e32] px-5 py-3 text-xs font-bold text-white shadow-sm transition hover:bg-[#962427]"
          >
            <Plus size={16} /> Add Product
          </button>
        </div>
      </div>

      {/* Live Status Toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="flex items-center justify-between gap-3 rounded-2xl bg-[#101418] px-5 py-3.5 text-xs font-bold text-white"
        >
          <span className="flex items-center gap-2">
            <CheckCircle2 size={15} className="text-emerald-400" /> {toast}
          </span>
          <button
            type="button"
            onClick={() => setToast("")}
            className="text-zinc-400 hover:text-white"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* KPI Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl bg-[#101418] p-5 text-white">
          <p className="text-[11px] font-semibold text-zinc-400">Total Catalog SKUs</p>
          <p className="mt-2 text-2xl font-extrabold font-heading">{kpis.total}</p>
          <p className="mt-1 text-[11px] text-emerald-400 font-semibold">
            {kpis.published} Published Live
          </p>
        </div>

        <div className="rounded-2xl border border-zinc-200/80 bg-white p-5">
          <p className="text-[11px] font-semibold text-zinc-500">Inventory Valuation</p>
          <p className="mt-2 text-2xl font-extrabold font-heading text-[#101418]">
            ${kpis.inventoryValue.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </p>
          <p className="mt-1 text-[11px] text-zinc-400">Active stock retail value</p>
        </div>

        <div className="rounded-2xl border border-zinc-200/80 bg-white p-5">
          <p className="text-[11px] font-semibold text-zinc-500">Media Coverage</p>
          <p className="mt-2 text-2xl font-extrabold font-heading text-[#101418]">
            {products.filter((p) => (p.images?.length || 0) > 0).length} / {products.length}
          </p>
          <p className="mt-1 text-[11px] text-zinc-400">Products with uploaded photos</p>
        </div>

        <div className="rounded-2xl border border-zinc-200/80 bg-white p-5">
          <p className="text-[11px] font-semibold text-zinc-500">Low Stock Alerts</p>
          <p className="mt-2 text-2xl font-extrabold font-heading text-[#b52e32]">
            {kpis.lowStock}
          </p>
          <p className="mt-1 text-[11px] text-zinc-400">SKUs at 3 units or fewer</p>
        </div>
      </div>

      {/* Filter, Bulk Action & View Switcher Bar */}
      <div className="rounded-2xl border border-zinc-200/80 bg-white p-4 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5 flex-1">
            <div className="relative min-w-[230px] flex-1 max-w-sm">
              <Search
                size={15}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400"
              />
              <input
                type="search"
                aria-label="Filter catalog"
                placeholder="Search wheel name, SKU, or slug..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full rounded-xl border border-zinc-200 bg-[#f7f8fa] pl-9 pr-3.5 py-2 text-xs text-[#101418] outline-none focus:bg-white focus:border-[#101418]"
              />
            </div>

            <select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-xl border border-zinc-200 bg-[#f7f8fa] px-3 py-2 text-xs font-bold text-[#101418] outline-none"
            >
              <option value="ALL">All Statuses</option>
              <option value="PUBLISHED">Published</option>
              <option value="DRAFT">Draft</option>
              <option value="OUT_OF_STOCK">Out of Stock</option>
              <option value="ARCHIVED">Archived</option>
            </select>

            <select
              aria-label="Filter by category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="rounded-xl border border-zinc-200 bg-[#f7f8fa] px-3 py-2 text-xs font-bold text-[#101418] outline-none"
            >
              <option value="ALL">All Categories</option>
              <option value="UNCATEGORIZED">Uncategorized</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                  {cat.isActive === false ? " (Inactive)" : ""}
                </option>
              ))}
            </select>
          </div>

          {/* View Mode Toggle */}
          <div className="inline-flex rounded-xl bg-[#f4f5f6] p-1">
            <button
              type="button"
              onClick={() => setViewMode("table")}
              aria-label="Table view"
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                viewMode === "table" ? "bg-[#101418] text-white" : "text-zinc-500 hover:text-[#101418]"
              }`}
            >
              <List size={14} /> Table
            </button>
            <button
              type="button"
              onClick={() => setViewMode("grid")}
              aria-label="Grid view"
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                viewMode === "grid" ? "bg-[#101418] text-white" : "text-zinc-500 hover:text-[#101418]"
              }`}
            >
              <LayoutGrid size={14} /> Gallery Grid
            </button>
          </div>
        </div>

        {/* Bulk Selection Toolbar */}
        {selectedIds.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#101418] px-4 py-2.5 text-xs text-white">
            <span className="font-bold">
              {selectedIds.length} product{selectedIds.length === 1 ? "" : "s"} selected
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => handleBulkStatus("PUBLISHED")}
                className="rounded-lg bg-emerald-600 px-3 py-1 font-bold hover:bg-emerald-700"
              >
                Publish
              </button>
              <button
                type="button"
                onClick={() => handleBulkStatus("DRAFT")}
                className="rounded-lg bg-zinc-700 px-3 py-1 font-bold hover:bg-zinc-600"
              >
                Move to Draft
              </button>
              <button
                type="button"
                onClick={() => handleBulkStatus("OUT_OF_STOCK")}
                className="rounded-lg bg-amber-600 px-3 py-1 font-bold hover:bg-amber-700"
              >
                Mark Out of Stock
              </button>
              <button
                type="button"
                onClick={handleBulkDelete}
                className="rounded-lg bg-[#b52e32] px-3 py-1 font-bold hover:bg-[#962427]"
              >
                Delete Selected
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Main Catalog Display */}
      {loading ? (
        <div className="rounded-2xl border border-zinc-200/80 bg-white py-16 text-center text-xs text-zinc-500">
          Loading steering wheel catalog...
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-300 bg-white py-16 text-center">
          <Package size={40} className="mx-auto text-zinc-300" />
          <h2 className="mt-3 text-sm font-bold text-[#101418]">No products match your filter</h2>
          <p className="mt-1 text-xs text-zinc-500">
            Click &ldquo;Add Steering Wheel&rdquo; above to create a product with photos.
          </p>
        </div>
      ) : viewMode === "table" ? (
        <div className="rounded-2xl border border-zinc-200/80 bg-white p-6 shadow-xs">
          <h2 id="products-table-caption" className="sr-only">
            Steering Wheel Products Table
          </h2>
          <div
            tabIndex={0}
            role="region"
            aria-labelledby="products-table-caption"
            className="overflow-x-auto"
          >
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-zinc-200 text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                  <th className="pb-3 pr-3 w-8">
                    <input
                      type="checkbox"
                      aria-label="Select all products"
                      checked={
                        filteredProducts.length > 0 &&
                        selectedIds.length === filteredProducts.length
                      }
                      onChange={(e) =>
                        setSelectedIds(
                          e.target.checked ? filteredProducts.map((p) => p.id) : []
                        )
                      }
                      className="accent-[#b52e32]"
                    />
                  </th>
                  <th className="pb-3 pr-4">Product & Media</th>
                  <th className="pb-3 pr-4">Categories</th>
                  <th className="pb-3 pr-4">SKU</th>
                  <th className="pb-3 pr-4">Price</th>
                  <th className="pb-3 pr-4">Shipping</th>
                  <th className="pb-3 pr-4">Stock</th>
                  <th className="pb-3 pr-4">Status</th>
                  <th className="pb-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {filteredProducts.map((p) => {
                  const cover = p.images?.find((i) => i.isPrimary) || p.images?.[0];
                  const photoCount = p.images?.length || 0;

                  return (
                    <tr key={p.id} className="hover:bg-[#f8f9fa] transition">
                      <td className="py-3.5 pr-3">
                        <input
                          type="checkbox"
                          aria-label={`Select ${p.name}`}
                          checked={selectedIds.includes(p.id)}
                          onChange={(e) =>
                            setSelectedIds((prev) =>
                              e.target.checked
                                ? [...prev, p.id]
                                : prev.filter((x) => x !== p.id)
                            )
                          }
                          className="accent-[#b52e32]"
                        />
                      </td>

                      <th scope="row" className="py-3.5 pr-4 font-bold text-[#101418]">
                        <div className="flex items-center gap-3.5">
                          <button
                            type="button"
                            onClick={() => openEditModal(p, "media")}
                            title="Manage Product Photos"
                            className="group relative h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-zinc-200 bg-[#f4f5f6] flex items-center justify-center"
                          >
                            {cover?.url ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={cover.url}
                                alt={cover.alt || p.name}
                                className="h-full w-full object-cover group-hover:scale-105 transition"
                              />
                            ) : (
                              <div className="flex flex-col items-center text-zinc-400 group-hover:text-[#b52e32]">
                                <ImageIcon size={16} />
                                <span className="text-[9px] font-bold mt-0.5">+ Photo</span>
                              </div>
                            )}
                            {photoCount > 0 && (
                              <span className="absolute bottom-1 right-1 rounded bg-black/75 px-1 text-[9px] font-bold text-white">
                                {photoCount}
                              </span>
                            )}
                          </button>

                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="truncate font-bold text-[#101418]">{p.name}</span>
                              {p.isBestSeller && (
                                <span className="rounded bg-[#101418] px-1.5 py-0.5 text-[9px] font-bold text-white">
                                  BEST SELLER
                                </span>
                              )}
                              {p.isFeatured && (
                                <span className="rounded bg-red-50 px-1.5 py-0.5 text-[9px] font-bold text-[#b52e32]">
                                  FEATURED
                                </span>
                              )}
                            </div>
                            <div className="mt-1 flex items-center gap-3 text-[11px] font-normal text-zinc-400">
                              <Link
                                href={`/products/${p.slug}`}
                                target="_blank"
                                className="inline-flex items-center gap-1 hover:text-[#b52e32] transition"
                              >
                                /products/{p.slug} <ExternalLink size={10} />
                              </Link>
                              <span>· {photoCount} photo{photoCount === 1 ? "" : "s"}</span>
                            </div>
                          </div>
                        </div>
                      </th>

                      <td className="py-3.5 pr-4">
                        <div className="flex flex-wrap gap-1 max-w-[220px]">
                          {p.categories && p.categories.length > 0 ? (
                            p.categories.map((c) => (
                              <button
                                key={c.category.id}
                                type="button"
                                onClick={() => setCategoryFilter(c.category.id)}
                                className="rounded-md border border-zinc-200 bg-[#f7f8fa] px-2 py-0.5 text-[10px] font-bold text-zinc-700 hover:border-[#101418] hover:text-[#101418] transition"
                              >
                                {c.category.name}
                              </button>
                            ))
                          ) : (
                            <span className="text-[11px] italic text-zinc-400">Uncategorized</span>
                          )}
                        </div>
                      </td>

                      <td className="py-3.5 pr-4 font-mono text-[11px] text-zinc-500 whitespace-nowrap">
                        {p.sku}
                      </td>

                      <td className="py-3.5 pr-4 whitespace-nowrap">
                        <span className="font-extrabold text-[#101418] text-sm">
                          ${Number(p.salePrice ?? p.basePrice).toFixed(2)}
                        </span>
                        {p.salePrice && (
                          <span className="ml-1.5 text-[11px] text-zinc-400 line-through">
                            ${Number(p.basePrice).toFixed(2)}
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 pr-4 whitespace-nowrap">
                        {Number(p.shippingRate || 0) === 0 ? (
                          <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700">
                            Free Ship
                          </span>
                        ) : (
                          <span className="font-bold text-zinc-700">
                            +${Number(p.shippingRate).toFixed(2)}
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 pr-4 whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-[#f7f8fa] px-2 py-1">
                          <button
                            type="button"
                            aria-label="Decrease stock"
                            onClick={() => handleStockAdjust(p, -1)}
                            className="px-1.5 font-bold text-zinc-600 hover:text-[#101418]"
                          >
                            -
                          </button>
                          <span
                            className={`min-w-6 text-center font-bold ${
                              p.stockQuantity <= 3 ? "text-[#b52e32]" : "text-[#101418]"
                            }`}
                          >
                            {p.stockQuantity}
                          </span>
                          <button
                            type="button"
                            aria-label="Increase stock"
                            onClick={() => handleStockAdjust(p, 1)}
                            className="px-1.5 font-bold text-zinc-600 hover:text-[#101418]"
                          >
                            +
                          </button>
                        </div>
                      </td>

                      <td className="py-3.5 pr-4 whitespace-nowrap">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                            p.status === "PUBLISHED"
                              ? "bg-emerald-50 text-emerald-700"
                              : p.status === "OUT_OF_STOCK"
                              ? "bg-red-50 text-[#b52e32]"
                              : "bg-zinc-100 text-zinc-600"
                          }`}
                        >
                          {p.status.replace(/_/g, " ")}
                        </span>
                      </td>

                      <td className="py-3.5 text-right whitespace-nowrap space-x-1.5">
                        <button
                          type="button"
                          onClick={() => openEditModal(p, "media")}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#101418] px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-[#b52e32] transition"
                        >
                          <ImageIcon size={12} /> Photos
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(p, "details")}
                          className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 px-2.5 py-1.5 text-[11px] font-bold text-[#101418] hover:bg-zinc-100 transition"
                        >
                          <Edit3 size={12} /> Edit
                        </button>
                        <button
                          type="button"
                          title="Duplicate Product"
                          onClick={() => handleDuplicate(p)}
                          className="inline-flex items-center rounded-lg border border-zinc-200 p-1.5 text-zinc-600 hover:text-[#101418] hover:bg-zinc-100 transition"
                        >
                          <Copy size={13} />
                        </button>
                        <button
                          type="button"
                          aria-label="Delete product"
                          onClick={() => handleDelete(p.id)}
                          className="inline-flex items-center rounded-lg border border-red-100 bg-red-50/70 p-1.5 text-[#b52e32] hover:bg-red-100 transition"
                        >
                          <Trash2 size={13} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* Visual Gallery Card Grid View */
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filteredProducts.map((p) => {
            const cover = p.images?.find((i) => i.isPrimary) || p.images?.[0];
            return (
              <article
                key={p.id}
                className="overflow-hidden rounded-2xl border border-zinc-200/80 bg-white shadow-xs flex flex-col justify-between"
              >
                <div>
                  <div className="relative aspect-square bg-[#f4f5f6] flex items-center justify-center overflow-hidden">
                    {cover?.url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={cover.url}
                        alt={cover.alt || p.name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="text-center text-zinc-400">
                        <ImageIcon size={36} className="mx-auto" />
                        <p className="mt-1 text-[11px] font-semibold">No photos yet</p>
                      </div>
                    )}

                    <span className="absolute left-3 top-3 rounded-full bg-[#101418]/90 px-2.5 py-1 text-[10px] font-bold text-white">
                      {p.images?.length || 0} photo{(p.images?.length || 0) === 1 ? "" : "s"}
                    </span>

                    <span
                      className={`absolute right-3 top-3 rounded-full px-2.5 py-1 text-[10px] font-bold ${
                        p.status === "PUBLISHED"
                          ? "bg-emerald-500 text-white"
                          : "bg-zinc-800 text-zinc-200"
                      }`}
                    >
                      {p.status}
                    </span>
                  </div>

                  <div className="p-4">
                    <p className="font-mono text-[10px] text-zinc-400">{p.sku}</p>
                    <h3 className="mt-0.5 text-sm font-bold text-[#101418] line-clamp-1">
                      {p.name}
                    </h3>
                    {p.categories && p.categories.length > 0 && (
                      <div className="mt-1.5 flex flex-wrap gap-1">
                        {p.categories.map((c) => (
                          <span
                            key={c.category.id}
                            className="rounded bg-[#f4f5f6] px-1.5 py-0.5 text-[10px] font-semibold text-zinc-600"
                          >
                            {c.category.name}
                          </span>
                        ))}
                      </div>
                    )}
                    <div className="mt-2 flex items-center justify-between text-xs">
                      <span className="text-base font-extrabold text-[#b52e32]">
                        ${Number(p.salePrice ?? p.basePrice).toFixed(2)}
                      </span>
                      <span className="text-zinc-500 font-semibold">
                        {Number(p.shippingRate || 0) === 0
                          ? "Free Ship"
                          : `+$${Number(p.shippingRate).toFixed(2)} ship`}{" "}
                        · Stock: {p.stockQuantity}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="border-t border-zinc-100 p-3 flex items-center gap-2 bg-[#f8f9fa]">
                  <button
                    type="button"
                    onClick={() => openEditModal(p, "media")}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#101418] py-2 text-xs font-bold text-white hover:bg-[#b52e32] transition"
                  >
                    <Upload size={13} /> Manage Photos
                  </button>
                  <button
                    type="button"
                    onClick={() => openEditModal(p, "details")}
                    className="rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs font-bold text-[#101418] hover:bg-zinc-100"
                  >
                    Edit
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Multi-Tab Product & Media Studio Modal */}
      <dialog
        ref={dialogRef}
        aria-labelledby="studio-dialog-title"
        className="m-auto w-full max-w-4xl rounded-3xl border border-zinc-200 bg-white p-0 text-[#101418] shadow-2xl"
      >
        <form onSubmit={handleSave} className="flex max-h-[90vh] flex-col text-xs">
          {/* Studio Header */}
          <div className="flex items-center justify-between border-b border-zinc-200 px-6 py-4 bg-[#f8f9fa]">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-widest text-[#b52e32]">
                MM Carbon Product Studio
              </p>
              <h1 id="studio-dialog-title" className="text-lg font-extrabold font-heading">
                {editingId ? `Editing: ${name || "Steering Wheel"}` : "Create New Steering Wheel"}
              </h1>
            </div>
            <button
              type="button"
              aria-label="Close modal"
              onClick={() => dialogRef.current?.close()}
              className="rounded-xl border border-zinc-200 bg-white p-2 text-zinc-500 hover:text-[#101418]"
            >
              <X size={16} />
            </button>
          </div>

          {/* Studio Navigation Tabs */}
          <div className="flex flex-wrap gap-1 border-b border-zinc-200 bg-white px-6 pt-3">
            {[
              { id: "media", label: `1. Photos & Gallery (${images.length})` },
              { id: "details", label: "2. Details, Pricing & Stock" },
              { id: "specs", label: "3. Technical Specs" },
              { id: "options", label: `4. Wheel Options (${optionGroups.length})` },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setStudioTab(t.id as typeof studioTab)}
                className={`rounded-t-xl px-4 py-2.5 text-xs font-bold border-b-2 transition ${
                  studioTab === t.id
                    ? "border-[#b52e32] text-[#b52e32] bg-red-50/30"
                    : "border-transparent text-zinc-500 hover:text-[#101418]"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {/* Scrollable Body */}
          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            {formError && (
              <div
                role="alert"
                className="flex items-center gap-2 rounded-xl bg-red-50 border border-red-200 p-3.5 text-xs font-semibold text-[#b52e32]"
              >
                <AlertTriangle size={15} /> {formError}
              </div>
            )}

            {/* TAB 1: PHOTOS & GALLERY */}
            {studioTab === "media" && (
              <div className="space-y-5">
                {/* Drag & Drop File Upload Box */}
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragActive(true);
                  }}
                  onDragLeave={() => setDragActive(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragActive(false);
                    if (e.dataTransfer.files?.length) {
                      uploadFiles(e.dataTransfer.files);
                    }
                  }}
                  className={`rounded-2xl border-2 border-dashed p-8 text-center transition ${
                    dragActive
                      ? "border-[#b52e32] bg-red-50/40"
                      : "border-zinc-300 bg-[#f8f9fa] hover:border-[#101418]"
                  }`}
                >
                  <input
                    ref={fileInputRef}
                    id="product-photo-upload"
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
                    multiple
                    onChange={(e) => {
                      if (e.target.files?.length) {
                        uploadFiles(e.target.files);
                        e.target.value = "";
                      }
                    }}
                    className="sr-only"
                  />
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#101418] text-white">
                    <Upload size={20} className="text-[#b52e32]" />
                  </div>
                  <p className="mt-3 text-sm font-extrabold text-[#101418]">
                    Drag & Drop Steering Wheel Photos Here
                  </p>
                  <p className="mt-1 text-xs text-zinc-500">
                    Supports multi-photo selection (JPG, PNG, WEBP, AVIF up to 10 MB each). First or starred photo is used as the primary catalog cover.
                  </p>
                  <button
                    type="button"
                    disabled={uploading}
                    onClick={() => fileInputRef.current?.click()}
                    className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#b52e32] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#962427] transition disabled:opacity-50"
                  >
                    <ImageIcon size={14} />
                    {uploading ? "Uploading Photos..." : "Select Images from Computer"}
                  </button>

                  {uploading && (
                    <div className="mx-auto mt-4 max-w-xs space-y-1">
                      <label htmlFor="img-upload-progress" className="block text-[11px] font-bold text-zinc-600">
                        Uploading ({uploadProgress}%)
                      </label>
                      <progress
                        id="img-upload-progress"
                        max={100}
                        value={uploadProgress}
                        className="mm-progress h-2.5 w-full"
                      />
                    </div>
                  )}
                </div>

                {/* Add Image via External URL */}
                <div className="rounded-2xl border border-zinc-200 bg-white p-4">
                  <label htmlFor="ext-img-url" className="block font-bold text-zinc-700 mb-1.5">
                    Or Paste Direct Image URL (Cloudinary / CDN / HTTPS)
                  </label>
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <Link2
                        size={14}
                        className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400"
                      />
                      <input
                        id="ext-img-url"
                        type="text"
                        placeholder="https://res.cloudinary.com/.../supra-wheel.jpg"
                        value={externalImageUrl}
                        onChange={(e) => setExternalImageUrl(e.target.value)}
                        className="w-full rounded-xl border border-zinc-300 pl-9 pr-3.5 py-2.5 outline-none focus:border-[#101418]"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={handleAddExternalUrl}
                      className="rounded-xl bg-[#101418] px-4 py-2.5 font-bold text-white hover:bg-[#b52e32] transition"
                    >
                      Add Image URL
                    </button>
                  </div>
                </div>

                {/* Interactive Gallery Grid */}
                {images.length === 0 ? (
                  <p className="py-4 text-center text-xs text-zinc-400">
                    No photos added to this wheel yet. Upload photos above to populate the storefront gallery.
                  </p>
                ) : (
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <h2 className="text-xs font-extrabold uppercase tracking-wider text-zinc-600">
                        Product Image Gallery ({images.length})
                      </h2>
                      <span className="text-[11px] text-zinc-400">
                        Click the star to choose the main cover image
                      </span>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                      {images.map((img, idx) => (
                        <div
                          key={`${img.url}-${idx}`}
                          className={`rounded-2xl border p-3 bg-white space-y-2.5 ${
                            img.isPrimary
                              ? "border-[#b52e32] ring-2 ring-[#b52e32]/15"
                              : "border-zinc-200"
                          }`}
                        >
                          <div className="relative aspect-square overflow-hidden rounded-xl bg-[#f4f5f6]">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={img.url}
                              alt={img.alt || "Steering wheel preview"}
                              className="h-full w-full object-cover"
                            />
                            {img.isPrimary && (
                              <span className="absolute left-2 top-2 rounded-full bg-[#b52e32] px-2.5 py-0.5 text-[10px] font-bold text-white shadow-xs">
                                ★ Primary Cover
                              </span>
                            )}
                          </div>

                          <input
                            type="text"
                            aria-label={`Alt text for photo ${idx + 1}`}
                            placeholder="Image alt description (SEO)"
                            value={img.alt || ""}
                            onChange={(e) =>
                              setImages((prev) =>
                                prev.map((m, i) =>
                                  i === idx ? { ...m, alt: e.target.value } : m
                                )
                              )
                            }
                            className="w-full rounded-lg border border-zinc-200 px-2.5 py-1.5 text-[11px] outline-none focus:border-[#101418]"
                          />

                          <div className="flex items-center justify-between gap-1 pt-1">
                            <button
                              type="button"
                              onClick={() => setPrimaryImage(idx)}
                              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                                img.isPrimary
                                  ? "bg-[#101418] text-white"
                                  : "bg-zinc-100 text-zinc-700 hover:bg-zinc-200"
                              }`}
                            >
                              <Star size={11} fill={img.isPrimary ? "currentColor" : "none"} />
                              {img.isPrimary ? "Cover" : "Set Cover"}
                            </button>

                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                disabled={idx === 0}
                                aria-label="Move photo earlier"
                                onClick={() => moveImage(idx, -1)}
                                className="rounded-lg border border-zinc-200 p-1 text-zinc-600 hover:bg-zinc-100 disabled:opacity-30"
                              >
                                <ArrowLeft size={12} />
                              </button>
                              <button
                                type="button"
                                disabled={idx === images.length - 1}
                                aria-label="Move photo later"
                                onClick={() => moveImage(idx, 1)}
                                className="rounded-lg border border-zinc-200 p-1 text-zinc-600 hover:bg-zinc-100 disabled:opacity-30"
                              >
                                <ArrowRight size={12} />
                              </button>
                              <button
                                type="button"
                                aria-label="Remove photo"
                                onClick={() => removeImage(idx)}
                                className="rounded-lg border border-red-100 bg-red-50 p-1 text-[#b52e32] hover:bg-red-100"
                              >
                                <Trash2 size={12} />
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* TAB 2: DETAILS, PRICING & STOCK */}
            {studioTab === "details" && (
              <div className="space-y-4">
                <div>
                  <label htmlFor="p-name" className="block font-bold text-zinc-700 mb-1">
                    Steering Wheel Name <span className="text-[#b52e32]">*</span>
                  </label>
                  <input
                    id="p-name"
                    required
                    type="text"
                    placeholder="e.g. Porsche 911 GT3 Forged Carbon Steering Wheel"
                    value={name}
                    onChange={(e) => {
                      const v = e.target.value;
                      setName(v);
                      if (!editingId) {
                        setSlug(
                          v
                            .toLowerCase()
                            .replace(/[^a-z0-9]+/g, "-")
                            .replace(/^-|-$/g, "")
                        );
                      }
                    }}
                    className="w-full rounded-xl border border-zinc-300 p-2.5 outline-none focus:border-[#101418]"
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="p-slug" className="block font-bold text-zinc-700 mb-1">
                      URL Slug <span className="text-[#b52e32]">*</span>
                    </label>
                    <input
                      id="p-slug"
                      required
                      type="text"
                      value={slug}
                      onChange={(e) => setSlug(e.target.value)}
                      className="w-full rounded-xl border border-zinc-300 p-2.5 font-mono outline-none focus:border-[#101418]"
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label htmlFor="p-sku" className="font-bold text-zinc-700">
                        SKU <span className="text-[#b52e32]">*</span>
                      </label>
                      <button
                        type="button"
                        onClick={() => setSku(generateAutoSku(name))}
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-[#b52e32] hover:underline"
                      >
                        <Sparkles size={11} /> Auto-Generate
                      </button>
                    </div>
                    <input
                      id="p-sku"
                      required
                      type="text"
                      value={sku}
                      onChange={(e) => setSku(e.target.value)}
                      placeholder="MMC-POR-911-005"
                      className="w-full rounded-xl border border-zinc-300 p-2.5 font-mono outline-none focus:border-[#101418]"
                    />
                  </div>
                </div>

                {/* Pricing, Shipping Rate & Live Margin Row */}
                <div className="rounded-2xl border border-zinc-200 bg-[#f8f9fa] p-4 space-y-3">
                  <div className="grid gap-4 sm:grid-cols-5">
                    <div>
                      <label htmlFor="p-base" className="block font-bold text-zinc-700 mb-1">
                        Base Price ($) *
                      </label>
                      <input
                        id="p-base"
                        required
                        type="number"
                        step="0.01"
                        value={basePrice}
                        onChange={(e) => setBasePrice(e.target.value)}
                        className="w-full rounded-xl border border-zinc-300 bg-white p-2.5 outline-none focus:border-[#101418]"
                      />
                    </div>
                    <div>
                      <label htmlFor="p-sale" className="block font-bold text-zinc-700 mb-1">
                        Sale Price ($)
                      </label>
                      <input
                        id="p-sale"
                        type="number"
                        step="0.01"
                        placeholder="Optional"
                        value={salePrice}
                        onChange={(e) => setSalePrice(e.target.value)}
                        className="w-full rounded-xl border border-zinc-300 bg-white p-2.5 outline-none focus:border-[#101418]"
                      />
                    </div>
                    <div>
                      <label htmlFor="p-ship" className="block font-bold text-[#b52e32] mb-1">
                        Shipping Rate ($) *
                      </label>
                      <input
                        id="p-ship"
                        required
                        type="number"
                        min="0"
                        step="0.01"
                        placeholder="0 = Free"
                        value={shippingRate}
                        onChange={(e) => setShippingRate(e.target.value)}
                        className="w-full rounded-xl border border-[#b52e32]/50 bg-white p-2.5 font-bold outline-none focus:border-[#b52e32]"
                      />
                    </div>
                    <div>
                      <label htmlFor="p-cost" className="block font-bold text-zinc-700 mb-1">
                        Unit Cost ($)
                      </label>
                      <input
                        id="p-cost"
                        type="number"
                        step="0.01"
                        placeholder="Internal only"
                        value={costPrice}
                        onChange={(e) => setCostPrice(e.target.value)}
                        className="w-full rounded-xl border border-zinc-300 bg-white p-2.5 outline-none focus:border-[#101418]"
                      />
                    </div>
                    <div>
                      <label htmlFor="p-stock" className="block font-bold text-zinc-700 mb-1">
                        Stock Quantity *
                      </label>
                      <input
                        id="p-stock"
                        required
                        type="number"
                        value={stockQuantity}
                        onChange={(e) => setStockQuantity(e.target.value)}
                        className="w-full rounded-xl border border-zinc-300 bg-white p-2.5 outline-none focus:border-[#101418]"
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-4 text-[11px] text-zinc-600 pt-1">
                    <span>
                      Active Storefront Price:{" "}
                      <strong className="text-[#101418]">
                        ${(activeSellPrice || 0).toFixed(2)} USD
                      </strong>
                    </span>
                    <span className="rounded-full bg-zinc-200/70 px-2.5 py-0.5 font-bold text-[#101418]">
                      Item Shipping:{" "}
                      {parseFloat(shippingRate || "0") <= 0
                        ? "FREE ($0.00)"
                        : `$${parseFloat(shippingRate).toFixed(2)} / item`}
                    </span>
                    {discountPct > 0 && (
                      <span className="rounded-full bg-red-50 px-2.5 py-0.5 font-bold text-[#b52e32]">
                        {discountPct}% Promo Discount
                      </span>
                    )}
                    {grossMarginPct !== null && (
                      <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 font-bold text-emerald-700">
                        Est. Margin: {grossMarginPct}% ($
                        {(activeSellPrice - activeCost).toFixed(2)} / unit)
                      </span>
                    )}
                  </div>
                </div>

                {/* Status, Badges & Categories */}
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="p-status" className="block font-bold text-zinc-700 mb-1">
                      Visibility Status
                    </label>
                    <select
                      id="p-status"
                      value={status}
                      onChange={(e) => setStatus(e.target.value as ProductRow["status"])}
                      className="w-full rounded-xl border border-zinc-300 bg-white p-2.5 font-semibold outline-none focus:border-[#101418]"
                    >
                      <option value="PUBLISHED">PUBLISHED (Live on Storefront)</option>
                      <option value="DRAFT">DRAFT (Hidden)</option>
                      <option value="OUT_OF_STOCK">OUT OF STOCK</option>
                      <option value="ARCHIVED">ARCHIVED</option>
                    </select>

                    <div className="mt-3 flex items-center gap-5">
                      <div className="flex items-center gap-2">
                        <input
                          id="p-feat"
                          type="checkbox"
                          checked={isFeatured}
                          onChange={(e) => setIsFeatured(e.target.checked)}
                          className="accent-[#b52e32]"
                        />
                        <label htmlFor="p-feat" className="font-bold text-zinc-700">
                          Featured on Homepage
                        </label>
                      </div>
                      <div className="flex items-center gap-2">
                        <input
                          id="p-best"
                          type="checkbox"
                          checked={isBestSeller}
                          onChange={(e) => setIsBestSeller(e.target.checked)}
                          className="accent-[#b52e32]"
                        />
                        <label htmlFor="p-best" className="font-bold text-zinc-700">
                          Best Seller Badge
                        </label>
                      </div>
                    </div>
                  </div>

                  <fieldset className="rounded-xl border border-zinc-200 p-3.5">
                    <legend className="px-1 font-bold text-zinc-700">
                      Assign Categories ({selectedCategoryIds.length} selected)
                    </legend>
                    <div className="mb-2 flex items-center justify-between text-[11px] text-zinc-500">
                      <span>Select one or multiple categories</span>
                      <Link
                        href="/admin/categories"
                        target="_blank"
                        className="font-bold text-[#b52e32] hover:underline"
                      >
                        + Manage Categories
                      </Link>
                    </div>
                    {selectedCategoryIds.length > 0 && (
                      <div className="mb-2.5 flex flex-wrap gap-1.5">
                        {selectedCategoryIds.map((cid) => {
                          const catObj = categories.find((c) => c.id === cid);
                          if (!catObj) return null;
                          return (
                            <span
                              key={cid}
                              className="inline-flex items-center gap-1 rounded-md bg-[#101418] px-2 py-0.5 text-[10px] font-bold text-white"
                            >
                              {catObj.name}
                              <button
                                type="button"
                                aria-label={`Remove ${catObj.name}`}
                                onClick={() =>
                                  setSelectedCategoryIds((prev) => prev.filter((x) => x !== cid))
                                }
                                className="text-zinc-300 hover:text-white"
                              >
                                <X size={10} />
                              </button>
                            </span>
                          );
                        })}
                      </div>
                    )}
                    <div className="mt-1 max-h-44 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-2 pr-1">
                      {categories.map((cat) => {
                        const checked = selectedCategoryIds.includes(cat.id);
                        return (
                          <label
                            key={cat.id}
                            htmlFor={`cat-${cat.id}`}
                            className={`flex items-center gap-2 rounded-lg border px-2.5 py-1.5 cursor-pointer transition ${
                              checked
                                ? "border-[#b52e32] bg-red-50/40 font-bold text-[#101418]"
                                : "border-zinc-200 text-zinc-700 hover:border-zinc-300"
                            }`}
                          >
                            <input
                              id={`cat-${cat.id}`}
                              type="checkbox"
                              checked={checked}
                              onChange={(e) =>
                                setSelectedCategoryIds((prev) =>
                                  e.target.checked
                                    ? [...prev, cat.id]
                                    : prev.filter((x) => x !== cat.id)
                                )
                              }
                              className="accent-[#b52e32]"
                            />
                            <span className="truncate">
                              {cat.name}
                              {cat.isActive === false ? " (Inactive)" : ""}
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  </fieldset>
                </div>

                <div>
                  <label htmlFor="p-short" className="block font-bold text-zinc-700 mb-1">
                    Short Card Summary
                  </label>
                  <input
                    id="p-short"
                    type="text"
                    placeholder="Handcrafted 3K twill carbon fiber with perforated Italian leather..."
                    value={shortDescription}
                    onChange={(e) => setShortDescription(e.target.value)}
                    className="w-full rounded-xl border border-zinc-300 p-2.5 outline-none focus:border-[#101418]"
                  />
                </div>

                <div>
                  <label htmlFor="p-desc" className="block font-bold text-zinc-700 mb-1">
                    Full Product Description <span className="text-[#b52e32]">*</span>
                  </label>
                  <textarea
                    id="p-desc"
                    required
                    rows={4}
                    placeholder="Detailed engineering, fitment, and material highlights..."
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="w-full rounded-xl border border-zinc-300 p-2.5 outline-none focus:border-[#101418]"
                  />
                </div>
              </div>
            )}

            {/* TAB 3: TECHNICAL SPECS */}
            {studioTab === "specs" && (
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="sp-mat" className="block font-bold text-zinc-700 mb-1">
                    Carbon Weave & Grip Material
                  </label>
                  <input
                    id="sp-mat"
                    type="text"
                    value={specs.material}
                    onChange={(e) => setSpecs({ ...specs, material: e.target.value })}
                    className="w-full rounded-xl border border-zinc-300 p-2.5 outline-none focus:border-[#101418]"
                  />
                </div>
                <div>
                  <label htmlFor="sp-shape" className="block font-bold text-zinc-700 mb-1">
                    Wheel Geometry / Shape
                  </label>
                  <input
                    id="sp-shape"
                    type="text"
                    value={specs.shape}
                    onChange={(e) => setSpecs({ ...specs, shape: e.target.value })}
                    className="w-full rounded-xl border border-zinc-300 p-2.5 outline-none focus:border-[#101418]"
                  />
                </div>
                <div>
                  <label htmlFor="sp-stitch" className="block font-bold text-zinc-700 mb-1">
                    Default Stitching
                  </label>
                  <input
                    id="sp-stitch"
                    type="text"
                    value={specs.stitching}
                    onChange={(e) => setSpecs({ ...specs, stitching: e.target.value })}
                    className="w-full rounded-xl border border-zinc-300 p-2.5 outline-none focus:border-[#101418]"
                  />
                </div>
                <div>
                  <label htmlFor="sp-stripe" className="block font-bold text-zinc-700 mb-1">
                    12 O&apos;Clock Center Marker
                  </label>
                  <input
                    id="sp-stripe"
                    type="text"
                    value={specs.centerStripe}
                    onChange={(e) => setSpecs({ ...specs, centerStripe: e.target.value })}
                    className="w-full rounded-xl border border-zinc-300 p-2.5 outline-none focus:border-[#101418]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="sp-airbag" className="block font-bold text-zinc-700 mb-1">
                    OEM Airbag & Harness Fitment Notice
                  </label>
                  <input
                    id="sp-airbag"
                    type="text"
                    value={specs.airbagNotice}
                    onChange={(e) => setSpecs({ ...specs, airbagNotice: e.target.value })}
                    className="w-full rounded-xl border border-zinc-300 p-2.5 outline-none focus:border-[#101418]"
                  />
                </div>
              </div>
            )}

            {/* TAB 4: WHEEL OPTIONS & ADD-ONS */}
            {studioTab === "options" && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <p className="text-zinc-500">
                    Configure selectable buyer options (e.g. Carbon Finish, Leather/Alcantara, Stitching) with automatic price add-ons.
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      setOptionGroups((prev) => [
                        ...prev,
                        {
                          name: "New Option Group",
                          isRequired: true,
                          choices: [{ name: "Standard Option", additionalPrice: 0 }],
                        },
                      ])
                    }
                    className="inline-flex items-center gap-1 rounded-xl bg-[#101418] px-3.5 py-2 font-bold text-white hover:bg-[#b52e32] transition"
                  >
                    <Plus size={13} /> Add Option Group
                  </button>
                </div>

                {optionGroups.map((grp, gIdx) => (
                  <div
                    key={gIdx}
                    className="rounded-2xl border border-zinc-200 bg-[#f8f9fa] p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <input
                        type="text"
                        aria-label="Option group name"
                        value={grp.name}
                        onChange={(e) =>
                          setOptionGroups((prev) =>
                            prev.map((g, i) => (i === gIdx ? { ...g, name: e.target.value } : g))
                          )
                        }
                        className="flex-1 rounded-xl border border-zinc-300 bg-white px-3 py-2 font-bold text-[#101418] outline-none"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setOptionGroups((prev) => prev.filter((_, i) => i !== gIdx))
                        }
                        className="rounded-lg border border-red-100 bg-red-50 px-2.5 py-1.5 text-[11px] font-bold text-[#b52e32]"
                      >
                        Remove Group
                      </button>
                    </div>

                    <div className="space-y-2">
                      {grp.choices.map((ch, cIdx) => (
                        <div key={cIdx} className="grid grid-cols-[1fr_110px_40px] gap-2 items-center">
                          <input
                            type="text"
                            aria-label="Choice label"
                            placeholder="Choice label (e.g. Forged Carbon)"
                            value={ch.name}
                            onChange={(e) =>
                              setOptionGroups((prev) =>
                                prev.map((g, i) =>
                                  i === gIdx
                                    ? {
                                        ...g,
                                        choices: g.choices.map((c, j) =>
                                          j === cIdx ? { ...c, name: e.target.value } : c
                                        ),
                                      }
                                    : g
                                )
                              )
                            }
                            className="rounded-lg border border-zinc-300 bg-white px-3 py-1.5 outline-none"
                          />
                          <input
                            type="number"
                            step="1"
                            aria-label="Additional price USD"
                            placeholder="+$0"
                            value={ch.additionalPrice}
                            onChange={(e) =>
                              setOptionGroups((prev) =>
                                prev.map((g, i) =>
                                  i === gIdx
                                    ? {
                                        ...g,
                                        choices: g.choices.map((c, j) =>
                                          j === cIdx
                                            ? {
                                                ...c,
                                                additionalPrice: parseFloat(e.target.value || "0"),
                                              }
                                            : c
                                        ),
                                      }
                                    : g
                                )
                              )
                            }
                            className="rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 outline-none"
                          />
                          <button
                            type="button"
                            aria-label="Remove choice"
                            disabled={grp.choices.length <= 1}
                            onClick={() =>
                              setOptionGroups((prev) =>
                                prev.map((g, i) =>
                                  i === gIdx
                                    ? {
                                        ...g,
                                        choices: g.choices.filter((_, j) => j !== cIdx),
                                      }
                                    : g
                                )
                              )
                            }
                            className="rounded-lg p-1.5 text-zinc-400 hover:text-[#b52e32] disabled:opacity-30"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        setOptionGroups((prev) =>
                          prev.map((g, i) =>
                            i === gIdx
                              ? {
                                  ...g,
                                  choices: [...g.choices, { name: "", additionalPrice: 0 }],
                                }
                              : g
                          )
                        )
                      }
                      className="text-[11px] font-bold text-[#b52e32] hover:underline"
                    >
                      + Add Choice
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Sticky Footer */}
          <div className="flex items-center justify-between border-t border-zinc-200 bg-[#f8f9fa] px-6 py-4">
            <span className="text-[11px] text-zinc-500">
              {images.length} photo{images.length === 1 ? "" : "s"} attached
            </span>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => dialogRef.current?.close()}
                className="rounded-xl border border-zinc-300 bg-white px-4 py-2.5 font-bold text-zinc-700 hover:bg-zinc-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting || uploading}
                className="rounded-xl bg-[#b52e32] px-6 py-2.5 font-bold text-white hover:bg-[#962427] transition disabled:opacity-50"
              >
                {submitting
                  ? "Saving Product & Gallery..."
                  : editingId
                  ? "Save Product & Photos"
                  : "Publish Product"}
              </button>
            </div>
          </div>
        </form>
      </dialog>
    </div>
  );
}
