"use client";

import { useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/env";

export const metadata = { title: "Sell on KAISALORA" };

export default function SellPage() {
  const [store, setStore] = useState("");
  const [bio, setBio] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function apply(event) {
    event.preventDefault();
    setMessage("");
    if (!isSupabaseConfigured) { setMessage("Marketplace setup is not complete yet."); return; }
    setBusy(true);
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setBusy(false); window.location.href = "/login"; return; }
    const { error } = await supabase.rpc("app_become_creator", { p_store_name: store, p_bio: bio || null });
    setBusy(false);
    setMessage(error ? error.message : "Your creator application has been submitted for review.");
  }

  return <main className="page-shell"><header className="site-header"><Link className="logo" href="/">KAISALORA<span>.</span></Link><nav><Link href="/explore">Explore</Link><Link href="/">Home</Link></nav><Link className="login-button" href="/login">Sign in</Link></header><section className="page-intro"><div className="eyebrow">CREATE. DISCOVER. SELL.</div><h1>Sell on KAISALORA</h1><p>Apply to become a creator. Applications are reviewed before selling access is granted.</p></section><section className="apply-card"><h2>Creator application</h2><form className="auth-form" onSubmit={apply}><label>Store name<input value={store} onChange={e=>setStore(e.target.value)} required minLength={2} maxLength={80} placeholder="Your digital store" /></label><label>Short introduction<textarea value={bio} onChange={e=>setBio(e.target.value)} maxLength={1000} rows={4} placeholder="What kind of digital products will you create?" /></label><button className="primary-button auth-submit" disabled={busy}>{busy ? "Submitting…" : "Submit application"}</button></form>{message && <p className="form-message" role="status">{message}</p>}<p className="auth-switch">You need an account first. <Link href="/signup">Create one here</Link>.</p></section></main>;
}
