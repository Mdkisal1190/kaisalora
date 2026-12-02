"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/env";

export default function AuthForm({ mode = "login" }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const signup = mode === "signup";

  async function submit(event) {
    event.preventDefault();
    setMessage("");
    if (!isSupabaseConfigured) {
      setMessage("Sign-in is not configured yet. Please try again later.");
      return;
    }
    setBusy(true);
    const supabase = createClient();
    let result;
    try {
      result = signup
        ? await supabase.auth.signUp({
            email,
            password,
            options: { data: { display_name: displayName.trim() } },
          })
        : await supabase.auth.signInWithPassword({ email, password });
    } catch (error) {
      setBusy(false);
      setMessage(error instanceof Error ? error.message : "Something went wrong. Please try again.");
      return;
    }
    setBusy(false);
    if (result.error) {
      setMessage(result.error.message);
      return;
    }
    if (signup && !result.data.session) {
      setMessage("Account created. Check your email to confirm your account, then sign in.");
      return;
    }
    const requestedPath = new URLSearchParams(window.location.search).get("next");
    const destination =
      requestedPath && requestedPath.startsWith("/") && !requestedPath.startsWith("//")
        ? requestedPath
        : "/dashboard";
    router.push(destination);
    router.refresh();
  }

  return (
    <main className="auth-shell">
      <section className="auth-card">
        <Link className="logo" href="/">KAISALORA<span>.</span></Link>
        <div className="eyebrow">{signup ? "JOIN THE MARKETPLACE" : "WELCOME BACK"}</div>
        <h1>{signup ? "Create your account" : "Sign in"}</h1>
        <p className="auth-copy">{signup ? "Start discovering useful digital products." : "Continue to your KAISALORA account."}</p>
        <form onSubmit={submit} className="auth-form">
          {signup && <label>Your name<input value={displayName} onChange={e=>setDisplayName(e.target.value)} required maxLength={80} autoComplete="name" /></label>}
          <label>Email address<input type="email" value={email} onChange={e=>setEmail(e.target.value)} required autoComplete="email" /></label>
          <label>Password<input type="password" value={password} onChange={e=>setPassword(e.target.value)} required minLength={6} autoComplete={signup ? "new-password" : "current-password"} /></label>
          <button className="primary-button auth-submit" disabled={busy}>{busy ? "Please wait…" : signup ? "Create account" : "Sign in"}</button>
        </form>
        {message && <p className="form-message" role="status">{message}</p>}
        <p className="auth-switch">{signup ? "Already have an account? " : "New to KAISALORA? "}<Link href={signup ? "/login" : "/signup"}>{signup ? "Sign in" : "Create account"}</Link></p>
        <Link className="back-link" href="/">← Back to home</Link>
      </section>
    </main>
  );
}
