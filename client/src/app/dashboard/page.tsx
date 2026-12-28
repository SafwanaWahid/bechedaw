
"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { API_URL } from "@/lib/api";
import SiteHeader from "@/components/site-header";

type Order = {
  _id: string;
  buyerId: string;
  sellerId: string;
  listingId: string;
  amount: number;
  status: string;
  paymentStatus: string;
  createdAt: string;
};

type Review = {
  _id: string;
  orderId: string;
  rating: number;
  comment: string;
  createdAt: string;
};

type DashboardSummary = {
  orders: number;
  listings: number;
  reviews: number;
  role: string;
  sellerStatus: string;
};

type OrderCardProps = {
  order: Order;
  isBuyer?: boolean;
  existingReview?: Review;
  reviewingOrderId: string;
  reviewRating: number;
  reviewComment: string;
  actionLoading: string;
  setReviewingOrderId: (value: string) => void;
  setReviewRating: (value: number) => void;
  setReviewComment: (value: string) => void;
  setActionError: (value: string) => void;
  setActionMessage: (value: string) => void;
  markAsDelivered: (orderId: string) => void;
  submitReview: (orderId: string) => void;
};

function formatStatus(value: string) {
  return value.replaceAll("_", " ").replaceAll("-", " ");
}

function formatDate(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Date unavailable";
  }

  return date.toLocaleDateString("en-BD", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function OrderCard({
  order,
  isBuyer = false,
  existingReview,
  reviewingOrderId,
  reviewRating,
  reviewComment,
  actionLoading,
  setReviewingOrderId,
  setReviewRating,
  setReviewComment,
  setActionError,
  setActionMessage,
  markAsDelivered,
  submitReview,
}: OrderCardProps) {
  return (
    <article className="rounded-2xl border border-[#e6e8df] bg-white p-5 transition hover:border-[#cbd8cc]">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#68766e]">
            Order reference
          </p>
          <p className="mt-1 break-all text-sm font-bold text-[#17251f]">
            #{order._id}
          </p>
        </div>

        <span className="rounded-full bg-[#edf3ed] px-3 py-1.5 text-xs font-bold capitalize text-[#1d5945]">
          {formatStatus(order.status)}
        </span>
      </div>

      <div className="mt-5 grid gap-4 border-t border-[#eef0e9] pt-4 sm:grid-cols-3">
        <div>
          <p className="text-xs text-[#68766e]">Order amount</p>
          <p className="mt-1 font-bold text-[#17251f]">
            ৳{Number(order.amount).toLocaleString("en-BD")}
          </p>
        </div>

        <div>
          <p className="text-xs text-[#68766e]">Payment</p>
          <p className="mt-1 font-semibold capitalize text-[#17251f]">
            {formatStatus(order.paymentStatus)}
          </p>
        </div>

        <div>
          <p className="text-xs text-[#68766e]">Order date</p>
          <p className="mt-1 font-semibold text-[#17251f]">
            {formatDate(order.createdAt)}
          </p>
        </div>
      </div>

      {isBuyer &&
        order.paymentStatus === "paid" &&
        order.status === "shipped" && (
          <div className="mt-5 border-t border-[#eef0e9] pt-4">
            <p className="mb-3 text-sm text-[#68766e]">
              Has your order arrived? Confirm delivery once you have received it.
            </p>
            <button
              type="button"
              disabled={actionLoading === order._id}
              onClick={() => markAsDelivered(order._id)}
              className="rounded-full bg-[#1d5945] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#164735] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {actionLoading === order._id
                ? "Updating..."
                : "Confirm delivery"}
            </button>
          </div>
        )}

      {isBuyer &&
        order.paymentStatus === "paid" &&
        order.status === "delivered" && (
          <div className="mt-5 border-t border-[#eef0e9] pt-4">
            {existingReview ? (
              <div className="rounded-xl bg-[#edf3ed] p-4">
                <p className="text-sm font-bold text-[#1d5945]">
                  Review submitted. Thank you for sharing your experience!
                </p>
                <p className="mt-3 text-sm font-bold text-[#1d5945]">
                  {"★".repeat(existingReview.rating)}
                  {"☆".repeat(5 - existingReview.rating)}
                </p>
                <p className="mt-2 text-sm leading-6 text-[#52645a]">
                  {existingReview.comment}
                </p>
                <p className="mt-2 text-xs text-[#68766e]">
                  Submitted {formatDate(existingReview.createdAt)}
                </p>
              </div>
            ) : reviewingOrderId === order._id ? (
              <div className="space-y-4">
                <h3 className="font-bold text-[#17251f]">
                  Review your purchase
                </h3>

                <div>
                  <label className="mb-2 block text-sm font-medium text-[#68766e]">
                    Your rating
                  </label>
                  <select
                    value={reviewRating}
                    onChange={(event) =>
                      setReviewRating(Number(event.target.value))
                    }
                    className="w-full rounded-xl border border-[#e6e8df] bg-white px-4 py-3 text-sm text-[#17251f] outline-none focus:border-[#1d5945]"
                  >
                    <option value={5}>5 stars</option>
                    <option value={4}>4 stars</option>
                    <option value={3}>3 stars</option>
                    <option value={2}>2 stars</option>
                    <option value={1}>1 star</option>
                  </select>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-[#68766e]">
                    Your review
                  </label>
                  <textarea
                    value={reviewComment}
                    onChange={(event) =>
                      setReviewComment(event.target.value)
                    }
                    rows={4}
                    maxLength={1000}
                    placeholder="Share your experience with this purchase..."
                    className="w-full resize-y rounded-xl border border-[#e6e8df] bg-white px-4 py-3 text-sm text-[#17251f] outline-none placeholder:text-[#9aa39c] focus:border-[#1d5945]"
                  />
                  <p className="mt-1 text-right text-xs text-[#68766e]">
                    {reviewComment.length}/1000
                  </p>
                </div>

                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    disabled={actionLoading === order._id}
                    onClick={() => submitReview(order._id)}
                    className="rounded-full bg-[#1d5945] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#164735] disabled:opacity-60"
                  >
                    {actionLoading === order._id
                      ? "Submitting..."
                      : "Submit review"}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setReviewingOrderId("");
                      setActionError("");
                    }}
                    className="rounded-full border border-[#e6e8df] px-5 py-2.5 text-sm font-bold text-[#17251f] transition hover:bg-[#f7f7f0]"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setReviewingOrderId(order._id);
                  setActionError("");
                  setActionMessage("");
                }}
                className="rounded-full border border-[#1d5945] px-5 py-2.5 text-sm font-bold text-[#1d5945] transition hover:bg-[#edf3ed]"
              >
                Leave a review
              </button>
            )}
          </div>
        )}
    </article>
  );
}

