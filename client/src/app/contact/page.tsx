
"use client";

import { useState } from "react";
import SiteHeader from "@/components/site-header";

export default function ContactPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [notice, setNotice] = useState("");

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!name.trim() || !email.trim() || !subject.trim() || !message.trim()) {
      setNotice("Please complete every field.");
      return;
    }

    setNotice(
      "Thanks for reaching out! Our contact messaging service is not connected yet, so your message has not been sent."
    );
  }

  return (
    <main className="min-h-screen bg-[#f7f7f0] text-[#17251f]">
      <SiteHeader />

      <section className="mx-auto grid max-w-6xl gap-12 px-6 py-16 lg:grid-cols-2">
        <div className="pt-4">
          <p className="text-sm font-bold uppercase tracking-[0.18em] text-[#d58b52]">
            Get in touch
          </p>

          <h1 className="mt-5 text-4xl font-bold leading-tight sm:text-5xl">
            We&apos;d love to hear
            <span className="text-[#1d5945]"> from you.</span>
          </h1>

          <p className="mt-6 max-w-lg leading-8 text-[#68766e]">
            Have a question about buying, selling or using Bechedaw?
            Share your message using the form. Our support messaging
            service is not connected yet.
          </p>

          <div className="mt-10 rounded-2xl border border-[#e6e8df] bg-white p-6">
            <p className="text-sm font-bold uppercase tracking-widest text-[#b77743]">
              Bechedaw support
            </p>
            <h2 className="mt-3 text-xl font-bold">
              Questions about the marketplace?
            </h2>
            <p className="mt-2 text-sm leading-7 text-[#68766e]">
              You can explore available products, visit your dashboard
              and review marketplace information while support messaging
              is being set up.
            </p>
          </div>
        </div>

        <div className="rounded-3xl border border-[#e6e8df] bg-white p-7 shadow-sm sm:p-9">
          <h2 className="text-2xl font-bold">Send us a message</h2>
          <p className="mt-2 text-sm text-[#68766e]">
            Fill in the details below.
          </p>

          <form onSubmit={handleSubmit} className="mt-8 space-y-5">
            <div>
              <label htmlFor="name" className="mb-2 block text-sm font-semibold">
                Your name
              </label>
              <input
                id="name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Enter your name"
                className="w-full rounded-xl border border-[#dfe5dc] px-4 py-3 outline-none transition focus:border-[#1d5945]"
                required
              />
            </div>

            <div>
              <label htmlFor="email" className="mb-2 block text-sm font-semibold">
                Email address
              </label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-[#dfe5dc] px-4 py-3 outline-none transition focus:border-[#1d5945]"
                required
              />
            </div>

            <div>
              <label htmlFor="subject" className="mb-2 block text-sm font-semibold">
                Subject
              </label>
              <input
                id="subject"
                value={subject}
                onChange={(event) => setSubject(event.target.value)}
                placeholder="What is this about?"
                className="w-full rounded-xl border border-[#dfe5dc] px-4 py-3 outline-none transition focus:border-[#1d5945]"
                required
              />
            </div>

            <div>
              <label htmlFor="message" className="mb-2 block text-sm font-semibold">
                Message
              </label>
              <textarea
                id="message"
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                placeholder="Write your message..."
                rows={5}
                className="w-full resize-y rounded-xl border border-[#dfe5dc] px-4 py-3 outline-none transition focus:border-[#1d5945]"
                required
              />
            </div>

            <button
              type="submit"
              className="w-full rounded-xl bg-[#1d5945] px-6 py-3.5 font-semibold !text-white transition hover:bg-[#164735]"
            >
              Submit message
            </button>

            {notice && (
              <p
                role="status"
                className="rounded-xl bg-[#f7f7f0] p-4 text-sm leading-6 text-[#68766e]"
              >
                {notice}
              </p>
            )}
          </form>
        </div>
      </section>

      <footer className="border-t border-[#e6e8df] bg-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-6 py-7 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xl font-bold text-[#1d5945]">
            bechedaw<span className="text-[#d58b52]">.</span>
          </p>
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
