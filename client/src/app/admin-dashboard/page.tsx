
"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { API_URL } from "@/lib/api";

type AdminOverview = {
  users: number;
  sellers: number;
  listings: number;
  pendingListings: number;
  orders: number;
  revenue: number;
  categories: number;
};

type SellerApplication = {
  _id: string;
  userId: string;
  businessName: string;
  businessDescription: string;
  status: string;
  createdAt: string;
  user?: {
    name?: string;
    email?: string;
  };
};

type Listing = {
  _id: string;
  title: string;
  description: string;
  price: number;
  images?: string[];
  condition?: string;
  location?: string;
  createdAt: string;
  seller?: {
    name?: string;
    email?: string;
  };
};

type Analytics = {
  monthlyRevenue: {
    _id: {
      year: number;
      month: number;
    };
    revenue: number;
    orders: number;
  }[];
  listingStatuses: {
    status: string;
    count: number;
  }[];
  popularCategories: {
    _id: string;
    count: number;
  }[];
};

type ApiResponse<T> = {
  success: boolean;
  data: T;
  message?: string;
};

type PendingPage<T> = {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
};

type Tab = "overview" | "sellers" | "listings" | "analytics";

async function adminRequest<T>(
  token: string,
  path: string,
  options?: RequestInit
): Promise<T> {
  const response = await fetch(`${API_URL}/admin${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      ...options?.headers,
    },
    cache: "no-store",
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || "Something went wrong");
  }

  return result as T;
}

function formatDate(date: string) {
  return new Date(date).toLocaleDateString("en-BD", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function formatCurrency(amount: number) {
  return new Intl.NumberFormat("en-BD", {
    style: "currency",
    currency: "BDT",
    maximumFractionDigits: 0,
  }).format(amount);
}

export default function AdminDashboardPage() {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();

  const [token, setToken] = useState("");
  const [activeTab, setActiveTab] = useState<Tab>("overview");
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [applications, setApplications] = useState<SellerApplication[]>([]);
  const [listings, setListings] = useState<Listing[]>([]);
  const [sellerSearch, setSellerSearch] = useState("");
  const [listingSearch, setListingSearch] = useState("");
  const [sellerPage, setSellerPage] = useState(1);
  const [listingPage, setListingPage] = useState(1);
  const [sellerTotal, setSellerTotal] = useState(0);
  const [listingTotal, setListingTotal] = useState(0);
  const [sellerTotalPages, setSellerTotalPages] = useState(1);
  const [listingTotalPages, setListingTotalPages] = useState(1);
  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionId, setActionId] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [appliedFrom, setAppliedFrom] = useState("");
  const [appliedTo, setAppliedTo] = useState("");

  const user = session?.user as
    | {
        name?: string;
        email?: string;
        role?: string;
      }
    | undefined;

  const isAdmin = user?.role === "admin";

  useEffect(() => {
    if (!isPending && !session) {
      router.replace("/login");
    }
  }, [isPending, session, router]);

  useEffect(() => {
    if (isPending || !session || !isAdmin) return;

    let active = true;

    async function getToken() {
      try {
        const result = await authClient.token();
        const tokenValue = (
          result as unknown as {
            data?: {
              token?: string;
            };
          }
        ).data?.token;

        if (!tokenValue) {
          throw new Error("Unable to get your authentication token");
        }

        if (active) {
          setToken(tokenValue);
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error ? err.message : "Authentication failed"
          );
          setLoading(false);
        }
      }
    }

    getToken();

    return () => {
      active = false;
    };
  }, [isPending, session, isAdmin]);

  const loadDashboard = useCallback(async (from = appliedFrom, to = appliedTo) => {
    if (!token) return;

    setLoading(true);
    setError("");

    try {
      const query = new URLSearchParams();
      if (from) query.set("from", from);
      if (to) query.set("to", to);
      const suffix = query.toString() ? `?${query.toString()}` : "";

      const sellerQuery = new URLSearchParams({ page: String(sellerPage), limit: "8" });
      if (sellerSearch.trim()) sellerQuery.set("search", sellerSearch.trim());

      const listingQuery = new URLSearchParams({ page: String(listingPage), limit: "8" });
      if (listingSearch.trim()) listingQuery.set("search", listingSearch.trim());

      const [overviewResult, sellerResult, listingResult, analyticsResult] =
        await Promise.all([
          adminRequest<ApiResponse<AdminOverview>>(token, `/overview${suffix}`),
          adminRequest<ApiResponse<PendingPage<SellerApplication>>>(
            token,
            `/sellers/pending?${sellerQuery.toString()}`
          ),
          adminRequest<ApiResponse<PendingPage<Listing>>>(
            token,
            `/listings/pending?${listingQuery.toString()}`
          ),
          adminRequest<ApiResponse<Analytics>>(token, `/analytics${suffix}`),
        ]);

      setOverview(overviewResult.data);
      setApplications(sellerResult.data.items);
      setSellerTotal(sellerResult.data.total);
      setSellerTotalPages(Math.max(1, sellerResult.data.totalPages));
      setListings(listingResult.data.items);
      setListingTotal(listingResult.data.total);
      setListingTotalPages(Math.max(1, listingResult.data.totalPages));
      setAnalytics(analyticsResult.data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load admin dashboard"
      );
    } finally {
      setLoading(false);
    }
  }, [
    token,
    appliedFrom,
    appliedTo,
    sellerPage,
    listingPage,
    sellerSearch,
    listingSearch,
  ]);

  useEffect(() => {
    if (token) {
      loadDashboard();
    }
  }, [token, loadDashboard]);

  async function updateSeller(id: string, status: "approved" | "rejected") {
    setActionId(id);
    setError("");
    setNotice("");

    try {
      const result = await adminRequest<ApiResponse<unknown>>(
        token,
        `/sellers/${id}/status`,
        {
          method: "PATCH",
          body: JSON.stringify({ status }),
        }
      );

      setNotice(result.message || `Seller ${status} successfully`);
      await loadDashboard();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Seller update failed");
    } finally {
      setActionId("");
    }
  }

  async function updateListing(id: string, status: "approved" | "rejected") {
    setActionId(id);
    setError("");
    setNotice("");

    try {
      const result = await adminRequest<ApiResponse<unknown>>(
        token,
        `/listings/${id}/status`,
        {
          method: "PATCH",
          body: JSON.stringify({ status }),
        }
      );

      setNotice(result.message || `Listing ${status} successfully`);
      await loadDashboard();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Listing update failed");
    } finally {
      setActionId("");
    }
  }

  if (isPending || (!session && !error)) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f7f7f0] text-[#1d5945]">
        Loading admin dashboard...
      </main>
    );
  }

  if (!session) {
    return null;
  }

  if (!isAdmin) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f7f7f0] px-5">
        <div className="max-w-md rounded-2xl bg-white p-8 text-center shadow-sm">
          <h1 className="text-2xl font-bold text-[#17251f]">
            Admin access required
          </h1>
          <p className="mt-3 text-[#68766e]">
            Your account does not have permission to access this dashboard.
          </p>
          <button
            onClick={() => router.push("/dashboard")}
            className="mt-6 rounded-xl bg-[#1d5945] px-6 py-3 font-semibold !text-white"
          >
            Go to my dashboard
          </button>
        </div>
      </main>
    );
  }

  const tabs: { id: Tab; label: string }[] = [
    { id: "overview", label: "Overview" },
    { id: "sellers", label: `Seller applications (${applications.length})` },
    { id: "listings", label: `Pending listings (${listings.length})` },
    { id: "analytics", label: "Analytics" },
  ];

  return (
    <main className="min-h-screen bg-[#f7f7f0] px-4 py-8 text-[#17251f] sm:px-6 lg:px-10">
      <div className="mx-auto max-w-7xl">
        <header className="flex flex-col justify-between gap-5 border-b border-[#e4e8df] pb-7 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[#d58b52]">
              Bechedaw Management
            </p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
              Admin Dashboard
            </h1>
            <p className="mt-2 text-[#68766e]">
              Welcome, {user?.name || "Administrator"}
            </p>
          </div>

          <button
            onClick={() => router.push("/")}
            className="w-fit rounded-xl border border-[#dce4dc] bg-white px-5 py-3 text-sm font-semibold text-[#1d5945] transition hover:bg-[#edf3ed]"
          >
            Back to website
          </button>
        </header>

        <nav className="mt-7 flex gap-2 overflow-x-auto border-b border-[#e4e8df] pb-3">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`shrink-0 rounded-xl px-4 py-3 text-sm font-semibold transition ${
                activeTab === tab.id
                  ? "bg-[#1d5945] !text-white"
                  : "bg-white text-[#68766e] hover:bg-[#edf3ed]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </nav>

        {(activeTab === "overview" || activeTab === "analytics") && (
          <div className="mt-6 flex flex-wrap items-end gap-3 rounded-2xl border border-[#e6e8df] bg-white p-5">
            <div>
              <label className="mb-2 block text-sm font-medium text-[#68766e]">From</label>
              <input
                type="date"
                value={dateFrom}
                onChange={(event) => setDateFrom(event.target.value)}
                className="rounded-xl border border-[#dfe5dc] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-2 block text-sm font-medium text-[#68766e]">To</label>
              <input
                type="date"
                value={dateTo}
                min={dateFrom || undefined}
                onChange={(event) => setDateTo(event.target.value)}
                className="rounded-xl border border-[#dfe5dc] px-3 py-2 text-sm"
              />
            </div>
            <button
              type="button"
              onClick={() => {
                setAppliedFrom(dateFrom);
                setAppliedTo(dateTo);
              }}
              disabled={loading}
              className="rounded-xl bg-[#1d5945] px-5 py-2.5 text-sm font-semibold !text-white disabled:opacity-50"
            >
              Apply filters
            </button>
            <button
              type="button"
              onClick={() => {
                setDateFrom("");
                setDateTo("");
                setAppliedFrom("");
                setAppliedTo("");
              }}
              disabled={loading}
              className="rounded-xl border border-[#dfe5dc] px-5 py-2.5 text-sm font-semibold text-[#1d5945] disabled:opacity-50"
            >
              Clear filters
            </button>
          </div>
        )}
        {error && (
          <div className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {notice && (
          <div className="mt-6 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-800">
            {notice}
          </div>
        )}

        {loading ? (
          <div className="py-20 text-center text-[#68766e]">
            Loading dashboard data...
          </div>
        ) : (
          <>
            {activeTab === "overview" && (
              <section className="mt-8">
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {[
                    {
                      label: "Total users",
                      value: overview?.users ?? 0,
                    },
                    {
                      label: "Approved sellers",
                      value: overview?.sellers ?? 0,
                    },
                    {
                      label: "Total listings",
                      value: overview?.listings ?? 0,
                    },
                    {
                      label: "Pending listings",
                      value: overview?.pendingListings ?? 0,
                    },
                    {
                      label: "Total orders",
                      value: overview?.orders ?? 0,
                    },
                    {
                      label: "Active categories",
                      value: overview?.categories ?? 0,
                    },
                    {
                      label: "Paid revenue",
                      value: formatCurrency(overview?.revenue ?? 0),
                    },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className="rounded-2xl border border-[#e6e9e0] bg-white p-6 shadow-sm"
                    >
                      <p className="text-sm text-[#68766e]">{item.label}</p>
                      <p className="mt-3 text-3xl font-bold text-[#1d5945]">
                        {item.value}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="mt-8 grid gap-5 lg:grid-cols-2">
                  <div className="rounded-2xl border border-[#e6e9e0] bg-white p-6">
                    <h2 className="text-xl font-bold">Seller applications</h2>
                    <p className="mt-2 text-sm text-[#68766e]">
                      Applications waiting for your review.
                    </p>
                    <p className="mt-5 text-3xl font-bold text-[#d58b52]">
                      {applications.length}
                    </p>
                    <button
                      onClick={() => setActiveTab("sellers")}
                      className="mt-5 rounded-xl bg-[#1d5945] px-5 py-3 text-sm font-semibold !text-white"
                    >
                      Review applications
                    </button>
                  </div>

                  <div className="rounded-2xl border border-[#e6e9e0] bg-white p-6">
                    <h2 className="text-xl font-bold">Listing approvals</h2>
                    <p className="mt-2 text-sm text-[#68766e]">
                      Products waiting to appear in the marketplace.
                    </p>
                    <p className="mt-5 text-3xl font-bold text-[#d58b52]">
                      {listings.length}
                    </p>
                    <button
                      onClick={() => setActiveTab("listings")}
                      className="mt-5 rounded-xl bg-[#1d5945] px-5 py-3 text-sm font-semibold !text-white"
                    >
                      Review listings
                    </button>
                  </div>
                </div>
              </section>
            )}

            {activeTab === "sellers" && (
              <section className="mt-8">
                <div className="mb-6">
                  <h2 className="text-2xl font-bold">Seller applications</h2>
                  <p className="mt-2 text-[#68766e]">
                    Review applications before granting seller access.
                  </p>
                </div>

                {applications.length === 0 ? (
                  <div className="rounded-2xl border border-[#e6e9e0] bg-white p-12 text-center">
                    <h3 className="text-lg font-semibold">
                      No pending applications
                    </h3>
                    <p className="mt-2 text-sm text-[#68766e]">
                      New seller applications will appear here.
                    </p>
                  </div>
                ) : (
                  <div className="grid gap-5">
                    {applications.map((application) => (
                      <article
                        key={application._id}
                        className="rounded-2xl border border-[#e6e9e0] bg-white p-6 shadow-sm"
                      >
                        <div className="flex flex-col justify-between gap-5 sm:flex-row">
                          <div className="min-w-0">
                            <span className="rounded-full bg-[#fff2e6] px-3 py-1 text-xs font-semibold text-[#a75d22]">
                              Pending review
                            </span>
                            <h3 className="mt-4 text-xl font-bold">
                              {application.businessName}
                            </h3>
                            <p className="mt-2 text-sm text-[#68766e]">
                              {application.user?.name || "Unknown applicant"}
                              {" · "}
                              {application.user?.email || "No email"}
                            </p>
                            <p className="mt-4 leading-7 text-[#46564d]">
                              {application.businessDescription}
                            </p>
                            <p className="mt-3 text-xs text-[#89958d]">
                              Applied: {formatDate(application.createdAt)}
                            </p>
                          </div>

                          <div className="flex shrink-0 items-center gap-3 sm:flex-col sm:items-stretch">
                            <button
                              disabled={actionId === application.userId}
                              onClick={() =>
                                updateSeller(application.userId, "approved")
                              }
                              className="rounded-xl bg-[#1d5945] px-5 py-3 text-sm font-semibold !text-white disabled:opacity-50"
                            >
                              {actionId === application.userId
                                ? "Processing..."
                                : "Approve"}
                            </button>
                            <button
                              disabled={actionId === application.userId}
                              onClick={() =>
                                updateSeller(application.userId, "rejected")
                              }
                              className="rounded-xl border border-red-200 px-5 py-3 text-sm font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
                            >
                              Reject
                            </button>
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </section>
            )}

            {activeTab === "listings" && (
              <section className="mt-8">
                <div className="mb-6">
                  <h2 className="text-2xl font-bold">Pending listings</h2>
                  <p className="mt-2 text-[#68766e]">
                    Check product details before approving marketplace listings.
                  </p>
                </div>

                {listings.length === 0 ? (
                  <div className="rounded-2xl border border-[#e6e9e0] bg-white p-12 text-center">
                    <h3 className="text-lg font-semibold">
                      No pending listings
                    </h3>
                    <p className="mt-2 text-sm text-[#68766e]">
                      New product submissions will appear here.
                    </p>
                  </div>
                ) : (
                  <div className="grid gap-5">
                    {listings.map((listing) => (
                      <article
                        key={listing._id}
                        className="flex flex-col gap-5 rounded-2xl border border-[#e6e9e0] bg-white p-6 shadow-sm md:flex-row"
                      >
                        {listing.images?.[0] && (
                          <img
                            src={listing.images[0]}
                            alt={listing.title}
                            className="h-48 w-full rounded-xl bg-[#f1f2ec] object-cover md:w-52"
                          />
                        )}

                        <div className="flex min-w-0 flex-1 flex-col justify-between gap-5">
                          <div>
                            <span className="rounded-full bg-[#fff2e6] px-3 py-1 text-xs font-semibold text-[#a75d22]">
                              Pending review
                            </span>
                            <h3 className="mt-4 text-xl font-bold">
                              {listing.title}
                            </h3>
                            <p className="mt-2 text-sm leading-6 text-[#68766e]">
                              {listing.description}
                            </p>
                            <p className="mt-3 font-bold text-[#1d5945]">
                              {formatCurrency(listing.price)}
                            </p>
                            <p className="mt-2 text-sm text-[#68766e]">
                              Seller: {listing.seller?.name || "Unknown"}
                              {" · "}
                              {listing.seller?.email || "No email"}
                            </p>
                            <p className="mt-1 text-sm text-[#68766e]">
                              {listing.condition || "Condition not specified"}
                              {" · "}
                              {listing.location || "Location not specified"}
                            </p>
                            <p className="mt-2 text-xs text-[#89958d]">
                              Submitted: {formatDate(listing.createdAt)}
                            </p>
                          </div>

                          <div className="flex flex-wrap gap-3">
                            <button
                              disabled={actionId === listing._id}
                              onClick={() =>
                                updateListing(listing._id, "approved")
                              }
                              className="rounded-xl bg-[#1d5945] px-5 py-3 text-sm font-semibold !text-white disabled:opacity-50"
                            >
                              {actionId === listing._id
                                ? "Processing..."
                                : "Approve listing"}
                            </button>
                            <button
                              disabled={actionId === listing._id}
                              onClick={() =>
                                updateListing(listing._id, "rejected")
                              }
                              className="rounded-xl border border-red-200 px-5 py-3 text-sm font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
                            >
                              Reject
                            </button>
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </section>
            )}

            {activeTab === "analytics" && (
              <section className="mt-8">
                <h2 className="text-2xl font-bold">Marketplace analytics</h2>
                <p className="mt-2 text-[#68766e]">
                  Revenue, listing status, and popular categories.
                </p>

                <div className="mt-6 grid gap-5 lg:grid-cols-2">
                  <div className="rounded-2xl border border-[#e6e9e0] bg-white p-6">
                    <h3 className="text-lg font-bold">Listing statuses</h3>
                    <div className="mt-5 space-y-4">
                      {analytics?.listingStatuses.map((item) => (
                        <div key={item.status}>
                          <div className="flex justify-between text-sm">
                            <span className="capitalize">{item.status}</span>
                            <strong>{item.count}</strong>
                          </div>
                          <div className="mt-2 h-2 overflow-hidden rounded-full bg-[#edf0e9]">
                            <div
                              className="h-full rounded-full bg-[#1d5945]"
                              style={{
                                width: `${
                                  overview?.listings
                                    ? (item.count / overview.listings) * 100
                                    : 0
                                }%`,
                              }}
                            />
                          </div>
                        </div>
                      ))}
                      {!analytics?.listingStatuses.length && (
                        <p className="text-sm text-[#68766e]">
                          No listing data available yet.
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="rounded-2xl border border-[#e6e9e0] bg-white p-6">
                    <h3 className="text-lg font-bold">Popular categories</h3>
                    <div className="mt-5 space-y-4">
                      {analytics?.popularCategories.map((item) => (
                        <div
                          key={item._id}
                          className="flex items-center justify-between border-b border-[#edf0e9] pb-3"
                        >
                          <span>{item._id}</span>
                          <strong className="text-[#1d5945]">
                            {item.count} listings
                          </strong>
                        </div>
                      ))}
                      {!analytics?.popularCategories.length && (
                        <p className="text-sm text-[#68766e]">
                          No category data available yet.
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                <div className="mt-5 rounded-2xl border border-[#e6e9e0] bg-white p-6">
                  <h3 className="text-lg font-bold">Monthly revenue</h3>
                  <div className="mt-5 overflow-x-auto">
                    <table className="w-full min-w-[420px] text-left text-sm">
                      <thead>
                        <tr className="border-b border-[#e6e9e0] text-[#68766e]">
                          <th className="pb-3 font-medium">Month</th>
                          <th className="pb-3 font-medium">Orders</th>
                          <th className="pb-3 text-right font-medium">
                            Revenue
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {analytics?.monthlyRevenue.map((item) => (
                          <tr
                            key={`${item._id.year}-${item._id.month}`}
                            className="border-b border-[#edf0e9]"
                          >
                            <td className="py-4">
                              {new Date(
                                item._id.year,
                                item._id.month - 1
                              ).toLocaleDateString("en", {
                                month: "long",
                                year: "numeric",
                              })}
                            </td>
                            <td className="py-4">{item.orders}</td>
                            <td className="py-4 text-right font-semibold text-[#1d5945]">
                              {formatCurrency(item.revenue)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    {!analytics?.monthlyRevenue.length && (
                      <p className="py-5 text-sm text-[#68766e]">
                        No paid orders recorded yet.
                      </p>
                    )}
                  </div>
                </div>
              </section>
            )}
          </>
        )}
      </div>
    </main>
  );
}
