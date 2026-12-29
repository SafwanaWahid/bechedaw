"use client";

import Link from "next/link";
import { FormEvent, useCallback, useEffect, useState } from "react";
import SiteHeader from "@/components/site-header";
import { authClient } from "@/lib/auth-client";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000/api";

type Listing = {
  _id: string;
  title: string;
  description: string;
  price: number;
  location: string;
  condition: string;
  images: string[];
};

type Category = {
  _id: string;
  name: string;
  slug: string;
};

type Filters = {
  search: string;
  category: string;
  condition: string;
  location: string;
  minPrice: string;
  maxPrice: string;
  sort: string;
};

type Pagination = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

const initialFilters: Filters = {
  search: "",
  category: "",
  condition: "",
  location: "",
  minPrice: "",
  maxPrice: "",
  sort: "newest",
};

export default function ListingsPage() {
  const [items, setItems] = useState<Listing[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [filters, setFilters] = useState<Filters>(initialFilters);
  const [appliedFilters, setAppliedFilters] = useState<Filters>(initialFilters);
  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    limit: 12,
    total: 0,
    totalPages: 0,
  });
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [wishlistLoading, setWishlistLoading] = useState<string[]>([]);
  const [wishlistMessage, setWishlistMessage] = useState("");

  const getAuthHeaders = useCallback(async () => {
    const tokenResult = await authClient.token();
    const token = tokenResult.data?.token;

    if (!token) {
      throw new Error("Please log in to save listings.");
    }

    return {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    };
  }, []);

  useEffect(() => {
    async function loadCategories() {
      try {
        const response = await fetch(`${API}/categories`, {
          cache: "no-store",
        });

        if (!response.ok) return;

        const result = await response.json();
        setCategories(result.data ?? []);
      } catch {
        setCategories([]);
      }
    }

    loadCategories();
  }, []);

  useEffect(() => {
    async function loadWishlist() {
      try {
        const headers = await getAuthHeaders();
        const response = await fetch(`${API}/wishlist`, {
          headers,
          cache: "no-store",
        });

        if (!response.ok) return;

        const result = await response.json();
        setSavedIds(
          (result.data ?? []).map((listing: Listing) => listing._id)
        );
      } catch {
        setSavedIds([]);
      }
    }

    loadWishlist();
  }, [getAuthHeaders]);

  const loadListings = useCallback(async (signal: AbortSignal) => {
    setLoading(true);
    setError("");

    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: "12",
        sort: appliedFilters.sort,
      });

      if (appliedFilters.search.trim()) {
        params.set("search", appliedFilters.search.trim());
      }

      if (appliedFilters.category) {
        params.set("category", appliedFilters.category);
      }

      if (appliedFilters.condition) {
        params.set("condition", appliedFilters.condition);
      }

      if (appliedFilters.location.trim()) {
        params.set("location", appliedFilters.location.trim());
      }

      if (appliedFilters.minPrice) {
        params.set("minPrice", appliedFilters.minPrice);
      }

      if (appliedFilters.maxPrice) {
        params.set("maxPrice", appliedFilters.maxPrice);
      }

      const response = await fetch(`${API}/listings?${params.toString()}`, {
        cache: "no-store",
        signal,
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message ?? "Could not load listings.");
      }

      setItems(result.data ?? []);
      setPagination(
        result.pagination ?? {
          page: 1,
          limit: 12,
          total: 0,
          totalPages: 0,
        }
      );
    } catch (err) {
      if (signal.aborted) return;

      setItems([]);
      setPagination({
        page: 1,
        limit: 12,
        total: 0,
        totalPages: 0,
      });
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      if (!signal.aborted) {
        setLoading(false);
      }
    }
  }, [appliedFilters, page]);

  useEffect(() => {
    const controller = new AbortController();
    loadListings(controller.signal);

    return () => controller.abort();
  }, [loadListings]);

  async function toggleWishlist(listingId: string) {
    if (wishlistLoading.includes(listingId)) return;

    setWishlistLoading((current) => [...current, listingId]);
    setWishlistMessage("");

    try {
      const headers = await getAuthHeaders();
      const isSaved = savedIds.includes(listingId);

      const response = await fetch(`${API}/wishlist/${listingId}`, {
        method: isSaved ? "DELETE" : "POST",
        headers,
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message ?? "Could not update wishlist.");
      }

      setSavedIds((current) =>
        isSaved
          ? current.filter((id) => id !== listingId)
          : [...current, listingId]
      );

      setWishlistMessage(
        isSaved ? "Listing removed from your wishlist." : "Listing saved to your wishlist."
      );
    } catch (err) {
      setWishlistMessage(
        err instanceof Error ? err.message : "Could not update wishlist."
      );
    } finally {
      setWishlistLoading((current) =>
        current.filter((id) => id !== listingId)
      );
    }
  }

  function handleFilterChange(
    name: keyof Filters,
    value: string
  ) {
    setFilters((current) => ({
      ...current,
      [name]: value,
    }));
  }

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const min = Number(filters.minPrice);
    const max = Number(filters.maxPrice);

    if (
      (filters.minPrice && (!Number.isFinite(min) || min < 0)) ||
      (filters.maxPrice && (!Number.isFinite(max) || max < 0))
    ) {
      setError("Please enter valid non-negative prices.");
      return;
    }

    if (filters.minPrice && filters.maxPrice && min > max) {
      setError("Minimum price cannot be greater than maximum price.");
      return;
    }

    setPage(1);
    setAppliedFilters({ ...filters });
  }

  function handleReset() {
    setFilters(initialFilters);
    setAppliedFilters(initialFilters);
    setPage(1);
  }

  return (
    <main className="min-h-screen bg-[#f7f7f0] text-[#17251f]">
      <SiteHeader />

      <section className="mx-auto max-w-7xl px-6 pb-20 pt-8">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#b77743]">
            The community shelf
          </p>

          <h1 className="mt-3 text-4xl font-black">
            Explore listings
          </h1>

          <p className="mt-3 text-[#68766e]">
            Discover pre-loved things ready for their next chapter.
          </p>
        </div>

        <form
          onSubmit={handleSearch}
          className="mt-9 rounded-3xl border border-[#e1e5dc] bg-white p-5 sm:p-7"
        >
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            <div className="lg:col-span-3">
              <label className="mb-2 block text-sm font-bold">
                Search listings
              </label>

              <input
                type="search"
                value={filters.search}
                onChange={(event) =>
                  handleFilterChange("search", event.target.value)
                }
                placeholder="What are you looking for?"
                className="w-full rounded-xl border border-[#e1e5dc] bg-[#fafbf7] px-4 py-3 outline-none transition focus:border-[#1d5945]"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-bold">
                Category
              </label>

              <select
                value={filters.category}
                onChange={(event) =>
                  handleFilterChange("category", event.target.value)
                }
                className="w-full rounded-xl border border-[#e1e5dc] bg-[#fafbf7] px-4 py-3 outline-none focus:border-[#1d5945]"
              >
                <option value="">All categories</option>
                {categories.map((category) => (
                  <option key={category._id} value={category._id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-2 block text-sm font-bold">
                Condition
              </label>

              <select
                value={filters.condition}
                onChange={(event) =>
                  handleFilterChange("condition", event.target.value)
                }
                className="w-full rounded-xl border border-[#e1e5dc] bg-[#fafbf7] px-4 py-3 outline-none focus:border-[#1d5945]"
              >
                <option value="">Any condition</option>
                <option value="new">New</option>
                <option value="like-new">Like new</option>
                <option value="good">Good</option>
                <option value="fair">Fair</option>
              </select>
            </div>

            <div>
              <label className="mb-2 block text-sm font-bold">
                Location
              </label>

              <input
                type="text"
                value={filters.location}
                onChange={(event) =>
                  handleFilterChange("location", event.target.value)
                }
                placeholder="e.g. Dhaka"
                className="w-full rounded-xl border border-[#e1e5dc] bg-[#fafbf7] px-4 py-3 outline-none focus:border-[#1d5945]"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-bold">
                Minimum price (৳)
              </label>

              <input
                type="number"
                min="0"
                value={filters.minPrice}
                onChange={(event) =>
                  handleFilterChange("minPrice", event.target.value)
                }
                placeholder="0"
                className="w-full rounded-xl border border-[#e1e5dc] bg-[#fafbf7] px-4 py-3 outline-none focus:border-[#1d5945]"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-bold">
                Maximum price (৳)
              </label>

              <input
                type="number"
                min="0"
                value={filters.maxPrice}
                onChange={(event) =>
                  handleFilterChange("maxPrice", event.target.value)
                }
                placeholder="Any"
                className="w-full rounded-xl border border-[#e1e5dc] bg-[#fafbf7] px-4 py-3 outline-none focus:border-[#1d5945]"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-bold">
                Sort by
              </label>

              <select
                value={filters.sort}
                onChange={(event) =>
                  handleFilterChange("sort", event.target.value)
                }
                className="w-full rounded-xl border border-[#e1e5dc] bg-[#fafbf7] px-4 py-3 outline-none focus:border-[#1d5945]"
              >
                <option value="newest">Newest first</option>
                <option value="price-asc">Price: low to high</option>
                <option value="price-desc">Price: high to low</option>
                <option value="popular">Most popular</option>
              </select>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="submit"
              className="rounded-full bg-[#1d5945] px-7 py-3 text-sm font-bold !text-white transition hover:bg-[#164735]"
            >
              Apply filters
            </button>

            <button
              type="button"
              onClick={handleReset}
              className="rounded-full border border-[#dfe5dc] px-7 py-3 text-sm font-bold text-[#1d5945] transition hover:bg-[#f7f7f0]"
            >
              Reset
            </button>
          </div>
        </form>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-[#68766e]">
            {loading
              ? "Finding listings..."
              : `${pagination.total} listing${pagination.total === 1 ? "" : "s"} found`}
          </p>

          {pagination.totalPages > 0 && (
            <p className="text-sm text-[#68766e]">
              Page {pagination.page} of {pagination.totalPages}
            </p>
          )}
        </div>

        {wishlistMessage && (
          <p
            role="status"
            className="mt-4 rounded-xl border border-[#dce7dc] bg-white px-4 py-3 text-sm text-[#1d5945]"
          >
            {wishlistMessage}
          </p>
        )}

        {error && (
          <div className="mt-5 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {loading ? (
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((number) => (
              <div
                key={number}
                className="h-80 animate-pulse rounded-3xl bg-[#e8ebe2]"
              />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="mt-8 rounded-3xl border border-[#e1e5dc] bg-white p-10 text-center">
            <div className="text-4xl">✳</div>

            <h2 className="mt-4 text-xl font-bold">
              No listings found
            </h2>

            <p className="mt-2 text-sm text-[#68766e]">
              Try changing your search or filters.
            </p>

            <button
              type="button"
              onClick={handleReset}
              className="mt-5 rounded-full bg-[#1d5945] px-6 py-3 text-sm font-bold !text-white hover:bg-[#164735]"
            >
              Clear filters
            </button>
          </div>
        ) : (
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((item) => {
              const isSaved = savedIds.includes(item._id);
              const isSaving = wishlistLoading.includes(item._id);

              return (
                <article
                  key={item._id}
                  className="overflow-hidden rounded-3xl border border-[#e7e9e1] bg-white transition hover:-translate-y-1 hover:shadow-lg"
                >
                  <Link href={`/listings/${item._id}`} className="block">
                    <div className="flex h-52 items-center justify-center overflow-hidden bg-[#e7eee6] text-6xl">
                      {item.images?.[0] ? (
                        <img
                          src={item.images[0]}
                          alt={item.title}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        "✳"
                      )}
                    </div>

                    <div className="p-5">
                      <p className="text-xs font-semibold uppercase tracking-wider text-[#68766e]">
                        {item.condition} · {item.location}
                      </p>

                      <h2 className="mt-2 text-lg font-extrabold">
                        {item.title}
                      </h2>

                      <p className="mt-2 line-clamp-2 text-sm text-[#68766e]">
                        {item.description}
                      </p>

                      <p className="mt-5 text-xl font-black text-[#1d5945]">
                        ৳{item.price.toLocaleString("en-BD")}
                      </p>
                    </div>
                  </Link>

                  <div className="space-y-3 px-5 pb-5">
                    <button
                      type="button"
                      onClick={() => toggleWishlist(item._id)}
                      disabled={isSaving}
                      aria-pressed={isSaved}
                      className={`w-full rounded-full border px-5 py-3 text-sm font-bold transition disabled:cursor-not-allowed disabled:opacity-60 ${
                        isSaved
                          ? "border-[#1d5945] bg-[#edf3ed] text-[#1d5945]"
                          : "border-[#dfe5dc] bg-white text-[#1d5945] hover:bg-[#f7f7f0]"
                      }`}
                    >
                      {isSaving
                        ? "Updating..."
                        : isSaved
                          ? "♥ Saved to wishlist"
                          : "♡ Save to wishlist"}
                    </button>

                    <Link
                      href={`/listings/${item._id}`}
                      className="block rounded-full bg-[#1d5945] px-5 py-3 text-center text-sm font-bold !text-white transition hover:bg-[#164735]"
                    >
                      View Details
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {!loading && pagination.totalPages > 1 && (
          <div className="mt-10 flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((current) => current - 1)}
              className="rounded-full border border-[#dfe5dc] px-5 py-2.5 text-sm font-bold text-[#1d5945] transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-40"
            >
              Previous
            </button>

            {Array.from(
              { length: pagination.totalPages },
              (_, index) => index + 1
            )
              .filter(
                (number) =>
                  number === 1 ||
                  number === pagination.totalPages ||
                  Math.abs(number - page) <= 1
              )
              .map((number, index, visiblePages) => (
                <span key={number} className="contents">
                  {index > 0 &&
                    number - visiblePages[index - 1] > 1 && (
                      <span className="px-1 text-[#68766e]">...</span>
                    )}

                  <button
                    type="button"
                    onClick={() => setPage(number)}
                    className={`h-10 min-w-10 rounded-full px-3 text-sm font-bold transition ${
                      page === number
                        ? "bg-[#1d5945] !text-white"
                        : "border border-[#dfe5dc] text-[#1d5945] hover:bg-white"
                    }`}
                  >
                    {number}
                  </button>
                </span>
              ))}

            <button
              type="button"
              disabled={page >= pagination.totalPages}
              onClick={() => setPage((current) => current + 1)}
              className="rounded-full border border-[#dfe5dc] px-5 py-2.5 text-sm font-bold text-[#1d5945] transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-40"
            >
              Next
            </button>
          </div>
        )}
      </section>
    </main>
  );
}