"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  Plus,
  Layers,
  Search,
  Edit3,
  Trash2,
  ExternalLink,
  Upload,
  Image as ImageIcon,
  ArrowUp,
  ArrowDown,
  CheckCircle2,
  AlertTriangle,
  Eye,
  EyeOff,
  X,
  Link2,
  GripVertical,
} from "lucide-react";

interface CategoryRow {
  id: string;
  name: string;
  slug: string;
  sectionTitle?: string | null;
  description?: string | null;
  imageUrl?: string | null;
  imagePublicId?: string | null;
  parentId?: string | null;
  parent?: { id: string; name: string; slug: string } | null;
  children?: Array<{ id: string; name: string; slug: string }>;
  isActive: boolean;
  showOnHomepage: boolean;
  showInNavigation: boolean;
  showAsHomepageSection: boolean;
  displayOrder: number;
  metaTitle?: string | null;
  metaDescription?: string | null;
  assignedProductsCount: number;
  publishedProductsCount: number;
  sampleProducts?: Array<{ id: string; name: string; status: string }>;
}

function toSlug(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState<CategoryRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState("");
  const [pageError, setPageError] = useState("");

  // Search & Status Filter
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "ACTIVE" | "INACTIVE" | "HOMEPAGE">("ALL");

  // Drag reorder state
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [savingOrder, setSavingOrder] = useState(false);

  // Add / Edit Modal State
  const formDialogRef = useRef<HTMLDialogElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(false);

  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [sectionTitle, setSectionTitle] = useState("");
  const [description, setDescription] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [imagePublicId, setImagePublicId] = useState<string | null>(null);
  const [externalUrlDraft, setExternalUrlDraft] = useState("");
  const [parentId, setParentId] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [showOnHomepage, setShowOnHomepage] = useState(true);
  const [showInNavigation, setShowInNavigation] = useState(true);
  const [showAsHomepageSection, setShowAsHomepageSection] = useState(false);
  const [displayOrder, setDisplayOrder] = useState("1");
  const [metaTitle, setMetaTitle] = useState("");
  const [metaDescription, setMetaDescription] = useState("");

  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");

  // Delete Protection Modal State
  const deleteDialogRef = useRef<HTMLDialogElement>(null);
  const [deleteTarget, setDeleteTarget] = useState<CategoryRow | null>(null);
  const [deleteResolution, setDeleteResolution] = useState<"reassign" | "unassign">("reassign");
  const [reassignCategoryId, setReassignCategoryId] = useState("");
  const [deleteError, setDeleteError] = useState("");
  const [deleting, setDeleting] = useState(false);

  const fetchCategories = async () => {
    setLoading(true);
    setPageError("");
    try {
      const res = await fetch("/api/admin/categories");
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to load categories.");
      }
      setCategories(data.categories || []);
    } catch (err: unknown) {
      setPageError(err instanceof Error ? err.message : "Could not load categories.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  const kpis = useMemo(() => {
    const total = categories.length;
    const active = categories.filter((c) => c.isActive).length;
    const homepageGrid = categories.filter((c) => c.isActive && c.showOnHomepage).length;
    const homepageSections = categories.filter(
      (c) => c.isActive && c.showAsHomepageSection
    ).length;
    return { total, active, homepageGrid, homepageSections };
  }, [categories]);

  const filteredCategories = useMemo(() => {
    const q = search.trim().toLowerCase();
    return categories.filter((cat) => {
      const matchesSearch =
        !q ||
        cat.name.toLowerCase().includes(q) ||
        cat.slug.toLowerCase().includes(q) ||
        (cat.description || "").toLowerCase().includes(q);
      const matchesStatus =
        statusFilter === "ALL" ||
        (statusFilter === "ACTIVE" && cat.isActive) ||
        (statusFilter === "INACTIVE" && !cat.isActive) ||
        (statusFilter === "HOMEPAGE" && cat.showOnHomepage);
      return matchesSearch && matchesStatus;
    });
  }, [categories, search, statusFilter]);

  const openCreateModal = () => {
    setEditingId(null);
    setSlugManuallyEdited(false);
    setFormError("");
    setName("");
    setSlug("");
    setSectionTitle("");
    setDescription("");
    setImageUrl("");
    setImagePublicId(null);
    setExternalUrlDraft("");
    setParentId("");
    setIsActive(true);
    setShowOnHomepage(true);
    setShowInNavigation(true);
    setShowAsHomepageSection(false);
    const nextOrder =
      categories.length > 0
        ? Math.max(...categories.map((c) => c.displayOrder)) + 1
        : 1;
    setDisplayOrder(String(nextOrder));
    setMetaTitle("");
    setMetaDescription("");
    formDialogRef.current?.showModal();
  };

  const openEditModal = (cat: CategoryRow) => {
    setEditingId(cat.id);
    setSlugManuallyEdited(true);
    setFormError("");
    setName(cat.name);
    setSlug(cat.slug);
    setSectionTitle(cat.sectionTitle || "");
    setDescription(cat.description || "");
    setImageUrl(cat.imageUrl || "");
    setImagePublicId(cat.imagePublicId || null);
    setExternalUrlDraft("");
    setParentId(cat.parentId || "");
    setIsActive(cat.isActive);
    setShowOnHomepage(cat.showOnHomepage);
    setShowInNavigation(cat.showInNavigation);
    setShowAsHomepageSection(cat.showAsHomepageSection);
    setDisplayOrder(String(cat.displayOrder));
    setMetaTitle(cat.metaTitle || "");
    setMetaDescription(cat.metaDescription || "");
    formDialogRef.current?.showModal();
  };

  const handleImageUpload = async (file: File) => {
    if (!file.type.startsWith("image/")) {
      setFormError("Please select a valid image file (JPG, PNG, WEBP, AVIF, GIF).");
      return;
    }

    setUploading(true);
    setFormError("");
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("folder", "mm-carbon/categories");

      const res = await fetch("/api/uploads", {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok || !data.success || !data.url) {
        throw new Error(data.error || "Category image upload failed.");
      }

      setImageUrl(data.url);
      setImagePublicId(data.publicId || null);
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploading(false);
    }
  };

  const handleApplyExternalImage = () => {
    const trimmed = externalUrlDraft.trim();
    if (!trimmed) return;
    if (!/^https?:\/\/|^\//i.test(trimmed)) {
      setFormError("Image URL must start with https:// or /");
      return;
    }
    setFormError("");
    setImageUrl(trimmed);
    setImagePublicId(null);
    setExternalUrlDraft("");
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");

    const cleanSlug = toSlug(slug || name);
    if (name.trim().length < 2) {
      setFormError("Category Name must be at least 2 characters.");
      return;
    }
    if (cleanSlug.length < 2) {
      setFormError("Please enter a valid URL slug (at least 2 alphanumeric characters).");
      return;
    }

    const duplicate = categories.find(
      (c) => c.slug === cleanSlug && c.id !== editingId
    );
    if (duplicate) {
      setFormError(`Slug "${cleanSlug}" is already used by "${duplicate.name}".`);
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/admin/categories", {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(editingId ? { id: editingId } : {}),
          name: name.trim(),
          slug: cleanSlug,
          sectionTitle: sectionTitle.trim() || null,
          description: description.trim() || null,
          imageUrl: imageUrl.trim() || null,
          imagePublicId: imagePublicId || null,
          parentId: parentId || null,
          isActive,
          showOnHomepage,
          showInNavigation,
          showAsHomepageSection,
          displayOrder: Math.max(0, parseInt(displayOrder || "0", 10) || 0),
          metaTitle: metaTitle.trim() || null,
          metaDescription: metaDescription.trim() || null,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Could not save category.");
      }

      formDialogRef.current?.close();
      setToast(
        editingId
          ? `Updated category "${name.trim()}".`
          : `Created category "${name.trim()}".`
      );
      fetchCategories();
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : "Failed to save category.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickToggle = async (
    cat: CategoryRow,
    field: "isActive" | "showOnHomepage" | "showInNavigation" | "showAsHomepageSection"
  ) => {
    const nextValue = !cat[field];
    setCategories((prev) =>
      prev.map((c) => (c.id === cat.id ? { ...c, [field]: nextValue } : c))
    );

    try {
      const res = await fetch("/api/admin/categories", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: cat.id, [field]: nextValue }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to update category.");
      }
      if (field === "isActive") {
        setToast(
          nextValue
            ? `"${cat.name}" is now active on the storefront.`
            : `"${cat.name}" has been deactivated and hidden from the public storefront.`
        );
      }
    } catch {
      fetchCategories();
    }
  };

  const persistOrder = async (ordered: CategoryRow[]) => {
    setSavingOrder(true);
    try {
      const payload = ordered.map((item, idx) => ({
        id: item.id,
        displayOrder: idx + 1,
      }));
      setCategories(
        ordered.map((item, idx) => ({ ...item, displayOrder: idx + 1 }))
      );
      const res = await fetch("/api/admin/categories", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orders: payload }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to save display order.");
      }
      setToast("Category display order saved.");
    } catch {
      fetchCategories();
    } finally {
      setSavingOrder(false);
    }
  };

  const moveRow = (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= categories.length) return;
    const copy = [...categories];
    const [moved] = copy.splice(index, 1);
    copy.splice(targetIndex, 0, moved);
    persistOrder(copy);
  };

  const handleDirectOrderCommit = async (cat: CategoryRow, rawVal: string) => {
    const parsed = Math.max(0, parseInt(rawVal || "0", 10) || 0);
    if (parsed === cat.displayOrder) return;
    await fetch("/api/admin/categories", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: cat.id, displayOrder: parsed }),
    });
    setToast(`Updated "${cat.name}" display order to ${parsed}.`);
    fetchCategories();
  };

  const handleDropOnRow = (targetId: string) => {
    if (!draggingId || draggingId === targetId) return;
    const fromIndex = categories.findIndex((c) => c.id === draggingId);
    const toIndex = categories.findIndex((c) => c.id === targetId);
    if (fromIndex === -1 || toIndex === -1) return;

    const copy = [...categories];
    const [dragged] = copy.splice(fromIndex, 1);
    copy.splice(toIndex, 0, dragged);
    setDraggingId(null);
    persistOrder(copy);
  };

  const openDeleteModal = (cat: CategoryRow) => {
    setDeleteTarget(cat);
    setDeleteError("");
    const candidates = categories.filter((c) => c.id !== cat.id);
    setReassignCategoryId(candidates[0]?.id || "");
    setDeleteResolution(candidates.length > 0 ? "reassign" : "unassign");
    deleteDialogRef.current?.showModal();
  };

  const confirmDeleteCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deleteTarget) return;
    setDeleteError("");

    if (
      deleteTarget.assignedProductsCount > 0 &&
      deleteResolution === "reassign" &&
      !reassignCategoryId
    ) {
      setDeleteError("Please select a category to reassign products to.");
      return;
    }

    setDeleting(true);
    try {
      const res = await fetch("/api/admin/categories", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: deleteTarget.id,
          ...(deleteTarget.assignedProductsCount > 0
            ? {
                resolution: deleteResolution,
                reassignToCategoryId:
                  deleteResolution === "reassign" ? reassignCategoryId : undefined,
              }
            : {}),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Could not delete category.");
      }

      deleteDialogRef.current?.close();
      setToast(`Deleted category "${deleteTarget.name}". All products remain safe.`);
      setDeleteTarget(null);
      fetchCategories();
    } catch (err: unknown) {
      setDeleteError(err instanceof Error ? err.message : "Delete failed.");
    } finally {
      setDeleting(false);
    }
  };

  const parentCandidates = categories.filter(
    (c) => c.id !== editingId && c.parentId !== editingId
  );
  const reassignCandidates = categories.filter((c) => c.id !== deleteTarget?.id);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#b52e32]">
            Storefront Architecture
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold font-heading text-[#101418]">
            Product Categories
          </h1>
          <p className="mt-1 text-xs text-zinc-500">
            Manage automotive departments, homepage category grids, dynamic product sections, navigation links, and display order without editing code.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 rounded-xl bg-[#b52e32] px-5 py-3 text-xs font-bold text-white shadow-xs transition hover:bg-[#962427]"
        >
          <Plus size={16} /> Add Category
        </button>
      </div>

      {/* Toast */}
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

      {pageError && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-2xl border border-red-200 bg-red-50 px-5 py-3.5 text-xs font-semibold text-[#b52e32]"
        >
          <AlertTriangle size={15} /> {pageError}
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl bg-[#101418] p-5 text-white">
          <p className="text-[11px] font-semibold text-zinc-400">Total Categories</p>
          <p className="mt-2 text-2xl font-extrabold font-heading">{kpis.total}</p>
          <p className="mt-1 text-[11px] font-semibold text-emerald-400">
            {kpis.active} Active on Storefront
          </p>
        </div>

        <div className="rounded-2xl border border-zinc-200/80 bg-white p-5">
          <p className="text-[11px] font-semibold text-zinc-500">Shop by Category Grid</p>
          <p className="mt-2 text-2xl font-extrabold font-heading text-[#101418]">
            {kpis.homepageGrid}
          </p>
          <p className="mt-1 text-[11px] text-zinc-400">Visible in Homepage Category Grid</p>
        </div>

        <div className="rounded-2xl border border-zinc-200/80 bg-white p-5">
          <p className="text-[11px] font-semibold text-zinc-500">Homepage Product Sections</p>
          <p className="mt-2 text-2xl font-extrabold font-heading text-[#101418]">
            {kpis.homepageSections}
          </p>
          <p className="mt-1 text-[11px] text-zinc-400">
            Auto-shown when active products exist
          </p>
        </div>

        <div className="rounded-2xl border border-zinc-200/80 bg-white p-5">
          <p className="text-[11px] font-semibold text-zinc-500">Ordering Mode</p>
          <p className="mt-2 text-base font-extrabold font-heading text-[#101418]">
            {savingOrder ? "Saving Order..." : "Drag & Order Ready"}
          </p>
          <p className="mt-1 text-[11px] text-zinc-400">
            Drag rows or adjust Display Order numbers
          </p>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="rounded-2xl border border-zinc-200/80 bg-white p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="relative min-w-[240px] flex-1 max-w-md">
          <Search
            size={15}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400"
          />
          <input
            type="search"
            aria-label="Search categories"
            placeholder="Search category name, slug, or description..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-xl border border-zinc-200 bg-[#f7f8fa] pl-9 pr-3.5 py-2 text-xs text-[#101418] outline-none focus:bg-white focus:border-[#101418]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: "ALL", label: "All" },
              { id: "ACTIVE", label: "Active" },
              { id: "INACTIVE", label: "Inactive" },
              { id: "HOMEPAGE", label: "Homepage Grid" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                statusFilter === tab.id
                  ? "bg-[#101418] text-white"
                  : "bg-[#f4f5f6] text-zinc-600 hover:text-[#101418]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Categories Table */}
      {loading ? (
        <div className="rounded-2xl border border-zinc-200/80 bg-white py-16 text-center text-xs text-zinc-500">
          Loading categories...
        </div>
      ) : filteredCategories.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-300 bg-white py-16 text-center">
          <Layers size={38} className="mx-auto text-zinc-300" />
          <h2 className="mt-3 text-sm font-bold text-[#101418]">No categories found</h2>
          <p className="mt-1 text-xs text-zinc-500">
            Click &ldquo;Add Category&rdquo; to create your first automotive part category.
          </p>
        </div>
      ) : (
        <div className="rounded-2xl border border-zinc-200/80 bg-white p-6 shadow-xs">
          <div
            tabIndex={0}
            role="region"
            aria-labelledby="categories-table-caption"
            className="overflow-x-auto"
          >
            <table className="w-full text-left text-xs">
              <caption id="categories-table-caption" className="sr-only">
                Storefront Product Categories
              </caption>
              <thead>
                <tr className="border-b border-zinc-200 text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                  <th className="pb-3 pr-3">Order</th>
                  <th className="pb-3 pr-4">Category</th>
                  <th className="pb-3 pr-4">Slug</th>
                  <th className="pb-3 pr-4">Assigned Products</th>
                  <th className="pb-3 pr-4">Homepage Visibility</th>
                  <th className="pb-3 pr-4">Navigation</th>
                  <th className="pb-3 pr-4">Status</th>
                  <th className="pb-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {filteredCategories.map((cat) => {
                  const fullIndex = categories.findIndex((x) => x.id === cat.id);
                  return (
                    <tr
                      key={cat.id}
                      draggable={search === "" && statusFilter === "ALL"}
                      onDragStart={() => setDraggingId(cat.id)}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={() => handleDropOnRow(cat.id)}
                      className={`transition hover:bg-[#f8f9fa] ${
                        draggingId === cat.id ? "opacity-50 bg-zinc-50" : ""
                      }`}
                    >
                      {/* Display Order */}
                      <td className="py-3.5 pr-3 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <GripVertical
                            size={14}
                            className="text-zinc-300 cursor-grab shrink-0"
                            aria-hidden="true"
                          />
                          <input
                            type="number"
                            min={0}
                            aria-label={`Display order for ${cat.name}`}
                            defaultValue={cat.displayOrder}
                            key={`${cat.id}-${cat.displayOrder}`}
                            onBlur={(e) => handleDirectOrderCommit(cat, e.target.value)}
                            className="w-14 rounded-lg border border-zinc-200 bg-[#f7f8fa] px-2 py-1 text-center font-bold text-[#101418] outline-none focus:border-[#101418] focus:bg-white"
                          />
                          <div className="flex flex-col">
                            <button
                              type="button"
                              disabled={fullIndex <= 0 || savingOrder}
                              aria-label={`Move ${cat.name} up`}
                              onClick={() => moveRow(fullIndex, -1)}
                              className="p-0.5 text-zinc-400 hover:text-[#101418] disabled:opacity-25"
                            >
                              <ArrowUp size={11} />
                            </button>
                            <button
                              type="button"
                              disabled={fullIndex >= categories.length - 1 || savingOrder}
                              aria-label={`Move ${cat.name} down`}
                              onClick={() => moveRow(fullIndex, 1)}
                              className="p-0.5 text-zinc-400 hover:text-[#101418] disabled:opacity-25"
                            >
                              <ArrowDown size={11} />
                            </button>
                          </div>
                        </div>
                      </td>

                      {/* Image & Name */}
                      <th scope="row" className="py-3.5 pr-4 font-bold text-[#101418]">
                        <div className="flex items-center gap-3.5">
                          <button
                            type="button"
                            onClick={() => openEditModal(cat)}
                            title="Edit Category"
                            className="h-12 w-16 shrink-0 overflow-hidden rounded-lg border border-zinc-200 bg-[#101418] flex items-center justify-center"
                          >
                            {cat.imageUrl ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={cat.imageUrl}
                                alt={cat.name}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <ImageIcon size={16} className="text-zinc-500" />
                            )}
                          </button>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-bold text-[#101418]">{cat.name}</span>
                              {cat.parent && (
                                <span className="rounded bg-zinc-100 px-1.5 py-0.5 text-[10px] font-semibold text-zinc-600">
                                  Sub of {cat.parent.name}
                                </span>
                              )}
                            </div>
                            {cat.sectionTitle && (
                              <p className="mt-0.5 text-[11px] font-normal text-zinc-500">
                                Section Heading: <span className="font-medium text-zinc-700">{cat.sectionTitle}</span>
                              </p>
                            )}
                          </div>
                        </div>
                      </th>

                      {/* Slug */}
                      <td className="py-3.5 pr-4 font-mono text-[11px] text-zinc-500 whitespace-nowrap">
                        /categories/{cat.slug}
                      </td>

                      {/* Assigned Products */}
                      <td className="py-3.5 pr-4 whitespace-nowrap">
                        <Link
                          href={`/admin/dashboard/products?category=${encodeURIComponent(cat.id)}`}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-[#f7f8fa] px-2.5 py-1 font-bold text-[#101418] hover:border-[#101418] transition"
                        >
                          <span>{cat.assignedProductsCount} assigned</span>
                          <span className="text-[10px] font-normal text-zinc-500">
                            ({cat.publishedProductsCount} live)
                          </span>
                        </Link>
                      </td>

                      {/* Homepage Visibility */}
                      <td className="py-3.5 pr-4 whitespace-nowrap">
                        <div className="flex flex-col items-start gap-1">
                          <button
                            type="button"
                            onClick={() => handleQuickToggle(cat, "showOnHomepage")}
                            className={`rounded-md px-2 py-0.5 text-[10px] font-bold transition ${
                              cat.showOnHomepage
                                ? "bg-[#101418] text-white"
                                : "bg-zinc-100 text-zinc-500 hover:bg-zinc-200"
                            }`}
                          >
                            {cat.showOnHomepage ? "Grid: Shown" : "Grid: Hidden"}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleQuickToggle(cat, "showAsHomepageSection")}
                            className={`rounded-md px-2 py-0.5 text-[10px] font-bold transition ${
                              cat.showAsHomepageSection
                                ? "bg-red-50 text-[#b52e32] border border-red-200"
                                : "bg-zinc-100 text-zinc-500 hover:bg-zinc-200"
                            }`}
                          >
                            {cat.showAsHomepageSection ? "Product Row: On" : "Product Row: Off"}
                          </button>
                        </div>
                      </td>

                      {/* Navigation Visibility */}
                      <td className="py-3.5 pr-4 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleQuickToggle(cat, "showInNavigation")}
                          className={`rounded-full px-2.5 py-1 text-[10px] font-bold transition ${
                            cat.showInNavigation
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-zinc-100 text-zinc-500 hover:bg-zinc-200"
                          }`}
                        >
                          {cat.showInNavigation ? "In Menu" : "Hidden"}
                        </button>
                      </td>

                      {/* Status */}
                      <td className="py-3.5 pr-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold ${
                            cat.isActive
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-zinc-200 text-zinc-700"
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              cat.isActive ? "bg-emerald-600" : "bg-zinc-500"
                            }`}
                          />
                          {cat.isActive ? "Active" : "Inactive"}
                        </span>
                      </td>

                      {/* Actions */}
                      <td className="py-3.5 text-right whitespace-nowrap space-x-1.5">
                        {cat.isActive ? (
                          <Link
                            href={`/categories/${cat.slug}`}
                            target="_blank"
                            title="Preview Storefront Category Page"
                            className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 px-2.5 py-1.5 text-[11px] font-bold text-zinc-700 hover:border-[#101418] hover:text-[#101418] transition"
                          >
                            Preview <ExternalLink size={11} />
                          </Link>
                        ) : (
                          <span
                            title="Activate category to preview publicly"
                            className="inline-flex items-center gap-1 rounded-lg border border-zinc-100 px-2.5 py-1.5 text-[11px] font-semibold text-zinc-300 cursor-not-allowed"
                          >
                            Preview <ExternalLink size={11} />
                          </span>
                        )}

                        <button
                          type="button"
                          onClick={() => handleQuickToggle(cat, "isActive")}
                          title={cat.isActive ? "Deactivate Category" : "Activate Category"}
                          className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 px-2.5 py-1.5 text-[11px] font-bold text-zinc-700 hover:bg-zinc-100 transition"
                        >
                          {cat.isActive ? (
                            <>
                              <EyeOff size={12} /> Deactivate
                            </>
                          ) : (
                            <>
                              <Eye size={12} /> Activate
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => openEditModal(cat)}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#101418] px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-[#b52e32] transition"
                        >
                          <Edit3 size={12} /> Edit
                        </button>

                        <button
                          type="button"
                          aria-label={`Delete ${cat.name}`}
                          onClick={() => openDeleteModal(cat)}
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
      )}

      {/* Add / Edit Category Native Modal Dialog */}
      <dialog
        ref={formDialogRef}
        aria-labelledby="category-form-dialog-title"
        className="m-auto w-full max-w-3xl rounded-2xl border border-zinc-200 bg-white p-0 text-[#101418] shadow-2xl"
      >
        <form onSubmit={handleSaveCategory} className="flex max-h-[90vh] flex-col text-xs">
          <div className="flex items-center justify-between border-b border-zinc-200 bg-[#f8f9fa] px-6 py-4">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-widest text-[#b52e32]">
                Storefront Category Configuration
              </p>
              <h1 id="category-form-dialog-title" className="text-lg font-extrabold font-heading">
                {editingId ? `Edit Category: ${name || "Category"}` : "Add New Category"}
              </h1>
            </div>
            <button
              type="button"
              aria-label="Close category modal"
              onClick={() => formDialogRef.current?.close()}
              className="rounded-xl border border-zinc-200 bg-white p-2 text-zinc-500 hover:text-[#101418]"
            >
              <X size={16} />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-6 space-y-5">
            {formError && (
              <div
                role="alert"
                className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3.5 font-semibold text-[#b52e32]"
              >
                <AlertTriangle size={15} /> {formError}
              </div>
            )}

            {/* Name & Slug */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="cat-name" className="block font-bold text-zinc-700 mb-1">
                  Category Name <span className="text-[#b52e32]">*</span>
                </label>
                <input
                  id="cat-name"
                  required
                  autoFocus
                  type="text"
                  placeholder="e.g. Exhaust Systems"
                  value={name}
                  onChange={(e) => {
                    const nextName = e.target.value;
                    setName(nextName);
                    if (!slugManuallyEdited) {
                      setSlug(toSlug(nextName));
                    }
                  }}
                  className="w-full rounded-xl border border-zinc-300 p-2.5 outline-none focus:border-[#101418]"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label htmlFor="cat-slug" className="font-bold text-zinc-700">
                    URL Slug <span className="text-[#b52e32]">*</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setSlug(toSlug(name));
                      setSlugManuallyEdited(false);
                    }}
                    className="text-[11px] font-bold text-[#b52e32] hover:underline"
                  >
                    Auto-generate
                  </button>
                </div>
                <input
                  id="cat-slug"
                  required
                  type="text"
                  placeholder="exhaust-systems"
                  value={slug}
                  onChange={(e) => {
                    setSlugManuallyEdited(true);
                    setSlug(e.target.value);
                  }}
                  className="w-full rounded-xl border border-zinc-300 p-2.5 font-mono outline-none focus:border-[#101418]"
                />
              </div>
            </div>

            {/* Parent, Display Order & Homepage Section Title */}
            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label htmlFor="cat-parent" className="block font-bold text-zinc-700 mb-1">
                  Parent Category (Optional)
                </label>
                <select
                  id="cat-parent"
                  value={parentId}
                  onChange={(e) => setParentId(e.target.value)}
                  className="w-full rounded-xl border border-zinc-300 bg-white p-2.5 outline-none focus:border-[#101418]"
                >
                  <option value="">Top-Level Category</option>
                  {parentCandidates.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="cat-order" className="block font-bold text-zinc-700 mb-1">
                  Display Order
                </label>
                <input
                  id="cat-order"
                  type="number"
                  min={0}
                  value={displayOrder}
                  onChange={(e) => setDisplayOrder(e.target.value)}
                  className="w-full rounded-xl border border-zinc-300 p-2.5 font-bold outline-none focus:border-[#101418]"
                />
              </div>

              <div>
                <label htmlFor="cat-sec-title" className="block font-bold text-zinc-700 mb-1">
                  Homepage Section Heading
                </label>
                <input
                  id="cat-sec-title"
                  type="text"
                  placeholder={name ? `Defaults to "${name}"` : "e.g. Braking Performance"}
                  value={sectionTitle}
                  onChange={(e) => setSectionTitle(e.target.value)}
                  className="w-full rounded-xl border border-zinc-300 p-2.5 outline-none focus:border-[#101418]"
                />
              </div>
            </div>

            {/* Description */}
            <div>
              <label htmlFor="cat-desc" className="block font-bold text-zinc-700 mb-1">
                Short Category Description
              </label>
              <textarea
                id="cat-desc"
                rows={3}
                placeholder="Concise overview displayed on the homepage category card and category header..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full rounded-xl border border-zinc-300 p-2.5 outline-none focus:border-[#101418]"
              />
            </div>

            {/* Category Image Upload (Cloudinary / Server-Side Upload) */}
            <div className="rounded-2xl border border-zinc-200 bg-[#f8f9fa] p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-bold text-zinc-800">Category Image / Banner</span>
                {imageUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      setImageUrl("");
                      setImagePublicId(null);
                    }}
                    className="text-[11px] font-bold text-[#b52e32] hover:underline"
                  >
                    Remove Image
                  </button>
                )}
              </div>

              <div className="grid gap-4 sm:grid-cols-[160px_1fr] items-center">
                <div className="aspect-[4/3] overflow-hidden rounded-xl border border-zinc-200 bg-[#101418] flex items-center justify-center">
                  {imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={imageUrl}
                      alt={name || "Category preview"}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="text-center text-zinc-400 p-2">
                      <ImageIcon size={24} className="mx-auto" />
                      <span className="mt-1 block text-[10px]">No Image</span>
                    </div>
                  )}
                </div>

                <div className="space-y-2.5">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        handleImageUpload(file);
                        e.target.value = "";
                      }
                    }}
                    className="sr-only"
                  />
                  <button
                    type="button"
                    disabled={uploading}
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#101418] px-4 py-2.5 font-bold text-white hover:bg-[#b52e32] transition disabled:opacity-50"
                  >
                    <Upload size={14} />
                    {uploading ? "Uploading Image..." : "Upload Category Image"}
                  </button>
                  {imagePublicId && (
                    <p className="text-[10px] font-mono text-emerald-700">
                      Cloudinary ID: {imagePublicId}
                    </p>
                  )}

                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <Link2
                        size={13}
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400"
                      />
                      <input
                        type="text"
                        aria-label="External category image URL"
                        placeholder="Or paste https:// or / image URL..."
                        value={externalUrlDraft}
                        onChange={(e) => setExternalUrlDraft(e.target.value)}
                        className="w-full rounded-xl border border-zinc-300 bg-white pl-8 pr-3 py-2 outline-none focus:border-[#101418]"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={handleApplyExternalImage}
                      className="rounded-xl border border-zinc-300 bg-white px-3.5 py-2 font-bold text-[#101418] hover:bg-zinc-100"
                    >
                      Apply URL
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Visibility & Storefront Controls */}
            <fieldset className="rounded-2xl border border-zinc-200 p-4">
              <legend className="px-1.5 font-bold text-zinc-800">
                Visibility & Placement Controls
              </legend>
              <div className="mt-2 grid gap-3 sm:grid-cols-2">
                <label className="flex items-start gap-2.5 rounded-xl border border-zinc-200 p-3 cursor-pointer hover:bg-[#f8f9fa]">
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                    className="mt-0.5 accent-[#b52e32]"
                  />
                  <span>
                    <strong className="block text-[#101418]">Active Category</strong>
                    <span className="text-[11px] text-zinc-500">
                      Inactive categories disappear immediately from the homepage, menus, and public URLs.
                    </span>
                  </span>
                </label>

                <label className="flex items-start gap-2.5 rounded-xl border border-zinc-200 p-3 cursor-pointer hover:bg-[#f8f9fa]">
                  <input
                    type="checkbox"
                    checked={showOnHomepage}
                    onChange={(e) => setShowOnHomepage(e.target.checked)}
                    className="mt-0.5 accent-[#b52e32]"
                  />
                  <span>
                    <strong className="block text-[#101418]">Show in &ldquo;Shop by Category&rdquo;</strong>
                    <span className="text-[11px] text-zinc-500">
                      Displays this category card in the Homepage category showcase grid.
                    </span>
                  </span>
                </label>

                <label className="flex items-start gap-2.5 rounded-xl border border-zinc-200 p-3 cursor-pointer hover:bg-[#f8f9fa]">
                  <input
                    type="checkbox"
                    checked={showInNavigation}
                    onChange={(e) => setShowInNavigation(e.target.checked)}
                    className="mt-0.5 accent-[#b52e32]"
                  />
                  <span>
                    <strong className="block text-[#101418]">Show in Storefront Navigation</strong>
                    <span className="text-[11px] text-zinc-500">
                      Includes this category in the site header categories menu and footer.
                    </span>
                  </span>
                </label>

                <label className="flex items-start gap-2.5 rounded-xl border border-zinc-200 p-3 cursor-pointer hover:bg-[#f8f9fa]">
                  <input
                    type="checkbox"
                    checked={showAsHomepageSection}
                    onChange={(e) => setShowAsHomepageSection(e.target.checked)}
                    className="mt-0.5 accent-[#b52e32]"
                  />
                  <span>
                    <strong className="block text-[#101418]">Show as Homepage Product Section</strong>
                    <span className="text-[11px] text-zinc-500">
                      Renders a dedicated product row on the homepage (hidden automatically if empty).
                    </span>
                  </span>
                </label>
              </div>
            </fieldset>

            {/* SEO Fields */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="cat-meta-title" className="block font-bold text-zinc-700 mb-1">
                  SEO Title (Optional)
                </label>
                <input
                  id="cat-meta-title"
                  type="text"
                  placeholder={`${name || "Category"} | MM Carbon LLC`}
                  value={metaTitle}
                  onChange={(e) => setMetaTitle(e.target.value)}
                  className="w-full rounded-xl border border-zinc-300 p-2.5 outline-none focus:border-[#101418]"
                />
              </div>
              <div>
                <label htmlFor="cat-meta-desc" className="block font-bold text-zinc-700 mb-1">
                  SEO Meta Description (Optional)
                </label>
                <input
                  id="cat-meta-desc"
                  type="text"
                  placeholder="Search engine summary for /categories/slug..."
                  value={metaDescription}
                  onChange={(e) => setMetaDescription(e.target.value)}
                  className="w-full rounded-xl border border-zinc-300 p-2.5 outline-none focus:border-[#101418]"
                />
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-zinc-200 bg-[#f8f9fa] px-6 py-4">
            <button
              type="button"
              onClick={() => formDialogRef.current?.close()}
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
                ? "Saving..."
                : editingId
                ? "Save Category Changes"
                : "Create Category"}
            </button>
          </div>
        </form>
      </dialog>

      {/* Safe Protected Delete Category Confirmation Dialog */}
      <dialog
        ref={deleteDialogRef}
        aria-labelledby="delete-category-dialog-title"
        className="m-auto w-full max-w-lg rounded-2xl border border-zinc-200 bg-white p-0 text-[#101418] shadow-2xl"
      >
        <form onSubmit={confirmDeleteCategory} className="p-6 space-y-4 text-xs">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-50 text-[#b52e32]">
              <AlertTriangle size={20} />
            </div>
            <div>
              <h1
                id="delete-category-dialog-title"
                className="text-base font-extrabold font-heading text-[#101418]"
              >
                Delete Category &ldquo;{deleteTarget?.name}&rdquo;?
              </h1>
              <p className="mt-1 text-zinc-500 leading-relaxed">
                Deleting a category never deletes your products. Review product assignments below before confirming.
              </p>
            </div>
          </div>

          {deleteError && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 p-3 font-semibold text-[#b52e32]"
            >
              {deleteError}
            </div>
          )}

          {deleteTarget && deleteTarget.assignedProductsCount > 0 ? (
            <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-4 space-y-3">
              <p className="font-bold text-amber-900">
                {deleteTarget.assignedProductsCount} product
                {deleteTarget.assignedProductsCount === 1 ? " is" : "s are"} currently assigned to{" "}
                <span className="underline">{deleteTarget.name}</span>:
              </p>

              {deleteTarget.sampleProducts && deleteTarget.sampleProducts.length > 0 && (
                <ul className="list-disc pl-5 text-[11px] text-amber-900 space-y-0.5">
                  {deleteTarget.sampleProducts.map((p) => (
                    <li key={p.id}>{p.name}</li>
                  ))}
                  {deleteTarget.assignedProductsCount > deleteTarget.sampleProducts.length && (
                    <li>
                      +{deleteTarget.assignedProductsCount - deleteTarget.sampleProducts.length} more
                    </li>
                  )}
                </ul>
              )}

              <fieldset className="space-y-2 pt-1">
                <legend className="font-bold text-zinc-800 mb-1">
                  How should these products be handled?
                </legend>

                {reassignCandidates.length > 0 && (
                  <label className="flex items-start gap-2 rounded-lg border border-zinc-200 bg-white p-2.5 cursor-pointer">
                    <input
                      type="radio"
                      name="deleteResolution"
                      checked={deleteResolution === "reassign"}
                      onChange={() => setDeleteResolution("reassign")}
                      className="mt-0.5 accent-[#b52e32]"
                    />
                    <div className="flex-1 space-y-1.5">
                      <span className="block font-bold text-[#101418]">
                        Reassign products to another category (Recommended)
                      </span>
                      {deleteResolution === "reassign" && (
                        <select
                          aria-label="Target category for reassignment"
                          value={reassignCategoryId}
                          onChange={(e) => setReassignCategoryId(e.target.value)}
                          className="w-full rounded-lg border border-zinc-300 bg-[#f8f9fa] p-2 font-semibold text-[#101418] outline-none"
                        >
                          {reassignCandidates.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.name} (/categories/{c.slug})
                            </option>
                          ))}
                        </select>
                      )}
                    </div>
                  </label>
                )}

                <label className="flex items-start gap-2 rounded-lg border border-zinc-200 bg-white p-2.5 cursor-pointer">
                  <input
                    type="radio"
                    name="deleteResolution"
                    checked={deleteResolution === "unassign"}
                    onChange={() => setDeleteResolution("unassign")}
                    className="mt-0.5 accent-[#b52e32]"
                  />
                  <div>
                    <span className="block font-bold text-[#101418]">
                      Remove category assignment only
                    </span>
                    <span className="text-[11px] text-zinc-500">
                      Keeps all products intact in your catalog without this category tag.
                    </span>
                  </div>
                </label>
              </fieldset>
            </div>
          ) : (
            <div className="rounded-xl border border-zinc-200 bg-[#f8f9fa] p-3.5 text-zinc-600">
              No products are currently assigned to this category. It can be safely removed.
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              autoFocus
              onClick={() => deleteDialogRef.current?.close()}
              className="rounded-xl border border-zinc-300 bg-white px-4 py-2.5 font-bold text-zinc-700 hover:bg-zinc-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={deleting}
              className="rounded-xl bg-[#b52e32] px-5 py-2.5 font-bold text-white hover:bg-[#962427] transition disabled:opacity-50"
            >
              {deleting ? "Deleting..." : "Confirm Delete Category"}
            </button>
          </div>
        </form>
      </dialog>
    </div>
  );
}
