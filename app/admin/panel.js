"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function AdminPanel({ initialProducts = [], initialPublishedProducts = [], initialOrders = [], initialUsers = [] }) {
  const [products, setProducts] = useState(initialProducts);
  const [publishedProducts, setPublishedProducts] = useState(initialPublishedProducts);
  const [busyId, setBusyId] = useState("");
  const [message, setMessage] = useState("");

  async function reviewProduct(id, status) {
    setBusyId(id);
    setMessage("");
    try {
      const { error } = await createClient().from("products").update({
        status,
        published_at: status === "published" ? new Date().toISOString() : null,
      }).eq("id", id);
      if (error) throw error;
      setProducts(rows => rows.filter(row => row.id !== id));
      setMessage("Product " + status + ".");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not update product.");
    } finally {
      setBusyId("");
    }
  }

  async function updatePublishedPrice(id, price, currency) {
    const parsedPrice = Number(price);
    if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
      setMessage("Enter a valid non-negative product price.");
      return;
    }
    setBusyId(id);
    setMessage("");
    try {
      const { error } = await createClient().from("products")
        .update({ price: parsedPrice, currency })
        .eq("id", id)
        .eq("status", "published");
      if (error) throw error;
      setPublishedProducts(rows => rows.map(row => row.id === id ? { ...row, price: parsedPrice, currency } : row));
      setMessage("Product price updated.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not update product price.");
    } finally {
      setBusyId("");
    }
  }

  async function takeOffline(id) {
    setBusyId(id);
    setMessage("");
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
    } finally {
      setBusyId("");
    }
  }

  return <section className="admin-content">
    {message && <p className="form-message" role="status">{message}</p>}
    <section className="admin-review-section admin-settings-section">
      <div className="section-heading">
        <div>
          <div className="eyebrow">STOREFRONT CONTROL</div>
          <h2>Website settings</h2>
          <p className="muted">Editing is paused. The live settings are stored as a key/value JSON record, while the previous editor expects an older database format. No settings are being changed from this screen.</p>
        </div>
      </div>
    </section>

    <section className="admin-review-section">
      <div className="section-heading"><div><div className="eyebrow">PRODUCT MODERATION</div><h2>Products to review</h2></div><span className="muted">{products.length} pending</span></div>
      {!products.length
        ? <div className="empty-state"><h3>No pending products</h3><p>Creator submissions are currently closed.</p></div>
        : <div className="admin-review-list">{products.map(row => <article className="admin-review-card" key={row.id}>
          <div>
            <h3>{row.title}</h3>
            <p>{row.description || "No description provided."}</p>
            <strong>{row.currency || "BDT"} {row.price}</strong>
            {row.file_name && <span className="field-hint">File: {row.file_name} · {Math.ceil((row.file_size || 0) / 1024)} KB</span>}
            {row.file_url && <a className="secondary-button admin-file-link" href={row.file_url} target="_blank" rel="noreferrer">Review private file</a>}
            <span className="field-hint">Owner: {row.owner_id}</span>
          </div>
          <div className="admin-actions">
            <button className="primary-button" disabled={!!busyId} onClick={() => reviewProduct(row.id, "published")}>{busyId === row.id ? "Saving…" : "Publish"}</button>
            <button className="secondary-button" disabled={!!busyId} onClick={() => reviewProduct(row.id, "rejected")}>Reject</button>
          </div>
        </article>)}</div>}
    </section>

    <section className="admin-review-section">
      <div className="section-heading"><div><div className="eyebrow">LIVE CATALOGUE</div><h2>Published products</h2></div><span className="muted">{publishedProducts.length} shown</span></div>
      {!publishedProducts.length
        ? <div className="empty-state"><h3>No published products</h3><p>Approved products will appear here.</p></div>
        : <div className="admin-review-list">{publishedProducts.map(row => <article className="admin-review-card" key={row.id}>
          <div>
            <h3>{row.title}</h3>
            <p>{row.description || "No description provided."}</p>
            <strong>{row.currency || "BDT"} {row.price}</strong>
            <div className="admin-actions">
              <input aria-label={"New price for " + row.title} type="number" min="0" step="0.01" defaultValue={row.price} id={"price-" + row.id} />
              <select aria-label={"Currency for " + row.title} defaultValue={row.currency || "BDT"} id={"currency-" + row.id}>
                <option value="BDT">BDT</option><option value="USD">USD</option>
              </select>
              <button className="primary-button" disabled={!!busyId} onClick={() => {
                const price = document.getElementById("price-" + row.id)?.value;
                const currency = document.getElementById("currency-" + row.id)?.value || "BDT";
                updatePublishedPrice(row.id, price, currency);
              }}>Save price</button>
            </div>
          </div>
          <div className="admin-actions"><button className="secondary-button" disabled={!!busyId} onClick={() => takeOffline(row.id)}>{busyId === row.id ? "Saving…" : "Take offline"}</button></div>
        </article>)}</div>}
    </section>

    <section className="admin-review-section">
      <div className="section-heading"><div><div className="eyebrow">CUSTOMER ORDERS</div><h2>Recent orders</h2><p className="muted">Order records use the live order status. Checkout remains disabled until payment processing is approved and tested.</p></div><span className="muted">{initialOrders.length} shown</span></div>
      {!initialOrders.length
        ? <div className="empty-state"><h3>No orders yet</h3><p>Customer order records will appear here.</p></div>
        : <div className="admin-review-list">{initialOrders.map(order => <article className="admin-review-card" key={order.id}>
          <div>
            <h3>{order.currency || "BDT"} {Number(order.total || 0).toLocaleString("en-BD", { maximumFractionDigits: 2 })}</h3>
            <p>Status: <strong>{order.status}</strong></p>
            <span className="field-hint">Order: {order.id} · Customer: {order.user_id}</span>
            <span className="field-hint">Created: {new Date(order.created_at).toLocaleString()}</span>
          </div>
        </article>)}</div>}
    </section>

    <section className="admin-review-section">
      <div className="section-heading"><div><div className="eyebrow">USER DIRECTORY</div><h2>Recent user accounts</h2><p className="muted">Account overview. Privileged roles are protected from casual edits to prevent accidental admin lockout.</p></div><span className="muted">{initialUsers.length} shown</span></div>
      {!initialUsers.length
        ? <div className="empty-state"><h3>No user profiles yet</h3><p>Registered accounts will appear here.</p></div>
        : <div className="admin-review-list">{initialUsers.map(account => <article className="admin-review-card" key={account.id}>
          <div>
            <h3>{account.display_name || "KAISALORA user"}</h3>
            <p>Role: <strong>{account.role || "customer"}</strong></p>
            <span className="field-hint">User ID: {account.id}</span>
            <span className="field-hint">Joined: {new Date(account.created_at).toLocaleDateString()}</span>
          </div>
        </article>)}</div>}
    </section>
  </section>;
}
