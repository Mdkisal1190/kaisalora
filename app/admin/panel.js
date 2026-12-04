"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function AdminPanel({ initialCreators, initialProducts, initialPublishedProducts, initialPlatformEarnings = [], initialManualPayments = [], stats }) {
  const [creators, setCreators] = useState(initialCreators);
  const [products, setProducts] = useState(initialProducts);
  const [publishedProducts, setPublishedProducts] = useState(initialPublishedProducts);
  const [manualPayments, setManualPayments] = useState(initialManualPayments);
  const [busyId, setBusyId] = useState("");
  const [message, setMessage] = useState("");
  const commissionByCurrency = initialPlatformEarnings.reduce((totals, item) => {
    const currency = (item.currency || "BDT").toUpperCase();
    totals[currency] = (totals[currency] || 0) + Number(item.platform_fee || 0);
    return totals;
  }, {});
  const formatCommission = (amount, currency) => new Intl.NumberFormat(undefined, { style: "currency", currency, maximumFractionDigits: 2 }).format(amount || 0);

  async function reviewCreator(id, status) {
    setBusyId(id); setMessage("");
    try {
      const { error } = await createClient().rpc("app_admin_review_creator", { p_user: id, p_status: status });
      if (error) throw error;
      setCreators(rows => rows.filter(row => row.id !== id));
      setMessage("Creator application " + status + ".");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not update creator application.");
    } finally { setBusyId(""); }
  }

  async function reviewProduct(id, status) {
    setBusyId(id); setMessage("");
    try {
      const client = createClient();
      const { error } = await client.from("products").update({
        status,
        published_at: status === "published" ? new Date().toISOString() : null,
        rejection_reason: status === "rejected" ? "Please review the product details and resubmit." : null
      }).eq("id", id);
      if (error) throw error;
      setProducts(rows => rows.filter(row => row.id !== id));
      setMessage("Product " + status + ".");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not update product.");
    } finally { setBusyId(""); }
  }

  async function reviewManualPayment(id, decision) {
    setBusyId(id); setMessage("");
    try {
      const { error } = await createClient().rpc("app_admin_review_manual_bkash_payment", {
        p_submission_id: id,
        p_decision: decision,
        p_note: decision === "rejected" ? "Please contact support if you believe this was incorrect." : null
      });
      if (error) throw error;
      setManualPayments(rows => rows.filter(row => row.id !== id));
      setMessage("Manual payment " + decision + ". " + (decision === "approved" ? "The buyer can now download the product." : "The buyer can submit a corrected transaction ID."));
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not review manual payment.");
    } finally { setBusyId(""); }
  }

  async function takeOffline(id) {
    setBusyId(id); setMessage("");
    try {
      const { error } = await createClient().from("products")
        .update({ status: "draft", published_at: null })
        .eq("id", id)
        .eq("status", "published");
      if (error) throw error;
      setPublishedProducts(rows => rows.filter(row => row.id !== id));
      setMessage("Product taken offline. It is no longer visible in Explore.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not take product offline.");
    } finally { setBusyId(""); }
  }

  return <section className="admin-content">
    {message && <p className="form-message" role="status">{message}</p>}
    {stats && <div className="admin-stats">{[["Users",stats.users],["Creators",stats.creators],["Products",stats.products],["Pending",stats.pending],["Published",stats.published],["Paid orders",stats.paid_orders]].map(([label,value])=><article className="admin-stat" key={label}><span>{label}</span><strong>{value ?? 0}</strong></article>)}</div>}
    <section className="admin-review-section" aria-label="Platform commission">
      <div className="section-heading"><div><div className="eyebrow">KAISALORA REVENUE</div><h2>Platform commission</h2><p className="muted">Recorded from verified paid orders. This is a ledger total, not a confirmed bank or bKash balance.</p></div></div>
      {Object.keys(commissionByCurrency).length ? <div className="admin-stats">{Object.entries(commissionByCurrency).sort(([a],[b])=>a.localeCompare(b)).map(([currency,amount])=><article className="admin-stat" key={currency}><span>{currency} commission recorded</span><strong>{formatCommission(amount,currency)}</strong></article>)}</div> : <div className="empty-state"><p>No verified paid-sale commission has been recorded yet.</p></div>}
    </section>
    <section className="admin-review-section"><div className="section-heading"><div><div className="eyebrow">CREATOR APPLICATIONS</div><h2>Waiting for approval</h2></div><span className="muted">{creators.length} pending</span></div>
      {!creators.length ? <div className="empty-state"><h3>No pending applications</h3><p>New creator applications will appear here.</p></div> : <div className="admin-review-list">{creators.map(row=><article className="admin-review-card" key={row.id}><div><h3>{row.store_name}</h3><p>{row.bio || "No introduction provided."}</p><span className="field-hint">User ID: {row.id}</span></div><div className="admin-actions"><button className="primary-button" disabled={!!busyId} onClick={()=>reviewCreator(row.id,"approved")}>{busyId===row.id?"Saving…":"Approve"}</button><button className="secondary-button" disabled={!!busyId} onClick={()=>reviewCreator(row.id,"rejected")}>Reject</button></div></article>)}</div>}
    </section>
    <section className="admin-review-section"><div className="section-heading"><div><div className="eyebrow">PRODUCT MODERATION</div><h2>Products to review</h2></div><span className="muted">{products.length} pending</span></div>
      {!products.length ? <div className="empty-state"><h3>No pending products</h3><p>Creator uploads will appear here before public listing.</p></div> : <div className="admin-review-list">{products.map(row=><article className="admin-review-card" key={row.id}><div><h3>{row.title}</h3><p>{row.description || "No description provided."}</p><strong>{row.currency || "USD"} {row.price}</strong>{row.file_name && <span className="field-hint">File: {row.file_name} · {Math.ceil((row.file_size || 0) / 1024)} KB</span>}{row.file_url && <a className="secondary-button admin-file-link" href={row.file_url} target="_blank" rel="noreferrer">Review private file</a>}<span className="field-hint">Seller: {row.seller_id}</span></div><div className="admin-actions"><button className="primary-button" disabled={!!busyId} onClick={()=>reviewProduct(row.id,"published")}>{busyId===row.id?"Saving…":"Publish"}</button><button className="secondary-button" disabled={!!busyId} onClick={()=>reviewProduct(row.id,"rejected")}>Reject</button></div></article>)}</div>}
    </section>
    <section className="admin-review-section"><div className="section-heading"><div><div className="eyebrow">LIVE CATALOGUE</div><h2>Published products</h2></div><span className="muted">{publishedProducts.length} shown</span></div>
      {!publishedProducts.length ? <div className="empty-state"><h3>No published products</h3><p>Approved products will appear here.</p></div> : <div className="admin-review-list">{publishedProducts.map(row=><article className="admin-review-card" key={row.id}><div><h3>{row.title}</h3><p>{row.description || "No description provided."}</p><strong>{row.currency || "USD"} {row.price}</strong></div><div className="admin-actions"><button className="secondary-button" disabled={!!busyId} onClick={()=>takeOffline(row.id)}>{busyId===row.id?"Saving…":"Take offline"}</button></div></article>)}</div>}
    </section>
    <section className="admin-review-section">
      <div className="section-heading"><div><div className="eyebrow">MANUAL PAYMENT REVIEW</div><h2>bKash transactions</h2><p className="muted">Approve only after independently confirming the payment in the authorized business account.</p></div><span className="muted">{manualPayments.length} awaiting review</span></div>
      {!manualPayments.length ? <div className="empty-state"><h3>No pending bKash payments</h3><p>Customer transaction submissions will appear here.</p></div> : <div className="admin-review-list">{manualPayments.map(row=><article className="admin-review-card" key={row.id}>
        <div><h3>{row.product_title}</h3><p>Amount: <strong>{row.currency} {row.amount}</strong></p><p>Transaction ID: <strong>{row.transaction_id}</strong></p><span className="field-hint">Order: {row.order_id} · Customer: {row.customer_id}</span><span className="field-hint">Submitted: {new Date(row.created_at).toLocaleString()}</span></div>
        <div className="admin-actions"><button className="primary-button" disabled={!!busyId} onClick={()=>reviewManualPayment(row.id,"approved")}>{busyId===row.id?"Saving…":"Verify & approve"}</button><button className="secondary-button" disabled={!!busyId} onClick={()=>reviewManualPayment(row.id,"rejected")}>Reject</button></div>
      </article>)}</div>}
    </section>
  </section>;
}
