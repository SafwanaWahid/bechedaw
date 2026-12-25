
"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { authClient } from "@/lib/auth-client";
import { API_URL } from "@/lib/api";
import SiteHeader from "@/components/site-header";

type Listing = {
  _id: string;
  title: string;
  description: string;
  price: number;
  location: string;
  condition: string;
  images: string[];
};

export default function ListingDetailsPage() {
  const params = useParams<{ id: string }>();
  const { data: session, isPending } = authClient.useSession();

  const [listing, setListing] = useState<Listing | null>(null);
  const [selectedImage, setSelectedImage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [shippingAddress, setShippingAddress] = useState("");
  const [ordering, setOrdering] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadListing() {
      setLoading(true);
      setError("");

      try {
        const response = await fetch(`${API_URL}/listings/${params.id}`, {
          cache: "no-store",
        });

        const result = await response.json();

        if (!response.ok) {
          throw new Error(result.message || "Listing not found");
        }

        setListing(result.data);
        setSelectedImage(0);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Could not load listing"
        );
      } finally {
        setLoading(false);
      }
    }

    if (params.id) loadListing();
  }, [params.id]);

  async function handleOrder() {
    setError("");

    if (!session) {
      window.location.href = "/login";
      return;
    }

    if (!shippingAddress.trim()) {
      setError("Please enter your shipping address.");
      return;
    }

    setOrdering(true);

    try {
      const { data, error: tokenError } = await authClient.token();

      if (tokenError || !data?.token) {
        throw new Error("Your session has expired. Please log in again.");
      }

      const response = await fetch(`${API_URL}/orders`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${data.token}`,
        },
        body: JSON.stringify({
          listingId: params.id,
          shippingAddress: shippingAddress.trim(),
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Could not create order");
      }

      if (!result.paymentUrl) {
        throw new Error("Payment gateway did not return a checkout URL.");
      }

      window.location.href = result.paymentUrl;
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong"
      );
      setOrdering(false);
    }
  }

  if (loading || isPending) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f7f7f0] text-[#68766e]">
        Loading product...
      </main>
    );
  }

  if (!listing) {
    return (
      <main className="min-h-screen bg-[#f7f7f0] text-center">
        <SiteHeader />
        <div className="px-6 py-20">
          <h1 className="text-2xl font-black text-[#17251f]">
            Listing not found
          </h1>
          <p className="mt-3 text-sm text-[#68766e]">
            {error || "This listing may no longer be available."}
          </p>
          <Link
            href="/listings"
            className="mt-5 inline-block font-semibold text-[#1d5945]"
          >
            Back to listings
          </Link>
        </div>
      </main>
    );
  }

  const images = listing.images ?? [];

  return (
    <main className="min-h-screen bg-[#f7f7f0] text-[#17251f]">
      <SiteHeader />

      <section className="mx-auto max-w-6xl px-6 pb-20 pt-8">
        <Link
          href="/listings"
          className="text-sm font-semibold text-[#1d5945] transition hover:text-[#164735]"
        >
          ← Back to Explore
        </Link>

        <div className="mt-8 grid gap-10 md:grid-cols-2">
          <div>
            <div className="flex min-h-[350px] items-center justify-center overflow-hidden rounded-3xl bg-[#e7eee6]">
              {images.length > 0 ? (
                <img
                  src={images[selectedImage] || images[0]}
                  alt={listing.title}
                  className="h-full max-h-[550px] min-h-[350px] w-full object-cover"
                />
              ) : (
                <div className="flex min-h-[350px] items-center justify-center text-7xl">
                  ✳
                </div>
              )}
            </div>

            {images.length > 1 && (
              <div className="mt-4 flex flex-wrap gap-3">
                {images.map((image, index) => (
                  <button
                    key={`${image}-${index}`}
                    type="button"
                    onClick={() => setSelectedImage(index)}
                    aria-label={`View product image ${index + 1}`}
                    className={`h-20 w-20 overflow-hidden rounded-xl border-2 transition ${
                      selectedImage === index
                        ? "border-[#1d5945]"
                        : "border-transparent opacity-70 hover:opacity-100"
                    }`}
                  >
                    <img
                      src={image}
                      alt={`${listing.title} image ${index + 1}`}
                      className="h-full w-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="py-2">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#b77743]">
              {listing.condition} · {listing.location}
            </p>

            <h1 className="mt-4 text-4xl font-black text-[#17251f]">
              {listing.title}
            </h1>

            <p className="mt-5 text-3xl font-black text-[#1d5945]">
              ৳{listing.price.toLocaleString("en-BD")}
            </p>

            <div className="my-8 border-t border-[#e1e5dc]" />

            <h2 className="text-lg font-extrabold">
              Product description
            </h2>

            <p className="mt-3 whitespace-pre-line leading-7 text-[#68766e]">
              {listing.description}
            </p>

            <div className="my-8 border-t border-[#e1e5dc]" />

            <h2 className="text-lg font-extrabold">
              Shipping details
            </h2>

            <label className="mt-4 block text-sm font-semibold">
              Delivery address
            </label>

            <textarea
              value={shippingAddress}
              onChange={(event) => setShippingAddress(event.target.value)}
              placeholder="Enter your full delivery address"
              rows={4}
              className="mt-2 w-full rounded-2xl border border-[#d8ded5] bg-white p-4 outline-none transition focus:border-[#1d5945]"
            />

            {error && (
              <p className="mt-3 text-sm font-medium text-red-600">
                {error}
              </p>
            )}

            <button
              type="button"
              onClick={handleOrder}
              disabled={ordering}
              className="mt-5 w-full rounded-full bg-[#1d5945] px-6 py-4 font-bold !text-white transition hover:bg-[#164735] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {ordering
                ? "Preparing secure checkout..."
                : "Continue to payment"}
            </button>

            <p className="mt-3 text-xs leading-5 text-[#68766e]">
              You will be redirected to SSLCommerz&apos;s secure hosted checkout.
              Your order is confirmed only after payment verification.
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
