
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { API_URL } from "@/lib/api";
import SiteHeader from "@/components/site-header";

type Overview = {
  users: number;
  sellers: number;
  listings: number;
  pendingListings: number;
  orders: number;
  revenue: number;
  categories: number;
};

type AdminListing = {
  _id: string;
  title: string;
  description: string;
  price: number;
  condition: string;
  location: string;
  images?: string[];
  createdAt: string;
  seller?: {
    name?: string;
    email?: string;
  };
};

type SellerApplication = {
  _id: string;
  userId: string;
  businessName?: string;
  businessDescription?: string;
  status: string;
  createdAt: string;
  user?: {
    name?: string;
    email?: string;
  };
};

type MonthlyRevenue = {
  _id: {
    year: number;
    month: number;
  };
  revenue: number;
  orders: number;
};

type ListingStatus = {
  status: string;
  count: number;
};

type PopularCategory = {
  _id: string;
  count: number;
};

type Analytics = {
  monthlyRevenue: MonthlyRevenue[];
  listingStatuses: ListingStatus[];
  popularCategories: PopularCategory[];
};

type PendingPage<T> = {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
};

type AuditLog = {
  _id: string;
  adminId: string;
  action: string;
  targetType: string;
  targetId: string;
  createdAt: string;
};

type Section = "overview" | "listings" | "sellers" | "analytics" | "audit";

