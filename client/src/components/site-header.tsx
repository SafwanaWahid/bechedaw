
"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";

export default function SiteHeader() {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();

  const currentUser = session?.user as
    | { role?: string; sellerStatus?: string }
    | undefined;

  const userRole = currentUser?.role;
  const sellerStatus = currentUser?.sellerStatus;

  async function handleLogout() {
    await authClient.signOut();
    router.replace("/");
    router.refresh();
  }

  return (
    <header className="w-full border-b border-[#e6e8df] bg-white">
      <div className="mx-auto flex min-h-[76px] max-w-6xl items-center justify-between gap-4 px-6">
        <Link
          href="/"
          className="shrink-0 !font-[Arial,Helvetica,sans-serif] !text-[25px] !font-bold !leading-none !tracking-tight !text-[#1d5945]"
        >
          bechedaw<span className="!text-[#d58b52]">.</span>
        </Link>

        <nav className="flex items-center gap-4 text-xs font-semibold text-[#17251f] sm:gap-8 sm:text-sm">
          <Link href="/listings" className="transition hover:text-[#1d5945]">
            Explore
          </Link>
          <Link href="/#how" className="transition hover:text-[#1d5945]">
            How it works
          </Link>
          <Link href="/#about" className="transition hover:text-[#1d5945]">
            About
          </Link>
        </nav>

        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          {isPending ? (
            <span className="text-sm text-[#68766e]">Loading...</span>
          ) : session ? (
            <>
              {userRole === "admin" && (
                <Link
                  href="/admin"
                  className="rounded-lg bg-[#f7f7f0] px-4 py-2.5 text-sm font-semibold !text-[#1d5945] transition hover:bg-[#e9eee5]"
                >
                  Admin Dashboard
                </Link>
              )}

              {userRole === "seller" && sellerStatus === "approved" && (
                <Link
                  href="/seller-dashboard"
                  className="rounded-lg bg-[#f7f7f0] px-4 py-2.5 text-sm font-semibold !text-[#1d5945] transition hover:bg-[#e9eee5]"
                >
                  Seller Dashboard
                </Link>
              )}

              <Link
                href="/dashboard"
                className="hidden rounded-lg border border-[#e6e8df] px-4 py-2.5 text-sm font-semibold !text-[#17251f] transition hover:bg-[#f7f7f0] sm:inline-flex"
              >
                My dashboard
              </Link>

              <button
                type="button"
                onClick={handleLogout}
                className="rounded-lg bg-[#1d5945] px-5 py-2.5 text-sm font-semibold !text-white transition hover:bg-[#164735]"
              >
                Log out
              </button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="rounded-lg border border-[#e6e8df] px-4 py-2.5 text-sm font-semibold !text-[#17251f] transition hover:bg-[#f7f7f0]"
              >
                Log in
              </Link>

              <Link
                href="/register"
                className="rounded-lg bg-[#1d5945] px-5 py-2.5 text-sm font-semibold !text-white transition hover:bg-[#164735]"
              >
                Join us
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
