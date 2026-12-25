
import Link from "next/link";
import AIAssistant from "@/components/ai-assistant";
import SiteHeader from "@/components/site-header";

const categories = [
  {
    name: "Electronics",
    mark: "✳",
    detail: "Devices ready for a second life",
  },
  {
    name: "Home & Living",
    mark: "⌂",
    detail: "Make room for something lovely",
  },
  {
    name: "Fashion",
    mark: "◈",
    detail: "Find your next favourite",
  },
  {
    name: "Books",
    mark: "▤",
    detail: "Good stories keep travelling",
  },
];

export default function HomePage() {
  return (
    <main>
      <SiteHeader />

      <section className="mx-auto grid max-w-7xl items-center gap-12 px-6 pb-20 pt-12 md:grid-cols-2 md:pt-20">
        <div>
          <p className="mb-5 inline-flex rounded-full bg-[#e7eee6] px-4 py-2 text-xs font-bold uppercase tracking-[0.18em] text-[#1d5945]">
            A marketplace with more meaning
          </p>

          <h1 className="max-w-xl text-5xl font-black leading-[1.08] tracking-tight md:text-7xl">
            Good things deserve{" "}
            <span className="text-[#1d5945]">another</span> home.
          </h1>

          <p className="mt-6 max-w-lg text-lg leading-8 text-[#68766e]">
            Buy and sell pre-loved finds in a community built around thoughtful
            choices and second chances.
          </p>

          <div className="mt-9 flex flex-wrap gap-3">
            <Link
              href="/listings"
              className="rounded-full bg-[#1d5945] px-7 py-4 text-sm font-bold !text-white"
            >
              Explore listings ↗
            </Link>

            <Link
              href="/register?mode=sell"
              className="rounded-full border border-[#cbd5ca] px-7 py-4 text-sm font-bold"
            >
              Start selling
            </Link>
          </div>

          <div className="mt-12 flex gap-8 border-t border-[#e1e5dc] pt-6 text-sm">
            <div>
              <strong className="block text-xl">Thoughtful</strong>
              <span className="text-[#68766e]">Finds, not landfill</span>
            </div>

            <div>
              <strong className="block text-xl">Community</strong>
              <span className="text-[#68766e]">People helping people</span>
            </div>
          </div>
        </div>

        <div className="relative min-h-[440px] overflow-hidden rounded-[2rem] bg-[#e7e9dc] p-7">
          <div className="absolute -right-10 -top-12 h-64 w-64 rounded-full bg-[#c5d3bd]" />
          <div className="absolute -bottom-20 -left-10 h-72 w-72 rounded-full bg-[#d9b895]" />

          <div className="relative grid min-h-[390px] grid-cols-2 gap-4">
            <div className="mt-12 flex flex-col justify-between rounded-[1.5rem] bg-[#f8f5eb] p-5 shadow-sm">
              <span className="text-5xl">📷</span>

              <div>
                <p className="text-xs uppercase tracking-widest text-[#68766e]">
                  Made to last
                </p>
                <p className="mt-1 text-xl font-bold">Little treasures</p>
              </div>
            </div>

            <div className="mb-12 flex flex-col justify-between rounded-[1.5rem] bg-[#1d5945] p-5 text-white shadow-sm">
              <span className="text-5xl">🪴</span>

              <div>
                <p className="text-xs uppercase tracking-widest text-[#c6d6ca]">
                  A fresh start
                </p>
                <p className="mt-1 text-xl font-bold">A better cycle</p>
              </div>
            </div>
          </div>

          <div className="absolute bottom-8 left-1/2 -translate-x-1/2 rounded-full border border-white/60 bg-white/85 px-5 py-3 text-xs font-bold tracking-wide shadow-lg">
            BUY MINDFULLY · SELL HAPPILY
          </div>
        </div>
      </section>

      <section className="bg-white py-20" id="about">
        <div className="mx-auto max-w-7xl px-6">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#b77743]">
            Explore the good stuff
          </p>

          <h2 className="mt-3 text-3xl font-black md:text-4xl">
            A little of everything.
          </h2>

          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {categories.map((category) => (
              <Link
                href="/listings"
                key={category.name}
                className="rounded-3xl border border-[#e8eae3] bg-[#fbfbf7] p-6 transition hover:-translate-y-1"
              >
                <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#e7eee6] text-3xl text-[#1d5945]">
                  {category.mark}
                </span>

                <h3 className="mt-7 text-xl font-extrabold">
                  {category.name}
                </h3>

                <p className="mt-2 text-sm text-[#68766e]">
                  {category.detail}
                </p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section
        className="mx-auto grid max-w-7xl gap-10 px-6 py-20 md:grid-cols-2"
        id="how"
      >
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#b77743]">
            Simple by design
          </p>

          <h2 className="mt-3 text-3xl font-black md:text-4xl">
            A better way to pass it on.
          </h2>

          <p className="mt-4 leading-7 text-[#68766e]">
            Find something useful, give your own things a new home, and keep
            good products in circulation.
          </p>
        </div>

        <AIAssistant />
      </section>

      <footer className="bg-[#183e32] py-10 text-white">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-4 px-6 sm:flex-row">
          <div>
            <p className="text-2xl font-black">bechedaw.</p>
            <p className="mt-2 text-sm text-[#c4d2c8]">
              Give good things another home.
            </p>
          </div>

          <p className="self-end text-xs text-[#c4d2c8]">
            © 2026 Bechedaw.
          </p>
        </div>
      </footer>
    </main>
  );
}
