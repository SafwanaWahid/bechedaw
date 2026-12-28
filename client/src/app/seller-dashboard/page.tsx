
"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { API_URL } from "@/lib/api";
import SiteHeader from "@/components/site-header";

type Listing = {
  _id: string;
  title: string;
  description: string;
  price: number;
  images: string[];
  condition: string;
  location: string;
  status: string;
  views?: number;
  createdAt: string;
};

type Order = {
  _id: string;
  buyerId: string;
  sellerId: string;
  listingId: string;
  amount: number;
  status: string;
  paymentStatus: string;
  shippingAddress?: string;
  shippedAt?: string;
  createdAt: string;
};

export default function SellerDashboardPage() {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();

  const [listings, setListings] = useState<Listing[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [shippingOrderId, setShippingOrderId] = useState("");
  const [notice, setNotice] = useState("");
  const [listingSearch, setListingSearch] = useState("");
  const [listingFilter, setListingFilter] = useState("all");
  const [orderSearch, setOrderSearch] = useState("");
  const [orderFilter, setOrderFilter] = useState("all");

  const userId = session?.user.id;

  useEffect(() => {
    if (!isPending && !session) {
      router.replace("/login");
    }
  }, [isPending, session, router]);

  async function loadSellerData() {
    try {
      setLoading(true);
      setError("");

      const tokenResult = await authClient.token();
      const token = tokenResult.data?.token;

      if (!token) {
        throw new Error("Could not verify your session. Please log in again.");
      }

      const headers = {
        Authorization: `Bearer ${token}`,
      };

      const [listingResponse, orderResponse] = await Promise.all([
        fetch(`${API_URL}/seller/listings`, {
          headers,
          cache: "no-store",
        }),
        fetch(`${API_URL}/orders/my`, {
          headers,
          cache: "no-store",
        }),
      ]);

      const listingResult = await listingResponse.json();
      const orderResult = await orderResponse.json();

      if (!listingResponse.ok) {
        throw new Error(
          listingResult.message ?? "Could not load your listings."
        );
      }

      if (!orderResponse.ok) {
        throw new Error(
          orderResult.message ?? "Could not load your orders."
        );
      }

      setListings(listingResult.data ?? []);
      setOrders(orderResult.data ?? []);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while loading your dashboard."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (isPending || !userId) return;

    loadSellerData();
  }, [isPending, userId]);

  async function handleMarkShipped(orderId: string) {
    try {
      setShippingOrderId(orderId);
      setError("");
      setNotice("");

      const tokenResult = await authClient.token();
      const token = tokenResult.data?.token;

      if (!token) {
        throw new Error("Your session has expired. Please log in again.");
      }

      const response = await fetch(`${API_URL}/orders/${orderId}/shipped`, {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message ?? "Could not update shipping status.");
      }

      setNotice("Order marked as shipped successfully.");
      await loadSellerData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not update shipping status."
      );
    } finally {
      setShippingOrderId("");
    }
  }

  if (isPending || !session) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f7f7f0] text-[#17251f]">
        Loading seller dashboard...
      </main>
    );
  }

  const user = session.user as typeof session.user & {
    role?: string;
    sellerStatus?: string;
  };

  const sellerOrders = orders.filter(
    (order) => String(order.sellerId) === String(user.id)
  );

  const filteredListings = listings.filter((listing) => {
    const query = listingSearch.trim().toLowerCase();
    const matchesSearch =
      listing.title.toLowerCase().includes(query) ||
      listing.location.toLowerCase().includes(query) ||
      listing.condition.toLowerCase().includes(query);
    return matchesSearch &&
      (listingFilter === "all" || listing.status === listingFilter);
  });

  const filteredOrders = sellerOrders.filter((order) => {
    const query = orderSearch.trim().toLowerCase();
    const matchesSearch =
      order._id.toLowerCase().includes(query) ||
      order.status.toLowerCase().includes(query) ||
      order.paymentStatus.toLowerCase().includes(query);
    return matchesSearch &&
      (orderFilter === "all" || order.status === orderFilter);
  });

  const pendingListings = listings.filter(
    (listing) => listing.status === "pending"
  ).length;

  const approvedListings = listings.filter(
    (listing) => listing.status === "approved"
  ).length;

  const rejectedListings = listings.filter(
    (listing) => listing.status === "rejected"
  ).length;

  const formatStatus = (value: string) =>
    value.replaceAll("_", " ").replaceAll("-", " ");

  return (
    <main className="min-h-screen bg-[#f7f7f0] text-[#17251f]">
      <SiteHeader />

      <section className="mx-auto max-w-6xl px-6 py-12">
        <p className="text-sm font-semibold uppercase tracking-widest text-[#1d5945]">
          Seller workspace
        </p>

        <div className="mt-3 flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-3xl font-bold sm:text-4xl">
              Welcome, {user.name}!
            </h1>
            <p className="mt-3 text-[#68766e]">
              Manage your products and keep track of your marketplace activity.
            </p>
          </div>

          {user.role === "seller" && (
            <Link
              href="/seller-dashboard/add-product"
              className="inline-flex shrink-0 items-center justify-center rounded-xl bg-[#1d5945] px-6 py-3 font-semibold !text-white transition hover:bg-[#164735]"
            >
              <span className="mr-2 text-xl">+</span>
              Add Product
            </Link>
          )}
        </div>

        {user.role !== "seller" && (
          <div className="mt-8 rounded-2xl border border-amber-200 bg-white p-6">
            <h2 className="text-lg font-bold">Seller access required</h2>
            <p className="mt-2 text-sm text-[#68766e]">
              This dashboard is available to sellers whose applications have
              been approved by an administrator.
            </p>
            {user.sellerStatus === "rejected" ? (
              <Link
                href="/become-seller"
                className="mt-5 inline-flex rounded-full bg-[#1d5945] px-6 py-3 font-semibold !text-white hover:bg-[#164735]"
              >
                Reapply as seller
              </Link>
            ) : (
              <Link
                href="/dashboard"
                className="mt-5 inline-block font-semibold !text-[#1d5945] hover:underline"
              >
                Return to my account
              </Link>
            )}
          </div>
        )}

        {user.role === "seller" && (
          <>
            <div className="mt-9 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-2xl border border-[#e6e8df] bg-white p-6">
                <p className="text-sm text-[#68766e]">Total listings</p>
                <p className="mt-2 text-3xl font-bold">
                  {loading ? "..." : listings.length}
                </p>
              </div>

              <div className="rounded-2xl border border-[#e6e8df] bg-white p-6">
                <p className="text-sm text-[#68766e]">Approved</p>
                <p className="mt-2 text-3xl font-bold text-[#1d5945]">
                  {loading ? "..." : approvedListings}
                </p>
              </div>

              <div className="rounded-2xl border border-[#e6e8df] bg-white p-6">
                <p className="text-sm text-[#68766e]">Pending review</p>
                <p className="mt-2 text-3xl font-bold">
                  {loading ? "..." : pendingListings}
                </p>
              </div>

              <div className="rounded-2xl border border-[#e6e8df] bg-white p-6">
                <p className="text-sm text-[#68766e]">Total sales orders</p>
                <p className="mt-2 text-3xl font-bold">
                  {loading ? "..." : sellerOrders.length}
                </p>
              </div>
            </div>

            {error && (
              <div className="mt-8 rounded-2xl border border-red-200 bg-white p-6 text-sm text-red-700">
                {error}
              </div>
            )}

            {notice && (
              <div className="mt-8 rounded-2xl border border-green-200 bg-white p-6 text-sm text-[#1d5945]">
                {notice}
              </div>
            )}

            <section className="mt-10">
              <div className="mb-5">
                <h2 className="text-2xl font-bold">My listings</h2>
                <p className="mt-1 text-sm text-[#68766e]">
                  Track the products you have submitted to Bechedaw.
                </p>
              </div>

              <div className="mb-5 grid gap-3 sm:grid-cols-2">
                <input
                  type="search"
                  value={listingSearch}
                  onChange={(event) => setListingSearch(event.target.value)}
                  placeholder="Search listings..."
                  className="w-full rounded-xl border border-[#e6e8df] bg-white px-4 py-3 text-sm outline-none focus:border-[#1d5945]"
                />
                <select
                  value={listingFilter}
                  onChange={(event) => setListingFilter(event.target.value)}
                  className="w-full rounded-xl border border-[#e6e8df] bg-white px-4 py-3 text-sm outline-none focus:border-[#1d5945]"
                >
                  <option value="all">All listing statuses</option>
                  <option value="pending">Pending</option>
                  <option value="approved">Approved</option>
                  <option value="rejected">Rejected</option>
                  <option value="sold">Sold</option>
                </select>
              </div>

              {loading ? (
                <div className="rounded-2xl border border-[#e6e8df] bg-white p-8 text-center text-[#68766e]">
                  Loading your listings...
                </div>
              ) : !error && listings.length === 0 ? (
                <div className="rounded-2xl border border-[#e6e8df] bg-white p-8 text-center">
                  <h3 className="text-lg font-bold">No listings yet</h3>
                  <p className="mt-2 text-sm text-[#68766e]">
                    Your submitted products will appear here.
                  </p>
                  <Link
                    href="/seller-dashboard/add-product"
                    className="mt-5 inline-flex rounded-lg bg-[#1d5945] px-5 py-2.5 font-semibold !text-white hover:bg-[#164735]"
                  >
                    Add your first product
                  </Link>
                </div>
              ) : (
                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {filteredListings.length === 0 && (
                    <div className="rounded-2xl border border-[#e6e8df] bg-white p-8 text-center text-[#68766e] sm:col-span-2 lg:col-span-3">
                      <h3 className="font-bold text-[#17251f]">No matching listings</h3>
                      <p className="mt-2 text-sm">Try another search term or status filter.</p>
                    </div>
                  )}
                  {filteredListings.map((listing) => (
                    <article
                      key={listing._id}
                      className="overflow-hidden rounded-2xl border border-[#e6e8df] bg-white"
                    >
                      {listing.images?.[0] ? (
                        <img
                          src={listing.images[0]}
                          alt={listing.title}
                          className="h-48 w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-48 items-center justify-center bg-[#edf0e8] text-sm text-[#68766e]">
                          No product image
                        </div>
                      )}

                      <div className="p-5">
                        <div className="flex items-start justify-between gap-3">
                          <h3 className="font-bold">{listing.title}</h3>
                          <span className="shrink-0 rounded-full bg-[#edf3ed] px-3 py-1 text-xs font-semibold capitalize text-[#1d5945]">
                            {formatStatus(listing.status)}
                          </span>
                        </div>

                        <p className="mt-3 text-xl font-bold">
                          ৳{Number(listing.price).toLocaleString("en-BD")}
                        </p>

                        <p className="mt-2 text-sm capitalize text-[#68766e]">
                          {formatStatus(listing.condition)} · {listing.location}
                        </p>

                        <div className="mt-4 flex justify-between border-t border-[#e6e8df] pt-4 text-sm text-[#68766e]">
                          <span>{listing.views ?? 0} views</span>
                          <span>{formatDate(listing.createdAt)}</span>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>

            <section className="mt-10">
              <h2 className="text-2xl font-bold">Sales and orders</h2>
              <p className="mb-5 mt-1 text-sm text-[#68766e]">
                Manage paid orders and update their shipping status.
              </p>

              <div className="mb-5 grid gap-3 sm:grid-cols-2">
                <input
                  type="search"
                  value={orderSearch}
                  onChange={(event) => setOrderSearch(event.target.value)}
                  placeholder="Search orders by reference or status..."
                  className="w-full rounded-xl border border-[#e6e8df] bg-white px-4 py-3 text-sm outline-none focus:border-[#1d5945]"
                />
                <select
                  value={orderFilter}
                  onChange={(event) => setOrderFilter(event.target.value)}
                  className="w-full rounded-xl border border-[#e6e8df] bg-white px-4 py-3 text-sm outline-none focus:border-[#1d5945]"
                >
                  <option value="all">All order statuses</option>
                  <option value="pending_payment">Pending payment</option>
                  <option value="confirmed">Confirmed</option>
                  <option value="shipped">Shipped</option>
                  <option value="delivered">Delivered</option>
                </select>
              </div>

              {loading ? (
                <div className="rounded-2xl border border-[#e6e8df] bg-white p-8 text-center text-[#68766e]">
                  Loading sales...
                </div>
              ) : !error && sellerOrders.length === 0 ? (
                <div className="rounded-2xl border border-[#e6e8df] bg-white p-8 text-center text-[#68766e]">
                  No customer orders yet.
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredOrders.length === 0 && (
                    <div className="rounded-2xl border border-[#e6e8df] bg-white p-8 text-center text-[#68766e]">
                      <h3 className="font-bold text-[#17251f]">No matching orders</h3>
                      <p className="mt-2 text-sm">Try another search term or status filter.</p>
                    </div>
                  )}
                  {filteredOrders.map((order) => (
                    <article
                      key={order._id}
                      className="rounded-2xl border border-[#e6e8df] bg-white p-5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <p className="text-xs text-[#68766e]">
                            Order reference
                          </p>
                          <p className="mt-1 break-all font-semibold">
                            #{order._id}
                          </p>
                        </div>

                        <span className="rounded-full bg-[#edf3ed] px-3 py-1.5 text-xs font-semibold capitalize text-[#1d5945]">
                          {formatStatus(order.status)}
                        </span>
                      </div>

                      <div className="mt-4 grid gap-3 sm:grid-cols-3">
                        <div>
                          <p className="text-sm text-[#68766e]">Amount</p>
                          <p className="mt-1 font-bold">
                            ৳{Number(order.amount).toLocaleString("en-BD")}
                          </p>
                        </div>

                        <div>
                          <p className="text-sm text-[#68766e]">Payment</p>
                          <p className="mt-1 font-semibold capitalize">
                            {formatStatus(order.paymentStatus)}
                          </p>
                        </div>

                        <div>
                          <p className="text-sm text-[#68766e]">Order date</p>
                          <p className="mt-1 font-semibold">
                            {formatDate(order.createdAt)}
                          </p>
                        </div>
                      </div>

                      {order.shippingAddress && (
                        <div className="mt-4 rounded-xl bg-[#f7f7f0] p-4">
                          <p className="text-xs font-semibold uppercase tracking-wide text-[#68766e]">
                            Shipping address
                          </p>
                          <p className="mt-2 text-sm">{order.shippingAddress}</p>
                        </div>
                      )}

                      {order.status === "confirmed" &&
                        order.paymentStatus === "paid" && (
                          <button
                            type="button"
                            disabled={shippingOrderId === order._id}
                            onClick={() => handleMarkShipped(order._id)}
                            className="mt-5 rounded-xl bg-[#1d5945] px-5 py-3 text-sm font-semibold !text-white transition hover:bg-[#164735] disabled:cursor-not-allowed disabled:opacity-60"
                          >
                            {shippingOrderId === order._id
                              ? "Updating..."
                              : "Mark as Shipped"}
                          </button>
                        )}

                      {order.status === "shipped" && (
                        <div className="mt-5 rounded-xl bg-[#edf3ed] p-4 text-sm text-[#1d5945]">
                          <p className="font-semibold">Order shipped</p>
                          {order.shippedAt && (
                            <p className="mt-1">
                              Shipped on {formatDate(order.shippedAt)}
                            </p>
                          )}
                          <p className="mt-1">
                            Waiting for the buyer to confirm delivery.
                          </p>
                        </div>
                      )}

                      {order.status === "delivered" && (
                        <div className="mt-5 rounded-xl bg-[#edf3ed] p-4 text-sm font-semibold text-[#1d5945]">
                          Buyer confirmed delivery.
                        </div>
                      )}
                    </article>
                  ))}
                </div>
              )}
            </section>

            <div className="mt-10 rounded-2xl border border-[#e6e8df] bg-white p-7">
              <h2 className="text-xl font-bold">Listing overview</h2>
              <p className="mt-2 text-sm text-[#68766e]">
                {rejectedListings} listing(s) rejected. Check your product
                information before submitting an updated listing.
              </p>
            </div>
          </>
        )}
      </section>
    </main>
  );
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