export default function DashboardPage() {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();

  const [orders, setOrders] = useState<Order[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [ordersError, setOrdersError] = useState("");
  const [actionLoading, setActionLoading] = useState("");
  const [actionMessage, setActionMessage] = useState("");
  const [actionError, setActionError] = useState("");
  const [reviewingOrderId, setReviewingOrderId] = useState("");
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState("");
  const [paymentNotice, setPaymentNotice] = useState<{
    tone: "success" | "warning" | "error";
    message: string;
  } | null>(null);

  const sessionUserId = session?.user.id;

  useEffect(() => {
    if (!isPending && !session) {
      router.replace("/login");
    }
  }, [isPending, session, router]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const paymentStatus = params.get("payment");

    const notices: Record<string, { tone: "success" | "warning" | "error"; message: string }> = {
      success: {
        tone: "success",
        message: "Your payment has been verified successfully. Your order is now being processed.",
      },
      verification_failed: {
        tone: "warning",
        message: "We could not verify this payment automatically. Please contact support before trying to pay again.",
      },
      failed: {
        tone: "error",
        message: "Your payment was unsuccessful. Your order has not been confirmed.",
      },
      cancelled: {
        tone: "warning",
        message: "Checkout was cancelled. Your order has not been confirmed.",
      },
    };

    if (paymentStatus && notices[paymentStatus]) {
      setPaymentNotice(notices[paymentStatus]);
      router.replace("/dashboard", { scroll: false });
    }
  }, [router]);

  useEffect(() => {
    if (isPending || !sessionUserId) return;

    let cancelled = false;

    async function loadDashboard() {
      try {
        setOrdersLoading(true);
        setOrdersError("");

        const tokenResult = await authClient.token();
        const token = tokenResult.data?.token;

        if (!token) {
          throw new Error(
            "Your session token could not be loaded. Please log in again."
          );
        }

        const headers = {
          Authorization: `Bearer ${token}`,
        };

        const [ordersResponse, summaryResponse, reviewsResponse] =
          await Promise.all([
            fetch(`${API_URL}/orders/my`, {
              headers,
              cache: "no-store",
            }),
            fetch(`${API_URL}/dashboard/summary`, {
              headers,
              cache: "no-store",
            }),
            fetch(`${API_URL}/reviews/my`, {
              headers,
              cache: "no-store",
            }),
          ]);

        const ordersResult = await ordersResponse.json();
        const summaryResult = await summaryResponse.json();
        const reviewsResult = await reviewsResponse.json();

        if (!ordersResponse.ok) {
          throw new Error(
            ordersResult.message ?? "Could not load your orders."
          );
        }

        if (!summaryResponse.ok) {
          throw new Error(
            summaryResult.message ?? "Could not load dashboard information."
          );
        }

        if (!reviewsResponse.ok) {
          throw new Error(
            reviewsResult.message ?? "Could not load your reviews."
          );
        }

        if (!cancelled) {
          setOrders(ordersResult.data ?? []);
          setSummary(summaryResult.data ?? null);
          setReviews(reviewsResult.data ?? []);
        }
      } catch (error) {
        if (!cancelled) {
          setOrdersError(
            error instanceof Error
              ? error.message
              : "Something went wrong while loading your dashboard."
          );
        }
      } finally {
        if (!cancelled) {
          setOrdersLoading(false);
        }
      }
    }

    loadDashboard();

    return () => {
      cancelled = true;
    };
  }, [isPending, sessionUserId]);

  async function getAuthHeaders() {
    const tokenResult = await authClient.token();
    const token = tokenResult.data?.token;

    if (!token) {
      throw new Error("Your session has expired. Please log in again.");
    }

    return {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    };
  }

  async function markAsDelivered(orderId: string) {
    try {
      setActionLoading(orderId);
      setActionError("");
      setActionMessage("");

      const response = await fetch(
        `${API_URL}/orders/${orderId}/delivered`,
        {
          method: "PATCH",
          headers: await getAuthHeaders(),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message ?? "Could not update this order.");
      }

      setOrders((current) =>
        current.map((order) =>
          order._id === orderId
            ? { ...order, status: "delivered" }
            : order
        )
      );

      setActionMessage(
        "Order confirmed as delivered. You can now leave a review."
      );
    } catch (error) {
      setActionError(
        error instanceof Error ? error.message : "Something went wrong."
      );
    } finally {
      setActionLoading("");
    }
  }

  async function submitReview(orderId: string) {
    if (reviewComment.trim().length < 3) {
      setActionError("Please write a review of at least 3 characters.");
      return;
    }

    try {
      setActionLoading(orderId);
      setActionError("");
      setActionMessage("");

      const response = await fetch(`${API_URL}/reviews`, {
        method: "POST",
        headers: await getAuthHeaders(),
        body: JSON.stringify({
          orderId,
          rating: reviewRating,
          comment: reviewComment.trim(),
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message ?? "Could not submit your review."
        );
      }

      setReviews((current) => [
        ...current,
        {
          _id: `temporary-${orderId}`,
          orderId,
          rating: reviewRating,
          comment: reviewComment.trim(),
          createdAt: new Date().toISOString(),
        },
      ]);

      setReviewingOrderId("");
      setReviewComment("");
      setReviewRating(5);
      setActionMessage("Your review has been submitted successfully.");
    } catch (error) {
      setActionError(
        error instanceof Error ? error.message : "Something went wrong."
      );
    } finally {
      setActionLoading("");
    }
  }

  if (isPending || !session) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f7f7f0] text-[#17251f]">
        <p className="text-sm font-medium text-[#68766e]">
          Loading your dashboard...
        </p>
      </main>
    );
  }

  const user = session.user as typeof session.user & {
    role?: string;
    sellerStatus?: string;
  };

  const buyerOrders = orders.filter(
    (order) => String(order.buyerId) === String(user.id)
  );

  const sellerOrders = orders.filter(
    (order) => String(order.sellerId) === String(user.id)
  );

  const isSeller = user.role === "seller";

  return (
    <main className="min-h-screen bg-[#f7f7f0] text-[#17251f]">
      <SiteHeader />

      <section className="mx-auto max-w-6xl px-6 pb-20 pt-10">
        <div className="flex flex-wrap items-end justify-between gap-5">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#b77743]">
              Your Bechedaw space
            </p>
            <h1 className="mt-3 text-3xl font-black tracking-tight sm:text-4xl">
              Welcome, {user.name}!
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-7 text-[#68766e]">
              Keep track of your purchases, manage your account, and explore
              everything happening in your marketplace.
            </p>
          </div>

          <Link
            href="/listings"
            className="rounded-full bg-[#1d5945] px-6 py-3 text-sm font-bold !text-white transition hover:bg-[#164735]"
          >
            Explore marketplace ↗
          </Link>
        </div>

        <div className="mt-9 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="rounded-2xl border border-[#e6e8df] bg-white p-6">
            <p className="text-sm font-medium text-[#68766e]">Account role</p>
            <p className="mt-3 text-2xl font-black capitalize text-[#1d5945]">
              {user.role ?? "user"}
            </p>
            <p className="mt-2 text-xs text-[#68766e]">
              Your current marketplace role
            </p>
          </div>

          <div className="rounded-2xl border border-[#e6e8df] bg-white p-6">
            <p className="text-sm font-medium text-[#68766e]">Total orders</p>
            <p className="mt-3 text-2xl font-black text-[#1d5945]">
              {ordersLoading ? "..." : summary?.orders ?? buyerOrders.length}
            </p>
            <p className="mt-2 text-xs text-[#68766e]">
              Your marketplace activity
            </p>
          </div>

          <div className="rounded-2xl border border-[#e6e8df] bg-white p-6">
            <p className="text-sm font-medium text-[#68766e]">
              Seller status
            </p>
            <p className="mt-3 text-2xl font-black capitalize text-[#1d5945]">
              {formatStatus(user.sellerStatus ?? "not applied")}
            </p>
            <p className="mt-2 text-xs text-[#68766e]">
              Your seller application status
            </p>
          </div>
        </div>

        <div className="mt-8 grid gap-5 lg:grid-cols-2">
          <div className="rounded-2xl border border-[#e6e8df] bg-white p-7">
            <p className="text-xs font-bold uppercase tracking-wider text-[#b77743]">
              Profile
            </p>
            <h2 className="mt-2 text-xl font-black">Account information</h2>

            <div className="mt-6 space-y-5">
              <div>
                <p className="text-xs font-medium text-[#68766e]">Name</p>
                <p className="mt-1 font-semibold">{user.name}</p>
              </div>
              <div>
                <p className="text-xs font-medium text-[#68766e]">Email</p>
                <p className="mt-1 break-all font-semibold">{user.email}</p>
              </div>
              <div>
                <p className="text-xs font-medium text-[#68766e]">Role</p>
                <p className="mt-1 font-semibold capitalize">
                  {user.role ?? "user"}
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-2xl bg-[#1d5945] p-7 text-white">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#d8b18e]">
                Find something lovely
              </p>
              <h2 className="mt-3 text-2xl font-black">
                Good things deserve another home.
              </h2>
              <p className="mt-3 text-sm leading-7 text-white/75">
                Browse pre-owned products shared by the Bechedaw community.
                You might find exactly what you need.
              </p>
            </div>

            <Link
              href="/listings"
              className="mt-7 inline-flex w-fit rounded-full bg-white px-6 py-3 text-sm font-bold !text-[#1d5945] transition hover:bg-[#f0f1e9]"
            >
              Browse listings ↗
            </Link>
          </div>
        </div>

        {paymentNotice && (
          <div
            role="status"
            className={`mt-8 rounded-2xl border p-5 text-sm leading-6 ${
              paymentNotice.tone === "success"
                ? "border-[#cbd8cc] bg-[#edf3ed] text-[#1d5945]"
                : paymentNotice.tone === "warning"
                  ? "border-[#ead8b9] bg-[#fff8eb] text-[#80551e]"
                  : "border-red-200 bg-red-50 text-red-700"
            }`}
          >
            <p className="font-bold">
              {paymentNotice.tone === "success"
                ? "Payment successful"
                : paymentNotice.tone === "warning"
                  ? "Payment needs attention"
                  : "Payment failed"}
            </p>
            <div className="mt-2 flex flex-wrap items-start justify-between gap-3">
              <p className="flex-1">{paymentNotice.message}</p>
              <button
                type="button"
                onClick={() => setPaymentNotice(null)}
                className="rounded-full border border-current px-3 py-1 text-xs font-bold transition hover:bg-black/5"
                aria-label="Dismiss payment notification"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        <section className="mt-12">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#b77743]">
                Shopping activity
              </p>
              <h2 className="mt-2 text-2xl font-black">My purchases</h2>
              <p className="mt-2 text-sm text-[#68766e]">
                Your order history and purchase progress.
              </p>
            </div>

            <Link
              href="/listings"
              className="text-sm font-bold !text-[#1d5945] hover:underline"
            >
              Explore listings ↗
            </Link>
          </div>

          {actionMessage && (
            <p className="mb-4 rounded-xl border border-[#cbd8cc] bg-[#edf3ed] p-4 text-sm font-medium text-[#1d5945]">
              {actionMessage}
            </p>
          )}

          {actionError && (
            <p className="mb-4 rounded-xl border border-red-200 bg-white p-4 text-sm text-red-700">
              {actionError}
            </p>
          )}

          {ordersLoading ? (
            <div className="rounded-2xl border border-[#e6e8df] bg-white p-8 text-center text-sm text-[#68766e]">
              Loading your orders...
            </div>
          ) : ordersError ? (
            <div className="rounded-2xl border border-red-200 bg-white p-6 text-sm text-red-700">
              {ordersError}
            </div>
          ) : buyerOrders.length === 0 ? (
            <div className="rounded-2xl border border-[#e6e8df] bg-white px-6 py-12 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#edf3ed] text-2xl text-[#1d5945]">
                ♡
              </div>
              <h3 className="mt-4 text-lg font-black">No purchases yet</h3>
              <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[#68766e]">
                Your orders will appear here when you purchase something from
                the marketplace.
              </p>
              <Link
                href="/listings"
                className="mt-6 inline-flex rounded-full bg-[#1d5945] px-6 py-3 text-sm font-bold !text-white transition hover:bg-[#164735]"
              >
                Find something to buy
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {buyerOrders.map((order) => (
                <OrderCard
                  key={order._id}
                  order={order}
                  isBuyer
                  existingReview={reviews.find(
                    (review) => String(review.orderId) === String(order._id)
                  )}
                  reviewingOrderId={reviewingOrderId}
                  reviewRating={reviewRating}
                  reviewComment={reviewComment}
                  actionLoading={actionLoading}
                  setReviewingOrderId={setReviewingOrderId}
                  setReviewRating={setReviewRating}
                  setReviewComment={setReviewComment}
                  setActionError={setActionError}
                  setActionMessage={setActionMessage}
                  markAsDelivered={markAsDelivered}
                  submitReview={submitReview}
                />
              ))}
            </div>
          )}
        </section>

        {isSeller && (
          <section className="mt-12">
            <div className="mb-5">
              <p className="text-xs font-bold uppercase tracking-wider text-[#b77743]">
                Seller activity
              </p>
              <h2 className="mt-2 text-2xl font-black">My sales</h2>
              <p className="mt-2 text-sm text-[#68766e]">
                Orders placed by customers for your listings.
              </p>
            </div>

            {ordersLoading ? (
              <div className="rounded-2xl border border-[#e6e8df] bg-white p-8 text-center text-sm text-[#68766e]">
                Loading your sales...
              </div>
            ) : sellerOrders.length === 0 ? (
              <div className="rounded-2xl border border-[#e6e8df] bg-white p-8 text-center text-sm text-[#68766e]">
                You do not have any sales yet.
              </div>
            ) : (
              <div className="space-y-4">
                {sellerOrders.map((order) => (
                  <OrderCard
                    key={order._id}
                    order={order}
                    reviewingOrderId={reviewingOrderId}
                    reviewRating={reviewRating}
                    reviewComment={reviewComment}
                    actionLoading={actionLoading}
                    setReviewingOrderId={setReviewingOrderId}
                    setReviewRating={setReviewRating}
                    setReviewComment={setReviewComment}
                    setActionError={setActionError}
                    setActionMessage={setActionMessage}
                    markAsDelivered={markAsDelivered}
                    submitReview={submitReview}
                  />
                ))}
              </div>
            )}
          </section>
        )}

        {!isSeller && (
          <section className="mt-12 rounded-2xl border border-[#e6e8df] bg-white p-7">
            <p className="text-xs font-bold uppercase tracking-wider text-[#b77743]">
              Start selling
            </p>
            <h2 className="mt-2 text-2xl font-black">Become a seller</h2>
            <p className="mt-3 max-w-2xl text-sm leading-7 text-[#68766e]">
              Have something useful that deserves a new home? Apply to become
              an approved Bechedaw seller and share it with the community.
            </p>
            <p className="mt-5 text-sm text-[#68766e]">
              Application status:{" "}
              <span className="font-bold capitalize text-[#17251f]">
                {formatStatus(user.sellerStatus ?? "not applied")}
              </span>
            </p>

            {user.sellerStatus !== "pending" &&
              user.sellerStatus !== "approved" && (
                <Link
                  href="/become-seller"
                  className="mt-6 inline-flex rounded-full bg-[#1d5945] px-6 py-3 text-sm font-bold !text-white transition hover:bg-[#164735]"
                >
                  Apply to become a seller
                </Link>
              )}

            {user.sellerStatus === "pending" && (
              <p className="mt-5 rounded-xl bg-[#edf3ed] p-4 text-sm font-semibold text-[#1d5945]">
                Your application is waiting for admin approval.
              </p>
            )}

            {user.sellerStatus === "approved" && (
              <p className="mt-5 rounded-xl bg-[#edf3ed] p-4 text-sm font-semibold text-[#1d5945]">
                Your seller application has been approved.
              </p>
            )}
          </section>
        )}
      </section>
    </main>
  );
}
