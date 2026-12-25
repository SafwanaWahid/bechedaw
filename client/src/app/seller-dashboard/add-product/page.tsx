
"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { API_URL } from "@/lib/api";
import SiteHeader from "@/components/site-header";

type Category = {
  _id: string;
  name: string;
};

type SessionUser = NonNullable<
  ReturnType<typeof authClient.useSession>["data"]
>["user"] & {
  role?: string;
};

export default function AddProductPage() {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();

  const [categories, setCategories] = useState<Category[]>([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [images, setImages] = useState("");
  const [price, setPrice] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [condition, setCondition] = useState("good");
  const [location, setLocation] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    if (!isPending && !session) {
      router.replace("/login");
    }
  }, [isPending, session, router]);

  useEffect(() => {
    async function loadCategories() {
      try {
        const response = await fetch(`${API_URL}/categories`, {
          cache: "no-store",
        });

        const result = await response.json();

        if (!response.ok) {
          throw new Error(result.message ?? "Could not load categories.");
        }

        setCategories(result.data ?? []);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Could not load categories."
        );
      } finally {
        setCategoriesLoading(false);
      }
    }

    loadCategories();
  }, []);

  const user = session?.user as SessionUser | undefined;

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (user?.role !== "seller") {
      setError("Only approved sellers can submit product listings.");
      return;
    }

    const imageUrls = images
      .split(/\n|,/)
      .map((url) => url.trim())
      .filter(Boolean);

    if (imageUrls.length === 0 || imageUrls.length > 8) {
      setError("Please provide between 1 and 8 product image URLs.");
      return;
    }

    try {
      imageUrls.forEach((url) => {
        const parsedUrl = new URL(url);
        if (!["http:", "https:"].includes(parsedUrl.protocol)) {
          throw new Error("Invalid image URL");
        }
      });
    } catch {
      setError("Please provide valid HTTP or HTTPS image URLs.");
      return;
    }

    if (!categoryId) {
      setError("Please select a product category.");
      return;
    }

    const numericPrice = Number(price);

    if (!Number.isFinite(numericPrice) || numericPrice <= 0) {
      setError("Please enter a valid product price.");
      return;
    }

    try {
      setSubmitting(true);

      const tokenResult = await authClient.token();
      const token = tokenResult.data?.token;

      if (!token) {
        throw new Error("Session expired. Please log in again.");
      }

      const response = await fetch(`${API_URL}/seller/listings`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title: title.trim(),
          description: description.trim(),
          images: imageUrls,
          price: numericPrice,
          categoryId,
          condition,
          location: location.trim(),
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message ?? "Could not submit your listing.");
      }

      setSuccess("Your product has been submitted for admin approval.");

      setTitle("");
      setDescription("");
      setImages("");
      setPrice("");
      setCategoryId("");
      setCondition("good");
      setLocation("");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (isPending || !session) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f7f7f0] text-[#17251f]">
        Loading...
      </main>
    );
  }

  if (user?.role !== "seller") {
    return (
      <main className="min-h-screen bg-[#f7f7f0] text-[#17251f]">
        <SiteHeader />
        <section className="flex min-h-[70vh] items-center justify-center px-6">
          <div className="w-full max-w-md rounded-3xl border border-[#e6e8df] bg-white p-8 text-center">
            <h1 className="text-2xl font-black">Seller access required</h1>
            <p className="mt-3 text-sm leading-7 text-[#68766e]">
              Only sellers approved by an administrator can submit product
              listings.
            </p>
            <Link
              href="/dashboard"
              className="mt-6 inline-flex rounded-full bg-[#1d5945] px-6 py-3 text-sm font-bold !text-white transition hover:bg-[#164735]"
            >
              Return to dashboard
            </Link>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#f7f7f0] text-[#17251f]">
      <SiteHeader />

      <section className="mx-auto max-w-3xl px-6 pb-20 pt-10">
        <Link
          href="/seller-dashboard"
          className="text-sm font-semibold !text-[#1d5945] hover:underline"
        >
          ← Back to seller dashboard
        </Link>

        <div className="mt-8">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#b77743]">
            Seller workspace
          </p>

          <h1 className="mt-3 text-3xl font-black tracking-tight sm:text-4xl">
            Add a product
          </h1>

          <p className="mt-3 text-sm leading-7 text-[#68766e]">
            Give your pre-owned product a new home. Complete the details below
            and submit your listing for administrator review.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="mt-9 space-y-6 rounded-3xl border border-[#e6e8df] bg-white p-6 shadow-sm sm:p-8"
        >
          <div>
            <label htmlFor="title" className="text-sm font-bold">
              Product title
            </label>
            <input
              id="title"
              required
              minLength={3}
              maxLength={100}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Samsung Galaxy A52"
              className="mt-2 w-full rounded-xl border border-[#dfe5dc] bg-white px-4 py-3 text-sm outline-none transition focus:border-[#1d5945] focus:ring-2 focus:ring-[#1d5945]/10"
            />
          </div>

          <div>
            <label htmlFor="description" className="text-sm font-bold">
              Product description
            </label>
            <textarea
              id="description"
              required
              minLength={10}
              maxLength={3000}
              rows={5}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the product, its features and current condition..."
              className="mt-2 w-full resize-y rounded-xl border border-[#dfe5dc] bg-white px-4 py-3 text-sm outline-none transition focus:border-[#1d5945] focus:ring-2 focus:ring-[#1d5945]/10"
            />
          </div>

          <div>
            <label htmlFor="images" className="text-sm font-bold">
              Product image URLs
            </label>
            <textarea
              id="images"
              required
              rows={3}
              value={images}
              onChange={(e) => setImages(e.target.value)}
              placeholder={"https://example.com/image1.jpg\nhttps://example.com/image2.jpg"}
              className="mt-2 w-full rounded-xl border border-[#dfe5dc] bg-white px-4 py-3 text-sm outline-none transition focus:border-[#1d5945] focus:ring-2 focus:ring-[#1d5945]/10"
            />
            <p className="mt-2 text-xs leading-5 text-[#68766e]">
              Add between 1 and 8 valid image URLs, one per line or separated
              by commas.
            </p>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="price" className="text-sm font-bold">
                Price (BDT ৳)
              </label>
              <input
                id="price"
                required
                type="number"
                min="0.01"
                step="0.01"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="2500"
                className="mt-2 w-full rounded-xl border border-[#dfe5dc] bg-white px-4 py-3 text-sm outline-none transition focus:border-[#1d5945] focus:ring-2 focus:ring-[#1d5945]/10"
              />
            </div>

            <div>
              <label htmlFor="category" className="text-sm font-bold">
                Category
              </label>
              <select
                id="category"
                required
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                disabled={categoriesLoading}
                className="mt-2 w-full rounded-xl border border-[#dfe5dc] bg-white px-4 py-3 text-sm outline-none transition focus:border-[#1d5945] focus:ring-2 focus:ring-[#1d5945]/10 disabled:bg-[#f7f7f0]"
              >
                <option value="">
                  {categoriesLoading ? "Loading categories..." : "Select category"}
                </option>
                {categories.map((category) => (
                  <option key={category._id} value={category._id}>
                    {category.name}
                  </option>
                ))}
              </select>

              {!categoriesLoading && categories.length === 0 && (
                <p className="mt-2 text-xs text-red-600">
                  No active categories found. Ask an administrator to add
                  categories.
                </p>
              )}
            </div>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="condition" className="text-sm font-bold">
                Product condition
              </label>
              <select
                id="condition"
                value={condition}
                onChange={(e) => setCondition(e.target.value)}
                className="mt-2 w-full rounded-xl border border-[#dfe5dc] bg-white px-4 py-3 text-sm outline-none transition focus:border-[#1d5945] focus:ring-2 focus:ring-[#1d5945]/10"
              >
                <option value="new">New</option>
                <option value="like-new">Like new</option>
                <option value="good">Good</option>
                <option value="fair">Fair</option>
              </select>
            </div>

            <div>
              <label htmlFor="location" className="text-sm font-bold">
                Location
              </label>
              <input
                id="location"
                required
                minLength={2}
                maxLength={120}
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. Dhaka, Bangladesh"
                className="mt-2 w-full rounded-xl border border-[#dfe5dc] bg-white px-4 py-3 text-sm outline-none transition focus:border-[#1d5945] focus:ring-2 focus:ring-[#1d5945]/10"
              />
            </div>
          </div>

          <div className="rounded-2xl bg-[#f7f7f0] p-4">
            <p className="text-sm font-bold text-[#1d5945]">
              Before you submit
            </p>
            <p className="mt-1 text-xs leading-6 text-[#68766e]">
              Your product will remain pending until an administrator reviews
              and approves it.
            </p>
          </div>

          {error && (
            <p className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              {error}
            </p>
          )}

          {success && (
            <div className="rounded-xl border border-[#cbded0] bg-[#edf3ed] p-4 text-sm text-[#1d5945]">
              <p className="font-bold">Product submitted!</p>
              <p className="mt-1">{success}</p>
              <Link
                href="/seller-dashboard"
                className="mt-3 inline-block font-bold underline"
              >
                Return to seller dashboard
              </Link>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || categoriesLoading || categories.length === 0}
            className="w-full rounded-full bg-[#1d5945] px-6 py-3.5 text-sm font-bold !text-white transition hover:bg-[#164735] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {submitting ? "Submitting product..." : "Submit product for approval"}
          </button>
        </form>
      </section>
    </main>
  );
}
