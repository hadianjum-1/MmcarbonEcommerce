import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default function CategoryNotFound() {
  return (
    <main className="mx-auto max-w-4xl px-4 py-24 text-center sm:px-6 lg:px-8">
      <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#B52E32]">
        404 · Category Unavailable
      </p>
      <h1 className="mt-3 text-3xl font-extrabold text-[#101418] sm:text-4xl font-heading">
        Category Not Found
      </h1>
      <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-[#343A40]">
        The category you requested does not exist or is currently inactive on the MM Carbon LLC storefront.
      </p>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
        <Link
          href="/shop"
          className="inline-flex items-center gap-2 bg-[#B52E32] px-6 py-3 text-xs font-bold uppercase tracking-wider text-white transition hover:bg-[#962427]"
        >
          <ArrowLeft size={14} /> Browse All Parts
        </Link>
        <Link
          href="/"
          className="border border-[#E5E7EB] bg-white px-6 py-3 text-xs font-bold uppercase tracking-wider text-[#101418] transition hover:border-[#101418]"
        >
          Return Home
        </Link>
      </div>
    </main>
  );
}
