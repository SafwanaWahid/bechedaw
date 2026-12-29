"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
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

export default function WishlistPage() {
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [removingId, setRemovingId] = useState("");
  const [error, setError] = useState("");

  const getAuthHeaders = useCallback(async () => {
    const tokenResult = await authClient.token();
    const token = tokenResult.data?.token;

    if (!token) {
      throw new Error("Please log in to view your saved listings.");
    }

    return {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    };
  }, []);

  const loadWishlist = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const headers = await getAuthHeaders();
      const response = await fetch(`${API}/wishlist`, { headers });
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Could not load saved listings.");
      }

      setListings(Array.isArray(result.data) ? result.data : []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }, [getAuthHeaders]);

  useEffect(() => {
    loadWishlist();
  }, [loadWishlist]);

  async function removeListing(listingId: string) {
    try {
      setRemovingId(listingId);
      setError("");

      const headers = await getAuthHeaders();
      const response = await fetch(`${API}/wishlist/${listingId}`, {
        method: "DELETE",
        headers,
      });
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Could not remove this listing.");
      }

      setListings((current) =>
        current.filter((listing) => listing._id !== listingId)
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setRemovingId("");
    }
  }

  return (
    <main className="min-h-screen bg-[#f7f7f0]">
      <SiteHeader />

      <section className="mx-auto max-w-6xl px-6 py-12">
        <div className="mb-9">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[#d58b52]">
            Your collection
          </p>
          <h1 className="mt-2 text-3xl font-bold text-[#1d5945] sm:text-4xl">
            Saved listings
          </h1>
          <p className="mt-3 text-[#68766e]">
            Keep track of the things you want to come back to.
          </p>
        </div>

        {error && (
          <div className="mb-6 rounded-xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700">
            {error}
            {error.toLowerCase().includes("log in") && (
              <Link href="/login" className="ml-2 font-semibold underline">
                Log in
              </Link>
            )}
          </div>
        )}

        {loading ? (
          <div className="rounded-2xl bg-white px-6 py-16 text-center text-[#68766e]">
            Loading your saved listings...
          </div>
        ) : listings.length === 0 ? (
          <div className="rounded-2xl border border-[#e6e8df] bg-white px-6 py-16 text-center">
            <div className="text-4xl">♡</div>
            <h2 className="mt-4 text-xl font-bold text-[#1d5945]">
              No saved listings yet
            </h2>
            <p className="mt-2 text-sm text-[#68766e]">
              Explore the marketplace and save listings you like.
            </p>
            <Link
              href="/listings"
              className="mt-6 inline-flex rounded-xl bg-[#1d5945] px-6 py-3 text-sm font-semibold !text-white transition hover:bg-[#164735]"
            >
              Explore listings
            </Link>
          </div>
        ) : (
          <>
            <p className="mb-5 text-sm text-[#68766e]">
              {listings.length} saved{" "}
              {listings.length === 1 ? "listing" : "listings"}
            </p>

            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {listings.map((listing) => (
                <article
                  key={listing._id}
                  className="overflow-hidden rounded-2xl border border-[#e6e8df] bg-white"
                >
                  <Link href={`/listings/${listing._id}`}>
                    <div className="h-52 bg-[#f0f1e9]">
                      {listing.images?.[0] ? (
                        <img
                          src={listing.images[0]}
                          alt={listing.title}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-sm text-[#68766e]">
                          No image available
                        </div>
                      )}
                    </div>
                  </Link>

                  <div className="p-5">
                    <div className="flex items-start justify-between gap-3">
                      <h2 className="text-lg font-bold text-[#17251f]">
                        {listing.title}
                      </h2>
                      <span className="shrink-0 rounded-full bg-[#f7f7f0] px-3 py-1 text-xs font-semibold text-[#1d5945]">
                        {listing.condition}
                      </span>
                    </div>

                    <p className="mt-2 line-clamp-2 text-sm text-[#68766e]">
                      {listing.description}
                    </p>

                    <p className="mt-4 text-xl font-bold text-[#1d5945]">
                      ৳{listing.price.toLocaleString("en-BD")}
                    </p>

                    <p className="mt-1 text-sm text-[#68766e]">
                      {listing.location}
                    </p>

                    <div className="mt-5 flex gap-3">
                      <Link
                        href={`/listings/${listing._id}`}
                        className="flex-1 rounded-lg bg-[#1d5945] px-3 py-3 text-center text-sm font-semibold !text-white transition hover:bg-[#164735]"
                      >
                        View listing
                      </Link>

                      <button
                        type="button"
                        onClick={() => removeListing(listing._id)}
                        disabled={removingId === listing._id}
                        className="rounded-lg border border-[#e6e8df] px-4 py-3 text-sm font-semibold text-[#68766e] transition hover:border-red-200 hover:text-red-600 disabled:opacity-50"
                      >
                        {removingId === listing._id ? "Removing..." : "Remove"}
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </>
        )}
      </section>
    </main>
  );
}