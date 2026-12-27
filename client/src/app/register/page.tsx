
"use client";

import Link from "next/link";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";

export default function RegisterPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [mode, setMode] = useState<"buy" | "sell">("buy");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");

    if (
      password.length < 8 ||
      !/[A-Z]/.test(password) ||
      !/[a-z]/.test(password)
    ) {
      setError(
        "Use at least 8 characters, including uppercase and lowercase letters."
      );
      return;
    }

    setBusy(true);

    try {
      const result = await authClient.signUp.email({
        name,
        email,
        password,
        callbackURL: "/dashboard",
      });

      if (result.error) {
        setError(result.error.message ?? "Could not create account");
        return;
      }

      if (mode === "sell") {
        sessionStorage.setItem(
          "bechedaw-seller-application-needed",
          "true"
        );
      }

      window.location.href = "/dashboard";
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="grid min-h-screen place-items-center px-5 py-10">
      <form
        onSubmit={submit}
        className="w-full max-w-md rounded-3xl border border-[#e4e8df] bg-white p-8"
      >
        <Link href="/" className="text-xl font-black text-[#1d5945]">
          bechedaw.
        </Link>

        <h1 className="mt-8 text-3xl font-black">Join the community</h1>

        <p className="mt-2 text-sm text-[#68766e]">
          Create your account to get started.
        </p>

        <div className="mt-6 grid grid-cols-2 gap-3">
          <button
            type="button"
            disabled={busy}
            onClick={() => setMode("buy")}
            className={`rounded-2xl border p-4 text-left ${
              mode === "buy"
                ? "border-[#1d5945] bg-[#eef4ed]"
                : "border-[#dfe5dc]"
            }`}
          >
            <b>Buy</b>
            <span className="mt-1 block text-xs text-[#68766e]">
              Browse and purchase
            </span>
          </button>

          <button
            type="button"
            disabled={busy}
            onClick={() => setMode("sell")}
            className={`rounded-2xl border p-4 text-left ${
              mode === "sell"
                ? "border-[#1d5945] bg-[#eef4ed]"
                : "border-[#dfe5dc]"
            }`}
          >
            <b>Sell</b>
            <span className="mt-1 block text-xs text-[#68766e]">
              Apply for approval
            </span>
          </button>
        </div>

        <label className="mt-5 block text-sm font-bold">
          Full name
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="mt-2 w-full rounded-xl border border-[#dfe5dc] p-3"
          />
        </label>

        <label className="mt-4 block text-sm font-bold">
          Email
          <input
            required
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-2 w-full rounded-xl border border-[#dfe5dc] p-3"
          />
        </label>

        <label className="mt-4 block text-sm font-bold">
          Password
          <input
            required
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-2 w-full rounded-xl border border-[#dfe5dc] p-3"
          />
        </label>

        {mode === "sell" && (
          <p className="mt-3 rounded-xl bg-[#f1f4ee] p-3 text-xs leading-5 text-[#68766e]">
            Seller access requires an application and admin approval after
            registration.
          </p>
        )}

        {error && (
          <p role="alert" className="mt-4 text-sm text-red-600">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={busy}
          className="mt-6 w-full rounded-full bg-[#1d5945] py-3 font-bold text-white disabled:opacity-50"
        >
          {busy ? "Creating account..." : "Create account"}
        </button>

        <p className="mt-5 text-sm text-[#68766e]">
          Already registered?{" "}
          <Link href="/login" className="font-bold text-[#1d5945]">
            Log in
          </Link>
        </p>
      </form>
    </main>
  );
}
