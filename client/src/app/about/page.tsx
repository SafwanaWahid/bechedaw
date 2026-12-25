
import Link from "next/link";
import SiteHeader from "@/components/site-header";

export default function AboutPage() {
  return (
    <main className="min-h-screen bg-[#f7f7f0] text-[#17251f]">
      <SiteHeader />

      <section className="mx-auto max-w-6xl px-6 pb-20 pt-16">
        <div className="max-w-3xl">
          <p className="text-sm font-bold uppercase tracking-[0.18em] text-[#d58b52]">
            About Bechedaw
          </p>

          <h1 className="mt-5 text-4xl font-bold leading-tight tracking-tight sm:text-6xl">
            Good things deserve
            <span className="text-[#1d5945]"> another home.</span>
          </h1>

          <p className="mt-6 max-w-2xl text-base leading-8 text-[#68766e]">
            Bechedaw is a community marketplace where people can buy and sell
            pre-owned products. We make it easier to discover useful items,
            connect with sellers and give everyday things a second life.
          </p>

          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/listings"
              className="rounded-xl bg-[#1d5945] px-6 py-3 font-semibold !text-white transition hover:bg-[#164735]"
            >
              Explore listings
            </Link>

            <Link
              href="/register"
              className="rounded-xl border border-[#dfe5dc] bg-white px-6 py-3 font-semibold !text-[#1d5945] transition hover:bg-[#edf3ed]"
            >
              Join our community
            </Link>
          </div>
        </div>
      </section>

      <section className="border-y border-[#e6e8df] bg-white">
        <div className="mx-auto grid max-w-6xl gap-12 px-6 py-16 md:grid-cols-2 md:items-center">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.18em] text-[#d58b52]">
              Our purpose
            </p>

            <h2 className="mt-4 text-3xl font-bold leading-tight">
              A simpler way to buy and sell pre-owned goods.
            </h2>

            <p className="mt-5 leading-8 text-[#68766e]">
              We believe useful products should not go to waste. Bechedaw
              brings buyers and sellers together in one place, making the
              second-hand shopping experience more accessible and convenient.
            </p>
          </div>

          <div className="rounded-3xl bg-[#f7f7f0] p-8 sm:p-10">
            <div className="text-5xl font-bold text-[#1d5945]">01</div>
            <h3 className="mt-5 text-xl font-bold">Discover</h3>
            <p className="mt-2 leading-7 text-[#68766e]">
              Explore products across different categories and find items
              that match what you need.
            </p>

            <div className="my-7 border-t border-[#e1e5db]" />

            <div className="text-5xl font-bold text-[#1d5945]">02</div>
            <h3 className="mt-5 text-xl font-bold">Connect</h3>
            <p className="mt-2 leading-7 text-[#68766e]">
              Discover seller information and make informed purchasing
              decisions.
            </p>

            <div className="my-7 border-t border-[#e1e5db]" />

            <div className="text-5xl font-bold text-[#1d5945]">03</div>
            <h3 className="mt-5 text-xl font-bold">Give it another home</h3>
            <p className="mt-2 leading-7 text-[#68766e]">
              Help useful products find new owners instead of sitting unused.
            </p>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-6 py-20">
        <div className="max-w-2xl">
          <p className="text-sm font-bold uppercase tracking-[0.18em] text-[#d58b52]">
            What matters to us
          </p>

          <h2 className="mt-4 text-3xl font-bold">
            Built around a better marketplace experience.
          </h2>
        </div>

        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <article className="rounded-2xl border border-[#e6e8df] bg-white p-7">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#edf3ed] text-xl text-[#1d5945]">
              ✓
            </div>
            <h3 className="mt-5 text-xl font-bold">Trust</h3>
            <p className="mt-3 leading-7 text-[#68766e]">
              Seller applications and listing moderation help maintain a
              more reliable marketplace.
            </p>
          </article>

          <article className="rounded-2xl border border-[#e6e8df] bg-white p-7">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#edf3ed] text-xl text-[#1d5945]">
              ◇
            </div>
            <h3 className="mt-5 text-xl font-bold">Convenience</h3>
            <p className="mt-3 leading-7 text-[#68766e]">
              Search, categories and filters make discovering products
              easier.
            </p>
          </article>

          <article className="rounded-2xl border border-[#e6e8df] bg-white p-7">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#edf3ed] text-xl text-[#1d5945]">
              ↗
            </div>
            <h3 className="mt-5 text-xl font-bold">Community</h3>
            <p className="mt-3 leading-7 text-[#68766e]">
              Buyers and sellers come together to exchange products and
              share their experiences.
            </p>
          </article>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-6 pb-20">
        <div className="rounded-3xl bg-[#1d5945] px-7 py-12 text-center sm:px-12 sm:py-16">
          <h2 className="text-3xl font-bold text-white sm:text-4xl">
            Ready to find your next favourite?
          </h2>

          <p className="mx-auto mt-4 max-w-xl leading-7 text-white/80">
            Explore the marketplace or become part of the Bechedaw seller
            community.
          </p>

          <Link
            href="/listings"
            className="mt-8 inline-flex rounded-xl bg-white px-6 py-3 font-semibold !text-[#1d5945] transition hover:bg-[#f1f4ee]"
          >
            Start exploring
          </Link>
        </div>
      </section>

      <footer className="border-t border-[#e6e8df] bg-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-6 py-7 sm:flex-row sm:items-center sm:justify-between">
          <Link
            href="/"
            className="text-xl font-bold !text-[#1d5945]"
          >
            bechedaw<span className="text-[#d58b52]">.</span>
          </Link>

          <p className="text-sm text-[#68766e]">
            Give good things another home.
          </p>

          <p className="text-sm text-[#68766e]">
            © 2026 Bechedaw. All rights reserved.
          </p>
        </div>
      </footer>
    </main>
  );
}
