"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Trash2, Star, CheckCircle2, XCircle, ExternalLink } from "lucide-react";

interface ReviewRow {
  id: string;
  authorName: string;
  title?: string | null;
  vehicle?: string | null;
  rating: number;
  comment: string;
  status: string;
  createdAt: string;
  product?: { name: string; sku: string; slug?: string };
}

export default function AdminReviewsPage() {
  const [reviews, setReviews] = useState<ReviewRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("ALL");

  const fetchReviews = () => {
    setLoading(true);
    fetch("/api/admin/reviews")
      .then((r) => r.json())
      .then((d) => {
        if (d.success) setReviews(d.reviews || []);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchReviews();
  }, []);

  const filtered = useMemo(() => {
    if (filter === "ALL") return reviews;
    return reviews.filter((r) => r.status === filter);
  }, [reviews, filter]);

  const handleUpdate = async (id: string, status: string) => {
    const res = await fetch("/api/admin/reviews", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    const data = await res.json();
    if (data.success) fetchReviews();
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Permanently delete this review?")) return;
    const res = await fetch(`/api/admin/reviews?id=${id}`, { method: "DELETE" });
    const data = await res.json();
    if (data.success) fetchReviews();
  };

  const pendingCount = reviews.filter((r) => r.status === "PENDING").length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#b52e32]">
            Moderation Queue ({pendingCount} Pending)
          </p>
          <h1 className="text-2xl font-extrabold font-heading text-[#101418]">
            Customer Reviews
          </h1>
          <p className="text-xs text-zinc-500 mt-0.5">
            Approve customer reviews to publish them immediately on product pages.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {["ALL", "PENDING", "APPROVED", "REJECTED"].map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                filter === tab
                  ? "bg-[#101418] text-white"
                  : "bg-white border border-zinc-200 text-zinc-600 hover:bg-zinc-50"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-2xl border border-zinc-200/80 bg-white p-6 shadow-xs">
        {loading ? (
          <p className="text-center text-xs text-zinc-500 py-10">Loading reviews...</p>
        ) : filtered.length === 0 ? (
          <p className="text-center text-xs text-zinc-500 py-10">
            No customer reviews match the selected filter.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-zinc-200 text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                  <th className="pb-3 pr-4">Product</th>
                  <th className="pb-3 pr-4">Customer</th>
                  <th className="pb-3 pr-4">Rating</th>
                  <th className="pb-3 pr-4">Feedback</th>
                  <th className="pb-3 pr-4">Status</th>
                  <th className="pb-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {filtered.map((r) => (
                  <tr key={r.id} className="hover:bg-[#f8f9fa] transition">
                    <td className="py-3.5 pr-4 font-bold text-[#101418]">
                      {r.product?.slug ? (
                        <Link
                          href={`/products/${r.product.slug}`}
                          target="_blank"
                          className="inline-flex items-center gap-1 hover:text-[#b52e32]"
                        >
                          {r.product.name} <ExternalLink size={11} />
                        </Link>
                      ) : (
                        r.product?.name
                      )}
                    </td>
                    <td className="py-3.5 pr-4">
                      <p className="font-bold text-[#101418]">{r.authorName}</p>
                      {r.vehicle && <p className="text-[11px] text-[#b52e32]">{r.vehicle}</p>}
                      <p className="text-[10px] text-zinc-400">
                        {new Date(r.createdAt).toLocaleDateString()}
                      </p>
                    </td>
                    <td className="py-3.5 pr-4">
                      <div className="flex text-amber-500">
                        {Array.from({ length: r.rating }).map((_, i) => (
                          <Star key={i} size={12} fill="currentColor" />
                        ))}
                      </div>
                    </td>
                    <td className="py-3.5 pr-4 max-w-sm">
                      {r.title && <p className="font-bold text-[#101418] mb-0.5">{r.title}</p>}
                      <p className="text-zinc-600">&ldquo;{r.comment}&rdquo;</p>
                    </td>
                    <td className="py-3.5 pr-4">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                          r.status === "APPROVED"
                            ? "bg-emerald-50 text-emerald-700"
                            : r.status === "REJECTED"
                            ? "bg-red-50 text-[#b52e32]"
                            : "bg-amber-50 text-amber-700"
                        }`}
                      >
                        {r.status}
                      </span>
                    </td>
                    <td className="py-3.5 text-right space-x-1.5 whitespace-nowrap">
                      {r.status !== "APPROVED" && (
                        <button
                          type="button"
                          onClick={() => handleUpdate(r.id, "APPROVED")}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-700"
                        >
                          <CheckCircle2 size={12} /> Approve
                        </button>
                      )}
                      {r.status !== "REJECTED" && (
                        <button
                          type="button"
                          onClick={() => handleUpdate(r.id, "REJECTED")}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#101418] px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-zinc-800"
                        >
                          <XCircle size={12} /> Reject
                        </button>
                      )}
                      <button
                        type="button"
                        aria-label="Delete review"
                        onClick={() => handleDelete(r.id)}
                        className="inline-flex items-center rounded-lg border border-red-100 bg-red-50/70 p-1.5 text-[#b52e32] hover:bg-red-100"
                      >
                        <Trash2 size={13} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
