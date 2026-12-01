"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  CarFront,
  Plus,
  Trash2,
  Edit3,
  CheckCircle2,
  Package,
  ExternalLink,
  X,
} from "lucide-react";

interface VehicleYearItem {
  id: string;
  year: number;
}

interface VehicleModelItem {
  id: string;
  name: string;
  slug: string;
  years?: VehicleYearItem[];
}

interface VehicleMakeItem {
  id: string;
  name: string;
  slug: string;
  models?: VehicleModelItem[];
}

interface FitmentRecord {
  id: string;
  productId: string;
  modelId: string;
  yearId?: string | null;
  generation?: string | null;
  compatibilityNotes?: string | null;
  product?: {
    id: string;
    name: string;
    sku: string;
    slug?: string;
    images?: Array<{ url: string }>;
  };
  model?: { id: string; name: string; make?: { id: string; name: string } };
  year?: { id: string; year: number } | null;
}

export default function AdminVehiclesPage() {
  const [makes, setMakes] = useState<VehicleMakeItem[]>([]);
  const [fitments, setFitments] = useState<FitmentRecord[]>([]);
  const [products, setProducts] = useState<Array<{ id: string; name: string; sku: string }>>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  // 1. Add Make state
  const [makeName, setMakeName] = useState("");

  // 2. Add Model + Years state
  const [modelMakeId, setModelMakeId] = useState("");
  const [modelName, setModelName] = useState("");
  const [modelYears, setModelYears] = useState("2020-2025");

  // Quick Add Years to existing Model
  const [yearTargetModelId, setYearTargetModelId] = useState("");
  const [extraYears, setExtraYears] = useState("");

  // 3. Single-Fitment-Per-Product state
  const [fitProductId, setFitProductId] = useState("");
  const [fitModelId, setFitModelId] = useState("");
  const [fitYearId, setFitYearId] = useState("");
  const [fitGeneration, setFitGeneration] = useState("");
  const [fitNotes, setFitNotes] = useState("Direct OEM plug-and-play fitment");
  const [savingFitment, setSavingFitment] = useState(false);

  const fetchData = () => {
    setLoading(true);
    Promise.all([
      fetch("/api/admin/vehicles").then((r) => r.json()),
      fetch("/api/admin/products").then((r) => r.json()),
    ])
      .then(([vehData, prodData]) => {
        if (vehData.success) {
          const loadedMakes: VehicleMakeItem[] = vehData.makes || [];
          const loadedFitments: FitmentRecord[] = vehData.fitments || [];
          setMakes(loadedMakes);
          setFitments(loadedFitments);

          if (loadedMakes[0] && !modelMakeId) {
            setModelMakeId(loadedMakes[0].id);
          }
          const firstMod = loadedMakes.flatMap((m) => m.models || [])[0];
          if (firstMod) {
            if (!fitModelId) setFitModelId(firstMod.id);
            if (!yearTargetModelId) setYearTargetModelId(firstMod.id);
          }
        }
        if (prodData.success && prodData.products) {
          setProducts(prodData.products);
          if (prodData.products[0] && !fitProductId) {
            setFitProductId(prodData.products[0].id);
          }
        }
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const allModels = useMemo(
    () =>
      makes.flatMap((m) =>
        (m.models || []).map((mod) => ({
          id: mod.id,
          makeName: m.name,
          modelName: mod.name,
          label: `${m.name} — ${mod.name}`,
          years: mod.years || [],
        }))
      ),
    [makes]
  );

  const selectedModelObj = useMemo(
    () => allModels.find((m) => m.id === fitModelId) || null,
    [allModels, fitModelId]
  );

  // Check if currently selected product already has a fitment record
  const existingProductFitment = useMemo(
    () => fitments.find((f) => f.productId === fitProductId) || null,
    [fitments, fitProductId]
  );

  // Auto-populate form whenever user switches Product so they edit its existing fitment cleanly
  useEffect(() => {
    if (!fitProductId) return;
    const found = fitments.find((f) => f.productId === fitProductId);
    if (found) {
      setFitModelId(found.modelId);
      setFitYearId(found.yearId || "");
      setFitGeneration(found.generation || "");
      setFitNotes(found.compatibilityNotes || "Direct OEM plug-and-play fitment");
    } else {
      setFitYearId("");
      setFitGeneration("");
      setFitNotes("Direct OEM plug-and-play fitment");
    }
  }, [fitProductId, fitments]);

  const handleAddMake = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    if (!makeName.trim()) return;
    const res = await fetch("/api/admin/vehicles", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "MAKE", name: makeName.trim() }),
    });
    const data = await res.json();
    if (data.success) {
      setToast(`Saved vehicle make "${makeName.trim()}".`);
      setMakeName("");
      fetchData();
    } else {
      setErrorMsg(data.error || "Failed to add make");
    }
  };

  const handleAddModel = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    if (!modelMakeId || !modelName.trim()) return;
    const res = await fetch("/api/admin/vehicles", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: "MODEL",
        makeId: modelMakeId,
        name: modelName.trim(),
        years: modelYears.trim(),
      }),
    });
    const data = await res.json();
    if (data.success) {
      setToast(`Saved model "${modelName.trim()}" with years.`);
      setModelName("");
      fetchData();
    } else {
      setErrorMsg(data.error || "Failed to add model");
    }
  };

  const handleAddYears = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    if (!yearTargetModelId || !extraYears.trim()) return;
    const res = await fetch("/api/admin/vehicles", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: "YEAR",
        modelId: yearTargetModelId,
        years: extraYears.trim(),
      }),
    });
    const data = await res.json();
    if (data.success) {
      setToast(`Added year(s): ${data.addedYears?.join(", ")}`);
      setExtraYears("");
      fetchData();
    } else {
      setErrorMsg(data.error || "Failed to add years");
    }
  };

  const handleSaveFitment = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    if (!fitProductId || !fitModelId) {
      setErrorMsg("Please select both a steering wheel product and a vehicle model.");
      return;
    }
    setSavingFitment(true);
    try {
      const res = await fetch("/api/admin/vehicles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "FITMENT",
          productId: fitProductId,
          modelId: fitModelId,
          yearId: fitYearId || null,
          generation: fitGeneration,
          compatibilityNotes: fitNotes,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setToast(
          data.updatedExisting
            ? "Updated existing product vehicle fitment (1 fitment record kept clean)."
            : "Assigned vehicle fitment to product."
        );
        fetchData();
      } else {
        setErrorMsg(data.error || "Failed to save fitment");
      }
    } finally {
      setSavingFitment(false);
    }
  };

  const handleDelete = async (
    type: "FITMENT" | "MODEL" | "MAKE" | "YEAR",
    id: string,
    label: string
  ) => {
    if (!confirm(`Delete ${type.toLowerCase()} "${label}"?`)) return;
    setErrorMsg("");
    const res = await fetch(
      `/api/admin/vehicles?type=${encodeURIComponent(type)}&id=${encodeURIComponent(id)}`,
      { method: "DELETE" }
    );
    const data = await res.json();
    if (data.success) {
      setToast(`Deleted ${type.toLowerCase()} "${label}".`);
      fetchData();
    } else {
      setErrorMsg(data.error || "Delete failed");
    }
  };

  const loadFitmentForEdit = (f: FitmentRecord) => {
    setFitProductId(f.productId);
    setFitModelId(f.modelId);
    setFitYearId(f.yearId || "");
    setFitGeneration(f.generation || "");
    setFitNotes(f.compatibilityNotes || "Direct OEM plug-and-play fitment");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-[#b52e32]">
          Compatibility Engine · 1-to-1 Product Sync
        </p>
        <h1 className="text-2xl sm:text-3xl font-extrabold font-heading text-[#101418]">
          Vehicle Fitment Management
        </h1>
        <p className="mt-1 text-xs text-zinc-500">
          Manage Makes, Models, Years, and assign or update each product&apos;s vehicle fitment cleanly without duplicates.
        </p>
      </div>

      {toast && (
        <div
          role="status"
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

      {errorMsg && (
        <div
          role="alert"
          className="rounded-2xl border border-red-200 bg-red-50 px-5 py-3.5 text-xs font-bold text-[#b52e32]"
        >
          {errorMsg}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Left Card: Add Make, Model & Years */}
        <div className="rounded-2xl border border-zinc-200/80 bg-white p-6 shadow-xs space-y-5 text-xs">
          <div>
            <h2 className="text-sm font-extrabold font-heading text-[#101418] mb-2.5">
              1. Add Vehicle Make
            </h2>
            <form onSubmit={handleAddMake} className="flex gap-2">
              <input
                required
                type="text"
                aria-label="Vehicle Make"
                placeholder="e.g. Toyota, BMW, Porsche, Audi"
                value={makeName}
                onChange={(e) => setMakeName(e.target.value)}
                className="flex-1 rounded-xl border border-zinc-300 px-3.5 py-2.5 text-[#101418] outline-none focus:border-[#101418]"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1 rounded-xl bg-[#101418] px-4 py-2.5 font-bold text-white hover:bg-[#b52e32] transition"
              >
                <Plus size={14} /> Save Make
              </button>
            </form>
          </div>

          <div className="border-t border-zinc-100 pt-4">
            <h2 className="text-sm font-extrabold font-heading text-[#101418] mb-2.5">
              2. Add Vehicle Model & Years
            </h2>
            <form onSubmit={handleAddModel} className="space-y-2.5">
              <div className="grid gap-2 sm:grid-cols-2">
                <select
                  aria-label="Select Make"
                  value={modelMakeId}
                  onChange={(e) => setModelMakeId(e.target.value)}
                  className="rounded-xl border border-zinc-300 bg-white px-3 py-2.5 font-semibold text-[#101418] outline-none focus:border-[#101418]"
                >
                  {makes.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </select>
                <input
                  required
                  type="text"
                  aria-label="Model Name"
                  placeholder="Model (e.g. Celica / GR Supra)"
                  value={modelName}
                  onChange={(e) => setModelName(e.target.value)}
                  className="rounded-xl border border-zinc-300 px-3 py-2.5 text-[#101418] outline-none focus:border-[#101418]"
                />
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  aria-label="Supported Years or Range"
                  placeholder="Years, e.g. 2000-2006 or 2022, 2023, 2024"
                  value={modelYears}
                  onChange={(e) => setModelYears(e.target.value)}
                  className="flex-1 rounded-xl border border-zinc-300 px-3 py-2.5 text-[#101418] outline-none focus:border-[#101418]"
                />
                <button
                  type="submit"
                  className="rounded-xl bg-[#b52e32] px-4 py-2.5 font-bold text-white hover:bg-[#962427] transition shrink-0"
                >
                  Save Model
                </button>
              </div>
            </form>
          </div>

          {allModels.length > 0 && (
            <div className="border-t border-zinc-100 pt-4">
              <h3 className="text-xs font-bold text-zinc-600 mb-2">
                Add Extra Year(s) to Existing Model
              </h3>
              <form onSubmit={handleAddYears} className="flex flex-wrap sm:flex-nowrap gap-2">
                <select
                  aria-label="Target Model"
                  value={yearTargetModelId}
                  onChange={(e) => setYearTargetModelId(e.target.value)}
                  className="rounded-xl border border-zinc-300 bg-white px-3 py-2 font-semibold text-[#101418] outline-none"
                >
                  {allModels.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.label}
                    </option>
                  ))}
                </select>
                <input
                  required
                  type="text"
                  aria-label="Years to add"
                  placeholder="e.g. 2018-2024"
                  value={extraYears}
                  onChange={(e) => setExtraYears(e.target.value)}
                  className="flex-1 rounded-xl border border-zinc-300 px-3 py-2 text-[#101418] outline-none"
                />
                <button
                  type="submit"
                  className="rounded-xl border border-zinc-300 bg-[#f8f9fa] px-3.5 py-2 font-bold text-[#101418] hover:bg-zinc-200/70 transition"
                >
                  + Years
                </button>
              </form>
            </div>
          )}
        </div>

        {/* Right Card: Single-Update Fitment Assignment per Product */}
        <div className="rounded-2xl border border-zinc-200/80 bg-white p-6 shadow-xs text-xs flex flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <h2 className="text-sm font-extrabold font-heading text-[#101418]">
                3. Assign or Update Product Fitment
              </h2>
              {existingProductFitment ? (
                <span className="rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-[10px] font-bold text-amber-800">
                  Updating Existing Fitment
                </span>
              ) : (
                <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700">
                  New Fitment Assignment
                </span>
              )}
            </div>

            <p className="text-[11px] text-zinc-500 mb-4">
              Each product maintains one clean vehicle fitment record. Saving again updates that product&apos;s fitment in place instead of creating duplicates.
            </p>

            <form onSubmit={handleSaveFitment} className="space-y-3.5">
              <div>
                <label htmlFor="fit-prod" className="block font-bold text-zinc-700 mb-1">
                  Select Steering Wheel Product
                </label>
                <select
                  id="fit-prod"
                  value={fitProductId}
                  onChange={(e) => setFitProductId(e.target.value)}
                  className="w-full rounded-xl border border-zinc-300 bg-white p-2.5 font-bold text-[#101418] outline-none focus:border-[#101418]"
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.sku})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="fit-mod" className="block font-bold text-zinc-700 mb-1">
                    Vehicle Make & Model
                  </label>
                  <select
                    id="fit-mod"
                    value={fitModelId}
                    onChange={(e) => {
                      setFitModelId(e.target.value);
                      setFitYearId("");
                    }}
                    className="w-full rounded-xl border border-zinc-300 bg-white p-2.5 font-semibold text-[#101418] outline-none focus:border-[#101418]"
                  >
                    {allModels.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="fit-year" className="block font-bold text-zinc-700 mb-1">
                    Model Year
                  </label>
                  <select
                    id="fit-year"
                    value={fitYearId}
                    onChange={(e) => setFitYearId(e.target.value)}
                    className="w-full rounded-xl border border-zinc-300 bg-white p-2.5 font-semibold text-[#101418] outline-none focus:border-[#101418]"
                  >
                    <option value="">All Supported Years</option>
                    {(selectedModelObj?.years || []).map((y) => (
                      <option key={y.id} value={y.id}>
                        {y.year}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="fit-gen" className="block font-bold text-zinc-700 mb-1">
                    Chassis / Year Span
                  </label>
                  <input
                    id="fit-gen"
                    type="text"
                    placeholder="e.g. A90 / A91 (2020–2024)"
                    value={fitGeneration}
                    onChange={(e) => setFitGeneration(e.target.value)}
                    className="w-full rounded-xl border border-zinc-300 p-2.5 text-[#101418] outline-none focus:border-[#101418]"
                  />
                </div>
                <div>
                  <label htmlFor="fit-notes" className="block font-bold text-zinc-700 mb-1">
                    Compatibility Notes
                  </label>
                  <input
                    id="fit-notes"
                    type="text"
                    placeholder="Direct OEM plug-and-play"
                    value={fitNotes}
                    onChange={(e) => setFitNotes(e.target.value)}
                    className="w-full rounded-xl border border-zinc-300 p-2.5 text-[#101418] outline-none focus:border-[#101418]"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={savingFitment}
                className="w-full rounded-xl bg-[#b52e32] px-5 py-3 font-bold text-white hover:bg-[#962427] transition disabled:opacity-50"
              >
                {savingFitment
                  ? "Saving..."
                  : existingProductFitment
                  ? "Update Product Fitment"
                  : "Assign Product Fitment"}
              </button>
            </form>
          </div>
        </div>
      </div>

      {/* Configured Makes, Models & Years Grid with Delete Controls */}
      <div className="rounded-2xl border border-zinc-200/80 bg-white p-6 shadow-xs">
        <h2 className="text-sm font-extrabold font-heading text-[#101418] mb-4">
          Configured Vehicle Makes, Models & Years
        </h2>
        {loading ? (
          <p className="text-xs text-zinc-500 py-6">Loading vehicles...</p>
        ) : makes.length === 0 ? (
          <p className="text-xs text-zinc-500 py-6 text-center">
            No vehicle makes added yet. Add a Make above to get started.
          </p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {makes.map((m) => (
              <div
                key={m.id}
                className="rounded-2xl border border-zinc-200/80 bg-[#f8f9fa] p-4 text-xs flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 pb-2 border-b border-zinc-200">
                    <div className="flex items-center gap-2 font-extrabold text-[#101418] text-sm">
                      <CarFront size={16} className="text-[#b52e32]" />
                      <span>{m.name}</span>
                    </div>
                    <button
                      type="button"
                      title={`Delete ${m.name}`}
                      onClick={() => handleDelete("MAKE", m.id, m.name)}
                      className="rounded-lg p-1 text-zinc-400 hover:bg-red-50 hover:text-[#b52e32] transition"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>

                  <div className="mt-3 space-y-2.5">
                    {(m.models || []).length === 0 ? (
                      <p className="text-[11px] text-zinc-400 italic">No models yet</p>
                    ) : (
                      m.models?.map((mod) => (
                        <div
                          key={mod.id}
                          className="rounded-xl bg-white border border-zinc-200/70 p-2.5 space-y-1.5"
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="font-bold text-[#101418]">{mod.name}</span>
                            <button
                              type="button"
                              title={`Delete model ${mod.name}`}
                              onClick={() => handleDelete("MODEL", mod.id, `${m.name} ${mod.name}`)}
                              className="text-zinc-400 hover:text-[#b52e32]"
                            >
                              <Trash2 size={12} />
                            </button>
                          </div>

                          <div className="flex flex-wrap gap-1">
                            {(mod.years || []).length === 0 ? (
                              <span className="text-[10px] text-zinc-400">All years</span>
                            ) : (
                              mod.years?.map((yr) => (
                                <span
                                  key={yr.id}
                                  className="inline-flex items-center gap-1 rounded bg-zinc-100 px-1.5 py-0.5 text-[10px] font-semibold text-zinc-700"
                                >
                                  {yr.year}
                                  <button
                                    type="button"
                                    aria-label={`Remove year ${yr.year}`}
                                    onClick={() =>
                                      handleDelete("YEAR", yr.id, `${mod.name} ${yr.year}`)
                                    }
                                    className="text-zinc-400 hover:text-[#b52e32]"
                                  >
                                    <X size={10} />
                                  </button>
                                </span>
                              ))
                            )}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Product Fitments Table (1 Record per Product + Edit + Delete) */}
      <div className="rounded-2xl border border-zinc-200/80 bg-white p-6 shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-sm font-extrabold font-heading text-[#101418]">
              Assigned Product Fitments ({fitments.length})
            </h2>
            <p className="text-[11px] text-zinc-400">
              Strictly 1 active vehicle compatibility record per steering wheel SKU.
            </p>
          </div>
        </div>

        {fitments.length === 0 ? (
          <p className="text-xs text-zinc-500 py-8 text-center">
            No product fitments assigned yet. Use the form above to link a steering wheel to a vehicle.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-zinc-200 text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                  <th className="pb-3 pr-4">Steering Wheel</th>
                  <th className="pb-3 pr-4">Compatible Vehicle</th>
                  <th className="pb-3 pr-4">Year</th>
                  <th className="pb-3 pr-4">Chassis / Span</th>
                  <th className="pb-3 pr-4">Notes</th>
                  <th className="pb-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {fitments.map((f) => {
                  const thumb = f.product?.images?.[0]?.url;
                  return (
                    <tr key={f.id} className="hover:bg-[#f8f9fa] transition">
                      <td className="py-3.5 pr-4 font-bold text-[#101418]">
                        <div className="flex items-center gap-3">
                          <div className="h-10 w-10 shrink-0 overflow-hidden rounded-xl border border-zinc-200 bg-[#f4f5f6] flex items-center justify-center">
                            {thumb ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={thumb}
                                alt={f.product?.name || ""}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <Package size={15} className="text-zinc-400" />
                            )}
                          </div>
                          <div>
                            <span className="block">{f.product?.name}</span>
                            <span className="font-mono text-[10px] font-normal text-zinc-400">
                              {f.product?.sku}
                            </span>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 pr-4 font-bold text-[#101418] whitespace-nowrap">
                        {f.model?.make?.name} {f.model?.name}
                      </td>

                      <td className="py-3.5 pr-4 whitespace-nowrap">
                        <span className="rounded-full bg-zinc-100 px-2.5 py-0.5 text-[10px] font-bold text-zinc-700">
                          {f.year?.year || "All Years"}
                        </span>
                      </td>

                      <td className="py-3.5 pr-4 text-zinc-600">{f.generation || "Standard"}</td>

                      <td className="py-3.5 pr-4 text-zinc-500 max-w-xs truncate">
                        {f.compatibilityNotes || "Direct bolt-on"}
                      </td>

                      <td className="py-3.5 text-right whitespace-nowrap space-x-1.5">
                        {f.product?.slug && (
                          <Link
                            href={`/products/${f.product.slug}`}
                            target="_blank"
                            title="View Product Page"
                            className="inline-flex items-center rounded-lg border border-zinc-200 p-1.5 text-zinc-500 hover:text-[#101418]"
                          >
                            <ExternalLink size={13} />
                          </Link>
                        )}
                        <button
                          type="button"
                          onClick={() => loadFitmentForEdit(f)}
                          className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-[#101418] hover:bg-zinc-100"
                        >
                          <Edit3 size={12} /> Edit
                        </button>
                        <button
                          type="button"
                          aria-label="Delete fitment"
                          onClick={() =>
                            handleDelete(
                              "FITMENT",
                              f.id,
                              `${f.product?.name} → ${f.model?.make?.name} ${f.model?.name}`
                            )
                          }
                          className="inline-flex items-center rounded-lg border border-red-100 bg-red-50/70 p-1.5 text-[#b52e32] hover:bg-red-100"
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
        )}
      </div>
    </div>
  );
}
