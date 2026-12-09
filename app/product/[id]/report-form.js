"use client";

import { useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

const reasons = [
  ["misleading", "Misleading or inaccurate listing"],
  ["copyright", "Copyright or ownership concern"],
  ["unsafe", "Unsafe file or suspicious content"],
  ["spam", "Spam or duplicate listing"],
  ["other", "Other concern"],
];

export default function ProductReportForm({ productId, productTitle, signedIn }) {
  const [reason, setReason] = useState("misleading");
  const [details, setDetails] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);

  async function submit(event) {
    event.preventDefault();
    if (busy || submitted) return;
    const cleanDetails = details.trim();
    if (cleanDetails.length < 10) {
      setMessage("Please explain the concern in at least 10 characters.");
      return;
    }
    setBusy(true);
    setMessage("");
    try {
      const supabase = createClient();
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError) throw authError;
      if (!user) throw new Error("Please sign in again before sending a report.");
      const { error } = await supabase.from("product_reports").insert({
        product_id: productId,
        reporter_id: user.id,
        reason,
        details: cleanDetails,
      });
      if (error?.code === "23505") {
        setSubmitted(true);
        setMessage("You already have an open report for this product. Our review team can see it.");
        return;
      }
      if (error) throw error;
      setSubmitted(true);
      setMessage("Report submitted privately. Thank you for helping keep KAISALORA trustworthy.");
      setDetails("");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Your report could not be submitted. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="product-report-panel" aria-labelledby="product-report-heading">
      <div className="eyebrow">BUYER TRUST</div>
      <h2 id="product-report-heading">Report a concern</h2>
      <p>If this listing appears misleading, copied, unsafe or otherwise concerning, send a private report. A report is an allegation, not a finding.</p>
      {!signedIn ? (
        <Link className="secondary-button" href={"/login?next=" + encodeURIComponent("/product/" + productId)}>Sign in to report this product</Link>
      ) : submitted ? (
        <p className="form-message" role="status">{message}</p>
      ) : (
        <form onSubmit={submit} className="product-report-form">
          <label>What is the concern?
            <select value={reason} onChange={event => setReason(event.target.value)}>
              {reasons.map(([value, label]) => <option value={value} key={value}>{label}</option>)}
            </select>
          </label>
          <label>What should our review team know?
            <textarea value={details} onChange={event => setDetails(event.target.value)} rows={4} minLength={10} maxLength={2000} required placeholder="Describe the specific issue. Do not include passwords, payment details or unrelated private information." />
          </label>
          <button className="secondary-button" type="submit" disabled={busy}>{busy ? "Sending report…" : "Submit private report"}</button>
          {message && <p className="form-message" role="status">{message}</p>}
        </form>
      )}
      <small>Reports are visible only to you and authorized KAISALORA administrators.</small>
    </section>
  );
}
