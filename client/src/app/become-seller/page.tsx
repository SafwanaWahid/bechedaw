
"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { API_URL } from "@/lib/api";
import SiteHeader from "@/components/site-header";

export default function BecomeSellerPage() {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();

  const [businessName, setBusinessName] = useState("");
  const [businessDescription, setBusinessDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    if (!isPending && !session) {
      router.replace("/login");
    }
  }, [isPending, session, router]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (businessName.trim().length < 2) {
      setError("Business name must contain at least 2 characters.");
      return;
    }

    if (businessDescription.trim().length < 10) {
      setError("Please write at least 10 characters about your business.");
      return;
    }

    setLoading(true);

    try {
      const { data, error: tokenError } = await authClient.token();

      if (tokenError || !data?.token) {
        throw new Error("Your session has expired. Please log in again.");
      }

      const response = await fetch(`${API_URL}/seller/apply`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${data.token}`,
        },
        body: JSON.stringify({
          businessName: businessName.trim(),
          businessDescription: businessDescription.trim(),
        }),
        cache: "no-store",
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Could not submit your application.");
      }

      setSuccess("Your seller application has been submitted successfully!");
      setBusinessName("");
      setBusinessDescription("");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  if (isPending || !session) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f7f7f0] text-[#17251f]">
        Loading...
      </main>
    );
  }

  const user = session.user as typeof session.user & {
    role?: string;
    sellerStatus?: string;
  };

  return (
    <main className="min-h-screen bg-[#f7f7f0] text-[#17251f]">
      <SiteHeader />

      <section className="mx-auto max-w-3xl px-6 py-14">
        <div className="mb-9">
          <p className="text-sm font-semibold uppercase tracking-widest text-[#1d5945]">
            Seller registration
          </p>

          <h1 className="mt-3 text-3xl font-bold sm:text-4xl">
            Become a Bechedaw seller
          </h1>

          <p className="mt-4 leading-7 text-[#68766e]">
            Share your pre-owned products with the Bechedaw community.
            Submit your business details and wait for admin approval.
          </p>
        </div>

        {user.role === "seller" || user.sellerStatus === "pending" ? (
          <div className="rounded-2xl border border-[#e6e8df] bg-white p-7">
            <h2 className="text-xl font-bold">Application status</h2>
            <p className="mt-3 text-[#68766e]">
              {user.sellerStatus === "pending"
                ? "Your seller application is waiting for admin approval."
                : "Your seller account is already approved."}
            </p>
            <Link
              href="/dashboard"
              className="mt-6 inline-block rounded-full bg-[#1d5945] px-6 py-3 font-semibold !text-white"
            >
              Back to dashboard
            </Link>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="rounded-2xl border border-[#e6e8df] bg-white p-7 sm:p-9"
          >
            <div className="mb-6">
              <label
                htmlFor="businessName"
                className="mb-2 block text-sm font-semibold"
              >
                Business name
              </label>

              <input
                id="businessName"
                type="text"
                value={businessName}
                onChange={(event) => setBusinessName(event.target.value)}
                placeholder="Enter your business name"
                required
                minLength={2}
                maxLength={100}
                className="w-full rounded-lg border border-[#e6e8df] bg-[#f7f7f0] px-4 py-3 outline-none transition focus:border-[#1d5945]"
              />
            </div>

            <div className="mb-6">
              <label
                htmlFor="businessDescription"
                className="mb-2 block text-sm font-semibold"
              >
                About your business
              </label>

              <textarea
                id="businessDescription"
                value={businessDescription}
                onChange={(event) => setBusinessDescription(event.target.value)}
                placeholder="Tell us what you plan to sell..."
                required
                minLength={10}
                maxLength={1000}
                rows={6}
                className="w-full resize-y rounded-lg border border-[#e6e8df] bg-[#f7f7f0] px-4 py-3 outline-none transition focus:border-[#1d5945]"
              />
            </div>

            {error && (
              <p className="mb-5 rounded-lg bg-red-50 p-4 text-sm text-red-700">
                {error}
              </p>
            )}

            {success && (
              <p className="mb-5 rounded-lg bg-green-50 p-4 text-sm text-[#1d5945]">
                {success}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-full bg-[#1d5945] px-6 py-3.5 font-semibold !text-white transition hover:bg-[#164635] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "Submitting..." : "Submit seller application"}
            </button>

            <p className="mt-5 text-center text-sm text-[#68766e]">
              Your application must be approved before you can list products.
            </p>
          </form>
        )}
      </section>
    </main>
  );
}
