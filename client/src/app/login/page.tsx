'use client';
import Link from "next/link";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";
export default function LoginPage() {
  const [email,setEmail]=useState(""); const [password,setPassword]=useState("");
  const [error,setError]=useState(""); const [busy,setBusy]=useState(false);
  async function submit(e:React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setError(""); setBusy(true);
    const result=await authClient.signIn.email({email,password,callbackURL:"/dashboard"});
    setBusy(false);
    if(result.error) setError(result.error.message??"Could not sign in");
    else window.location.href="/dashboard";
  }
  return <main className="grid min-h-screen place-items-center px-5"><form onSubmit={submit} className="w-full max-w-md rounded-3xl border border-[#e4e8df] bg-white p-8"><Link href="/" className="text-xl font-black text-[#1d5945]">bechedaw.</Link><h1 className="mt-8 text-3xl font-black">Welcome back</h1><p className="mt-2 text-sm text-[#68766e]">Sign in to your Bechedaw account.</p><label className="mt-7 block text-sm font-bold">Email<input required type="email" value={email} onChange={e=>setEmail(e.target.value)} className="mt-2 w-full rounded-xl border border-[#dfe5dc] p-3"/></label><label className="mt-4 block text-sm font-bold">Password<input required type="password" value={password} onChange={e=>setPassword(e.target.value)} className="mt-2 w-full rounded-xl border border-[#dfe5dc] p-3"/></label>{error&&<p className="mt-4 text-sm text-red-600">{error}</p>}<button disabled={busy} className="mt-6 w-full rounded-full bg-[#1d5945] py-3 font-bold text-white disabled:opacity-50">{busy?"Signing in...":"Log in"}</button><p className="mt-5 text-sm text-[#68766e]">New here? <Link href="/register" className="font-bold text-[#1d5945]">Create an account</Link></p></form></main>;
}