export default function AdminDashboardPage() {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();

  const [overview, setOverview] = useState<Overview | null>(null);
  const [listings, setListings] = useState<AdminListing[]>([]);
  const [applications, setApplications] = useState<SellerApplication[]>([]);
  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [auditSearch, setAuditSearch] = useState("");
  const [auditPage, setAuditPage] = useState(1);
  const [auditTotal, setAuditTotal] = useState(0);
  const [auditTotalPages, setAuditTotalPages] = useState(1);
  const [auditLoading, setAuditLoading] = useState(false);
  const [activeSection, setActiveSection] = useState<Section>("overview");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [actionId, setActionId] = useState("");
  const [listingSearch, setListingSearch] = useState("");
  const [sellerSearch, setSellerSearch] = useState("");
  const [listingPage, setListingPage] = useState(1);
  const [sellerPage, setSellerPage] = useState(1);
  const [listingTotal, setListingTotal] = useState(0);
  const [sellerTotal, setSellerTotal] = useState(0);
  const [listingTotalPages, setListingTotalPages] = useState(1);
  const [sellerTotalPages, setSellerTotalPages] = useState(1);
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [appliedFrom, setAppliedFrom] = useState("");
  const [appliedTo, setAppliedTo] = useState("");

  const user = session?.user as
    | {
        id: string;
        name: string;
        email: string;
        role?: string;
      }
    | undefined;

  useEffect(() => {
    if (!isPending && !session) {
      router.replace("/login");
    }
  }, [isPending, session, router]);

  useEffect(() => {
    if (!isPending && session && user?.role !== "admin") {
      router.replace("/unauthorized");
    }
  }, [isPending, session, user?.role, router]);

  async function getHeaders() {
    const tokenResult = await authClient.token();
    const token = tokenResult.data?.token;

    if (!token) {
      throw new Error("Could not verify your session. Please log in again.");
    }

    return {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    };
  }

  async function request<T>(path: string): Promise<T> {
    const response = await fetch(`${API_URL}${path}`, {
      headers: await getHeaders(),
      cache: "no-store",
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.message ?? "Could not load admin data.");
    }

    return result.data as T;
  }

  async function loadDashboard(from = appliedFrom, to = appliedTo) {
    try {
      setLoading(true);
      setError("");

      const query = new URLSearchParams();
      if (from) query.set("from", from);
      if (to) query.set("to", to);
      const suffix = query.toString() ? `?${query.toString()}` : "";

      const listingQuery = new URLSearchParams({
        page: String(listingPage),
        limit: "8",
      });
      if (listingSearch.trim()) listingQuery.set("search", listingSearch.trim());

      const sellerQuery = new URLSearchParams({
        page: String(sellerPage),
        limit: "8",
      });
      if (sellerSearch.trim()) sellerQuery.set("search", sellerSearch.trim());

      const [overviewData, listingData, sellerData, analyticsData] =
        await Promise.all([
          request<Overview>(`/admin/overview${suffix}`),
          request<PendingPage<AdminListing>>(
            `/admin/listings/pending?${listingQuery.toString()}`
          ),
          request<PendingPage<SellerApplication>>(
            `/admin/sellers/pending?${sellerQuery.toString()}`
          ),
          request<Analytics>(`/admin/analytics${suffix}`),
        ]);

      setOverview(overviewData);
      setListings(listingData.items);
      setListingTotal(listingData.total);
      setListingTotalPages(Math.max(1, listingData.totalPages));
      setApplications(sellerData.items);
      setSellerTotal(sellerData.total);
      setSellerTotalPages(Math.max(1, sellerData.totalPages));
      setAnalytics(analyticsData);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while loading the admin dashboard."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!isPending && session && user?.role === "admin") {
      loadDashboard();
    }
  }, [
    isPending,
    session,
    user?.role,
    appliedFrom,
    appliedTo,
    listingPage,
    sellerPage,
    listingSearch,
    sellerSearch,
  ]);

  async function loadAuditLogs() {
    try {
      setAuditLoading(true);
      setError("");

      const query = new URLSearchParams({
        page: String(auditPage),
        limit: "10",
      });

      if (auditSearch.trim()) query.set("search", auditSearch.trim());

      const data = await request<PendingPage<AuditLog>>(
        `/admin/audit-logs?${query.toString()}`
      );

      setAuditLogs(data.items);
      setAuditTotal(data.total);
      setAuditTotalPages(Math.max(1, data.totalPages));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load audit logs.");
    } finally {
      setAuditLoading(false);
    }
  }

  useEffect(() => {
    if (activeSection === "audit" && !isPending && session && user?.role === "admin") {
      loadAuditLogs();
    }
  }, [activeSection, auditPage, auditSearch, isPending, session, user?.role]);

  async function updateStatus(
    type: "listings" | "sellers",
    id: string,
    status: "approved" | "rejected"
  ) {
    try {
      setActionId(id);
      setError("");
      setNotice("");

      const response = await fetch(`${API_URL}/admin/${type}/${id}/status`, {
        method: "PATCH",
        headers: await getHeaders(),
        body: JSON.stringify({ status }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message ?? "Could not update the status.");
      }

      setNotice(
        `${type === "listings" ? "Listing" : "Seller application"} ${status} successfully.`
      );

      await loadDashboard();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not update the status."
      );
    } finally {
      setActionId("");
    }
  }




  const formatStatus = (value: string) =>
    value.replaceAll("_", " ").replaceAll("-", " ");

  const formatDate = (value: string) => {
    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "Date unavailable";

    return date.toLocaleDateString("en-BD", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  const formatMoney = (value: number) =>
    `৳${Number(value).toLocaleString("en-BD")}`;

  const tabs: { id: Section; label: string }[] = [
    { id: "overview", label: "Overview" },
    { id: "listings", label: "Listings" },
    { id: "sellers", label: "Seller applications" },
    { id: "analytics", label: "Analytics" },
    { id: "audit", label: "Audit logs" },
  ];

  const exportAuditLogs = () => {
    const headers = ["Action", "Target", "Target ID", "Admin ID", "Date"];
    const escapeCsv = (value: string) =>
      `"${String(value).replace(/"/g, '""')}"`;

    const rows = auditLogs.map((log) => [
      log.action,
      log.targetType,
      log.targetId,
      log.adminId,
      new Date(log.createdAt).toISOString(),
    ]);

    const csv = [headers, ...rows]
      .map((row) => row.map(escapeCsv).join(","))
      .join("\r\n");

    const blob = new Blob(["\uFEFF", csv], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = `bechedaw-audit-logs-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  if (isPending || !session || user?.role !== "admin") {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f7f7f0] text-[#17251f]">
        Checking administrator access...
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#f7f7f0] text-[#17251f]">
      <SiteHeader />

      <section className="mx-auto max-w-6xl px-6 py-12">
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-semibold uppercase tracking-widest text-[#1d5945]">
              Administration
            </p>
            <h1 className="mt-3 text-3xl font-bold sm:text-4xl">
              Admin dashboard
            </h1>
            <p className="mt-3 text-[#68766e]">
              Manage Bechedaw, review submissions and monitor marketplace activity.
            </p>
          </div>

          <button
            type="button"
            onClick={() => loadDashboard()}
            disabled={loading}
            className="rounded-xl border border-[#dfe5dc] bg-white px-5 py-3 text-sm font-semibold text-[#1d5945] transition hover:bg-[#edf3ed] disabled:opacity-50"
          >
            {loading ? "Refreshing..." : "Refresh data"}
          </button>
        </div>

        <div className="mt-9 flex flex-wrap gap-2 border-b border-[#e6e8df] pb-4">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setActiveSection(tab.id);
                setError("");
                setNotice("");
              }}
              className={`rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
                activeSection === tab.id
                  ? "bg-[#1d5945] text-white"
                  : "bg-white text-[#68766e] hover:bg-[#edf3ed] hover:text-[#1d5945]"
              }`}
            >
              {tab.label}
              {tab.id === "listings" && listings.length > 0
                ? ` (${listings.length})`
                : ""}
              {tab.id === "sellers" && applications.length > 0
                ? ` (${applications.length})`
                : ""}
            </button>
          ))}
        </div>

        {(activeSection === "overview" || activeSection === "analytics") && (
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
          <div className="mt-6 rounded-2xl border border-red-200 bg-white p-5 text-sm text-red-700">
            {error}
          </div>
        )}

        {notice && (
          <div className="mt-6 rounded-2xl border border-green-200 bg-white p-5 text-sm text-[#1d5945]">
            {notice}
          </div>
        )}

        {loading ? (
          <div className="mt-8 rounded-2xl border border-[#e6e8df] bg-white p-10 text-center text-[#68766e]">
            Loading administrator data...
          </div>
        ) : (
          <>
            {activeSection === "overview" && (
              <section className="mt-8">
                <h2 className="text-2xl font-bold">Marketplace overview</h2>
                <p className="mt-2 text-sm text-[#68766e]">
                  A snapshot of Bechedaw&apos;s current activity.
                </p>

                <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {[
                    { label: "Total users", value: overview?.users ?? 0 },
                    { label: "Approved sellers", value: overview?.sellers ?? 0 },
                    { label: "Total listings", value: overview?.listings ?? 0 },
                    {
                      label: "Pending listings",
                      value: overview?.pendingListings ?? 0,
                    },
                    { label: "Total orders", value: overview?.orders ?? 0 },
                    {
                      label: "Active categories",
                      value: overview?.categories ?? 0,
                    },
                    {
                      label: "Total paid revenue",
                      value: formatMoney(overview?.revenue ?? 0),
                    },
                  ].map((item) => (
                    <article
                      key={item.label}
                      className="rounded-2xl border border-[#e6e8df] bg-white p-6"
                    >
                      <p className="text-sm text-[#68766e]">{item.label}</p>
                      <p className="mt-3 text-3xl font-bold">{item.value}</p>
                    </article>
                  ))}
                </div>

                <div className="mt-8 grid gap-5 md:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => setActiveSection("listings")}
                    className="rounded-2xl border border-[#e6e8df] bg-white p-6 text-left transition hover:border-[#1d5945]"
                  >
                    <p className="text-sm font-semibold text-[#b77743]">
                      LISTING MODERATION
                    </p>
                    <h3 className="mt-2 text-xl font-bold">
                      Review pending listings
                    </h3>
                    <p className="mt-2 text-sm text-[#68766e]">
                      {listingTotal} listing(s) waiting for review.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveSection("sellers")}
                    className="rounded-2xl border border-[#e6e8df] bg-white p-6 text-left transition hover:border-[#1d5945]"
                  >
                    <p className="text-sm font-semibold text-[#b77743]">
                      SELLER MANAGEMENT
                    </p>
                    <h3 className="mt-2 text-xl font-bold">
                      Review seller applications
                    </h3>
                    <p className="mt-2 text-sm text-[#68766e]">
                      {sellerTotal} application(s) waiting for review.
                    </p>
                  </button>
                </div>
              </section>
            )}

            {activeSection === "listings" && (
              <section className="mt-8">
                <div className="mb-6">
                  <h2 className="text-2xl font-bold">Pending listings</h2>
                  <p className="mt-2 text-sm text-[#68766e]">
                    Review products before they become visible in the marketplace.
                  </p>
                </div>

                <input
                  type="search"
                  value={listingSearch}
                  onChange={(event) => { setListingSearch(event.target.value); setListingPage(1); }}
                  placeholder="Search by title, location or seller..."
                  aria-label="Search pending listings"
                  className="mb-5 w-full rounded-xl border border-[#dfe5dc] bg-white px-4 py-3 text-sm outline-none transition focus:border-[#1d5945] sm:max-w-md"
                />

                {listings.length === 0 ? (
                  <div className="rounded-2xl border border-[#e6e8df] bg-white p-10 text-center">
                    <h3 className="text-lg font-bold">All caught up!</h3>
                    <p className="mt-2 text-sm text-[#68766e]">
                      There are no pending listings to review.
                    </p>
                  </div>
                ) : (
                  <div className="grid gap-5 md:grid-cols-2">
                    {listings.map((listing) => (
                      <article
                        key={listing._id}
                        className="overflow-hidden rounded-2xl border border-[#e6e8df] bg-white"
                      >
                        {listing.images?.[0] ? (
                          <img
                            src={listing.images[0]}
                            alt={listing.title}
                            className="h-52 w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-52 items-center justify-center bg-[#edf0e8] text-sm text-[#68766e]">
                            No product image
                          </div>
                        )}

                        <div className="p-6">
                          <h3 className="text-xl font-bold">{listing.title}</h3>
                          <p className="mt-2 text-xl font-bold text-[#1d5945]">
                            {formatMoney(listing.price)}
                          </p>
                          <p className="mt-3 text-sm leading-6 text-[#68766e]">
                            {listing.description}
                          </p>

                          <div className="mt-4 space-y-2 text-sm text-[#68766e]">
                            <p>Condition: {formatStatus(listing.condition)}</p>
                            <p>Location: {listing.location}</p>
                            <p>Seller: {listing.seller?.name ?? "Unknown"}</p>
                            <p>Submitted: {formatDate(listing.createdAt)}</p>
                          </div>

                          <div className="mt-6 flex flex-wrap gap-3">
                            <button
                              type="button"
                              disabled={actionId === listing._id}
                              onClick={() =>
                                updateStatus("listings", listing._id, "approved")
                              }
                              className="rounded-xl bg-[#1d5945] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#164735] disabled:opacity-50"
                            >
                              {actionId === listing._id
                                ? "Updating..."
                                : "Approve listing"}
                            </button>
                            <button
                              type="button"
                              disabled={actionId === listing._id}
                              onClick={() =>
                                updateStatus("listings", listing._id, "rejected")
                              }
                              className="rounded-xl border border-red-200 px-5 py-3 text-sm font-semibold text-red-700 transition hover:bg-red-50 disabled:opacity-50"
                            >
                              Reject
                            </button>
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
                {listingTotalPages > 1 && (
                  <div className="mt-6 flex items-center justify-between gap-4">
                    <p className="text-sm text-[#68766e]">Page {listingPage} of {listingTotalPages} · {listingTotal} listings</p>
                    <div className="flex gap-2">
                      <button type="button" disabled={listingPage <= 1} onClick={() => setListingPage((page) => page - 1)} className="rounded-lg border border-[#dfe5dc] px-4 py-2 text-sm font-semibold disabled:opacity-40">Previous</button>
                      <button type="button" disabled={listingPage >= listingTotalPages} onClick={() => setListingPage((page) => page + 1)} className="rounded-lg bg-[#1d5945] px-4 py-2 text-sm font-semibold text-white disabled:opacity-40">Next</button>
                    </div>
                  </div>
                )}
              </section>
            )}

            {activeSection === "sellers" && (
              <section className="mt-8">
                <div className="mb-6">
                  <h2 className="text-2xl font-bold">Seller applications</h2>
                  <p className="mt-2 text-sm text-[#68766e]">
                    Review requests from users who want to become sellers.
                  </p>
                </div>

                <input
                  type="search"
                  value={sellerSearch}
                  onChange={(event) => { setSellerSearch(event.target.value); setSellerPage(1); }}
                  placeholder="Search by business, applicant or email..."
                  aria-label="Search seller applications"
                  className="mb-5 w-full rounded-xl border border-[#dfe5dc] bg-white px-4 py-3 text-sm outline-none transition focus:border-[#1d5945] sm:max-w-md"
                />

                {applications.length === 0 ? (
                  <div className="rounded-2xl border border-[#e6e8df] bg-white p-10 text-center">
                    <h3 className="text-lg font-bold">No pending applications</h3>
                    <p className="mt-2 text-sm text-[#68766e]">
                      New seller applications will appear here.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {applications.map((application) => (
                      <article
                        key={application._id}
                        className="rounded-2xl border border-[#e6e8df] bg-white p-6"
                      >
                        <div className="flex flex-col justify-between gap-4 sm:flex-row">
                          <div>
                            <p className="text-xs font-semibold uppercase tracking-widest text-[#b77743]">
                              Seller application
                            </p>
                            <h3 className="mt-2 text-xl font-bold">
                              {application.businessName || "Business name not provided"}
                            </h3>
                            <p className="mt-2 text-sm text-[#68766e]">
                              Applicant: {application.user?.name ?? "Unknown"}
                            </p>
                            <p className="mt-1 text-sm text-[#68766e]">
                              Email: {application.user?.email ?? "Unavailable"}
                            </p>
                            <p className="mt-1 text-sm text-[#68766e]">
                              Submitted: {formatDate(application.createdAt)}
                            </p>
                          </div>

                          <span className="h-fit rounded-full bg-[#edf3ed] px-4 py-2 text-xs font-semibold capitalize text-[#1d5945]">
                            {formatStatus(application.status)}
                          </span>
                        </div>

                        {application.businessDescription && (
                          <div className="mt-5 rounded-xl bg-[#f7f7f0] p-4">
                            <p className="text-xs font-semibold uppercase tracking-wide text-[#68766e]">
                              Business description
                            </p>
                            <p className="mt-2 text-sm leading-6">
                              {application.businessDescription}
                            </p>
                          </div>
                        )}

                        <div className="mt-5 flex flex-wrap gap-3">
                          <button
                            type="button"
                            disabled={actionId === application._id}
                            onClick={() =>
                              updateStatus("sellers", application._id, "approved")
                            }
                            className="rounded-xl bg-[#1d5945] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#164735] disabled:opacity-50"
                          >
                            {actionId === application._id
                              ? "Updating..."
                              : "Approve seller"}
                          </button>
                          <button
                            type="button"
                            disabled={actionId === application._id}
                            onClick={() =>
                              updateStatus("sellers", application._id, "rejected")
                            }
                            className="rounded-xl border border-red-200 px-5 py-3 text-sm font-semibold text-red-700 transition hover:bg-red-50 disabled:opacity-50"
                          >
                            Reject
                          </button>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
                {sellerTotalPages > 1 && (
                  <div className="mt-6 flex items-center justify-between gap-4">
                    <p className="text-sm text-[#68766e]">Page {sellerPage} of {sellerTotalPages} · {sellerTotal} applications</p>
                    <div className="flex gap-2">
                      <button type="button" disabled={sellerPage <= 1} onClick={() => setSellerPage((page) => page - 1)} className="rounded-lg border border-[#dfe5dc] px-4 py-2 text-sm font-semibold disabled:opacity-40">Previous</button>
                      <button type="button" disabled={sellerPage >= sellerTotalPages} onClick={() => setSellerPage((page) => page + 1)} className="rounded-lg bg-[#1d5945] px-4 py-2 text-sm font-semibold text-white disabled:opacity-40">Next</button>
                    </div>
                  </div>
                )}
              </section>
            )}

            {activeSection === "audit" && (
              <section className="mt-8">
                <div className="mb-6">
                  <h2 className="text-2xl font-bold">Admin audit logs</h2>
                  <p className="mt-2 text-sm text-[#68766e]">
                    A record of seller and listing moderation actions.
                  </p>
                </div>

                <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#e6e8df] bg-white p-4">
                  <input
                    type="search"
                    value={auditSearch}
                    onChange={(event) => {
                      setAuditSearch(event.target.value);
                      setAuditPage(1);
                    }}
                    placeholder="Search actions or target types..."
                    className="w-full rounded-xl border border-[#e6e8df] px-4 py-3 text-sm outline-none focus:border-[#1d5945] sm:max-w-md"
                  />
                  <div className="flex flex-wrap items-center gap-3">
                    <p className="text-sm text-[#68766e]">
                      {auditTotal} recorded action(s)
                    </p>
                    <button
                      type="button"
                      onClick={exportAuditLogs}
                      disabled={auditLogs.length === 0 || auditLoading}
                      className="rounded-xl bg-[#1d5945] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#164634] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      Export CSV
                    </button>
                  </div>
                </div>

                <div className="overflow-hidden rounded-2xl border border-[#e6e8df] bg-white">
                  {auditLoading ? (
                    <p className="p-8 text-center text-sm text-[#68766e]">
                      Loading audit logs...
                    </p>
                  ) : auditLogs.length === 0 ? (
                    <p className="p-8 text-center text-sm text-[#68766e]">
                      No audit logs found.
                    </p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[760px] text-left text-sm">
                        <thead className="bg-[#f7f7f0] text-[#68766e]">
                          <tr>
                            <th className="px-5 py-4 font-semibold">Action</th>
                            <th className="px-5 py-4 font-semibold">Target</th>
                            <th className="px-5 py-4 font-semibold">Target ID</th>
                            <th className="px-5 py-4 font-semibold">Admin ID</th>
                            <th className="px-5 py-4 font-semibold">Date</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#e6e8df]">
                          {auditLogs.map((log) => (
                            <tr key={log._id}>
                              <td className="px-5 py-4 font-semibold capitalize text-[#1d5945]">
                                {formatStatus(log.action)}
                              </td>
                              <td className="px-5 py-4 capitalize">
                                {formatStatus(log.targetType)}
                              </td>
                              <td className="px-5 py-4 font-mono text-xs text-[#68766e]">
                                {log.targetId}
                              </td>
                              <td className="px-5 py-4 font-mono text-xs text-[#68766e]">
                                {log.adminId}
                              </td>
                              <td className="px-5 py-4 text-[#68766e]">
                                {new Date(log.createdAt).toLocaleString("en-BD")}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
                  <p className="text-sm text-[#68766e]">
                    Page {auditPage} of {auditTotalPages}
                  </p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={auditPage <= 1 || auditLoading}
                      onClick={() => setAuditPage((page) => Math.max(1, page - 1))}
                      className="rounded-xl border border-[#e6e8df] px-4 py-2 text-sm font-semibold text-[#1d5945] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      Previous
                    </button>
                    <button
                      type="button"
                      disabled={auditPage >= auditTotalPages || auditLoading}
                      onClick={() => setAuditPage((page) => Math.min(auditTotalPages, page + 1))}
                      className="rounded-xl bg-[#1d5945] px-4 py-2 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      Next
                    </button>
                  </div>
                </div>
              </section>
            )}

            {activeSection === "analytics" && (
              <section className="mt-8">
                <div className="mb-6">
                  <h2 className="text-2xl font-bold">Marketplace analytics</h2>
                  <p className="mt-2 text-sm text-[#68766e]">
                    Revenue trends, listing status and popular categories.
                  </p>
                </div>

                <div className="grid gap-5 lg:grid-cols-2">
                  <article className="rounded-2xl border border-[#e6e8df] bg-white p-6">
                    <h3 className="text-lg font-bold">Monthly revenue</h3>
                    <p className="mt-1 text-sm text-[#68766e]">
                      Revenue from paid orders.
                    </p>

                    {!analytics?.monthlyRevenue.length ? (
                      <p className="mt-6 text-sm text-[#68766e]">
                        No paid order data available yet.
                      </p>
                    ) : (
                      <div className="mt-5 space-y-4">
                        {analytics.monthlyRevenue.map((item) => {
                          const maximum = Math.max(
                            ...analytics.monthlyRevenue.map(
                              (entry) => entry.revenue
                            ),
                            1
                          );
                          const month = new Date(
                            item._id.year,
                            item._id.month - 1
                          ).toLocaleDateString("en-US", {
                            month: "short",
                            year: "numeric",
                          });

                          return (
                            <div key={`${item._id.year}-${item._id.month}`}>
                              <div className="mb-2 flex justify-between gap-3 text-sm">
                                <span className="font-semibold">{month}</span>
                                <span className="font-bold">
                                  {formatMoney(item.revenue)}
                                </span>
                              </div>
                              <div className="h-3 overflow-hidden rounded-full bg-[#edf0e8]">
                                <div
                                  className="h-full rounded-full bg-[#1d5945]"
                                  style={{
                                    width: `${(item.revenue / maximum) * 100}%`,
                                  }}
                                />
                              </div>
                              <p className="mt-1 text-xs text-[#68766e]">
                                {item.orders} paid order(s)
                              </p>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </article>

                  <article className="rounded-2xl border border-[#e6e8df] bg-white p-6">
                    <h3 className="text-lg font-bold">Listing statuses</h3>
                    <p className="mt-1 text-sm text-[#68766e]">
                      Current moderation breakdown.
                    </p>

                    {!analytics?.listingStatuses.length ? (
                      <p className="mt-6 text-sm text-[#68766e]">
                        No listing data available yet.
                      </p>
                    ) : (
                      <div className="mt-5 space-y-4">
                        {analytics.listingStatuses.map((item) => (
                          <div
                            key={item.status}
                            className="flex items-center justify-between rounded-xl bg-[#f7f7f0] p-4"
                          >
                            <span className="text-sm font-semibold capitalize">
                              {formatStatus(item.status)}
                            </span>
                            <span className="text-xl font-bold">
                              {item.count}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </article>

                  <article className="rounded-2xl border border-[#e6e8df] bg-white p-6 lg:col-span-2">
                    <h3 className="text-lg font-bold">Popular categories</h3>
                    <p className="mt-1 text-sm text-[#68766e]">
                      Categories with the most approved listings.
                    </p>

                    {!analytics?.popularCategories.length ? (
                      <p className="mt-6 text-sm text-[#68766e]">
                        No category data available yet.
                      </p>
                    ) : (
                      <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                        {analytics.popularCategories.map((category) => (
                          <div
                            key={category._id}
                            className="rounded-xl bg-[#f7f7f0] p-5"
                          >
                            <p className="font-semibold">{category._id}</p>
                            <p className="mt-2 text-2xl font-bold text-[#1d5945]">
                              {category.count}
                            </p>
                            <p className="text-xs text-[#68766e]">
                              Approved listings
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </article>
                </div>
              </section>
            )}
          </>
        )}
      </section>
    </main>
  );
}


