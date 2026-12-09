"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function AdminPanel({ initialProducts, initialPublishedProducts, initialManualPayments = [], initialSettings = {}, initialOrders = [], initialUsers = [], stats }) {
  const [settings, setSettings] = useState({
    announcement_text: initialSettings.announcement_text || "",
    hero_title: initialSettings.hero_title || "Good ideas deserve to go further.",
    hero_description: initialSettings.hero_description || "Discover useful digital products and find tools for your next idea.",
    tagline: initialSettings.tagline || "Create. Discover. Sell.",
    support_email: initialSettings.support_email || "",
    whatsapp_number: initialSettings.whatsapp_number || "",
    site_name: initialSettings.site_name || "KAISALORA",
    logo_url: initialSettings.logo_url || "",
    primary_color: initialSettings.primary_color || "#111827",
    accent_color: initialSettings.accent_color || "#8B5CF6",
    default_currency: initialSettings.default_currency || "USD",
    bkash_number: initialSettings.bkash_number || "",
    nagad_number: initialSettings.nagad_number || "",
    payment_instructions: initialSettings.payment_instructions || "",
    ads_enabled: Boolean(initialSettings.ads_enabled),
    ads_provider: initialSettings.ads_provider || "none",
    ads_publisher_id: initialSettings.ads_publisher_id || "",
    ads_header_slot: initialSettings.ads_header_slot || "",
    ads_home_slot: initialSettings.ads_home_slot || "",
    ads_product_slot: initialSettings.ads_product_slot || "",
    footer_text: initialSettings.footer_text || ""
  });
  const [settingsBusy, setSettingsBusy] = useState(false);
  const [products, setProducts] = useState(initialProducts);
  const [publishedProducts, setPublishedProducts] = useState(initialPublishedProducts);
  const [manualPayments, setManualPayments] = useState(initialManualPayments);
  const [busyId, setBusyId] = useState("");
  const [message, setMessage] = useState("");
  function updateSetting(field, value) {
    setSettings(current => ({ ...current, [field]: value }));
  }

  async function saveSettings(event) {
    event.preventDefault();
    setSettingsBusy(true);
    setMessage("");
    try {
      const { error } = await createClient().from("site_settings")
        .update({ ...settings, updated_at: new Date().toISOString() })
        .eq("id", 1);
      if (error) throw error;
      setMessage("Website settings saved successfully.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not save website settings.");
    } finally {
      setSettingsBusy(false);
    }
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
      const { error } = await createClient().rpc("app_admin_review_manual_payment", {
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

  async function updatePublishedPrice(id, price, currency) {
    const parsedPrice = Number(price);
    if (!Number.isFinite(parsedPrice) || parsedPrice < 0) { setMessage("Enter a valid non-negative product price."); return; }
    setBusyId(id); setMessage("");
    try {
      const { error } = await createClient().from("products").update({ price: parsedPrice, currency }).eq("id", id).eq("status", "published");
      if (error) throw error;
      setPublishedProducts(rows => rows.map(row => row.id === id ? { ...row, price: parsedPrice, currency } : row));
      setMessage("Product price updated.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Could not update product price."); }
    finally { setBusyId(""); }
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
    <section className="admin-review-section admin-settings-section">
      <div className="section-heading"><div><div className="eyebrow">STOREFRONT CONTROL</div><h2>Website settings</h2><p className="muted">Edit the homepage text and customer contact details. Changes are saved to the live site settings.</p></div></div>
      <form className="admin-settings-form" onSubmit={saveSettings}>
        <label>Announcement bar <small>Leave empty to hide it.</small><input maxLength={240} value={settings.announcement_text} onChange={event=>updateSetting("announcement_text",event.target.value)} placeholder="Example: Welcome to KAISALORA" /></label>
        <label>Homepage headline <input required maxLength={100} value={settings.hero_title} onChange={event=>updateSetting("hero_title",event.target.value)} /></label>
        <label>Homepage description <textarea maxLength={300} rows={3} value={settings.hero_description} onChange={event=>updateSetting("hero_description",event.target.value)} /></label>
        <label>Tagline <input maxLength={100} value={settings.tagline} onChange={event=>updateSetting("tagline",event.target.value)} /></label>
        <label>Support email <input type="email" maxLength={254} value={settings.support_email} onChange={event=>updateSetting("support_email",event.target.value)} placeholder="support@example.com" /></label>
        <label>WhatsApp number <input maxLength={30} value={settings.whatsapp_number} onChange={event=>updateSetting("whatsapp_number",event.target.value)} placeholder="Country code + number" /></label>
        <label>Website name <input required maxLength={60} value={settings.site_name} onChange={event=>updateSetting("site_name",event.target.value)} /></label>
        <label>Logo image URL <input type="url" maxLength={500} value={settings.logo_url} onChange={event=>updateSetting("logo_url",event.target.value)} placeholder="https://example.com/logo.png" /></label>
        <label>Primary brand color <input type="color" value={settings.primary_color} onChange={event=>updateSetting("primary_color",event.target.value)} /></label>
        <label>Accent brand color <input type="color" value={settings.accent_color} onChange={event=>updateSetting("accent_color",event.target.value)} /></label>
        <label>Default currency <select value={settings.default_currency} onChange={event=>updateSetting("default_currency",event.target.value)}><option value="USD">USD</option><option value="BDT">BDT (৳)</option></select></label>
        <div className="eyebrow">PAYMENT SETTINGS</div>
        <label>bKash approved business/merchant receiving number <input maxLength={30} value={settings.bkash_number} onChange={event=>updateSetting("bkash_number",event.target.value)} placeholder="Enter receiving number" /></label>
        <label>Nagad approved business/merchant receiving number <input maxLength={30} value={settings.nagad_number} onChange={event=>updateSetting("nagad_number",event.target.value)} placeholder="Enter receiving number" /></label>
        <label>Payment instructions <textarea rows={3} maxLength={500} value={settings.payment_instructions} onChange={event=>updateSetting("payment_instructions",event.target.value)} placeholder="Explain how buyers should pay and submit their transaction ID." /></label>
        <div className="eyebrow">ADVERTISEMENT SETTINGS</div>
        <label><input type="checkbox" checked={settings.ads_enabled} onChange={event=>updateSetting("ads_enabled",event.target.checked)} /> Enable advertisement placements</label>
        <label>Ad provider <select value={settings.ads_provider} onChange={event=>updateSetting("ads_provider",event.target.value)}><option value="none">Not configured</option><option value="adsense">Google AdSense</option></select></label>
        <label>Publisher ID <input maxLength={80} value={settings.ads_publisher_id} onChange={event=>updateSetting("ads_publisher_id",event.target.value)} placeholder="pub-..." /></label>
        <label>Header ad slot ID <input maxLength={40} value={settings.ads_header_slot} onChange={event=>updateSetting("ads_header_slot",event.target.value)} /></label>
        <label>Homepage ad slot ID <input maxLength={40} value={settings.ads_home_slot} onChange={event=>updateSetting("ads_home_slot",event.target.value)} /></label>
        <label>Product page ad slot ID <input maxLength={40} value={settings.ads_product_slot} onChange={event=>updateSetting("ads_product_slot",event.target.value)} /></label>
        <label>Footer text <textarea rows={2} maxLength={300} value={settings.footer_text} onChange={event=>updateSetting("footer_text",event.target.value)} /></label>
        <p className="field-hint">Ad IDs are stored here. Ads will only display after the provider is approved and the placements are safely connected; do not paste unknown scripts or secret keys.</p>
        <button className="primary-button" type="submit" disabled>Settings editing is paused until the live key/value settings format is safely connected</button>
      </form>
    </section>
    {stats && <div className="admin-stats">{[["Users",stats.users],["Products",stats.products],["Pending",stats.pending],["Published",stats.published],["Paid orders",stats.paid_orders]].map(([label,value])=><article className="admin-stat" key={label}><span>{label}</span><strong>{value ?? 0}</strong></article>)}</div>}
    <section className="admin-review-section"><div className="section-heading"><div><div className="eyebrow">PRODUCT MODERATION</div><h2>Products to review</h2></div><span className="muted">{products.length} pending</span></div>
      {!products.length ? <div className="empty-state"><h3>No pending products</h3><p>Creator uploads will appear here before public listing.</p></div> : <div className="admin-review-list">{products.map(row=><article className="admin-review-card" key={row.id}><div><h3>{row.title}</h3><p>{row.description || "No description provided."}</p><strong>{row.currency || "USD"} {row.price}</strong>{row.file_name && <span className="field-hint">File: {row.file_name} · {Math.ceil((row.file_size || 0) / 1024)} KB</span>}{row.file_url && <a className="secondary-button admin-file-link" href={row.file_url} target="_blank" rel="noreferrer">Review private file</a>}<span className="field-hint">Seller: {row.owner_id}</span></div><div className="admin-actions"><button className="primary-button" disabled={!!busyId} onClick={()=>reviewProduct(row.id,"published")}>{busyId===row.id?"Saving…":"Publish"}</button><button className="secondary-button" disabled={!!busyId} onClick={()=>reviewProduct(row.id,"rejected")}>Reject</button></div></article>)}</div>}
    </section>
    <section className="admin-review-section"><div className="section-heading"><div><div className="eyebrow">LIVE CATALOGUE</div><h2>Published products</h2></div><span className="muted">{publishedProducts.length} shown</span></div>
      {!publishedProducts.length ? <div className="empty-state"><h3>No published products</h3><p>Approved products will appear here.</p></div> : <div className="admin-review-list">{publishedProducts.map(row=><article className="admin-review-card" key={row.id}><div><h3>{row.title}</h3><p>{row.description || "No description provided."}</p><strong>{row.currency || "USD"} {row.price}</strong><div className="admin-actions"><input aria-label={"New price for " + row.title} type="number" min="0" step="0.01" defaultValue={row.price} id={"price-" + row.id} /><select aria-label={"Currency for " + row.title} defaultValue={row.currency || "USD"} id={"currency-" + row.id}><option value="USD">USD</option><option value="BDT">BDT</option></select><button className="primary-button" disabled={!!busyId} onClick={()=>{const price=document.getElementById("price-" + row.id)?.value;const currency=document.getElementById("currency-" + row.id)?.value || "USD";updatePublishedPrice(row.id,price,currency);}}>Save price</button></div></div><div className="admin-actions"><button className="secondary-button" disabled={!!busyId} onClick={()=>takeOffline(row.id)}>{busyId===row.id?"Saving…":"Take offline"}</button></div></article>)}</div>}
    </section>
    <section className="admin-review-section">
      <div className="section-heading"><div><div className="eyebrow">MANUAL PAYMENT REVIEW</div><h2>bKash &amp; Nagad transactions</h2><p className="muted">Approve only after independently confirming the payment in the authorized business account.</p></div><span className="muted">{manualPayments.length} awaiting review</span></div>
      {!manualPayments.length ? <div className="empty-state"><h3>No pending bKash payments</h3><p>Customer transaction submissions will appear here.</p></div> : <div className="admin-review-list">{manualPayments.map(row=><article className="admin-review-card" key={row.id}>
        <div><h3>{row.product_title}</h3><p>Amount: <strong>{row.currency} {row.amount}</strong></p><p>Method: <strong>{row.payment_method === "nagad" ? "Nagad" : "bKash"}</strong></p><p>Transaction ID: <strong>{row.transaction_id}</strong></p><span className="field-hint">Order: {row.order_id} · Customer: {row.customer_id}</span><span className="field-hint">Submitted: {new Date(row.created_at).toLocaleString()}</span></div>
        <div className="admin-actions"><button className="primary-button" disabled={!!busyId} onClick={()=>reviewManualPayment(row.id,"approved")}>{busyId===row.id?"Saving…":"Verify & approve"}</button><button className="secondary-button" disabled={!!busyId} onClick={()=>reviewManualPayment(row.id,"rejected")}>Reject</button></div>
      </article>)}</div>}
    </section>
    <section className="admin-review-section">
      <div className="section-heading"><div><div className="eyebrow">CUSTOMER ORDERS</div><h2>Recent orders</h2><p className="muted">Payment status and order history. Pending payments are only marked paid after verified provider confirmation or manual review.</p></div><span className="muted">{initialOrders.length} shown</span></div>
      {!initialOrders.length ? <div className="empty-state"><h3>No orders yet</h3><p>Customer purchases will appear here.</p></div> : <div className="admin-review-list">{initialOrders.map(order=><article className="admin-review-card" key={order.id}><div><h3>{order.currency} {Number(order.total || 0).toLocaleString("en-BD", { maximumFractionDigits: 2 })}</h3><p>Status: <strong>{order.status}</strong> · Provider: {order.payment_provider || "Not set"}</p><span className="field-hint">Order: {order.id} · Customer: {order.user_id}</span><span className="field-hint">Created: {new Date(order.created_at).toLocaleString()}</span>{order.paid_at ? <span className="field-hint">Paid: {new Date(order.paid_at).toLocaleString()}</span> : null}</div></article>)}</div>}
    </section>
    <section className="admin-review-section">
      <div className="section-heading"><div><div className="eyebrow">USER DIRECTORY</div><h2>Recent user accounts</h2><p className="muted">Account overview. Privileged roles are protected from casual edits to prevent accidental admin lockout.</p></div><span className="muted">{initialUsers.length} shown</span></div>
      {!initialUsers.length ? <div className="empty-state"><h3>No user profiles yet</h3><p>Registered accounts will appear here.</p></div> : <div className="admin-review-list">{initialUsers.map(account=><article className="admin-review-card" key={account.id}><div><h3>{account.display_name || "KAISALORA user"}</h3><p>Role: <strong>{account.role || "customer"}</strong></p><span className="field-hint">User ID: {account.id}</span><span className="field-hint">Joined: {new Date(account.created_at).toLocaleDateString()}</span></div></article>)}</div>}
    </section>
  </section>;
}
