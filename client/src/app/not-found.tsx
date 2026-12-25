
import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f7f7f0] px-6 py-12">
      <section className="w-full max-w-lg rounded-3xl border border-[#e6e8df] bg-white p-10 text-center">
        <p className="text-sm font-bold uppercase tracking-widest text-[#d58b52]">
          Page not found
        </p>

        <h1 className="mt-5 text-6xl font-bold text-[#1d5945]">404</h1>

        <h2 className="mt-4 text-2xl font-bold text-[#17251f]">
          This page wandered off.
        </h2>

        <p className="mt-3 text-sm leading-6 text-[#68766e]">
          The page you&apos;re looking for doesn&apos;t exist or may have been moved.
          Let&apos;s get you back to Bechedaw.
        </p>

        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link
            href="/"
            className="rounded-xl bg-[#1d5945] px-6 py-3 text-sm font-semibold !text-white transition hover:bg-[#164735]"
          >
            Back to home
          </Link>

          <Link
            href="/listings"
            className="rounded-xl border border-[#e6e8df] px-6 py-3 text-sm font-semibold !text-[#1d5945] transition hover:bg-[#f7f7f0]"
          >
            Explore listings
          </Link>
        </div>
      </section>
    </main>
  );
}
