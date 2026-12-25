'use client';
import { useState } from "react";
import { api } from "@/lib/api";
type Message = { role: "user" | "model"; text: string };
export default function AIAssistant() {
  const [messages,setMessages] = useState<Message[]>([{role:"model",text:"Hi! I can help you explore Bechedaw. Tell me what you're looking for."}]);
  const [value,setValue] = useState(""); const [busy,setBusy] = useState(false);
  async function send() {
    const message = value.trim(); if (!message || busy) return;
    const next = [...messages,{role:"user" as const,text:message}]; setMessages(next); setValue(""); setBusy(true);
    try { const result = await api<{reply:string}>("/ai/chat",{method:"POST",body:JSON.stringify({message,history:messages.slice(-8)})}); setMessages([...next,{role:"model",text:result.reply}]); }
    catch(e) { setMessages([...next,{role:"model",text:e instanceof Error ? e.message : "Assistant unavailable"}]); }
    finally { setBusy(false); }
  }
  return <section className="rounded-3xl border border-[#e4e8df] bg-white p-5"><div className="mb-4"><p className="text-xs font-bold uppercase tracking-widest text-[#b77743]">Bechedaw assistant</p><h2 className="mt-1 text-xl font-black">Need a hand finding something?</h2></div><div className="mb-4 max-h-64 space-y-3 overflow-y-auto">{messages.map((m,i)=><div key={i} className={`max-w-[90%] rounded-2xl px-4 py-3 text-sm leading-6 ${m.role==="user"?"ml-auto bg-[#1d5945] text-white":"bg-[#f1f4ee] text-[#26382f]"}`}>{m.text}</div>)}</div><form onSubmit={e=>{e.preventDefault();void send();}} className="flex gap-2"><input value={value} onChange={e=>setValue(e.target.value)} placeholder="I'm looking for..." className="min-w-0 flex-1 rounded-full border border-[#dfe5dc] px-4 py-3 text-sm outline-none focus:border-[#1d5945]"/><button disabled={busy} className="rounded-full bg-[#1d5945] px-5 text-sm font-bold text-white disabled:opacity-50">{busy?"...":"Send"}</button></form></section>;
}
