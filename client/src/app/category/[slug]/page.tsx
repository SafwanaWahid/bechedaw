
"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import SiteHeader from "@/components/site-header";
import { API_URL } from "@/lib/api";

type Category = {
  _id: string;
  name: string;
  slug: string;
};

type Listing = {
  _id: string;
  id?: string;
  title: string;
  price: number;
  condition: string;
  location: string;
  images?: string[];
  image?: string;
};

type Pagination = {
  page: number;
  totalPages: number;
  total: number;
};

function SelectArrow() {
  return (
    <svg
      className="pointer-events-none absolute right-5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#17251f]"
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M5 7.5L10 12.5L15 7.5"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function CategoryPage() {
  const params = useParams();
  const slug = String(params.slug || "");

  const [category, setCategory] = useState<Category | null>(null);
  const [listings, setListings] = useState<Listing[]>([]);
  const [condition, setCondition] = useState("");
  const [sort, setSort] = useState("newest");
  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    totalPages: 1,
    total: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    async function loadCategory() {
      try {
        const response = await fetch(`${API_URL}/categories`);

        if (!response.ok) {
          throw new Error("Could not load categories.");
        }

        const result = await response.json();
        const categories = Array.isArray(result)
          ? result
          : result.data || result.categories || [];

        const found = categories.find(
          (item: Category) => item.slug === slug
        );

        if (!found) {
          setError("This category could not be found.");
          return;
        }

        setCategory(found);
      } catch {
        setError("Unable to load this category. Please try again.");
      }
    }

    loadCategory();
  }, [slug, retry]);

  const loadListings = useCallback(async () => {
    if (!category) return;

    setLoading(true);
    setError("");

    try {
      const query = new URLSearchParams({
        category: category._id,
        page: String(pagination.page),
        limit: "12",
        sort,
      });

      if (condition) {
        query.set("condition", condition);
      }

      const response = await fetch(`${API_URL}/listings?${query.toString()}`);

      if (!response.ok) {
        throw new Error("Could not load listings.");
      }

      const result = await response.json();

      setListings(result.data || result.listings || []);
      setPagination((previous) => ({
        ...previous,
        total: result.pagination?.total ?? result.total ?? 0,
        totalPages:
          result.pagination?.totalPages ?? result.totalPages ?? 1,
      }));
    } catch {
      setError("Unable to load products. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [category, condition, sort, pagination.page]);

  useEffect(() => {
    loadListings();
  }, [loadListings]);

  function changeCondition(value: string) {
    setCondition(value);
    setPagination((previous) => ({ ...previous, page: 1 }));
  }

  function changeSort(value: string) {
    setSort(value);
    setPagination((previous) => ({ ...previous, page: 1 }));
  }

  function changePage(page: number) {
    setPagination((previous) => ({ ...previous, page }));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  if (!category && !error) {
    return (
      <main className="min-h-screen bg-[#f7f7f0]">
        <SiteHeader />
        <div className="mx-auto max-w-7xl px-6 py-24 text-center">
          <p className="text-[#68766e]">Loading category...</p>
        </div>
      </main>
    );
  }

  if (!category && error) {
    return (
      <main className="min-h-screen bg-[#f7f7f0]">
        <SiteHeader />
        <div className="mx-auto max-w-7xl px-6 py-24 text-center">
          <h1 className="text-3xl font-bold text-[#1d5945]">
            Something went wrong
          </h1>
          <p className="mt-3 text-[#68766e]">{error}</p>
          <button
            onClick={() => {
              setError("");
              setRetry((value) => value + 1);
            }}
            className="mt-6 rounded-xl bg-[#1d5945] px-6 py-3 font-semibold !text-white"
          >
            Try again
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#f7f7f0]">
      <SiteHeader />

      <section className="mx-auto max-w-7xl px-6 py-12">
        <div className="mb-10">
          <Link
            href="/listings"
            className="text-sm font-medium text-[#68766e] hover:text-[#1d5945]"
          >
            ← Back to browse
          </Link>

          <h1 className="mt-5 text-4xl font-bold tracking-tight text-[#1d5945]">
            {category?.name}
          </h1>

          <p className="mt-3 text-[#68766e]">
            Explore available pre-owned products in this category.
          </p>
        </div>

        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <p className="text-sm text-[#68766e]">
            {pagination.total} products found
          </p>

          <div className="flex flex-wrap gap-3">
            <div className="relative">
              <select
                value={condition}
                onChange={(event) => changeCondition(event.target.value)}
                className="w-full appearance-none rounded-xl border border-[#e6e8df] bg-white py-3 pl-4 pr-12 text-sm text-[#17251f] outline-none focus:border-[#1d5945]"
              >
                <option value="">All conditions</option>
                <option value="new">New</option>
                <option value="like-new">Like New</option>
                <option value="good">Good</option>
                <option value="fair">Fair</option>
              </select>
              <SelectArrow />
            </div>

            <div className="relative">
              <select
                value={sort}
                onChange={(event) => changeSort(event.target.value)}
                className="w-full appearance-none rounded-xl border border-[#e6e8df] bg-white py-3 pl-4 pr-12 text-sm text-[#17251f] outline-none focus:border-[#1d5945]"
              >
                <option value="newest">Newest first</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
                <option value="popular">Most popular</option>
              </select>
              <SelectArrow />
            </div>
          </div>
        </div>

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-center text-sm text-red-700">
            {error}
            <button
              onClick={loadListings}
              className="ml-2 font-semibold underline"
            >
              Try again
            </button>
          </div>
        )}

        {loading ? (
          <div className="py-20 text-center text-[#68766e]">
            Loading products...
          </div>
        ) : listings.length === 0 ? (
          <div className="rounded-2xl border border-[#e6e8df] bg-white px-6 py-20 text-center">
            <h2 className="text-xl font-semibold text-[#1d5945]">
              No products found
            </h2>
            <p className="mt-2 text-sm text-[#68766e]">
              There are no available products in this category with these filters.
            </p>
            <button
              onClick={() => {
                setCondition("");
                setSort("newest");
                setPagination((previous) => ({ ...previous, page: 1 }));
              }}
              className="mt-6 rounded-xl bg-[#1d5945] px-6 py-3 text-sm font-semibold !text-white"
            >
              Clear filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {listings.map((listing) => (
              <Link
                key={listing._id || listing.id}
                href={`/listings/${listing._id || listing.id}`}
                className="group overflow-hidden rounded-2xl border border-[#e6e8df] bg-white transition hover:-translate-y-1 hover:shadow-lg"
              >
                <div className="flex h-56 items-center justify-center overflow-hidden bg-[#f0f1e9]">
                  {listing.images?.[0] || listing.image ? (
                    <img
                      src={listing.images?.[0] || listing.image}
                      alt={listing.title}
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                    />
                  ) : (
                    <span className="text-sm text-[#68766e]">
                      No image available
                    </span>
                  )}
                </div>

                <div className="p-5">
                  <p className="text-xs font-medium uppercase tracking-wide text-[#68766e]">
                    {listing.condition}
                  </p>

                  <h2 className="mt-2 line-clamp-1 text-lg font-semibold text-[#17251f]">
                    {listing.title}
                  </h2>

                  <p className="mt-3 text-xl font-bold text-[#1d5945]">
                    ৳{listing.price.toLocaleString("en-BD")}
                  </p>

                  <p className="mt-2 text-sm text-[#68766e]">
                    {listing.location}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        )}

        {!loading && pagination.totalPages > 1 && (
          <div className="mt-12 flex flex-wrap items-center justify-center gap-2">
            <button
              disabled={pagination.page === 1}
              onClick={() => changePage(pagination.page - 1)}
              className="rounded-xl border border-[#e6e8df] bg-white px-4 py-2 text-sm font-medium text-[#1d5945] disabled:cursor-not-allowed disabled:opacity-40"
            >
              Previous
            </button>

            {Array.from(
              { length: pagination.totalPages },
              (_, index) => index + 1
            ).map((page) => (
              <button
                key={page}
                onClick={() => changePage(page)}
                className={`rounded-xl px-4 py-2 text-sm font-medium ${
                  pagination.page === page
                    ? "bg-[#1d5945] !text-white"
                    : "border border-[#e6e8df] bg-white text-[#1d5945]"
                }`}
              >
                {page}
              </button>
            ))}

            <button
              disabled={pagination.page === pagination.totalPages}
              onClick={() => changePage(pagination.page + 1)}
              className="rounded-xl border border-[#e6e8df] bg-white px-4 py-2 text-sm font-medium text-[#1d5945] disabled:cursor-not-allowed disabled:opacity-40"
            >
              Next
            </button>
          </div>
        )}
      </section>

      <footer className="border-t border-[#e6e8df] bg-white">
        <div className="mx-auto max-w-7xl px-6 py-8 text-center text-sm text-[#68766e]">
          © {new Date().getFullYear()} Bechedaw. Give good things another home.
        </div>
      </footer>
    </main>
  );
}
