"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

const MAX_PRODUCT_SIZE = 50 * 1024 * 1024;
const MAX_COVER_SIZE = 5 * 1024 * 1024;
const FILE_MIME_BY_EXTENSION = {
  pdf: "application/pdf", zip: "application/zip", csv: "text/csv", txt: "text/plain",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  doc: "application/msword", xls: "application/vnd.ms-excel", ppt: "application/vnd.ms-powerpoint",
  png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", webp: "image/webp", gif: "image/gif"
};
const ALLOWED_FILE_TYPES = new Set(Object.values(FILE_MIME_BY_EXTENSION));
const COVER_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

function safeMimeType(file) {
  const extension = file.name.split(".").pop()?.toLowerCase() || "";
  return file.type && ALLOWED_FILE_TYPES.has(file.type) ? file.type : FILE_MIME_BY_EXTENSION[extension] || "";
}
function safeSlug(value) {
  const base = value.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 54) || "digital-product";
  return base + "-" + crypto.randomUUID().slice(0, 8);
}
function safeFileName(value) {
  return value.normalize("NFKD").replace(/[^a-zA-Z0-9._-]+/g, "-").slice(-100) || "download";
}

export default function AdminPanel({ initialProducts = [], initialPublishedProducts = [], initialOrders = [], initialUsers = [], categories = [] }) {
  const [products, setProducts] = useState(initialProducts);
  const [publishedProducts, setPublishedProducts] = useState(initialPublishedProducts);
  const [busyId, setBusyId] = useState("");
  const [message, setMessage] = useState("");
  const [newTitle, setNewTitle] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [newCategory, setNewCategory] = useState(categories[0]?.id || "");
  const [newPrice, setNewPrice] = useState("0");
  const [newCurrency, setNewCurrency] = useState("BDT");
  const [newFile, setNewFile] = useState(null);
  const [newCover, setNewCover] = useState(null);

  async function createOwnProduct(event) {
    event.preventDefault();
    if (busyId) return;
    setMessage("");
    if (newTitle.trim().length < 3) { setMessage("Product title must contain at least 3 characters."); return; }
    if (!categories.length || !newCategory) { setMessage("Add an active category before publishing products."); return; }
    if (!newFile) { setMessage("Choose the digital product file."); return; }
    if (newFile.size > MAX_PRODUCT_SIZE) { setMessage("Product file must be 50 MB or smaller."); return; }
    const mimeType = safeMimeType(newFile);
    if (!mimeType) { setMessage("Allowed files: PDF, ZIP, CSV, TXT, Word, Excel, PowerPoint and common images."); return; }
    if (newCover && (!COVER_TYPES.has(newCover.type) || newCover.size > MAX_COVER_SIZE)) { setMessage("Cover must be JPG, PNG or WEBP and 5 MB or smaller."); return; }
    const amount = Number(newPrice);
    if (!Number.isFinite(amount) || amount < 0) { setMessage("Enter a valid non-negative price."); return; }

    setBusyId("new-product");
    const supabase = createClient();
    let productId = null;
    let productPath = null;
    let coverPath = null;
    let coverUrl = null;
    let metadataCreated = false;
    try {
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError) throw authError;
      if (!user) { window.location.href = "/login?next=/admin"; return; }

      const { data: product, error: productError } = await supabase.from("products").insert({
        seller_id: user.id,
        category_id: newCategory,
        title: newTitle.trim(),
        slug: safeSlug(newTitle.trim()),
        short_description: newDescription.trim().slice(0, 240) || null,
        description: newDescription.trim() || null,
        price: amount,
        currency: newCurrency,
        status: "draft"
      }).select("id,title,description,price,currency,created_at").single();
      if (productError) throw productError;
      productId = product.id;

      if (newCover) {
        const ext = newCover.type === "image/png" ? "png" : newCover.type === "image/webp" ? "webp" : "jpg";
        coverPath = user.id + "/" + productId + "/" + crypto.randomUUID() + "." + ext;
        const { error } = await supabase.storage.from("product-media").upload(coverPath, newCover, {
          upsert: false, contentType: newCover.type, cacheControl: "31536000"
        });
        if (error) throw error;
        coverUrl = supabase.storage.from("product-media").getPublicUrl(coverPath).data.publicUrl;
      }

      const safeName = safeFileName(newFile.name);
      productPath = productId + "/" + crypto.randomUUID() + "-" + safeName;
      const { error: uploadError } = await supabase.storage.from("digital-products").upload(productPath, newFile, {
        upsert: false, contentType: mimeType
      });
      if (uploadError) throw uploadError;

      const { error: fileError } = await supabase.from("product_files").insert({
        product_id: productId,
        storage_path: productPath,
        file_name: newFile.name.slice(0, 255),
        file_size: newFile.size,
        mime_type: mimeType
      });
      if (fileError) throw fileError;
      metadataCreated = true;

      const publishedAt = new Date().toISOString();
      const { error: publishError } = await supabase.from("products").update({
        thumbnail_url: coverUrl,
        status: "published",
        published_at: publishedAt
      }).eq("id", productId);
      if (publishError) throw publishError;

      setPublishedProducts(rows => [{ ...product, thumbnail_url: coverUrl, published_at: publishedAt }, ...rows].slice(0, 30));
      setNewTitle("");
      setNewDescription("");
      setNewPrice("0");
      setNewFile(null);
      setNewCover(null);
      const fileInput = document.getElementById("admin-product-file");
      const coverInput = document.getElementById("admin-product-cover");
      if (fileInput) fileInput.value = "";
      if (coverInput) coverInput.value = "";
      setMessage("Your product is published in the KAISALORA catalogue.");
    } catch (error) {
      if (productId) {
        if (metadataCreated) await supabase.from("product_files").delete().eq("product_id", productId);
        if (productPath) await supabase.storage.from("digital-products").remove([productPath]);
        if (coverPath) await supabase.storage.from("product-media").remove([coverPath]);
        await supabase.from("products").delete().eq("id", productId);
      }
      setMessage(error instanceof Error ? error.message : "Product could not be published. Please try again.");
    } finally {
      setBusyId("");
    }
  }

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
    <section className="admin-review-section">
      <div className="section-heading"><div><div className="eyebrow">OWNER CATALOGUE</div><h2>Publish your own product</h2><p className="muted">Upload a digital file and optional cover. Only administrators can use this form. The file stays in private storage.</p></div></div>
      <form className="admin-product-create" onSubmit={createOwnProduct}>
        <label>Product title<input value={newTitle} onChange={event => setNewTitle(event.target.value)} minLength={3} maxLength={120} required placeholder="Example: Small Business Money Tracker" /></label>
        <label>Category<select value={newCategory} onChange={event => setNewCategory(event.target.value)} required>{categories.map(category => <option key={category.id} value={category.id}>{category.name}</option>)}</select></label>
        <div className="admin-product-price-row"><label>Price<input type="number" min="0" step="0.01" value={newPrice} onChange={event => setNewPrice(event.target.value)} required /></label><label>Currency<select value={newCurrency} onChange={event => setNewCurrency(event.target.value)}><option value="BDT">BDT</option><option value="USD">USD</option></select></label></div>
        <label className="admin-product-description">Description<textarea rows={4} maxLength={5000} value={newDescription} onChange={event => setNewDescription(event.target.value)} placeholder="Explain what customers receive and how it helps them." /></label>
        <label>Product cover (optional)<input id="admin-product-cover" type="file" accept="image/jpeg,image/png,image/webp" onChange={event => setNewCover(event.target.files?.[0] || null)} /><small className="field-hint">JPG, PNG or WEBP · Maximum 5 MB</small></label>
        <label>Digital product file<input id="admin-product-file" type="file" accept=".pdf,.zip,.csv,.txt,.xlsx,.docx,.pptx,.doc,.xls,.ppt,.png,.jpg,.jpeg,.webp,.gif" required onChange={event => setNewFile(event.target.files?.[0] || null)} /><small className="field-hint">PDF, ZIP, CSV, TXT, Word, Excel, PowerPoint or image · Maximum 50 MB</small></label>
        <button className="primary-button" disabled={!!busyId || !categories.length || !newFile}>{busyId === "new-product" ? "Uploading and publishing…" : "Publish product"}</button>
      </form>
    </section>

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
            <span className="field-hint">Owner: {row.seller_id}</span>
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
            <h3>{order.currency || "BDT"} {Number(order.total_amount || 0).toLocaleString("en-BD", { maximumFractionDigits: 2 })}</h3>
            <p>Status: <strong>{order.status}</strong></p>
            <span className="field-hint">Order: {order.id} · Customer: {order.customer_id}</span>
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
